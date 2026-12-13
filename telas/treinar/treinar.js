// Aba Treinar. Tudo desta aba (Modo Treinador) é da V1b.
// Na Etapa 8 entra aqui o botão "Registrar treino" (sessão avulsa).
import { el, anexar } from '../../app/dom.js';
import { cabecalho } from '../../app/cabecalho.js';

export function desenhar(tela) {
  anexar(
    tela,
    cabecalho({ titulo: 'Treinar' }),
    el('div', { classe: 'cartao' }, [
      el('p', { texto: 'O Modo Treinador chega na próxima versão.' }),
      el('p', { classe: 'texto-secundario', texto: 'Ele vai montar o treino, contar os rounds e falar os combos.' }),
    ]),
  );
}
