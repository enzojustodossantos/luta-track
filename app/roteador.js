// Roteador: olha o hash do endereço e desenha a tela certa.
import { lerRota, ROTAS } from './rotas.js';
import { marcarAbaAtiva } from './barra-abas.js';
import { fecharFolha } from './folha.js';
import * as hoje from '../telas/hoje/hoje.js';
import * as treinar from '../telas/treinar/treinar.js';
import * as diario from '../telas/diario/diario.js';
import * as tecnicas from '../telas/tecnicas/tecnicas.js';
import * as progresso from '../telas/progresso/progresso.js';
import * as config from '../telas/config/config.js';

// Cada tela é um módulo com a função desenhar(elemento, { partes }).
// desenhar pode devolver uma função de limpeza, chamada quando você sai da tela
// (útil depois para parar timers ou ouvintes).
const TELAS = { hoje, treinar, diario, tecnicas, progresso, config };

let limparTelaAnterior = null;

/**
 * Liga o roteador.
 * @param {HTMLElement} conteudo  onde as telas são desenhadas
 * @param {HTMLElement} barra     barra de abas, para marcar a aba ativa
 */
export function iniciarRoteador(conteudo, barra) {
  async function mostrar() {
    const { nome, partes } = lerRota(location.hash);
    fecharFolha();
    if (typeof limparTelaAnterior === 'function') limparTelaAnterior();
    limparTelaAnterior = null;

    marcarAbaAtiva(barra, nome);
    document.title = nome === 'hoje' ? 'LUTA TRACK' : `${ROTAS[nome].titulo} · LUTA TRACK`;

    const tela = document.createElement('section');
    tela.className = 'tela';
    conteudo.replaceChildren(tela);
    window.scrollTo(0, 0); // cada tela abre no topo

    try {
      limparTelaAnterior = await TELAS[nome].desenhar(tela, { partes });
    } catch (erro) {
      console.error(erro);
      tela.textContent = 'Algo deu errado ao abrir esta tela.';
    }
  }

  window.addEventListener('hashchange', mostrar);
  mostrar();
}

