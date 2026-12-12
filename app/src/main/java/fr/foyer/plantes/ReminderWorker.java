package fr.foyer.plantes;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.app.Notification;

import androidx.annotation.NonNull;
import androidx.work.Worker;
import androidx.work.WorkerParameters;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.Calendar;
import java.util.List;

/** Vérifie chaque matin quelles plantes ont besoin d'eau ou de leur photo du mois. */
public class ReminderWorker extends Worker {
    private static final long DAY = 86400000L;

    public ReminderWorker(@NonNull Context c, @NonNull WorkerParameters p) {
        super(c, p);
    }

    static long delayUntilMorning() {
        Calendar now = Calendar.getInstance();
        Calendar next = Calendar.getInstance();
        next.set(Calendar.HOUR_OF_DAY, 9);
        next.set(Calendar.MINUTE, 0);
        next.set(Calendar.SECOND, 0);
        if (!next.after(now)) next.add(Calendar.DAY_OF_MONTH, 1);
        return next.getTimeInMillis() - now.getTimeInMillis();
    }

    private static long startOfDay(long ms) {
        Calendar c = Calendar.getInstance();
        c.setTimeInMillis(ms);
        c.set(Calendar.HOUR_OF_DAY, 0);
        c.set(Calendar.MINUTE, 0);
        c.set(Calendar.SECOND, 0);
        c.set(Calendar.MILLISECOND, 0);
        return c.getTimeInMillis();
    }

    @NonNull
    @Override
    public Result doWork() {
        try {
            String json = getApplicationContext().getSharedPreferences("plantes", Context.MODE_PRIVATE)
                    .getString("schedule", "[]");
            JSONArray arr = new JSONArray(json);
            long today = startOfDay(System.currentTimeMillis());
            List<String> water = new ArrayList<>();
            List<String> photo = new ArrayList<>();
            for (int i = 0; i < arr.length(); i++) {
                JSONObject o = arr.getJSONObject(i);
                String name = o.optString("name", "Plante");
                long lw = o.optLong("lastWatered", 0);
                int every = o.optInt("waterEvery", 7);
                if (lw == 0 || (today - startOfDay(lw)) / DAY >= every) water.add(name);
                long lp = o.optLong("lastPhoto", 0);
                if (lp == 0 || (today - startOfDay(lp)) / DAY >= 30) photo.add(name);
            }
            if (!water.isEmpty()) notify(1, "Arrosage du jour", join(water) + (water.size() > 1 ? " ont soif." : " a soif."));
            if (!photo.isEmpty()) notify(2, "Photo du mois", "À prendre pour : " + join(photo) + ".");
            return Result.success();
        } catch (Exception e) {
            return Result.success();
        }
    }

    private static String join(List<String> l) {
        if (l.size() <= 3) return String.join(", ", l);
        return String.join(", ", l.subList(0, 3)) + " et " + (l.size() - 3) + " autre(s)";
    }

    private void notify(int id, String title, String text) {
        Context c = getApplicationContext();
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26) {
            nm.createNotificationChannel(new NotificationChannel("soins", "Rappels de soins", NotificationManager.IMPORTANCE_DEFAULT));
        }
        Intent open = new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pi = PendingIntent.getActivity(c, id, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Notification n = new Notification.Builder(c, "soins")
                .setSmallIcon(R.drawable.ic_notif)
                .setContentTitle(title)
                .setContentText(text)
                .setStyle(new Notification.BigTextStyle().bigText(text))
                .setContentIntent(pi)
                .setAutoCancel(true)
                .build();
        try { nm.notify(id, n); } catch (SecurityException ignored) {}
    }
}
