// SERVICE WORKER DO LUTA TRACK (escrito à mão)
// ---------------------------------------------
// Este arquivo é um MODELO. No build (npm run build), o plugin em scripts/plugin-sw.js
// troca as marcações abaixo pela versão e pela lista de arquivos do app, e grava o
// resultado em dist/sw.js.
//
// Estratégia "cache primeiro": todos os arquivos do app (código, estilos, fontes,
// ícones e, na V1b, o conteúdo embutido) ficam num cache com o nome da versão.
// O app abre do cache, sem precisar de internet. Código e conteúdo ficam no MESMO
// cache, para nunca misturar código novo com conteúdo velho.

const VERSAO = '__VERSAO__';
const ARQUIVOS = __ARQUIVOS__;
const PREFIXO = 'luta-track-';
const CACHE = PREFIXO + VERSAO;

// Instalação: baixa e guarda todos os arquivos da versão nova.
// Não chamamos skipWaiting aqui: a versão nova espera você tocar em "Atualizar".
self.addEventListener('install', (evento) => {
  evento.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ARQUIVOS)));
});

// Ativação: apaga os caches de versões antigas deste app.
self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    caches
      .keys()
      .then((nomes) => Promise.all(nomes.filter((n) => n.startsWith(PREFIXO) && n !== CACHE).map((n) => caches.delete(n)))),
  );
});

// O app pede para a versão nova assumir quando você toca em "Atualizar".
self.addEventListener('message', (evento) => {
  if (evento.data?.tipo === 'PULAR_ESPERA') self.skipWaiting();
});

self.addEventListener('fetch', (evento) => {
  const pedido = evento.request;
  if (pedido.method !== 'GET') return;
  // Só cuidamos de arquivos do próprio app.
  if (new URL(pedido.url).origin !== self.location.origin) return;

  // Abrir uma página (por exemplo, pelo ícone) sempre devolve o index.html guardado.
  // O roteador usa #hash, então só existe uma página.
  if (pedido.mode === 'navigate') {
    evento.respondWith(
      caches
        .open(CACHE)
        .then((cache) => cache.match('./index.html', { ignoreVary: true }))
        .then((resposta) => resposta || fetch(pedido)),
    );
    return;
  }

  // Demais arquivos: do cache; se não estiver lá, da rede.
  // ignoreVary: alguns servidores respondem com "Vary: Origin". Como o Vite carrega
  // scripts e estilos com o atributo crossorigin, o pedido leva o cabeçalho Origin e,
  // sem ignoreVary, o cache acharia que é outro arquivo e o app não abriria offline.
  evento.respondWith(
    caches
      .open(CACHE)
      .then((cache) => cache.match(pedido, { ignoreSearch: true, ignoreVary: true }).then((resposta) => resposta || fetch(pedido))),
  );
});
