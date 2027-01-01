// Parte do Ponto que só existe no APK: lembretes do próprio Android, enviar a cópia e o botão Voltar.
// O app em si é o mesmo de ../ponto/. montar.mjs junta os dois.
const NAT=(()=>{
 const {LocalNotifications:LN,Filesystem:FS,Share,App}=Capacitor.Plugins;
 const IDS=[1,2,3,4,5,6],TESTE=99,lista=ids=>({notifications:ids.map(id=>({id}))});
 let perm='default',fila=Promise.resolve();
 const ler=p=>{perm=p.display==='granted'||p.display==='denied'?p.display:'default'};
 // um pedido de cada vez: dois ao mesmo tempo poderiam deixar um lembrete velho marcado
 const emFila=f=>fila=fila.then(f).catch(e=>{console.error('lembretes',e);return false});
 const corpo=a=>({title:a.t,body:a.d,channelId:'ponto',extra:{dia:a.dia||''},...(a.bater?{actionTypeId:'bater'}:{})});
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
  // troca todos os lembretes marcados pelos de agora. O Android guarda: tocam com o app fechado, a tela apagada e depois de reiniciar
  marcar:as=>emFila(async()=>{
   await LN.cancel(lista(IDS));
   if(perm==='granted'&&as.length)await LN.schedule({notifications:as.slice(0,IDS.length).map((a,i)=>({id:IDS[i],...corpo(a),schedule:{at:new Date(a.em),allowWhileIdle:true}}))});return true}),
  mostrar:a=>emFila(async()=>{await LN.schedule({notifications:[{id:TESTE,...corpo(a),isExactNotification:false}]});return true}),
  limpar:()=>emFila(()=>LN.removeAllDeliveredNotifications()),
  // devolve o recado, ou '' se a pessoa desistiu
  async enviar(f){
   const {uri}=await FS.writeFile({path:f.name,data:await f.text(),directory:'CACHE',encoding:'utf8'});
   try{await Share.share({title:'Cópia do Ponto',files:[uri],dialogTitle:'Enviar a cópia'});return'Cópia enviada.'}catch(e){if(/cancel/i.test(e.message||''))return'';throw e}}}
})();
