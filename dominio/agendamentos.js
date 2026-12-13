// REGRAS DOS AGENDAMENTOS (funções puras, sem tela e sem banco)
// -------------------------------------------------------------
// Caminho: RotinaFixa → Agendamento → SessaoRealizada.
//
// Geração (especificação, "Geração de agendamentos a partir da rotina"):
// - Ao abrir o app, criamos de HOJE em diante os agendamentos das rotinas ativas
//   para os próximos 14 dias que ainda não existem.
// - Nunca geramos dias passados: aulas de um período em que o app ficou fechado não
//   viram pendências.
// - Cada ocorrência tem chaveOcorrencia = rotinaId + data original. O índice único
//   no banco impede duplicatas, e a chave nunca muda, mesmo se você mudar a data
//   daquele agendamento.
//
// Edição da rotina, pausa e encerramento:
// - apagam os agendamentos de hoje em diante que estão PENDENTES e NÃO EDITADOS;
// - passados, concluídos, cancelados, reagendados e editados ficam como estão;
// - em seguida a geração roda de novo com os dados atuais (se a rotina estiver ativa).
import { ehModalidade, ehContexto } from './catalogo.js';
import { ehDataValida, ehHoraValida, somarDias, diaSemana, listaDeDatas, compararDatas } from './datas.js';
import { situacaoRotina, DURACAO } from './rotinas.js';

/** Quantos dias à frente a agenda é gerada (incluindo hoje). */
export const JANELA_DIAS = 14;

/** Chave da ocorrência de uma rotina numa data: "rotinaId|AAAA-MM-DD". */
export const chaveOcorrencia = (rotinaId, data) => `${rotinaId}|${data}`;

/** Diz se a rotina tem aula nessa data (ativa, dentro da vigência e no dia da semana certo). */
export function rotinaValeNaData(rotina, data) {
  if (situacaoRotina(rotina) !== 'ativa') return false;
  if (rotina.vigenteDesde && compararDatas(data, rotina.vigenteDesde) < 0) return false;
  if (rotina.vigenteAte && compararDatas(data, rotina.vigenteAte) > 0) return false;
  return diaSemana(data) === rotina.diaSemana;
}

/** Agendamento de uma ocorrência da rotina, copiando os dados atuais dela. */
function ocorrencia(rotina, data, gerarId) {
  return {
    id: gerarId(),
    data,
    hora: rotina.hora,
    modalidade: rotina.modalidade,
    contexto: rotina.contexto,
    duracaoPrevistaMin: rotina.duracaoPrevistaMin,
    origem: 'rotina',
    rotinaId: rotina.id,
    chaveOcorrencia: chaveOcorrencia(rotina.id, data),
    editado: false,
    estado: 'pendente',
  };
}

/**
 * Ocorrências que faltam de UMA rotina, de hoje até hoje + 13.
 * @param {object} rotina
 * @param {object} opcoes
 * @param {string} opcoes.hoje
 * @param {Set<string>} opcoes.chavesExistentes  chaves que já existem no banco
 * @param {() => string} opcoes.gerarId
 * @returns {object[]} agendamentos novos
 */
export function gerarOcorrencias(rotina, { hoje, chavesExistentes, gerarId, dias = JANELA_DIAS }) {
  return listaDeDatas(hoje, somarDias(hoje, dias - 1))
    .filter((data) => rotinaValeNaData(rotina, data))
    .filter((data) => !chavesExistentes.has(chaveOcorrencia(rotina.id, data)))
    .map((data) => ocorrencia(rotina, data, gerarId));
}

/**
 * Sincronização feita ao abrir o app: tudo o que falta de todas as rotinas.
 * @param {object[]} rotinas
 * @param {object[]} agendamentosDasRotinas  agendamentos existentes dessas rotinas
 */
export function planejarSincronizacao(rotinas, agendamentosDasRotinas, { hoje, gerarId }) {
  const chavesExistentes = new Set(agendamentosDasRotinas.map((a) => a.chaveOcorrencia).filter(Boolean));
  return rotinas.flatMap((rotina) => gerarOcorrencias(rotina, { hoje, chavesExistentes, gerarId }));
}

