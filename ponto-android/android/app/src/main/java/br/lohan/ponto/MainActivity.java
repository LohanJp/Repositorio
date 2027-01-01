package br.lohan.ponto;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.ContentResolver;
import android.media.AudioAttributes;
import android.net.Uri;
import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        criaCanais();
    }

    // Uso ALARME: segue o volume do alarme e passa pelo silencioso, o que o plugin de avisos não deixa escolher.
    // O Android não muda um canal depois de criado: para trocar som ou vibração, use um id novo aqui e em nativo.js.
    private void criaCanais() {
        NotificationManager nm = getSystemService(NotificationManager.class);
        AudioAttributes alarme = new AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_ALARM)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
            .build();
        Uri som = Uri.parse(ContentResolver.SCHEME_ANDROID_RESOURCE + "://" + getPackageName() + "/raw/alarme"); // pelo nome: o número do recurso muda entre versões
        nm.createNotificationChannel(canal("ponto_alarme", "Alarme do ponto", "Toca alto na hora de voltar do intervalo e de ir embora", som, alarme, 25));
        nm.createNotificationChannel(canal("ponto_vibra", "Ponto, só vibrar", "Vibra forte na hora de voltar do intervalo e de ir embora", null, alarme, 15));
    }

    private NotificationChannel canal(String id, String nome, String descricao, Uri som, AudioAttributes uso, int vezes) {
        NotificationChannel c = new NotificationChannel(id, nome, NotificationManager.IMPORTANCE_HIGH);
        c.setDescription(descricao);
        c.setSound(som, uso);
        long[] v = new long[vezes * 2];
        for (int i = 0; i < v.length; i += 2) {
            v[i] = i == 0 ? 0 : 400;
            v[i + 1] = 800;
        }
        c.enableVibration(true);
        c.setVibrationPattern(v);
        c.setLockscreenVisibility(android.app.Notification.VISIBILITY_PUBLIC);
        return c;
    }
}
