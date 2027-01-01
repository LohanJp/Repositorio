package br.lohan.ponto;

import android.content.Context;
import android.content.SharedPreferences;
import android.webkit.JavascriptInterface;
import org.json.JSONObject;

/** Grava os dados no disco na hora. O localStorage do WebView grava com atraso e perde a batida se o app é fechado logo depois. */
final class Guarda {

    private final SharedPreferences dados;

    Guarda(Context c) {
        dados = c.getSharedPreferences("dados", Context.MODE_PRIVATE);
    }

    @JavascriptInterface
    public String tudo() {
        return new JSONObject(dados.getAll()).toString();
    }

    @JavascriptInterface
    public boolean gravar(String chave, String valor) {
        return dados.edit().putString(chave, valor).commit();
    }
}
