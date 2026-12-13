// Ponto de entrada do app: carrega o tema, liga os avisos e o Service Worker.
import './tema.css';
import { el } from './dom.js';
import { avisarSeNaoInstalado } from './modo-instalado.js';
import { registrarServiceWorker } from './atualizacao.js';

function iniciar() {
  // Tela provisória da Etapa 1. Na Etapa 2 o roteador e as abas tomam este lugar.
  const conteudo = document.getElementById('conteudo');
  conteudo.replaceChildren(
    el('section', { classe: 'tela' }, [
      el('h1', { classe: 'titulo-tela', texto: 'LUTA TRACK' }),
      el('div', { classe: 'cartao' }, [
        el('p', { texto: 'Base do app pronta. As abas chegam na próxima etapa.' }),
        el('p', { classe: 'texto-secundario', texto: `Versão ${__VERSAO_APP__}` }),
      ]),
    ]),
  );

  avisarSeNaoInstalado();

  // Em desenvolvimento (npm run dev) o Service Worker fica desligado, porque ele
  // guardaria arquivos em cache e esconderia as mudanças que você acabou de fazer.
  if (import.meta.env.PROD) {
    registrarServiceWorker().catch((erro) => console.error('Falha ao registrar o Service Worker', erro));
  }
}

iniciar();
