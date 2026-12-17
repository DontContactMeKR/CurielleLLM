package kr.curielle;

import android.app.*;
import android.content.*;
import java.util.Calendar;

public class Reminder extends BroadcastReceiver {
    static final String CHANNEL="daily";
    static void schedule(Context c) {
        AlarmManager alarms=c.getSystemService(AlarmManager.class);
        String[] times=c.getSharedPreferences("daily",0).getString("times","").split(",");
        for(int i=0;i<4;i++){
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
            alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,t.getTimeInMillis(),p);
        }
    }
    public void onReceive(Context c, Intent in){
        schedule(c);
        if(!"daily".equals(in.getAction()))return;
        int slot=in.getIntExtra("slot",0);
        NotificationManager nm=c.getSystemService(NotificationManager.class);
        if(!nm.areNotificationsEnabled())return;
        if(slot==3 && java.time.LocalDate.now().toString().equals(c.getSharedPreferences("daily",0).getString("done","")))return;
        Intent open=new Intent(c,Main.class).putExtra("slot",slot);
        PendingIntent tap=PendingIntent.getActivity(c,slot,open,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        nm.notify(slot,new Notification.Builder(c,CHANNEL).setSmallIcon(R.drawable.bell)
            .setContentTitle(slot==3?"오늘의 생각 정리":"지금, 무엇이 눈에 들어오나요?")
            .setContentText(slot==3?"오늘의 기록 하나를 골라 생각을 이어 보세요.":"사진이나 단어로 이 순간을 남겨 보세요.")
            .setContentIntent(tap).setAutoCancel(true).build());
    }
}
