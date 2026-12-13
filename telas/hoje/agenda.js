// Agenda no Hoje: cartões dos agendamentos, ações (folha que sobe de baixo) e os
// formulários de treino extra, edição e reagendamento.
import { el } from '../../app/dom.js';
import { icone } from '../../app/icones.js';
import { abrirConcluir, abrirEdicaoSessao, resumoSessao } from '../../app/registro-rapido.js';
import { sessoes } from '../../dados/sessoes.js';
import { abrirFolha } from '../../app/folha.js';
import { grupoOpcoes } from '../../app/opcoes.js';
import { contador } from '../../app/contador.js';
import { MODALIDADES, CONTEXTOS, nomeModalidade, nomeContexto } from '../../dominio/catalogo.js';
import { DURACAO } from '../../dominio/rotinas.js';
import { NOMES_ESTADO, acoesPermitidas, estaSemRegistro } from '../../dominio/estados.js';
import { formatarDataCurta, hoje as dataDeHoje } from '../../dominio/datas.js';
import { adicionarExtra, editar, naoRealizado, cancelarAgendamento, reagendarAgendamento, desfazer } from '../../dados/agenda.js';
import { agendamentos } from '../../dados/agendamentos.js';

const ORIGEM = { rotina: 'Rotina fixa', extra: 'Extra', reagendamento: 'Reagendamento' };

/** Título do cartão: o da rotina, quando houver, ou o contexto ("Aula", "Sozinho"...). */
export function tituloDoAgendamento(ag, rotinasPorId) {
  return rotinasPorId.get(ag.rotinaId)?.titulo || nomeContexto(ag.contexto);
}

/**
 * Linha de baixo do cartão: de onde veio e detalhes. O estado já aparece no selo.
 * "Rotina fixa", "Extra · editado", "Reagendado para Ter, 15/12 às 19:00",
 * "Veio de Dom, 13/12 às 10:00", "Rotina fixa · academia fechada"...
 */
function linhaDeDetalhe(ag, destino, origem) {
  const partes = [];
  if (ag.estado === 'reagendado' && destino) partes.push(`Reagendado para ${formatarDataCurta(destino.data)} às ${destino.hora}`);
  else if (ag.origem === 'reagendamento' && origem) partes.push(`Veio de ${formatarDataCurta(origem.data)} às ${origem.hora}`);
  else partes.push(ORIGEM[ag.origem] ?? 'Agendamento');
  if (ag.editado) partes.push('editado');
  if (ag.motivo) partes.push(ag.motivo);
  return partes.join(' · ');
}

/**
 * Cartão de um agendamento. Tocar abre as ações.
 * @param {object} ag
 * @param {object} contexto { hoje, rotinasPorId, aoMudar }
 */
