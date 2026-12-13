// Folha que sobe de baixo (bottom sheet): ações do agendamento, formulários curtos e,
// na Etapa 8, o registro rápido.
//
// Fecha ao tocar fora, no botão Fechar ou com Esc. Enquanto está aberta, a página
// de trás não rola e o foco do teclado fica dentro dela.
import { el } from './dom.js';

let aberta = null;

/**
 * @param {object} opcoes
 * @param {string} opcoes.titulo
 * @param {string} [opcoes.rotulo]      linha pequena acima do título (ex.: "BJJ · AULA 10:00")
 * @param {string} [opcoes.modalidade]  pinta o rótulo com a cor da modalidade
 * @param {Node[]} opcoes.conteudo
 * @param {() => void} [opcoes.aoFechar]
 * @returns {{ fechar: () => void, painel: HTMLElement }}
 */
export function abrirFolha({ titulo, rotulo, modalidade, conteudo, aoFechar }) {
  aberta?.fechar();

  const anterior = document.activeElement;
  const idTitulo = `folha-titulo-${Date.now()}`;
  const painel = el('div', { classe: 'folha', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': idTitulo, tabindex: '-1', dados: modalidade ? { modalidade } : undefined }, [
    el('div', { classe: 'folha-alca', 'aria-hidden': 'true' }),
    el('div', { classe: 'folha-topo' }, [
      el('div', {}, [
        rotulo ? el('p', { classe: 'etiqueta-modalidade folha-rotulo', texto: rotulo }) : null,
        el('h2', { classe: 'folha-titulo', id: idTitulo, texto: titulo }),
      ]),
      el('button', { classe: 'botao folha-fechar', type: 'button', texto: 'Fechar', aoClicar: () => fechar() }),
    ]),
    el('div', { classe: 'folha-corpo' }, conteudo),
  ]);
  // No iPhone o teclado pode cobrir o campo ativo: ao entrar num campo, rolamos a
  // folha para deixá-lo no meio (depois do teclado terminar de subir).
  painel.addEventListener('focusin', (evento) => {
    if (evento.target.matches('input, textarea, select')) {
      setTimeout(() => evento.target.scrollIntoView({ block: 'center', behavior: 'smooth' }), 300);
    }
  });
  const fundo = el('div', { classe: 'folha-fundo' }, [painel]);
  fundo.addEventListener('click', (evento) => {
    if (evento.target === fundo) fechar();
  });

  function teclas(evento) {
    if (evento.key === 'Escape') fechar();
  }

  function fechar() {
    if (aberta?.painel !== painel) return;
    aberta = null;
    document.removeEventListener('keydown', teclas);
    document.body.classList.remove('com-folha');
    fundo.classList.add('saindo');
    // Espera a animação de saída (no máximo 200 ms) antes de tirar da página.
    setTimeout(() => fundo.remove(), 180);
    anterior?.focus?.();
    aoFechar?.();
  }

  document.addEventListener('keydown', teclas);
  document.body.classList.add('com-folha');
  document.body.append(fundo);
  painel.focus();

  aberta = { fechar, painel };
  return aberta;
}

/** Fecha a folha que estiver aberta (por exemplo, ao trocar de aba). */
export function fecharFolha() {
  aberta?.fechar();
}
