// Aba Treinar. O Modo Treinador é da V1b; na V1a esta aba só registra um treino
// avulso (por exemplo, um treino que você fez sem estar na agenda).
import { el, anexar } from '../../app/dom.js';
import { cabecalho } from '../../app/cabecalho.js';
import { abrirAvulsa } from '../../app/registro-rapido.js';

export function desenhar(tela) {
  const confirmacao = el('p', { classe: 'mensagem', role: 'status', 'aria-live': 'polite' });
  anexar(
    tela,
    cabecalho({ titulo: 'Treinar' }),
    el('div', { classe: 'cartao' }, [
      el('p', { texto: 'O Modo Treinador chega na próxima versão.' }),
      el('p', { classe: 'texto-secundario', texto: 'Ele vai montar o treino, contar os rounds e falar os combos.' }),
    ]),
    el('button', {
      classe: 'botao botao-largo',
      type: 'button',
      texto: 'Registrar treino',
      aoClicar: () =>
        abrirAvulsa({
          aoSalvar: () => {
            confirmacao.dataset.tipo = 'ok';
            confirmacao.textContent = 'Treino registrado. Ele aparece no Hoje e no histórico.';
          },
        }),
    }),
    confirmacao,
  );
}
