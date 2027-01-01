// Instala o APK num Android de verdade (emulador) e confere o alarme: som saindo, tela apagada, app fechado, botões.
import {execFileSync} from 'node:child_process';
import {writeFileSync,mkdirSync} from 'node:fs';
const P='br.lohan.ponto',APK=process.argv[2],OUT=process.argv[3];mkdirSync(OUT,{recursive:true});
const adb=(...a)=>execFileSync('adb',a,{encoding:'utf8',maxBuffer:64e6}),sh=c=>{try{return adb('shell',c)}catch(e){return'ERRO '+(e.stdout||'')+(e.stderr||'')}};
const pid=()=>sh('pidof '+P+' || true').trim(),espera=ms=>new Promise(r=>setTimeout(r,ms)),linhas=[];let ruins=0;
const diz=x=>{linhas.push(x);console.log(x)},t=(n,ok,x='')=>{if(!ok)ruins++;diz((ok?'OK     ':'FALHOU ')+n+(x?'  ['+String(x).trim().slice(0,400)+']':''))};
const foto=n=>writeFileSync(`${OUT}/${n}.png`,execFileSync('adb',['exec-out','screencap','-p'],{maxBuffer:64e6}));
// é o que o sistema de áudio diz que está tocando agora, não o que o app acha
const tocando=()=>sh('dumpsys audio').split('\n').filter(l=>/state:started/.test(l)&&/USAGE_ALARM/.test(l));
const ate=async(f,seg)=>{const i=Date.now();for(;;){const v=await f();if(v)return v;if(Date.now()-i>seg*1000)return null;await espera(500)}};
let ws,n=0;const pend=new Map();
async function conecta(){
 const s=await ate(()=>{const n=pid();return n&&sh('cat /proc/net/unix').match(new RegExp('webview_devtools_remote_'+n+'\\b'))?.[0]},60);
 if(!s)throw new Error('app não abriu');adb('forward','tcp:9333','localabstract:'+s);
 const pg=await ate(async()=>{try{return(await(await fetch('http://127.0.0.1:9333/json')).json()).find(x=>x.type==='page')}catch(e){return null}},30);
 ws=new WebSocket(pg.webSocketDebuggerUrl);await new Promise((a,b)=>{ws.onopen=a;ws.onerror=b});
 ws.onclose=()=>{for(const f of pend.values())f({result:{exceptionDetails:'a página do app fechou'}});pend.clear()};
 ws.onmessage=m=>{const d=JSON.parse(m.data);pend.get(d.id)?.(d);pend.delete(d.id)}}