export async function cartaoAgendamento(ag, { hoje, rotinasPorId, aoMudar }) {
  const [destino, origem] = await Promise.all([
    ag.reagendadoParaId ? agendamentos.obter(ag.reagendadoParaId) : undefined,
    ag.reagendadoDeId ? agendamentos.obter(ag.reagendadoDeId) : undefined,
  ]);
  // Um reagendamento de aula da rotina usa o título da rotina do original.
  const titulo = tituloDoAgendamento({ ...ag, rotinaId: ag.rotinaId ?? origem?.rotinaId }, rotinasPorId);
  const semRegistro = estaSemRegistro(ag, hoje);

  const abrir = () => abrirAcoes(ag, { titulo, aoMudar });
  // O botão Concluir fica no próprio cartão, como no protótipo, para o registro
  // rápido levar poucos toques. O resto das ações abre tocando no cartão.
  const podeConcluir = acoesPermitidas(ag).includes('concluir');

  return el(
    'div',
    {
      classe: `cartao cartao-agendamento${semRegistro ? ' cartao-pendencia' : ''}`,
      dados: { modalidade: ag.modalidade, estado: semRegistro ? 'sem-registro' : ag.estado },
    },
    [
      el(
        'button',
        {
          classe: 'cartao-agendamento-info',
          type: 'button',
          'aria-label': `${ag.hora} ${nomeModalidade(ag.modalidade)}, ${titulo}, ${NOMES_ESTADO[ag.estado]}. Abrir ações`,
          aoClicar: abrir,
        },
        [
          el('span', { classe: 'cartao-agendamento-topo' }, [
            el('span', { classe: 'horario numero', texto: ag.hora }),
            el('span', { classe: 'etiqueta-modalidade', texto: nomeModalidade(ag.modalidade) }),
          ]),
          el('span', { classe: 'linha-principal', texto: `${titulo} · ${ag.duracaoPrevistaMin} min` }),
          el('span', { classe: 'linha-detalhe', texto: podeConcluir
            ? `${linhaDeDetalhe(ag, destino, origem)} · ${semRegistro ? 'Sem registro' : NOMES_ESTADO[ag.estado]}`
            : linhaDeDetalhe(ag, destino, origem) }),
        ],
      ),
      podeConcluir
        ? el('button', { classe: 'botao botao-concluir', type: 'button', aoClicar: () => abrirConcluir(ag, { titulo, aoSalvar: aoMudar }) }, [
            icone('confirmar', 18),
            el('span', { texto: 'Concluir' }),
          ])
        : el('span', { classe: 'selo-estado', texto: NOMES_ESTADO[ag.estado] }),
    ],
  );
}

/** Cartão de um treino avulso (sessão sem agendamento). Tocar abre a edição. */
export function cartaoSessaoAvulsa(sessao, { aoMudar }) {
  return el('div', { classe: 'cartao cartao-agendamento', dados: { modalidade: sessao.modalidade, estado: 'concluido' } }, [
    el(
      'button',
      { classe: 'cartao-agendamento-info', type: 'button', 'aria-label': `Treino avulso de ${nomeModalidade(sessao.modalidade)}. Editar`, aoClicar: () => abrirEdicaoSessao(sessao, { aoSalvar: aoMudar }) },
      [
        el('span', { classe: 'cartao-agendamento-topo' }, [
          el('span', { classe: 'horario numero', texto: sessao.horaInicio }),
          el('span', { classe: 'etiqueta-modalidade', texto: nomeModalidade(sessao.modalidade) }),
        ]),
        el('span', { classe: 'linha-principal', texto: resumoSessao(sessao) }),
        el('span', { classe: 'linha-detalhe', texto: 'Registro avulso' }),
      ],
    ),
    el('span', { classe: 'selo-estado', texto: 'Feito' }),
  ]);
}

/** Linha compacta de "Próximos dias". */
export function linhaProximo(ag, { rotinasPorId, aoMudar }) {
  const titulo = tituloDoAgendamento(ag, rotinasPorId);
  return el(
    'button',
    {
      classe: 'linha-proximo',
      type: 'button',
      dados: { modalidade: ag.modalidade, estado: ag.estado },
      aoClicar: () => abrirAcoes(ag, { titulo, aoMudar }),
    },
    [
      el('span', { classe: 'ponto-modalidade', 'aria-hidden': 'true' }),
      el('span', { classe: 'linha-proximo-data', texto: formatarDataCurta(ag.data) }),
      el('span', { classe: 'linha-proximo-titulo', texto: `${nomeModalidade(ag.modalidade)} · ${titulo}` }),
      el('span', { classe: 'linha-proximo-hora numero', texto: ag.estado === 'pendente' ? ag.hora : NOMES_ESTADO[ag.estado] }),
    ],
  );
}

// ---------- Ações ----------

