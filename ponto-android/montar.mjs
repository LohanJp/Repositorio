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
trocaTrecho('const estadoAviso=','\n',"const estadoAviso=()=>NAT.perm==='granted'&&ui.calado?'calado':NAT.perm;");
trocaTrecho('let webT=[];','// devolve se o celular aceitou',`function agendarWeb(){
 const as=[];
 if(estadoAviso()==='granted')for(const d of[addD(hoje(),-1),hoje()]){const r=db.dias[d];if(!r)continue;
  for(const a of listaAvisos(r,calc(r,d))){const em=dt(d).getTime()+a.min*60000;if(em>Date.now()+1000)as.push({...a,em,dia:d})}}
 NAT.marcar(as)}
`);
trocaTrecho('async function avisar(','async function fecharAvisos','const avisar=a=>NAT.mostrar(a);\n');
trocaTrecho('async function fecharAvisos','\n','const fecharAvisos=()=>NAT.limpar();');
troca('await Notification.requestPermission()','await NAT.pedir()');

// cópia dos dados: pela janela de compartilhar do Android
trocaTrecho('const podeEnviar=','\n','const podeEnviar=()=>true;');
trocaTrecho('function baixar(','\n','');
trocaTrecho('async function entregar(','function copiaFeita(',"const entregar=f=>NAT.enviar(f).catch(()=>{msg('bkMsg','Não consegui enviar a cópia.',false);return''});\n");
troca("$('bkBaixar').hidden=QUADRO;","$('bkBaixar').hidden=true;");
trocaTrecho("$('bkBaixar').addEventListener",'\n','');

// textos: aqui o lembrete toca com o app fechado
troca("'Aviso às '+hm(a.min)+', só com o app aberto':'Lembretes ligados, só com o app aberto'","'Aviso às '+hm(a.min):'Lembretes ligados'");
troca(' Só funciona com o app aberto: se você fechar o app, ou a tela ficar muito tempo apagada, o aviso pode não chegar.',' Toca mesmo com o app fechado ou a tela apagada.');
troca('de ir embora, mas só com o app aberto.','de ir embora, mesmo com o app fechado.');
troca('Funciona com o app aberto. O celular vai pedir permissão','Toca mesmo com o app fechado. O celular vai pedir permissão');
troca('em Ponto (ou Chrome)','em Ponto 8h24');

// liga a parte nativa: depois dela pronta, e ao voltar para o app (a permissão pode ter mudado nas Configurações)
troca("if(acao)executar(acao,doDia);\n}",`if(acao)executar(acao,doDia);
const refaz=()=>{agendarWeb();renderVisor();renderAjustes()};
NAT.iniciar(d=>executar('bater',d)).then(refaz,e=>console.error(e));
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')NAT.conferir().then(refaz,()=>{})});
}`);
troca('\n<script>\n{\nconst VERSAO=','\n<script src="nativo.js"></script>\n<script>\n{\nconst VERSAO=');
for(const x of['serviceWorker.','new Notification','navigator.share','só com o app aberto','com o app aberto'])if(s.includes(x)&&x!=='serviceWorker.')
 if(s.split('\n').some(l=>l.includes(x)&&!l.trim().startsWith('//')))throw new Error('Sobrou do site: '+x);

rmSync(para,{recursive:true,force:true});mkdirSync(para);
writeFileSync(new URL('index.html',para),s);
cpSync(new URL('nativo.js',import.meta.url),new URL('nativo.js',para));
cpSync(new URL('fonts/',de),new URL('fonts/',para),{recursive:true});
console.log('www/ montado:',s.split('\n').length,'linhas, versão',s.match(/const VERSAO='([^']+)'/)[1]);
