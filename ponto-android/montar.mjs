// Copia o app de ../ponto/ para www/ e troca só o que no APK é diferente.
// Se ../ponto/index.html mudar num destes trechos, a montagem para aqui com erro, em vez de gerar um APK quebrado.
import {readFileSync,writeFileSync,rmSync,mkdirSync,cpSync} from 'node:fs';
const de=new URL('../ponto/',import.meta.url),para=new URL('www/',import.meta.url);
let s=readFileSync(new URL('index.html',de),'utf8');
function troca(a,b){const n=s.split(a).length-1;if(n!==1)throw new Error(`Esperava 1 vez, achei ${n}: ${a.slice(0,80)}`);s=s.replace(a,()=>b)}
function trocaTrecho(ini,fim,b){const i=s.indexOf(ini),f=s.indexOf(fim,i);if(i<0||f<0||s.indexOf(ini,i+1)>=0)throw new Error('Trecho não encontrado: '+ini.slice(0,80));s=s.slice(0,i)+b+s.slice(f)}

// sem navegador em volta: nada de service worker, manifest ou ícone de site
trocaTrecho('const SW=','\n','const SW=null;');
s=s.replace(/<link rel="(manifest|icon|apple-touch-icon)"[^>]*>\n?/g,'').replace(/<meta name="claude:search"[^>]*>\n?/,'');

// lembretes: quem avisa é o Android, na hora marcada
trocaTrecho('const estadoAviso=','\n',`const estadoAviso=()=>NAT.perm==='granted'&&ui.calado?'calado':NAT.perm;
// como avisa na hora certa: alarme (o normal do app), vibrar ou normal
const SOM={alarme:['Tocar alto','toca como despertador por 30 segundos, mesmo no silencioso ou no vibrar'],vibrar:['Só vibrar','vibra forte, sem som'],normal:['Aviso comum','mostra um aviso comum, com som curto']};
const som=()=>SOM[ui.som]?ui.som:'alarme';`);
trocaTrecho('let webT=[];','// devolve se o celular aceitou',`function agendarWeb(){
 const as=[];
 if(estadoAviso()==='granted')for(const d of[addD(hoje(),-1),hoje()]){const r=db.dias[d];if(!r)continue;
  for(const a of listaAvisos(r,calc(r,d))){const em=dt(d).getTime()+a.min*60000;if(em>Date.now()+1000)as.push({...a,em,dia:d})}}
 NAT.marcar(as,som())}
`);
trocaTrecho('async function avisar(','async function fecharAvisos','');
trocaTrecho('async function fecharAvisos','\n','const fecharAvisos=()=>NAT.limpar();');
troca('await Notification.requestPermission()','await NAT.pedir()');

// cópia dos dados: pela janela de compartilhar do Android
trocaTrecho('const podeEnviar=','\n','const podeEnviar=()=>true;');
trocaTrecho('function baixar(','\n','');
trocaTrecho('async function entregar(','function copiaFeita(',"const entregar=f=>NAT.enviar(f).catch(()=>{msg('bkMsg','Não consegui enviar a cópia.',false);return''});\n");
troca("$('bkBaixar').hidden=QUADRO;","$('bkBaixar').hidden=true;");
trocaTrecho("$('bkBaixar').addEventListener",'\n','');

// textos: aqui o lembrete toca com o app fechado
troca("'Aviso às '+hm(a.min)+', só com o app aberto':'Lembretes ligados, só com o app aberto'","(som()==='alarme'?'Alarme':'Aviso')+' às '+hm(a.min):'Lembretes ligados'");
trocaTrecho("'Ligados. O celular avisa na hora","\n","'Ligados. Na hora de voltar do intervalo e de ir embora, o celular '+SOM[som()][1]+'. Funciona com o app fechado e a tela apagada.'");
troca('de ir embora, mas só com o app aberto.','de ir embora, mesmo com o app fechado.');
troca('Funciona com o app aberto. O celular vai pedir permissão','Toca como alarme, mesmo com o app fechado. Dá para mudar em Ajustes. O celular vai pedir permissão');
troca('em Ponto (ou Chrome)','em Ponto 8h24');

