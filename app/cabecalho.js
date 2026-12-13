// Cabeçalho das telas: título grande e, se precisar, um botão à direita
// (engrenagem no Hoje) ou "voltar" à esquerda (Configurações).
import { el } from './dom.js';
import { icone } from './icones.js';

/**
 * @param {object} opcoes
 * @param {string} opcoes.titulo
 * @param {string} [opcoes.subtitulo]   linha pequena acima do título (ex.: a data)
 * @param {{rotulo: string, icone: string, href: string}} [opcoes.acao] botão redondo à direita
 * @param {{rotulo: string, href: string}} [opcoes.voltar]  link de voltar acima do título
 */
export function cabecalho({ titulo, subtitulo, acao, voltar }) {
  return el('header', { classe: 'cabecalho' }, [
    voltar ? el('a', { classe: 'link-voltar', href: voltar.href }, [icone('voltar', 20), el('span', { texto: voltar.rotulo })]) : null,
    el('div', { classe: 'cabecalho-linha' }, [
      el('div', {}, [
        subtitulo ? el('p', { classe: 'cabecalho-subtitulo', texto: subtitulo }) : null,
        el('h1', { classe: 'titulo-tela', texto: titulo }),
      ]),
      acao ? el('a', { classe: 'botao-redondo', href: acao.href, 'aria-label': acao.rotulo }, [icone(acao.icone)]) : null,
    ]),
  ]);
}
