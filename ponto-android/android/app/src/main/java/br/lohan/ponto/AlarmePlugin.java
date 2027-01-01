package br.lohan.ponto;

import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.media.AudioManager;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONObject;

/** Ponte entre o app (nativo.js) e os alarmes do Android. */
@CapacitorPlugin(name = "Alarme")
public class AlarmePlugin extends Plugin {

    static final String VEIO = "br.lohan.ponto.ABRIR.";

    @Override
    public void load() {
        // aqui a página ainda não abriu: ela já encontra a Guarda pronta
        getBridge().getWebView().addJavascriptInterface(new Guarda(getContext()), "Guarda");
        veioDoAviso(getActivity().getIntent());
    }

    @Override
    protected void handleOnNewIntent(Intent i) {
        super.handleOnNewIntent(i);
        veioDoAviso(i);
    }

    // O Android entrega o mesmo pedido de novo se reabrir o app pela lista de recentes: por isso confere a "vez"
    private void veioDoAviso(Intent i) {
        if (i == null || i.getAction() == null || !i.getAction().startsWith(VEIO)) return;
        Alarmes.parar(getContext());
        long vez = i.getLongExtra("vez", 0);
        SharedPreferences p = Alarmes.prefs(getContext());
        if (vez == 0 || vez == p.getLong("vez", 0)) return;
        p.edit().putLong("vez", vez).apply();
        if (i.getAction().equals(VEIO + "bater")) notifyListeners("bater", new JSObject().put("dia", i.getStringExtra("dia")), true);
    }

    @PluginMethod
    public void marcar(PluginCall call) {
        Alarmes.marcar(getContext(), call.getArray("alarmes").toString());
        call.resolve();
    }

    @PluginMethod
    public void testar(PluginCall call) {
        JSONObject a = call.getData();
        Alarmes.marcarUm(getContext(), Alarmes.TESTE, a);
        call.resolve();
    }

    @PluginMethod
    public void parar(PluginCall call) {
        Alarmes.parar(getContext());
        call.resolve();
    }

    @PluginMethod
    public void estado(PluginCall call) throws PackageManager.NameNotFoundException {
        Context c = getContext();
        AudioManager am = c.getSystemService(AudioManager.class);
        call.resolve(
            new JSObject()
                .put("volume", am.getStreamVolume(AudioManager.STREAM_ALARM))
                .put("maximo", am.getStreamMaxVolume(AudioManager.STREAM_ALARM))
                .put("versao", c.getPackageManager().getPackageInfo(c.getPackageName(), 0).versionName)
        );
    }
}
