package kr.curielle;

import android.app.Activity;
import android.os.Bundle;
import android.hardware.Camera;
import android.view.*;
import android.widget.*;
import java.io.*;
import java.util.*;

@SuppressWarnings("deprecation")
public class Capture extends Activity implements SurfaceHolder.Callback {
    private Camera camera;
    private SurfaceView surface;
    private OrientationEventListener sensor;
    private Button shutter,flip;
    private int id,angle;
    private boolean active,busy;
    private final Camera.CameraInfo info=new Camera.CameraInfo();

    public void onCreate(Bundle state){
        super.onCreate(state);
        FrameLayout root=new FrameLayout(this);
        root.setBackgroundColor(0xff110d19);
        surface=new SurfaceView(this);
        root.addView(surface);
        surface.getHolder().addCallback(this);
        LinearLayout bar=new LinearLayout(this);
        bar.setGravity(Gravity.CENTER);
        Button cancel=new Button(this);cancel.setText("취소");cancel.setOnClickListener(v->finish());
        shutter=new Button(this);shutter.setText("● 촬영");shutter.setOnClickListener(v->shoot());
        flip=new Button(this);flip.setText("전환");flip.setEnabled(Camera.getNumberOfCameras()>1);
        flip.setOnClickListener(v->{if(!busy){closeCamera();id=(id+1)%Camera.getNumberOfCameras();open();}});
        for(Button b:new Button[]{cancel,shutter,flip}){
            b.setTextColor(0xffffffff);b.setBackgroundColor(0xff633bb3);bar.addView(b);
        }
        FrameLayout.LayoutParams lp=new FrameLayout.LayoutParams(-1,-2,Gravity.BOTTOM);
        lp.bottomMargin=(int)(72*getResources().getDisplayMetrics().density);
        root.addView(bar,lp);setContentView(root);
        sensor=new OrientationEventListener(this){
            public void onOrientationChanged(int d){
                if(d<0)return;
                int delta=Math.abs(angle-d);
                if(Math.min(delta,360-delta)<55)return;
                angle=((d+45)/90*90)%360;
                for(Button b:new Button[]{cancel,shutter,flip})b.setRotation(-angle);
            }
        };
        if(!allowed())requestPermissions(new String[]{"android.permission.CAMERA"},1);
    }
    boolean allowed(){return checkSelfPermission("android.permission.CAMERA")==0;}
    public void onRequestPermissionsResult(int r,String[] p,int[] g){
        super.onRequestPermissionsResult(r,p,g);
        if(allowed())open();else fail("촬영하려면 카메라 권한을 허용해 주세요.");
    }
    protected void onResume(){super.onResume();active=true;sensor.enable();open();}
    protected void onPause(){active=false;sensor.disable();closeCamera();super.onPause();}
    public void surfaceCreated(SurfaceHolder h){open();}
    public void surfaceChanged(SurfaceHolder h,int f,int w,int t){}
    public void surfaceDestroyed(SurfaceHolder h){closeCamera();}
    void closeCamera(){if(camera!=null){camera.release();camera=null;}busy=false;}
    void fail(String msg){Toast.makeText(this,msg,Toast.LENGTH_LONG).show();finish();}
    void open(){
        if(isFinishing()||!active||camera!=null||!allowed()||!surface.getHolder().getSurface().isValid())return;
        try{
            camera=Camera.open(id);Camera.getCameraInfo(id,info);
            Camera.Parameters p=camera.getParameters();
            if(p.getSupportedFocusModes().contains("continuous-picture"))p.setFocusMode("continuous-picture");
            Camera.Size best=p.getPreviewSize();
            for(Camera.Size s:p.getSupportedPreviewSizes())if(s.width==1280&&s.height==720)best=s;
            p.setPreviewSize(best.width,best.height);
            List<Camera.Size> sizes=p.getSupportedPictureSizes();
            final double ratio=(double)best.width/best.height;
            Camera.Size target=Collections.min(sizes,Comparator.comparingDouble(s->
                Math.abs((double)s.width/s.height-ratio)*10000+Math.abs(s.width-1920)));
            p.setPictureSize(target.width,target.height);
            camera.setParameters(p);
            camera.setDisplayOrientation(info.facing==1?(360-info.orientation)%360:info.orientation);
            int w=surface.getRootView().getWidth();
            if(w>0)surface.setLayoutParams(new FrameLayout.LayoutParams(w,(int)(w*ratio),Gravity.CENTER));
            if(info.canDisableShutterSound)try{camera.enableShutterSound(false);}catch(RuntimeException ignored){}
            camera.setPreviewDisplay(surface.getHolder());camera.startPreview();
        }catch(Exception e){closeCamera();fail("카메라를 열 수 없어요. 사진 선택을 이용해 주세요.");}
    }
    void shoot(){
        if(camera==null||busy)return;
        busy=true;
        try{
            Camera.Parameters p=camera.getParameters();
            p.setRotation((info.orientation+(info.facing==1?-angle:angle)+360)%360);
            camera.setParameters(p);
            camera.takePicture(null,null,(bytes,c)->{
                try(FileOutputStream out=new FileOutputStream(new File(getCacheDir(),"shots/capture.jpg"))){
                    out.write(bytes);setResult(RESULT_OK);finish();
                }catch(Exception e){fail("사진 저장에 실패했어요.");}
            });
        }catch(RuntimeException e){fail("촬영을 다시 시도해 주세요.");}
    }
}
