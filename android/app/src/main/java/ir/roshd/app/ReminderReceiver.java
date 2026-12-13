package ir.roshd.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class ReminderReceiver extends BroadcastReceiver {
    private static final String CHANNEL_ID = "roshd_daily_reminders";

    @Override
    public void onReceive(Context ctx, Intent intent) {
        if (ctx == null || intent == null) return;
        int reqCode = intent.getIntExtra("reqCode", 1001);
        String id = intent.getStringExtra("id");
        String title = intent.getStringExtra("title");
        String time = intent.getStringExtra("time");
        String polarity = intent.getStringExtra("polarity");

        if (title == null) title = "عادت روزانه";
        String body = "negative".equals(polarity)
                ? "یادآوری پایبندی به ترک عادت: " + title
                : "زمان انجام عادت «" + title + "» رسیده است";

        showNotification(ctx, reqCode, "رشد — یادآوری روزانه", body);

        // Schedule next day's reminder automatically
        if (id != null && time != null) {
            ReminderScheduler.scheduleSingle(ctx, reqCode, id, title, time, polarity, true);
        }
    }

    public static void showNotification(Context ctx, int notifId, String title, String body) {
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;

        NotificationChannel channel = new NotificationChannel(
                CHANNEL_ID,
                "یادآوری‌های روزانه رشد",
                NotificationManager.IMPORTANCE_HIGH
        );
        channel.setDescription("اعلان مستقل یادآوری عادت‌های روزانه رشد");
        channel.enableVibration(true);
        nm.createNotificationChannel(channel);

        Intent openIntent = new Intent(ctx, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent contentIntent = PendingIntent.getActivity(
                ctx, notifId, openIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        Notification notif = new Notification.Builder(ctx, CHANNEL_ID)
                .setSmallIcon(R.mipmap.ic_launcher)
                .setContentTitle(title != null ? title : "رشد")
                .setContentText(body != null ? body : "زمان ثبت عادت‌های روزانه است")
                .setAutoCancel(true)
                .setContentIntent(contentIntent)
                .build();

        nm.notify(notifId, notif);
    }
}
