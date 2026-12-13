// Aba Progresso. Histórico e carga entram na Etapa 12.
import { el, anexar } from '../../app/dom.js';
import { cabecalho } from '../../app/cabecalho.js';

export function desenhar(tela) {
  anexar(
    tela,
    cabecalho({ titulo: 'Progresso' }),
    el('div', { classe: 'cartao' }, [
      el('p', { classe: 'texto-intermediario', texto: 'O calendário, a carga semanal e o histórico de sessões vão aparecer aqui.' }),
    ]),
  );
}
