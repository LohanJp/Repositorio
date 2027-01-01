// Parte do Ponto que só existe no APK: lembretes do próprio Android, enviar a cópia e o botão Voltar.
// O app em si é o mesmo de ../ponto/. montar.mjs junta os dois.
const NAT=(()=>{
 const {LocalNotifications:LN,Filesystem:FS,Share,App,Alarme}=Capacitor.Plugins;
 const IDS=[1,2,3,4,5,6],TESTE=99,lista=ids=>({notifications:ids.map(id=>({id}))});
 let perm='default',fila=Promise.resolve();
 const ler=p=>{perm=p.display==='granted'||p.display==='denied'?p.display:'default'};
 // um pedido de cada vez: dois ao mesmo tempo poderiam deixar um lembrete velho marcado
 const emFila=f=>fila=fila.then(f).catch(e=>{console.error('lembretes',e);return false});
 // aviso comum (LN) ou alarme (Alarme: AlarmePlugin.java), que toca por conta própria, sem depender do som das notificações
 const corpo=a=>({title:a.t,body:a.d,channelId:'ponto',extra:{dia:a.dia||''},...(a.bater?{actionTypeId:'bater'}:{}),schedule:{at:new Date(a.em),allowWhileIdle:true}});
 const alarme=(a,modo)=>({em:a.em,titulo:a.t,texto:a.d,dia:a.dia||'',bater:!!a.bater,modo});
 // tira da tela e faz parar o que está tocando. Cancelar não basta, e um aviso com o número de outro ainda visível sai mudo
 const calar=async()=>{await LN.removeAllDeliveredNotifications();await Alarme.parar()};
 return{
  get perm(){return perm},
  async iniciar(bater){
   await LN.createChannel({id:'ponto',name:'Lembretes do ponto',description:'Hora de voltar do intervalo e de ir embora',importance:5,visibility:1,vibration:true});
   await LN.registerActionTypes({types:[{id:'bater',actions:[{id:'bater',title:'Bater agora'}]}]});
   ler(await LN.checkPermissions());
   LN.addListener('localNotificationActionPerformed',e=>{if(e.actionId==='bater')bater((e.notification.extra||{}).dia)});
   Alarme.addListener('bater',e=>bater(e.dia));
   App.addListener('backButton',e=>{if(e.canGoBack)history.back();else App.minimizeApp()})},
  async conferir(){ler(await LN.checkPermissions());return perm},
  async pedir(){ler(await LN.requestPermissions());return perm},
  // troca todos os lembretes marcados pelos de agora. O Android guarda: tocam com o app fechado, a tela apagada e depois de reiniciar.
  // "Faltam 5 min" é sempre aviso comum
  marcar:(as,modo)=>emFila(async()=>{
   const pode=perm==='granted'?as.slice(0,IDS.length):[],toca=a=>!a.antes&&modo!=='normal',comuns=pode.filter(a=>!toca(a));
   await LN.cancel(lista(IDS));await calar();await Alarme.marcar({alarmes:pode.filter(toca).map(a=>alarme(a,modo))});
   if(comuns.length)await LN.schedule({notifications:comuns.map((a,i)=>({id:IDS[i],...corpo(a)}))});return true}),
  testar:(a,modo)=>emFila(async()=>{await calar();if(modo==='normal')await LN.schedule({notifications:[{id:TESTE,...corpo(a)}]});else await Alarme.testar(alarme(a,modo));return true}),
  limpar:()=>emFila(calar),
  // {volume,maximo} do alarme e {versao} do app
  estado:()=>Alarme.estado(),
  // devolve o recado, ou '' se a pessoa desistiu
  async enviar(f){
   const {uri}=await FS.writeFile({path:f.name,data:await f.text(),directory:'CACHE',encoding:'utf8'});
   try{await Share.share({title:'Cópia do Ponto',files:[uri],dialogTitle:'Enviar a cópia'});return'Cópia enviada.'}catch(e){if(/cancel/i.test(e.message||''))return'';throw e}}}
})();
