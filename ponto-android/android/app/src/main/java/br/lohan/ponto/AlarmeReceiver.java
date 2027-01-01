package br.lohan.ponto;

import android.app.NotificationManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.util.Log;
import org.json.JSONException;
import org.json.JSONObject;

/** Recebe a hora do alarme, o botão Parar e o aviso de que o celular ligou. */
public class AlarmeReceiver extends BroadcastReceiver {

    static final String TOCAR = "br.lohan.ponto.TOCAR";
    static final String PARAR = "br.lohan.ponto.PARAR";

    @Override
    public void onReceive(Context c, Intent i) {
        if (PARAR.equals(i.getAction())) {
            Alarmes.parar(c);
        } else if (TOCAR.equals(i.getAction())) {
            String a = i.getStringExtra("a");
            try {
                c.startForegroundService(new Intent(c, AlarmeService.class).putExtra("a", a));
            } catch (RuntimeException e) {
                // o Android não deixou tocar com o app fechado: pelo menos mostra o aviso
                Log.e("Ponto", "sem alarme, só aviso", e);
                try {
                    Alarmes.criaCanal(c);
                    c.getSystemService(NotificationManager.class).notify(Alarmes.AVISO, Alarmes.aviso(c, new JSONObject(a)));
                } catch (JSONException x) {
                    Log.e("Ponto", "alarme ilegível", x);
                }
            }
        } else {
            Alarmes.remarcar(c);
        }
    }
}
