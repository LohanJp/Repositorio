// Ponto 8h24 — service worker
const VERSAO = "2027-01-01.1";        // igual à do index.html: mude as DUAS a cada publicação (é o que dispara "Versão nova")
const PREFIXO = "ponto-8h24-";        // só mexe em caches com este prefixo: a origem é dividida com outros apps
const CACHE = PREFIXO + VERSAO;
const ESPERA = 3000;                  // sinal fraco: depois disso abre a cópia salva
const ARQUIVOS = [
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-512.png",
  "./apple-touch-icon.png",
  "./badge-96.png",
  "./fonts/barlow-condensed-latin-700-normal.woff2",
  "./fonts/barlow-condensed-latin-800-normal.woff2",
  "./fonts/barlow-latin-500-normal.woff2",
  "./fonts/barlow-latin-600-normal.woff2",
  "./fonts/barlow-latin-700-normal.woff2",
  "./fonts/barlow-latin-800-normal.woff2"
];

// sem o index.html a instalação falha e a versão anterior continua valendo, com a cópia dela; um ícone ou fonte que falhar não atrapalha
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then(async (c) => {
    const guarda = (u) => c.add(new Request(u, { cache: "reload" }));
    await guarda("./index.html");
    await Promise.allSettled(ARQUIVOS.map(guarda));
  }));
  self.skipWaiting();
});

// tira só os caches velhos DESTE app e conta a versão para as janelas abertas (elas mostram "Versão nova" se forem mais velhas)
self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    const nomes = await caches.keys();
    await Promise.all(nomes.filter((n) => n.startsWith(PREFIXO) && n !== CACHE).map((n) => caches.delete(n)));
    await self.clients.claim();
    for (const j of await self.clients.matchAll({ type: "window" })) j.postMessage({ versao: VERSAO });
  })());
});

self.addEventListener("fetch", (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;
  e.respondWith(req.mode === "navigate" && /\/(index\.html)?$/.test(url.pathname) ? pagina(e) : arquivo(e));
});

// fontes, ícones, manifest e qualquer outro arquivo: cache deste app primeiro; se faltar, rede
async function arquivo(e) {
  const c = await caches.open(CACHE);
  const salvo = await c.match(e.request, { ignoreSearch: true });
  if (salvo) return salvo;
  const res = await fetch(e.request);
  if (res.ok) e.waitUntil(c.put(e.request, res.clone()));
  return res;
}

// página: rede (sem o cache HTTP do GitHub Pages) com limite de tempo; sem sinal, a cópia salva
async function pagina(e) {
  const c = await caches.open(CACHE);
  const salvo = await c.match("./index.html");
  const rede = fetch(e.request, { cache: "no-cache" }).then(async (res) => {
    if (res.ok) try { await c.put("./index.html", res.clone()); } catch {}   // celular sem espaço: mostra a página mesmo assim
    return res.ok || !salvo ? res : salvo;
  });
  e.waitUntil(rede.catch(() => {}));   // termina de salvar mesmo se a cópia já foi mostrada
  if (!salvo) return rede;
  return Promise.race([rede, new Promise((ok) => setTimeout(() => ok(salvo), ESPERA))]).catch(() => salvo);
}

// notificação: abre ou foca SÓ a janela do Ponto (matchAll também devolve janelas dos outros apps da mesma origem)
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(abrirApp(e.action, e.notification.data?.dia));
});
async function abrirApp(acao, dia) {
  const escopo = self.registration.scope;
  const janelas = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  const minha = janelas.find((j) => j.url.startsWith(escopo));
  if (!minha) return self.clients.openWindow(escopo + "index.html" + (acao ? "?acao=" + acao + "&dia=" + dia : ""));
  if (acao) minha.postMessage({ acao, dia });
  return minha.focus();
}
