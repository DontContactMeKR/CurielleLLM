package kr.curielle;

import android.app.*;
import android.content.*;
import java.util.Calendar;

public class Reminder extends BroadcastReceiver {
    static final String CHANNEL="daily";
    static boolean exact(Context c){
        return android.os.Build.VERSION.SDK_INT<31 || c.getSystemService(AlarmManager.class).canScheduleExactAlarms();
    }
    static void schedule(Context c){schedule(c,-1);}
    static void schedule(Context c,int only) {
        AlarmManager alarms=c.getSystemService(AlarmManager.class);
        String[] times=c.getSharedPreferences("daily",0).getString("times","").split(",");
        for(int i=0;i<4;i++){
            if(only>=0 && only!=i)continue;
            Intent intent=new Intent(c,Reminder.class).setAction("daily").putExtra("slot",i);
            PendingIntent p=PendingIntent.getBroadcast(c,i,intent,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
            alarms.cancel(p);
            if(times.length!=4 || !times[i].matches("([01]\\d|2[0-3]):[0-5]\\d"))continue;
            Calendar t=Calendar.getInstance();
            t.set(Calendar.HOUR_OF_DAY,Integer.parseInt(times[i].substring(0,2)));
            t.set(Calendar.MINUTE,Integer.parseInt(times[i].substring(3)));
            t.set(Calendar.SECOND,0);
            t.set(Calendar.MILLISECOND,0);
            if(t.getTimeInMillis()<=System.currentTimeMillis())t.add(Calendar.DATE,1);
            if(exact(c))try{
                alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,t.getTimeInMillis(),p);
                continue;
            }catch(SecurityException denied){ /* permission changed */ }
            alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,t.getTimeInMillis(),p);
        }
    }
    public void onReceive(Context c, Intent in){
        if("pass".equals(in.getAction())){
            c.getSystemService(NotificationManager.class).cancel(in.getIntExtra("slot",0));return;
        }
        if(!"daily".equals(in.getAction())){schedule(c);return;}
        int slot=in.getIntExtra("slot",0);
        schedule(c,slot);
        NotificationManager nm=c.getSystemService(NotificationManager.class);
        if(!nm.areNotificationsEnabled())return;
        if(slot==3 && java.time.LocalDate.now().toString().equals(c.getSharedPreferences("daily",0).getString("done","")))return;
        Intent open=new Intent(c,Main.class).putExtra("slot",slot);
        PendingIntent tap=PendingIntent.getActivity(c,slot,open,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder builder=new Notification.Builder(c,CHANNEL).setSmallIcon(R.drawable.bell)
            .setContentTitle(slot==3?"오늘의 생각 정리":"지금, 무엇이 눈에 들어오나요?")
            .setContentText(slot==3?"오늘의 기록 하나를 골라 생각을 이어 보세요.":"사진이나 단어로 이 순간을 남겨 보세요.")
            .setContentIntent(tap).setAutoCancel(true);
        if(slot!=3){
            PendingIntent pass=PendingIntent.getBroadcast(c,slot,new Intent(c,Reminder.class)
                .setAction("pass").putExtra("slot",slot),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
            builder.addAction(new Notification.Action.Builder(android.R.drawable.ic_menu_camera,"사진 찍기",tap).build());
            builder.addAction(new Notification.Action.Builder(android.R.drawable.ic_menu_close_clear_cancel,"패스",pass).build());
        }
        nm.notify(slot,builder.build());
    }
}