/** O agendamento sai quando a rotina muda? (de hoje em diante, pendente e não editado) */
export function saiQuandoRotinaMuda(agendamento, hoje) {
  return compararDatas(agendamento.data, hoje) >= 0 && agendamento.estado === 'pendente' && !agendamento.editado;
}

/**
 * O que fazer com a agenda depois que uma rotina foi criada, editada, pausada,
 * reativada ou encerrada. Funciona igual para todos esses casos.
 * @param {object} rotina                 a rotina JÁ com os dados novos
 * @param {object[]} agendamentosDaRotina  todos os agendamentos com esse rotinaId
 * @returns {{ apagarIds: string[], criar: object[] }}
 */
export function planejarMudancaDeRotina(rotina, agendamentosDaRotina, { hoje, gerarId }) {
  const saem = agendamentosDaRotina.filter((a) => saiQuandoRotinaMuda(a, hoje));
  const ficam = agendamentosDaRotina.filter((a) => !saiQuandoRotinaMuda(a, hoje));
  // As chaves dos que ficam continuam ocupadas (por exemplo, um agendamento editado
  // ou cancelado daquela data): a geração não cria outro para a mesma ocorrência.
  const chavesExistentes = new Set(ficam.map((a) => a.chaveOcorrencia).filter(Boolean));
  return {
    apagarIds: saem.map((a) => a.id),
    criar: gerarOcorrencias(rotina, { hoje, chavesExistentes, gerarId }),
  };
}

// ---------- Extras e edição ----------

/**
 * Confere data, hora, modalidade, contexto e duração. Devolve a lista de problemas.
 */
export function validarCamposAgendamento({ data, hora, modalidade, contexto, duracaoPrevistaMin }) {
  const erros = [];
  if (!ehDataValida(data)) erros.push('Escolha a data.');
  if (!ehHoraValida(hora)) erros.push('Informe o horário.');
  if (!ehModalidade(modalidade)) erros.push('Escolha a modalidade.');
  if (!ehContexto(contexto)) erros.push('Escolha o contexto.');
  if (!Number.isInteger(duracaoPrevistaMin) || duracaoPrevistaMin < DURACAO.min || duracaoPrevistaMin > DURACAO.max) {
    erros.push(`A duração precisa ficar entre ${DURACAO.min} e ${DURACAO.max} minutos.`);
  }
  return erros;
}

/**
 * Agendamento extra (treino fora da rotina). Fica separado de qualquer aula do mesmo dia.
 * @param {object} campos { data, hora, modalidade, contexto, duracaoPrevistaMin }
 */
export function criarExtra(campos, { gerarId }) {
  const erros = validarCamposAgendamento(campos);
  if (erros.length) throw new Error(erros[0]);
  return {
    id: gerarId(),
    data: campos.data,
    hora: campos.hora,
    modalidade: campos.modalidade,
    contexto: campos.contexto,
    duracaoPrevistaMin: campos.duracaoPrevistaMin,
    origem: 'extra',
    editado: false,
    estado: 'pendente',
  };
}

/**
 * Edita UM agendamento (data, hora, duração, modalidade, contexto) e marca editado.
 * A rotina e as outras semanas não mudam. Só agendamentos pendentes podem ser editados.
 */
export function editarAgendamento(agendamento, campos) {
  if (agendamento.estado !== 'pendente') throw new Error('Só um agendamento pendente pode ser editado.');
  const novo = { ...agendamento, ...campos };
  const erros = validarCamposAgendamento(novo);
  if (erros.length) throw new Error(erros[0]);
  // chaveOcorrencia, rotinaId e origem continuam os mesmos.
  return { ...novo, id: agendamento.id, origem: agendamento.origem, editado: true };
}

/** Ordena por data e hora. Não altera a lista original. */
export function ordenarAgendamentos(lista) {
  return [...lista].sort((a, b) => compararDatas(a.data, b.data) || a.hora.localeCompare(b.hora));
}
