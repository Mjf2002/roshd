package ir.roshd.app;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.Calendar;
import java.util.HashSet;
import java.util.Set;

public class ReminderScheduler {
    private static final String PREFS = "roshd_native_reminders";
    private static final String KEY_JSON = "reminders_json";
    private static final String KEY_CODES = "alarm_codes";

    public static void saveAndSchedule(Context ctx, String json) {
        if (ctx == null || json == null) return;
        SharedPreferences sp = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);

        // Cancel previously registered alarms
        Set<String> oldCodes = sp.getStringSet(KEY_CODES, new HashSet<String>());
        if (am != null && oldCodes != null) {
            for (String c : oldCodes) {
                try {
                    int code = Integer.parseInt(c);
                    Intent intent = new Intent(ctx, ReminderReceiver.class);
                    PendingIntent pi = PendingIntent.getBroadcast(
                            ctx, code, intent,
                            PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE
                    );
                    if (pi != null) {
                        am.cancel(pi);
                        pi.cancel();
                    }
                } catch (Exception ignored) {}
            }
        }

        Set<String> newCodes = new HashSet<String>();
        try {
            JSONArray arr = new JSONArray(json);
            for (int i = 0; i < arr.length(); i++) {
                JSONObject obj = arr.getJSONObject(i);
                String id = obj.optString("id", "h-" + i);
                String title = obj.optString("title", "عادت روزانه");
                String time = obj.optString("time", "08:00");
                String polarity = obj.optString("polarity", "positive");
                int reqCode = Math.abs(id.hashCode() % 80000) + 1000;
                newCodes.add(String.valueOf(reqCode));
                scheduleSingle(ctx, reqCode, id, title, time, polarity, false);
            }
        } catch (Exception ignored) {}

        sp.edit()
                .putString(KEY_JSON, json)
                .putStringSet(KEY_CODES, newCodes)
                .apply();
    }

    public static void scheduleSingle(Context ctx, int reqCode, String id, String title, String time, String polarity, boolean forceTomorrow) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null || time == null || !time.contains(":")) return;

        String[] parts = time.split(":");
        int hour;
        int minute;
        try {
            hour = Math.max(0, Math.min(23, Integer.parseInt(parts[0].trim())));
            minute = Math.max(0, Math.min(59, Integer.parseInt(parts[1].trim())));
        } catch (Exception e) {
            return;
        }

        Calendar cal = Calendar.getInstance();
        cal.set(Calendar.HOUR_OF_DAY, hour);
        cal.set(Calendar.MINUTE, minute);
        cal.set(Calendar.SECOND, 0);
        cal.set(Calendar.MILLISECOND, 0);

        if (forceTomorrow || cal.getTimeInMillis() <= System.currentTimeMillis() + 5000L) {
            cal.add(Calendar.DAY_OF_YEAR, 1);
        }

        Intent intent = new Intent(ctx, ReminderReceiver.class);
        intent.putExtra("reqCode", reqCode);
        intent.putExtra("id", id);
        intent.putExtra("title", title);
        intent.putExtra("time", time);
        intent.putExtra("polarity", polarity);

        PendingIntent pi = PendingIntent.getBroadcast(
                ctx, reqCode, intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        try {
            if (Build.VERSION.SDK_INT >= 31 && am.canScheduleExactAlarms()) {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, cal.getTimeInMillis(), pi);
            } else if (Build.VERSION.SDK_INT < 31) {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, cal.getTimeInMillis(), pi);
            } else {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, cal.getTimeInMillis(), pi);
            }
        } catch (SecurityException se) {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, cal.getTimeInMillis(), pi);
        }
    }

    public static void rescheduleAll(Context ctx) {
        if (ctx == null) return;
        SharedPreferences sp = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        String json = sp.getString(KEY_JSON, null);
        if (json != null && !json.isEmpty()) {
            saveAndSchedule(ctx, json);
        }
    }
}
