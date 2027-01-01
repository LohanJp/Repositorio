package br.lohan.ponto;

import android.app.NotificationManager;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.content.res.AssetFileDescriptor;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.util.Log;
import androidx.core.app.ServiceCompat;
import org.json.JSONException;
import org.json.JSONObject;

/** Toca e vibra como um despertador por 30 segundos. Depois para, e o aviso continua na tela. */
public class AlarmeService extends Service {

    private static final long DURACAO = 30_000;
    private static final AudioAttributes USO = new AudioAttributes.Builder()
        .setUsage(AudioAttributes.USAGE_ALARM)
        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
        .build();

    private final Handler relogio = new Handler(Looper.getMainLooper());
    private MediaPlayer som;
    private Vibrator vibra;

    @Override
    public int onStartCommand(Intent i, int flags, int id) {
        JSONObject a;
        try {
            a = new JSONObject(i == null ? "{}" : i.getStringExtra("a"));
        } catch (JSONException e) {
            a = new JSONObject();
        }
        Alarmes.criaCanal(this);
        // quem começou com startForegroundService precisa chamar isto sempre, mesmo que vá parar logo
        // systemExempted é o tipo dos despertadores. Com mediaPlayback o Android 15 fecha o app se o alarme toca logo depois de ligar o celular
        try {
            ServiceCompat.startForeground(this, Alarmes.AVISO, Alarmes.aviso(this, a), ServiceInfo.FOREGROUND_SERVICE_TYPE_SYSTEM_EXEMPTED);
        } catch (RuntimeException e) {
            Log.e("Ponto", "o Android recusou o alarme, fica só o aviso", e);
            if (a.has("em")) getSystemService(NotificationManager.class).notify(Alarmes.AVISO, Alarmes.aviso(this, a));
        }
        silencia();
        if (!a.has("em")) {
            stopSelf();
            return START_NOT_STICKY;
        }
        if (!"vibrar".equals(a.optString("modo")) && !emLigacao()) toca();
        vibra = getSystemService(Vibrator.class);
        vibra.vibrate(VibrationEffect.createWaveform(new long[] { 0, 800, 400 }, new int[] { 0, 255, 0 }, 0), USO);
        relogio.postDelayed(this::acaba, DURACAO);
        return START_NOT_STICKY;
    }

    // no meio de uma ligação só vibra: o som sairia alto no ouvido
    private boolean emLigacao() {
        int m = getSystemService(AudioManager.class).getMode();
        return m == AudioManager.MODE_IN_CALL || m == AudioManager.MODE_IN_COMMUNICATION;
    }

    private void toca() {
        try (AssetFileDescriptor f = getResources().openRawResourceFd(R.raw.alarme)) {
            som = new MediaPlayer();
            som.setAudioAttributes(USO);
            som.setWakeMode(this, PowerManager.PARTIAL_WAKE_LOCK);
            som.setDataSource(f);
            som.setLooping(true);
            som.prepare();
            som.start();
        } catch (Exception e) {
            Log.e("Ponto", "o som do alarme não tocou", e);
        }
    }

    private void silencia() {
        relogio.removeCallbacksAndMessages(null);
        if (som != null) {
            som.release();
            som = null;
        }
        if (vibra != null) vibra.cancel();
    }

    private void acaba() {
        silencia();
        ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_DETACH);
        stopSelf();
    }

    @Override
    public void onDestroy() {
        silencia();
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent i) {
        return null;
    }
}
