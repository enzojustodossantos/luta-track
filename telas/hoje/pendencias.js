// Cartões do topo do Hoje, em amarelo (pendência):
// - "Sem registro": aula dos últimos 7 dias ainda pendente, com "Não fiz" e "Fiz";
// - treino salvo sem intensidade (fica fora da carga até você informar);
// - aviso de backup.
// O app nunca marca "não realizado" sozinho: só você, tocando em "Não fiz".
import { el } from '../../app/dom.js';
import { icone } from '../../app/icones.js';
import { abrirConcluir, abrirEdicaoSessao } from '../../app/registro-rapido.js';
import { naoRealizado } from '../../dados/agenda.js';
import { nomeModalidade } from '../../dominio/catalogo.js';
import { formatarDataCurta, nomeDiaSemana, diaSemana } from '../../dominio/datas.js';
import { tituloDoAgendamento, abrirAcoes } from './agenda.js';

/** "QUINTA, 10/12" */
const diaPorExtenso = (data) => `${nomeDiaSemana(diaSemana(data))}, ${formatarDataCurta(data).split(', ')[1]}`;

function topo(texto) {
  return el('p', { classe: 'pendencia-topo' }, [icone('relogio', 16), el('span', { texto })]);
}

export function cartaoPendencia(ag, { rotinasPorId, aoMudar }) {
  const titulo = tituloDoAgendamento(ag, rotinasPorId);
  const erro = el('p', { classe: 'erros-formulario', role: 'alert' });
  return el('div', { classe: 'cartao cartao-pendencia' }, [
    topo(`Sem registro · ${diaPorExtenso(ag.data)}`),
    // Tocar no nome abre as outras ações (cancelar, reagendar...).
    el('button', { classe: 'pendencia-titulo', type: 'button', 'aria-label': `${nomeModalidade(ag.modalidade)} ${titulo} ${ag.hora}. Outras ações`, aoClicar: () => abrirAcoes(ag, { titulo, aoMudar }) }, [
      el('span', { classe: 'linha-principal', texto: `${nomeModalidade(ag.modalidade)} · ${titulo} ${ag.hora}` }),
      el('span', { classe: 'linha-detalhe', texto: 'Fez esse treino?' }),
    ]),
    el('div', { classe: 'linha-botoes' }, [
      el('button', {
        classe: 'botao botao-pendencia-secundario',
        type: 'button',
        texto: 'Não fiz',
        aoClicar: async () => {
          try {
            await naoRealizado(ag.id);
            aoMudar();
          } catch (e) {
            erro.textContent = e.message;
          }
        },
      }),
      el('button', { classe: 'botao botao-pendencia', type: 'button', texto: 'Fiz', aoClicar: () => abrirConcluir(ag, { titulo, aoSalvar: aoMudar }) }),
    ]),
    erro,
  ]);
}

export function cartaoSemIntensidade(sessao, { aoMudar }) {
  return el('div', { classe: 'cartao cartao-pendencia' }, [
    topo(`Falta a intensidade · ${diaPorExtenso(sessao.data)}`),
    el('p', { classe: 'linha-principal', texto: `${nomeModalidade(sessao.modalidade)} · ${sessao.horaInicio} · ${sessao.duracaoMin} min` }),
    el('p', { classe: 'linha-detalhe', texto: 'Este treino fica fora da carga até você informar a intensidade.' }),
    el('div', { classe: 'linha-botoes' }, [
      el('button', { classe: 'botao botao-pendencia', type: 'button', texto: 'Informar intensidade', aoClicar: () => abrirEdicaoSessao(sessao, { aoSalvar: aoMudar }) }),
    ]),
  ]);
}

export function cartaoAvisoBackup({ dias }) {
  const texto = dias === null ? 'Você ainda não fez nenhum backup.' : `Seu último backup foi há ${dias} dias.`;
  return el('div', { classe: 'cartao cartao-pendencia' }, [
    topo('Backup'),
    el('p', { classe: 'linha-principal', texto }),
    el('p', { classe: 'linha-detalhe', texto: 'Os dados ficam só neste iPhone. Um backup salvo em Arquivos protege seu histórico.' }),
    el('div', { classe: 'linha-botoes' }, [el('a', { classe: 'botao botao-pendencia', href: '#config', texto: 'Fazer backup' })]),
  ]);
}