export async function abrirAcoes(ag, { titulo, aoMudar }) {
  // Concluído: o que se muda é a sessão (editar ou excluir).
  if (ag.estado === 'concluido') {
    const sessao = await sessoes.porAgendamento(ag.id);
    if (sessao) return abrirEdicaoSessao(sessao, { aoSalvar: aoMudar });
  }
  const acoes = acoesPermitidas(ag);
  const original = acoes.includes('voltar-original') ? await agendamentos.obter(ag.reagendadoDeId) : undefined;
  const mensagem = el('p', { classe: 'erros-formulario', role: 'alert' });

  // Roda a ação; se a regra recusar, a mensagem aparece na própria folha.
  const executar = (acao) => async () => {
    mensagem.textContent = '';
    try {
      await acao();
      folha.fechar();
      aoMudar();
    } catch (erro) {
      mensagem.textContent = erro.message;
    }
  };

  const botoes = [];
  if (acoes.includes('concluir')) {
    botoes.push(
      botaoAcao(ag.estado === 'nao-realizado' ? 'Registrar treino atrasado' : 'Concluir', 'Registrar duração e intensidade.', () => abrirConcluir(ag, { titulo, aoSalvar: aoMudar })),
    );
  }
  if (acoes.includes('nao-realizado')) {
    botoes.push(botaoAcao('Não fiz', 'Conta como falta.', () => pedirMotivo(ag, 'Não fiz', 'Conta como falta.', naoRealizado, aoMudar)));
  }
  if (acoes.includes('cancelar')) {
    botoes.push(botaoAcao('Cancelar', 'A aula não aconteceu. Não conta como falta.', () => pedirMotivo(ag, 'Cancelar treino', 'Não conta como falta.', cancelarAgendamento, aoMudar)));
  }
  if (acoes.includes('reagendar')) botoes.push(botaoAcao('Reagendar', 'Escolher outra data ou horário.', () => abrirReagendar(ag, aoMudar)));
  if (acoes.includes('editar')) botoes.push(botaoAcao('Editar', 'Muda só este dia, não a rotina.', () => abrirFormulario({ ag, aoMudar })));
  if (original) {
    botoes.push(
      botaoAcao('Voltar para o horário original', `Volta para ${formatarDataCurta(original.data)} às ${original.hora}.`, executar(() => desfazer(original.id))),
    );
  }
  if (acoes.includes('desfazer')) {
    const texto = ag.estado === 'reagendado' ? 'Volta para pendente e apaga o novo agendamento.' : 'Volta para pendente.';
    botoes.push(botaoAcao(ag.estado === 'reagendado' ? 'Desfazer reagendamento' : 'Desfazer cancelamento', texto, executar(() => desfazer(ag.id))));
  }

  const folha = abrirFolha({
    titulo: `${nomeModalidade(ag.modalidade)} · ${titulo}`,
    conteudo: [
      el('p', { classe: 'texto-intermediario folha-subtitulo', texto: `${formatarDataCurta(ag.data)} às ${ag.hora} · ${ag.duracaoPrevistaMin} min · ${NOMES_ESTADO[ag.estado]}` }),
      mensagem,
      el('div', { classe: 'pilha-botoes' }, botoes),
    ],
  });
}

function botaoAcao(rotulo, explicacao, aoClicar) {
  return el('button', { classe: 'botao botao-acao', type: 'button', aoClicar }, [
    el('span', { classe: 'botao-acao-rotulo', texto: rotulo }),
    el('span', { classe: 'botao-acao-explicacao', texto: explicacao }),
  ]);
}

/** "Não fiz" e "Cancelar": motivo opcional e confirmação. */
function pedirMotivo(ag, titulo, explicacao, operacao, aoMudar) {
  const motivo = el('input', { classe: 'campo-entrada', type: 'text', maxlength: 80, placeholder: 'Motivo (opcional)', 'aria-label': 'Motivo' });
  const erro = el('p', { classe: 'erros-formulario', role: 'alert' });
  const folha = abrirFolha({
    titulo,
    conteudo: [
      el('p', { classe: 'texto-intermediario folha-subtitulo', texto: `${formatarDataCurta(ag.data)} às ${ag.hora}. ${explicacao}` }),
      motivo,
      erro,
      el('button', {
        classe: 'botao botao-principal folha-confirmar',
        type: 'button',
        texto: 'Confirmar',
        aoClicar: async () => {
          try {
            await operacao(ag.id, motivo.value);
            folha.fechar();
            aoMudar();
          } catch (e) {
            erro.textContent = e.message;
          }
        },
      }),
    ],
  });
}

