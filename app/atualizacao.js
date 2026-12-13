// Registro do Service Worker e aviso de "Atualização disponível".
//
// Como funciona:
// 1. Quando há uma versão nova publicada, o navegador baixa o sw.js novo e o instala.
// 2. O sw.js novo fica ESPERANDO (não assume sozinho). Assim o app nunca troca de versão
//    no meio do uso.
// 3. Mostramos o aviso. Só quando você toca em "Atualizar" mandamos o novo assumir
//    (mensagem PULAR_ESPERA) e recarregamos a página.
import { mostrarAviso } from './avisos.js';

export async function registrarServiceWorker() {
  if (!('serviceWorker' in navigator)) return;

  // './sw.js' é relativo à página, então funciona também se o app ficar numa subpasta.
  const registro = await navigator.serviceWorker.register('./sw.js');

  // Já existe uma versão nova esperando (por exemplo, baixada na abertura anterior).
  if (registro.waiting && navigator.serviceWorker.controller) {
    avisarAtualizacao(registro.waiting);
  }

  // Uma versão nova começou a ser instalada agora.
  registro.addEventListener('updatefound', () => {
    const novo = registro.installing;
    if (!novo) return;
    novo.addEventListener('statechange', () => {
      // "controller" existir quer dizer que já havia uma versão rodando.
      // Na primeira instalação não há o que atualizar, então não avisamos.
      if (novo.state === 'installed' && navigator.serviceWorker.controller) {
        avisarAtualizacao(novo);
      }
    });
  });

  // O iPhone quase não fecha apps instalados. Então, sempre que o app volta para a
  // frente, perguntamos ao servidor se há versão nova.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') registro.update().catch(() => {});
  });
}

let pediuAtualizacao = false;

function avisarAtualizacao(trabalhadorNovo) {
  mostrarAviso({
    id: 'atualizacao',
    titulo: 'Atualização disponível',
    texto: 'Toque para usar a versão nova.',
    botoes: [
      {
        rotulo: 'Atualizar',
        destaque: true,
        aoClicar: () => {
          pediuAtualizacao = true;
          trabalhadorNovo.postMessage({ tipo: 'PULAR_ESPERA' });
        },
      },
    ],
  });
}

// Quando o Service Worker novo assume, recarregamos — mas só se foi você que pediu.
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (pediuAtualizacao) window.location.reload();
  });
}
