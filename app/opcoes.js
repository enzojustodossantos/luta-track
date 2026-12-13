// Grupo de botões de opção (modalidade, dias da semana, intensidade, energia...).
// O botão escolhido fica com o estilo de "selecionado" (aria-pressed="true").
import { el } from './dom.js';

/**
 * @param {object} opcoes
 * @param {Array<{valor: any, rotulo: string, rotuloAcessivel?: string}>} opcoes.itens
 * @param {any|any[]} [opcoes.valor]   valor inicial (lista, se multiplo)
 * @param {boolean} [opcoes.multiplo]  permite escolher vários
 * @param {number} [opcoes.colunas]    colunas da grade (padrão: uma por item)
 * @param {(valor: any) => void} [opcoes.aoMudar]
 * @returns {{ elemento: HTMLElement, valor: () => any }}
 */
export function grupoOpcoes({ itens, valor, multiplo = false, colunas = itens.length, aoMudar }) {
  let escolhidos = new Set(multiplo ? valor ?? [] : valor === undefined || valor === null ? [] : [valor]);

  const grade = el('div', { classe: 'grade-opcoes', role: 'group' });
  grade.style.gridTemplateColumns = `repeat(${colunas}, 1fr)`;

  const botoes = itens.map((item) => {
    const botao = el('button', {
      classe: 'botao',
      type: 'button',
      texto: item.rotulo,
      'aria-label': item.rotuloAcessivel,
      'aria-pressed': String(escolhidos.has(item.valor)),
      aoClicar: () => {
        if (multiplo) {
          if (escolhidos.has(item.valor)) escolhidos.delete(item.valor);
          else escolhidos.add(item.valor);
        } else {
          escolhidos = new Set([item.valor]);
        }
        atualizar();
        aoMudar?.(lerValor());
      },
    });
    botao.dataset.valor = String(item.valor);
    return { item, botao };
  });

  function atualizar() {
    for (const { item, botao } of botoes) botao.setAttribute('aria-pressed', String(escolhidos.has(item.valor)));
  }

  // Na escolha múltipla, devolve na ordem dos botões (e não na ordem dos toques).
  const lerValor = () => (multiplo ? itens.map((i) => i.valor).filter((v) => escolhidos.has(v)) : [...escolhidos][0]);

  grade.append(...botoes.map((b) => b.botao));
  return { elemento: grade, valor: lerValor };
}