const js=async e=>{if(ws.readyState!==1)throw new Error('a página do app fechou antes de: '+e.slice(0,80));const id=++n,r=await new Promise(a=>{pend.set(id,a);ws.send(JSON.stringify({id,method:'Runtime.evaluate',params:{expression:e,awaitPromise:true,returnByValue:true}}))});if(r.result?.exceptionDetails)throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0,500));return r.result?.result?.value};
const abre=async()=>{sh(`am start -W -n ${P}/.MainActivity`);await conecta();await espera(2500)};
const dorme=()=>sh('input keyevent 223'),acorda=()=>sh('input keyevent 224');
const modo=m=>{let r=sh('cmd audio set-ringer-mode '+m);if(/Unknown|ERRO/i.test(r))r=sh('cmd media_session volume --stream 2 --set 0');return sh('dumpsys audio').split('\n').filter(l=>/mode \((internal|external)\)/i.test(l)).map(l=>l.trim()).join(' / ')+' '+r.trim()};
async function testar(){await js("document.getElementById('veu').classList.contains('on')||document.getElementById('cfgBtn').click()");await espera(900);await js("document.getElementById('lemTestar').click()");await espera(600);return[Date.now(),await js("document.getElementById('lemMsg').textContent")]}
function acha(txt){sh('uiautomator dump /sdcard/u.xml');const x=sh('cat /sdcard/u.xml'),m=x.match(new RegExp('text="'+txt+'"[^>]*bounds="\\[(\\d+),(\\d+)\\]\\[(\\d+),(\\d+)\\]"','i'));return m&&[(+m[1]+ +m[3])/2|0,(+m[2]+ +m[4])/2|0]}
try{
 diz('Android '+sh('getprop ro.build.version.release').trim()+' (API '+sh('getprop ro.build.version.sdk').trim()+'), WebView '+(sh('dumpsys webviewupdate').match(/Current WebView package[^\n]*/)||[''])[0]);
 adb('install','-r','-g',APK);sh('logcat -G 8M');sh('logcat -c');sh('settings put secure lock_screen_show_notifications 1');
 await abre();foto('1-app-aberto');
 t('app abre e fala com o Android',await ate(async()=>await js("NAT.perm")==='granted',20),await js("NAT.perm"));
 t('sabe o volume e a versão',/^\d+ \d+ .+/.test(await js("NAT.estado().then(e=>e.volume+' '+e.maximo+' '+e.versao)")),await js("NAT.estado().then(e=>e.volume+' de '+e.maximo+', versão '+e.versao)"));

 for(const m of['VIBRATE','SILENT','NAO-PERTURBE']){
  if(m==='NAO-PERTURBE')sh('cmd notification set_dnd priority');
  const md=m==='NAO-PERTURBE'?'não perturbe '+sh('settings get global zen_mode').trim():modo(m);const[em,msg]=await testar();if(m==='VIBRATE')foto('2-ajustes');
  sh('input keyevent 3');dorme();
  const p=await ate(()=>tocando()[0],25);writeFileSync(OUT+'/na-hora-'+m+'.txt',['alarm','notification --noredact','audio','activity services '+P].map(d=>'##### '+d+'\n'+sh('dumpsys '+d)).join('\n'));const s=((Date.now()-em)/1000).toFixed(0);
  t(`modo ${m}, tela apagada: o som do alarme está saindo`,p,p?`${s} s depois. ${p.trim().slice(0,200)}`:md);
  diz('       modo do celular: '+md+' | recado: '+msg);
  if(m==='VIBRATE'){const v=sh('dumpsys vibrator_manager');t('vibrando',/ALARM/.test(v),(v.match(/[^\n]*ALARM[^\n]*/)||['sem registro de vibração (o emulador pode não ter motor)'])[0])}
  acorda();await espera(1500);foto('3-tela-bloqueada-'+m);
  if(m==='SILENT'){const n=pid();sh(`run-as ${P} kill -9 ${n}`);await espera(2500);t('o app morre no meio e o alarme continua',n&&pid()!==n&&tocando().length,`era ${n}, agora ${pid()||'fechado'}`)}
  if(m==='VIBRATE'){t('para sozinho depois de 30 s',await ate(()=>!tocando().length,40));t('e o aviso continua na tela',/br\.lohan\.ponto/.test(sh('dumpsys notification --noredact').split('mArchive')[0]))}
  sh('wm dismiss-keyguard');await espera(800);sh(`am start -W -n ${P}/.MainActivity`);await espera(2500);
  t('abrir o app faz parar',await ate(()=>!tocando().length,10));
  if(m==='NAO-PERTURBE')sh('cmd notification set_dnd off');
  if(ws.readyState!==1){diz('       (o Android tinha fechado o app, ligando de novo)');await conecta();await espera(3000)}
 }

 // bate o ponto e fecha o app na mesma hora: a batida não pode sumir
 const batidas=()=>js("JSON.stringify(Object.values(JSON.parse(localStorage.ponto824_v1||'{}').dias||{}).map(d=>[d.ent,d.sai,d.vol,d.fim].filter(Boolean).length))");
 await js("document.getElementById('veu').classList.contains('on')&&history.back()");await espera(1000);
 const b0=await batidas();await js("document.getElementById('bater').click()");const b1=await batidas();
 sh('input keyevent 187');await espera(1500);foto('4a-recentes');const[lar,alt]=sh('wm size').match(/(\d+)x(\d+)/).slice(1).map(Number);
 sh(`input swipe ${lar/2|0} ${alt/2|0} ${lar/2|0} ${alt/10|0} 150`);await espera(2000);const vivo=pid();
 sh('input keyevent 3');await espera(500);if(ws.readyState===1)ws.close();await abre();const b2=await batidas();
 t('bater e tirar o app dos recentes: a batida fica',b1!==b0&&b2===b1,`antes ${b0}, bateu ${b1}, reabriu ${b2}, app ${vivo?'continuou vivo':'fechado'}`);
 await js("localStorage.setItem('ponto824_ui',JSON.stringify({...JSON.parse(localStorage.ponto824_ui||'{}'),prova:1}))");sh('am force-stop '+P);await abre();
 t('o celular mata o app logo depois de gravar: o dado fica',/prova/.test(await js('localStorage.ponto824_ui')||''));

 // dia de verdade: a volta do intervalo é daqui a 2 minutos, e o app está FECHADO
 modo('VIBRATE');
 const volta=await js(`(()=>{const p=n=>String(n).padStart(2,'0'),h=d=>p(d.getHours())+':'+p(d.getMinutes()),v=new Date(Math.floor(Date.now()/60000)*60000+120000),s=new Date(v-76*60000),e=new Date(s-120*60000),d=v.getFullYear()+'-'+p(v.getMonth()+1)+'-'+p(v.getDate());
  localStorage.setItem('ponto824_v1',JSON.stringify({v:2,jor:504,int:76,ini:0,dias:{[d]:{ent:h(e),sai:h(s),jor:504,int:76,tipo:'trab',src:{}}}}));return JSON.stringify({d,v:h(v),ms:+v,agora:Date.now()})})()`).then(JSON.parse);
 const dif=Date.now()-volta.agora;ws.close();sh('am force-stop '+P);await abre();await espera(1500);foto('4-no-intervalo');
 const marcados=()=>(sh('dumpsys alarm').match(/tag=\*walarm\*:br\.lohan\.ponto\.TOCAR|br\.lohan\.ponto\.TOCAR/g)||[]).length;
 t('alarmes marcados no Android',marcados()>0,marcados()+' registros, volta às '+volta.v);
 adb('install','-r','-g',APK);await espera(3000);t('continuam marcados depois de instalar por cima',marcados()>0,marcados()+' registros');
 sh('input keyevent 3');await espera(1000);sh('am kill '+P);await espera(1500);
 t('app está fechado',!pid(),pid());dorme();
 const p=await ate(()=>tocando()[0],(volta.ms+dif-Date.now())/1000+40),atraso=Math.round((Date.now()-dif-volta.ms)/1000);
 t('app fechado e tela apagada: toca na hora da volta',p&&atraso>=-1&&atraso<15,p?`${atraso} s depois das ${volta.v}`:'não tocou');
 acorda();await espera(1200);foto('5-alarme-da-volta');sh('wm dismiss-keyguard');await espera(1000);sh('cmd statusbar expand-notifications');await espera(1800);foto('6-aviso');
 const b=acha('Bater agora');t('o aviso tem o botão Bater agora',b,b);
 if(b){sh(`input tap ${b[0]} ${b[1]}`);await ate(()=>!tocando().length,10);t('Bater agora faz parar',!tocando().length);
  await conecta();const vol=await ate(()=>js(`JSON.parse(localStorage.ponto824_v1).dias['${volta.d}'].vol`),15);await espera(1500);t('e grava a volta',/^\d\d:\d\d$/.test(vol||''),vol);foto('7-depois-de-bater');
  const antes=await js('localStorage.ponto824_v1');sh('input keyevent 3');await espera(800);sh('am kill '+P);await espera(1000);ws.close();sh(`am start -W -n ${P}/.MainActivity`);await conecta();await espera(3000);
  t('reabrir o app não bate de novo',await js('localStorage.ponto824_v1')===antes)}
 // botão Parar
 await testar();sh('input keyevent 3');await ate(()=>tocando()[0],25);sh('cmd statusbar expand-notifications');await espera(1800);const q=acha('Parar');if(q)sh(`input tap ${q[0]} ${q[1]}`);await espera(1500);
 t('botão Parar faz parar',q&&!tocando().length,q);
 const erros=sh('logcat -d').split('\n').filter(l=>/FATAL EXCEPTION|ForegroundServiceStartNotAllowed|E Ponto|Ponto +: /.test(l)||/Capacitor\/Console.*(rror)/.test(l));t('sem erro no registro do Android',!erros.length,erros.slice(0,4).join(' || '));
}catch(e){ruins++;diz('PAROU: '+e.stack);try{foto('erro')}catch(x){}}
writeFileSync(OUT+'/eventos.txt',sh('logcat -b events -d').split('\n').filter(l=>/lohan/.test(l)&&/am_|notification_/.test(l)).join('\n'));
writeFileSync(OUT+'/logcat.txt',sh('logcat -b all -d -t 12000'));
for(const d of['audio','notification --noredact','alarm','vibrator_manager'])writeFileSync(OUT+'/'+d.split(' ')[0]+'.txt',sh('dumpsys '+d));
diz(ruins?`\n${ruins} falharam`:'\nTudo passou');writeFileSync(OUT+'/resultado.txt',linhas.join('\n')+'\n');process.exit(0);