// a versão, no fim de Ajustes: ajuda a saber qual APK está no celular
troca('  </details>\n </div>\n</div>\n\n<div class="veu" id="veuHora">','  </details>\n  <p class="note" id="versao"></p>\n </div>\n</div>\n\n<div class="veu" id="veuHora">');
// Ajustes: escolher como avisa, e um teste que dá tempo de bloquear a tela
troca('   <button class="bts" id="lemTestar">Testar lembrete</button>\n','   <fieldset id="lemSom"><legend>Na hora certa, o celular deve</legend><div class="ops"></div></fieldset>\n   <button class="bts" id="lemTestar">Testar: toca em 10 segundos</button>\n');
troca("$('lemTestar').hidden=$('lemDesligar').hidden=st!=='granted';","$('lemSom').hidden=$('lemTestar').hidden=$('lemDesligar').hidden=st!=='granted';document.querySelector('[name=som][value='+som()+']').checked=true;");
trocaTrecho("$('lemTestar').addEventListener",'\n',`$('lemSom').querySelector('.ops').innerHTML=Object.entries(SOM).map(([v,[l]])=>\`<label class="op"><input type="radio" name="som" value="\${v}">\${l}</label>\`).join('');
$('lemSom').addEventListener('change',e=>{pref(u=>{u.som=e.target.value});msg('lemMsg','');agendarWeb();renderVisor();renderAjustes()});
$('lemTestar').addEventListener('click',async()=>{
 const ok=await NAT.testar({t:'Teste do Ponto',d:'É assim que o lembrete vai chegar. Toque aqui para parar.',em:Date.now()+10000},som()),{volume:v,maximo:m}=await NAT.estado();
 msg('lemMsg',!ok?'Este celular não deixou marcar o lembrete.':som()==='alarme'&&v<m*.6?'O volume do alarme está baixo ('+v+' de '+m+'). Aumente agora nos botões do lado do celular. Vai tocar em 10 segundos.':'Bloqueie a tela agora e espere 10 segundos. Para parar, toque no aviso.',ok)});
NAT.estado().then(e=>{$('versao').textContent='Ponto 8h24, versão '+e.versao},()=>{});`);

// liga a parte nativa: depois dela pronta, e ao voltar para o app (a permissão pode ter mudado nas Configurações)
troca("if(acao)executar(acao,doDia);\n}",`if(acao)executar(acao,doDia);
const refaz=()=>{agendarWeb();renderVisor();renderAjustes()};
NAT.iniciar(d=>executar('bater',d)).then(refaz,e=>console.error(e));
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')NAT.conferir().then(refaz,()=>{})});
}`);
// antes de qualquer leitura dos dados
troca('<script>\n// aparência escolhida em Ajustes','<script src="guarda.js"></script>\n<script>\n// aparência escolhida em Ajustes');
if(s.includes('removeItem'))throw new Error('guarda.js não sabe apagar: ensinar antes de usar removeItem');
troca('\n<script>\n{\nconst VERSAO=','\n<script src="nativo.js"></script>\n<script>\n{\nconst VERSAO=');
for(const x of['serviceWorker.','new Notification','navigator.share','só com o app aberto','com o app aberto'])if(s.includes(x)&&x!=='serviceWorker.')
 if(s.split('\n').some(l=>l.includes(x)&&!l.trim().startsWith('//')))throw new Error('Sobrou do site: '+x);

rmSync(para,{recursive:true,force:true});mkdirSync(para);
writeFileSync(new URL('index.html',para),s);
for(const f of['nativo.js','guarda.js'])cpSync(new URL(f,import.meta.url),new URL(f,para));
cpSync(new URL('fonts/',de),new URL('fonts/',para),{recursive:true});
console.log('www/ montado:',s.split('\n').length,'linhas, versão',s.match(/const VERSAO='([^']+)'/)[1]);
