package kr.curielle;

import android.app.*;
import android.content.*;
import android.net.Uri;
import android.os.*;
import android.provider.*;

import android.webkit.*;
import android.widget.Toast;
import java.io.*;

public class Main extends Activity {
    WebView web;
    ValueCallback<Uri[]> picker;
    Uri shot;
    int slot=-1;
    boolean loaded;
    File backup;
    static final String ROOT="https://appassets.androidplatform.net/";
    public void onCreate(Bundle state){
        super.onCreate(state);
        getSystemService(NotificationManager.class).createNotificationChannel(
            new NotificationChannel(Reminder.CHANNEL,"기록과 하루 마감",NotificationManager.IMPORTANCE_DEFAULT));
        slot=state==null?getIntent().getIntExtra("slot",-1):-1;
        web=new WebView(this);
        web.setBackgroundColor(0xff15121e);
        android.widget.FrameLayout frame=new android.widget.FrameLayout(this);
        frame.addView(web);
        if(Build.VERSION.SDK_INT>=30)getWindow().setDecorFitsSystemWindows(false);
        frame.setOnApplyWindowInsetsListener((v,i)->{
            if(Build.VERSION.SDK_INT>=30){
                android.graphics.Insets bars=i.getInsets(android.view.WindowInsets.Type.systemBars() |
                    android.view.WindowInsets.Type.displayCutout() | android.view.WindowInsets.Type.ime());
                v.setPadding(bars.left,bars.top,bars.right,bars.bottom);
                return android.view.WindowInsets.CONSUMED;
            }
            return i;
        });
        setContentView(frame);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setAllowFileAccess(false);
        web.addJavascriptInterface(new Bridge(),"Device");
        web.setWebViewClient(new WebViewClient(){
            public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return true;}
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r){
                String url=r.getUrl().toString();
                if(url.startsWith(ROOT)){
                    String name=url.substring(ROOT.length());
                    if(name.matches("[a-z]+[.](html|js|css|ttf)"))try{
                        return new WebResourceResponse(name.endsWith("ttf")?"font/ttf":name.endsWith("js")?"application/javascript":name.endsWith("css")?"text/css":"text/html","UTF-8",getAssets().open(name));
                    }catch(IOException ignored){}
                }
                return new WebResourceResponse("text/plain","UTF-8",new ByteArrayInputStream(new byte[0]));
            }
            public void onPageFinished(WebView v,String url){loaded=true;deliver();}
        });
        web.setWebChromeClient(new WebChromeClient(){
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams params){
                if(picker!=null)picker.onReceiveValue(null);
                picker=cb;
                shot=null;
                try{
                    Intent i;
                    if(params.isCaptureEnabled()){
                        File dir=new File(getCacheDir(),"shots");
                        dir.mkdirs();
                        new File(dir,"capture.jpg").delete();
                        shot=ShotProvider.URI;
                        i=new Intent(MediaStore.ACTION_IMAGE_CAPTURE)
                            .putExtra(MediaStore.EXTRA_OUTPUT,shot)
                            .setClipData(ClipData.newRawUri("photo",shot))
                            .addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION|Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    }else{
                        i=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                            .setType(String.join(",",params.getAcceptTypes()).contains("image")?"image/*":"*/*");
                    }
                    startActivityForResult(i,5);
                }catch(Exception e){picker.onReceiveValue(null);picker=null;message("촬영 또는 파일 선택을 열 수 없어요.");}
                return true;
            }
        });
        web.loadUrl(ROOT+"index.html");
    }
    public void onResume(){
        super.onResume();
        boolean exact=Reminder.exact(this);
        android.content.SharedPreferences prefs=getSharedPreferences("daily",0);
        if(!prefs.contains("exact")||prefs.getBoolean("exact",false)!=exact){
            Reminder.schedule(this);
            prefs.edit().putBoolean("exact",exact).apply();
        }
        if(loaded)web.evaluateJavascript("refreshPermission()",null);
    }
    public void onRequestPermissionsResult(int code,String[] permissions,int[] results){
        super.onRequestPermissionsResult(code,permissions,results);
        if(code==9){
            web.evaluateJavascript("refreshPermission()",null);
            if(results.length==0||results[0]!=0)message("권한이 꺼져 있어요. 설정에서 알림을 허용해 주세요.");
        }
    }
    void message(String s){runOnUiThread(()->Toast.makeText(this,s,Toast.LENGTH_LONG).show());}
    void deliver(){
        if(loaded && slot>=0){getSystemService(NotificationManager.class).cancel(slot);web.evaluateJavascript("ready.then(()=>launch("+slot+"))",null);slot=-1;}
    }
    protected void onNewIntent(Intent i){super.onNewIntent(i);slot=i.getIntExtra("slot",-1);deliver();}
    public void onBackPressed(){web.evaluateJavascript("back()",null);}
    protected void onActivityResult(int request,int result,Intent data){
        super.onActivityResult(request,result,data);
        if(request==5 && picker!=null){
            Uri u=shot!=null?shot:data==null?null:data.getData();
            picker.onReceiveValue(result==RESULT_OK && u!=null?new Uri[]{u}:null);
            picker=null;
        }
        if(request==6 && result==RESULT_OK && data!=null){
            Uri dest=data.getData();
            new Thread(()->{
                try(InputStream in=new FileInputStream(backup);OutputStream out=getContentResolver().openOutputStream(dest,"wt")){
                    byte[] b=new byte[65536];int n;
                    while((n=in.read(b))!=-1)out.write(b,0,n);
                    message("백업을 저장했어요.");
                }catch(Exception e){message("백업 저장에 실패했어요.");}
                finally{backup.delete();}
            }).start();
        }
    }
    public class Bridge {
        @JavascriptInterface public void exit(){runOnUiThread(()->finish());}
        @JavascriptInterface public void done(String day){getSharedPreferences("daily",0).edit().putString("done",day).apply();}
        @JavascriptInterface public boolean allowed(){
            NotificationManager n=getSystemService(NotificationManager.class);
            return n.areNotificationsEnabled() && n.getNotificationChannel(Reminder.CHANNEL).getImportance()!=0;
        }
        @JavascriptInterface public boolean exact(){return Reminder.exact(Main.this);}
        @JavascriptInterface public void requestExact(){
            if(Build.VERSION.SDK_INT>=31)runOnUiThread(()->{
                try{startActivity(new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM,Uri.parse("package:"+getPackageName())));}
                catch(ActivityNotFoundException e){message("설정에서 알람 및 리마인더를 허용해 주세요.");}
            });
        }
        @JavascriptInterface public void alarms(String times){
            getSharedPreferences("daily",0).edit().putString("times",times).apply();
            Reminder.schedule(Main.this);
            if(!times.isEmpty()&&!allowed())runOnUiThread(()->{
                if(Build.VERSION.SDK_INT>=33 && checkSelfPermission("android.permission.POST_NOTIFICATIONS")!=0)
                    requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"},9);
                else startActivity(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE,getPackageName()));
            });
        }
        @JavascriptInterface public boolean write(String chunk,boolean first,boolean last){
            backup=new File(getCacheDir(),"backup.tmp");
            try(FileOutputStream out=new FileOutputStream(backup,!first)){
                out.write(chunk.getBytes("UTF-8"));
            }catch(IOException e){return false;}
            if(last)runOnUiThread(()->startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).setType("application/json")
                .putExtra(Intent.EXTRA_TITLE,"Curielle-"+java.time.LocalDate.now()+".json"),6));
            return true;
        }
    }
}
