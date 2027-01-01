package br.lohan.ponto;

import android.media.AudioManager;
import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(AlarmePlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        Alarmes.criaCanal(this);
        // com o app aberto, os botões de volume mexem no volume do alarme
        setVolumeControlStream(AudioManager.STREAM_ALARM);
    }
}
