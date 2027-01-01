package br.lohan.ponto;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Marca, guarda e desmarca os alarmes do ponto. Cada um é {em, titulo, texto, dia, bater, modo}. */
final class Alarmes {

    static final int AVISO = 700;
    static final int TESTE = 9;
    private static final int MAX = 6;
    // Canal mudo de propósito: quem toca e vibra é o AlarmeService. Som de notificação é cortado em vários celulares no modo vibrar
    private static final String CANAL = "ponto_toque";
    private static final String LISTA = "lista";

    private Alarmes() {}

    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("alarmes", Context.MODE_PRIVATE);
    }

    static void criaCanal(Context c) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        nm.deleteNotificationChannel("ponto_alarme");
        nm.deleteNotificationChannel("ponto_vibra");
        NotificationChannel canal = new NotificationChannel(CANAL, "Alarme do ponto", NotificationManager.IMPORTANCE_HIGH);
        canal.setDescription("Hora de voltar do intervalo e de ir embora");
        canal.setSound(null, null);
        canal.enableVibration(false);
        canal.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        nm.createNotificationChannel(canal);
    }

    /** Troca todos os alarmes pelos da lista e guarda, para remarcar se o celular reiniciar. */
    static void marcar(Context c, String lista) {
        prefs(c).edit().putString(LISTA, lista).apply();
        remarcar(c);
    }

    static void remarcar(Context c) {
        AlarmManager am = c.getSystemService(AlarmManager.class);
        for (int n = 0; n < MAX; n++) am.cancel(disparo(c, n, ""));
        try {
            JSONArray as = new JSONArray(prefs(c).getString(LISTA, "[]"));
            for (int n = 0; n < Math.min(as.length(), MAX); n++) marcarUm(c, n, as.getJSONObject(n));
        } catch (JSONException e) {
            prefs(c).edit().remove(LISTA).apply();
        }
    }

    static void marcarUm(Context c, int n, JSONObject a) {
        long em = a.optLong("em");
        if (em <= System.currentTimeMillis()) return;
        AlarmManager am = c.getSystemService(AlarmManager.class);
        PendingIntent pi = disparo(c, n, a.toString());
        // setAlarmClock é o do despertador: a economia de bateria não atrasa
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S || am.canScheduleExactAlarms()) {
            am.setAlarmClock(new AlarmManager.AlarmClockInfo(em, abrir(c, "ver", a, 0)), pi);
        } else {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, em, pi);
        }
    }

    static void parar(Context c) {
        c.stopService(new Intent(c, AlarmeService.class));
        c.getSystemService(NotificationManager.class).cancel(AVISO);
    }

    private static PendingIntent disparo(Context c, int n, String a) {
        Intent i = new Intent(c, AlarmeReceiver.class).setAction(AlarmeReceiver.TOCAR).putExtra("a", a);
        return PendingIntent.getBroadcast(c, n, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    /** Abre o app. "vez" identifica este toque do alarme, para o mesmo botão nunca bater duas vezes. */
    private static PendingIntent abrir(Context c, String acao, JSONObject a, long vez) {
        Intent i = new Intent(c, MainActivity.class)
            .setAction(AlarmePlugin.VEIO + acao)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            .putExtra("dia", a.optString("dia"))
            .putExtra("vez", vez);
        return PendingIntent.getActivity(c, 0, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static Notification aviso(Context c, JSONObject a) {
        long vez = System.currentTimeMillis();
        PendingIntent parar = PendingIntent.getBroadcast(
            c, 0, new Intent(c, AlarmeReceiver.class).setAction(AlarmeReceiver.PARAR), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        NotificationCompat.Builder b = new NotificationCompat.Builder(c, CANAL)
            .setSmallIcon(R.drawable.ic_stat_ponto)
            .setColor(0xFFF5B800)
            .setContentTitle(a.optString("titulo"))
            .setContentText(a.optString("texto"))
            .setStyle(new NotificationCompat.BigTextStyle().bigText(a.optString("texto")))
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
            .setAutoCancel(true)
            .setContentIntent(abrir(c, "ver", a, vez))
            .setDeleteIntent(parar);
        if (a.optBoolean("bater")) b.addAction(0, "Bater agora", abrir(c, "bater", a, vez));
        return b.addAction(0, "Parar", parar).build();
    }
}
