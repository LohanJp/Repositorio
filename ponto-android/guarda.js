// O localStorage do WebView vai para o disco com alguns segundos de atraso: fechar o app logo depois de bater perdia a batida.
// Guarda (Guarda.java) grava na hora. Ao abrir, vale o que ela tem; o que só existe no localStorage (versão antiga do app) passa para ela.
(()=>{
 const G=window.Guarda,L=window.localStorage;if(!G)return;
 const grava=Storage.prototype.setItem,tem=JSON.parse(G.tudo());
 for(const k in tem)grava.call(L,k,tem[k]);
 for(const k of Object.keys(L))if(!(k in tem))G.gravar(k,L.getItem(k));
 Storage.prototype.setItem=function(k,v){if(this===L&&!G.gravar(String(k),String(v)))throw new DOMException('sem espaço','QuotaExceededError');grava.call(this,k,v)};
})();