// ---------- Formulários ----------

function campo(rotulo, conteudo) {
  return el('div', { classe: 'campo' }, [el('p', { classe: 'rotulo-campo', texto: rotulo }), conteudo]);
}

function entradaData(valor) {
  return el('input', { classe: 'campo-entrada', type: 'date', value: valor, required: true, 'aria-label': 'Data' });
}

function entradaHora(valor) {
  return el('input', { classe: 'campo-entrada', type: 'time', value: valor, required: true, 'aria-label': 'Horário' });
}

function abrirReagendar(ag, aoMudar) {
  const data = entradaData(ag.data);
  const hora = entradaHora(ag.hora);
  const erro = el('p', { classe: 'erros-formulario', role: 'alert' });
  const folha = abrirFolha({
    titulo: 'Reagendar',
    conteudo: [
      el('p', { classe: 'texto-intermediario folha-subtitulo', texto: `Marcado para ${formatarDataCurta(ag.data)} às ${ag.hora}. Escolha a nova data ou horário.` }),
      el('div', { classe: 'linha-campos' }, [campo('Data', data), campo('Horário', hora)]),
      erro,
      el('button', {
        classe: 'botao botao-principal folha-confirmar',
        type: 'button',
        texto: 'Reagendar',
        aoClicar: async () => {
          try {
            await reagendarAgendamento(ag.id, { data: data.value, hora: hora.value });
            folha.fechar();
            aoMudar();
          } catch (e) {
            erro.textContent = e.message;
          }
        },
      }),
    ],
  });
}

/**
 * Formulário de treino extra (sem ag) ou de edição de um agendamento (com ag).
 */
export function abrirFormulario({ ag, aoMudar, data: dataInicial = dataDeHoje() }) {
  const editando = Boolean(ag);
  const inicial = ag ?? { data: dataInicial, hora: '18:00', modalidade: undefined, contexto: 'sozinho', duracaoPrevistaMin: DURACAO.padrao };

  const modalidade = grupoOpcoes({ itens: MODALIDADES.map((m) => ({ valor: m.id, rotulo: m.nome })), valor: inicial.modalidade, colunas: 4 });
  const contexto = grupoOpcoes({ itens: CONTEXTOS.map((c) => ({ valor: c.id, rotulo: c.nome })), valor: inicial.contexto, colunas: 3 });
  const data = entradaData(inicial.data);
  const hora = entradaHora(inicial.hora);
  const duracao = contador({ valor: inicial.duracaoPrevistaMin, min: DURACAO.min, max: DURACAO.max, passo: DURACAO.passo, rotulo: 'Duração' });
  const erro = el('p', { classe: 'erros-formulario', role: 'alert' });

  const folha = abrirFolha({
    titulo: editando ? 'Editar este dia' : 'Treino extra',
    conteudo: [
      editando && ag.origem === 'rotina'
        ? el('p', { classe: 'texto-secundario texto-pequeno folha-subtitulo', texto: 'Muda só este agendamento. A rotina fixa e as outras semanas continuam iguais.' })
        : null,
      campo('Modalidade', modalidade.elemento),
      el('div', { classe: 'linha-campos' }, [campo('Data', data), campo('Horário', hora)]),
      campo('Duração prevista', duracao.elemento),
      campo('Contexto', contexto.elemento),
      erro,
      el('button', {
        classe: 'botao botao-principal folha-confirmar',
        type: 'button',
        texto: 'Salvar',
        aoClicar: async () => {
          const campos = {
            data: data.value,
            hora: hora.value,
            modalidade: modalidade.valor(),
            contexto: contexto.valor(),
            duracaoPrevistaMin: duracao.valor(),
          };
          try {
            if (editando) await editar(ag.id, campos);
            else await adicionarExtra(campos);
            folha.fechar();
            aoMudar();
          } catch (e) {
            erro.textContent = e.message;
          }
        },
      }),
    ],
  });
}
