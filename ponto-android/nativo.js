// Parte do Ponto que só existe no APK: lembretes do próprio Android, enviar a cópia e o botão Voltar.
// O app em si é o mesmo de ../ponto/. montar.mjs junta os dois.
const NAT=(()=>{
 const {LocalNotifications:LN,Filesystem:FS,Share,App}=Capacitor.Plugins;
 const IDS=[1,2,3,4,5,6],TESTE=99,lista=ids=>({notifications:ids.map(id=>({id}))});
 let perm='default',fila=Promise.resolve();
 const ler=p=>{perm=p.display==='granted'||p.display==='denied'?p.display:'default'};
 // um pedido de cada vez: dois ao mesmo tempo poderiam deixar um lembrete velho marcado
 const emFila=f=>fila=fila.then(f).catch(e=>{console.error('lembretes',e);return false});
 // os canais do alarme e do vibrar são criados em MainActivity.java. "Faltam 5 min" é sempre aviso normal
 const CANAL={alarme:'ponto_alarme',vibrar:'ponto_vibra',normal:'ponto'};
 const corpo=(a,modo)=>({title:a.t,body:a.d,channelId:a.antes?'ponto':CANAL[modo]||'ponto_alarme',extra:{dia:a.dia||''},...(a.bater?{actionTypeId:'bater'}:{}),schedule:{at:new Date(a.em),allowWhileIdle:true}});
 return{
  get perm(){return perm},
  async iniciar(bater){
   await LN.createChannel({id:'ponto',name:'Lembretes do ponto',description:'Hora de voltar do intervalo e de ir embora',importance:5,visibility:1,vibration:true});
   await LN.registerActionTypes({types:[{id:'bater',actions:[{id:'bater',title:'Bater agora'}]}]});
   ler(await LN.checkPermissions());
   LN.addListener('localNotificationActionPerformed',e=>{if(e.actionId==='bater')bater((e.notification.extra||{}).dia)});
   App.addListener('backButton',e=>{if(e.canGoBack)history.back();else App.minimizeApp()})},
  async conferir(){ler(await LN.checkPermissions());return perm},
  async pedir(){ler(await LN.requestPermissions());return perm},
  // troca todos os lembretes marcados pelos de agora. O Android guarda: tocam com o app fechado, a tela apagada e depois de reiniciar.
  // Limpa também o que está na tela: cancelar não faz parar o alarme que já toca, e um aviso com o número de outro ainda visível sai mudo
  marcar:(as,modo)=>emFila(async()=>{
   await LN.cancel(lista(IDS));await LN.removeAllDeliveredNotifications();
   if(perm==='granted'&&as.length)await LN.schedule({notifications:as.slice(0,IDS.length).map((a,i)=>({id:IDS[i],...corpo(a,modo)}))});return true}),
  testar:(a,modo)=>emFila(async()=>{await LN.removeAllDeliveredNotifications();await LN.schedule({notifications:[{id:TESTE,...corpo(a,modo)}]});return true}),
  limpar:()=>emFila(()=>LN.removeAllDeliveredNotifications()),
  // devolve o recado, ou '' se a pessoa desistiu
  async enviar(f){
   const {uri}=await FS.writeFile({path:f.name,data:await f.text(),directory:'CACHE',encoding:'utf8'});
   try{await Share.share({title:'Cópia do Ponto',files:[uri],dialogTitle:'Enviar a cópia'});return'Cópia enviada.'}catch(e){if(/cancel/i.test(e.message||''))return'';throw e}}}
})();
