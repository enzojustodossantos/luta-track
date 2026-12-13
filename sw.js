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
  evento.waitUntil(instalar());
});

async function instalar() {
  const cache = await caches.open(CACHE);

  // cache: 'reload' busca cada arquivo direto no servidor, sem usar a cópia que o
  // navegador guarda por conta própria (o GitHub Pages manda guardar por 10 minutos).
  // Sem isso, o cache novo podia receber o index.html ANTIGO, que aponta para o código
  // de uma versão que não existe mais no servidor: o app abria com a tela preta.
  await cache.addAll(ARQUIVOS.map((url) => new Request(url, { cache: 'reload' })));

  // Conferência de segurança: a página guardada só pode apontar para arquivos que
  // também estão neste cache. Se não estiver tudo certo (por exemplo, o servidor ainda
  // está no meio de uma publicação), a instalação falha, a versão atual continua
  // funcionando e o navegador tenta de novo mais tarde.
  const guardados = new Set((await cache.keys()).map((pedido) => pedido.url));
  for (const pagina of ['./', './index.html']) {
    const resposta = await cache.match(pagina);
    const html = resposta ? await resposta.text() : '';
    const faltando = arquivosDaPagina(html).filter((url) => !guardados.has(url));
    if (!html || faltando.length > 0) {
      await caches.delete(CACHE);
      throw new Error(`Versão incompleta: ${faltando.join(', ') || pagina}`);
    }
  }
}

/** Endereços completos dos scripts e estilos que a página carrega (pasta assets/). */
function arquivosDaPagina(html) {
  return [...html.matchAll(/(?:src|href)="([^"]*\/assets\/[^"]*)"/g)].map(
    (achado) => new URL(achado[1], self.registration.scope).href,
  );
}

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
