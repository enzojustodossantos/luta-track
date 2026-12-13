// Aba Diário. As anotações simples entram na Etapa 10.
import { el } from '../../app/dom.js';
import { cabecalho } from '../../app/cabecalho.js';

export function desenhar(tela) {
  tela.append(
    cabecalho({ titulo: 'Diário' }),
    el('div', { classe: 'cartao' }, [el('p', { classe: 'texto-intermediario', texto: 'Suas anotações de treino vão aparecer aqui.' })]),
  );
}
