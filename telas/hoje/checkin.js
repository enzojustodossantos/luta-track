// Cartão "Como você está?" (check-in do dia): energia e dor em dois toques.
// Cada toque já salva; não tem botão Salvar.
import { el } from '../../app/dom.js';
import { grupoOpcoes } from '../../app/opcoes.js';
import { checkins } from '../../dados/checkins.js';
import { NIVEIS_DOR, TAMANHO_MAXIMO_LOCAL_DOR, atualizarCheckin } from '../../dominio/checkin.js';

export async function cartaoCheckin(hoje) {
  let atual = await checkins.obter(hoje);
  const estado = el('span', { classe: 'texto-secundario texto-pequeno', role: 'status', texto: atual ? 'Salvo' : 'Check-in de hoje' });

  async function salvar(mudanca) {
    try {
      atual = atualizarCheckin(atual, hoje, mudanca);
      await checkins.salvar(atual);
      estado.textContent = 'Salvo';
    } catch (erro) {
      estado.textContent = erro.message;
    }
  }

  const localDor = el('input', {
    classe: 'campo-entrada',
    type: 'text',
    maxlength: TAMANHO_MAXIMO_LOCAL_DOR,
    placeholder: 'Onde dói? (opcional)',
    'aria-label': 'Local da dor',
  });
  localDor.value = atual?.localDor ?? '';
  localDor.addEventListener('change', () => salvar({ localDor: localDor.value }));
  const campoLocal = el('div', { classe: 'campo-local-dor' }, [localDor]);
  const mostrarLocal = (dor) => (campoLocal.hidden = !dor || dor === 'nenhuma');
  mostrarLocal(atual?.dor);

  const energia = grupoOpcoes({
    itens: [1, 2, 3, 4, 5].map((n) => ({ valor: n, rotulo: String(n), rotuloAcessivel: `Energia ${n}` })),
    valor: atual?.energia ?? undefined,
    colunas: 5,
    aoMudar: (valor) => salvar({ energia: valor }),
  });
  const dor = grupoOpcoes({
    itens: NIVEIS_DOR.map((n) => ({ valor: n.id, rotulo: n.nome, rotuloAcessivel: `Dor ${n.nome.toLowerCase()}` })),
    valor: atual?.dor ?? undefined,
    colunas: 4,
    aoMudar: (valor) => {
      mostrarLocal(valor);
      salvar({ dor: valor, localDor: localDor.value });
    },
  });
  dor.elemento.classList.add('grade-dor');

  return el('div', { classe: 'cartao cartao-checkin' }, [
    el('div', { classe: 'linha-espacada' }, [el('h3', { classe: 'titulo-cartao', texto: 'Como você está?' }), estado]),
    el('p', { classe: 'rotulo-campo', texto: 'Energia' }),
    energia.elemento,
    el('p', { classe: 'rotulo-campo rotulo-dor', texto: 'Dor' }),
    dor.elemento,
    campoLocal,
  ]);
}
