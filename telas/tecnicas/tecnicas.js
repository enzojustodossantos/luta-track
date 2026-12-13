// Aba Técnicas: oculta na barra até a V2, mas a rota (#tecnicas) já existe.
import { el, anexar } from '../../app/dom.js';
import { cabecalho } from '../../app/cabecalho.js';

export function desenhar(tela) {
  anexar(
    tela,
    cabecalho({ titulo: 'Técnicas' }),
    el('div', { classe: 'cartao' }, [el('p', { classe: 'texto-intermediario', texto: 'O mapa de técnicas chega na versão 2.' })]),
  );
}
