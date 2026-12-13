// Número com botões − e + (duração em minutos), como no registro rápido do protótipo.
import { el } from './dom.js';

/**
 * @param {object} opcoes
 * @param {number} opcoes.valor   valor inicial
 * @param {number} opcoes.min
 * @param {number} opcoes.max
 * @param {number} [opcoes.passo=5]
 * @param {string} [opcoes.unidade='min']
 * @param {string} [opcoes.rotulo]  nome para leitores de tela, ex.: "Duração"
 * @param {(valor: number) => void} [opcoes.aoMudar]
 * @returns {{ elemento: HTMLElement, valor: () => number, definir: (n: number) => void }}
 */
export function contador({ valor, min, max, passo = 5, unidade = 'min', rotulo = 'Valor', aoMudar }) {
  let atual = valor;
  const numero = el('span', { classe: 'contador-numero numero', 'aria-live': 'polite' });
  const menos = el('button', { classe: 'botao contador-botao', type: 'button', texto: '−', 'aria-label': `Diminuir ${rotulo.toLowerCase()}` });
  const mais = el('button', { classe: 'botao contador-botao', type: 'button', texto: '+', 'aria-label': `Aumentar ${rotulo.toLowerCase()}` });

  function definir(novo) {
    atual = Math.min(max, Math.max(min, novo));
    numero.textContent = String(atual);
    menos.disabled = atual <= min;
    mais.disabled = atual >= max;
  }

  menos.addEventListener('click', () => {
    definir(atual - passo);
    aoMudar?.(atual);
  });
  mais.addEventListener('click', () => {
    definir(atual + passo);
    aoMudar?.(atual);
  });
  definir(atual);

  const elemento = el('div', { classe: 'contador', role: 'group', 'aria-label': rotulo }, [
    menos,
    el('div', { classe: 'contador-valor' }, [numero, el('span', { classe: 'contador-unidade', texto: unidade })]),
    mais,
  ]);
  return { elemento, valor: () => atual, definir };
}
