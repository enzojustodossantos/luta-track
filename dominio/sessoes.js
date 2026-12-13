// REGRAS DA SESSÃO REALIZADA (funções puras)
// ------------------------------------------
// Uma sessão é um treino feito. Ela pode vir de um agendamento (concluir) ou ser
// avulsa (registrar treino sem agendamento).
//
// - A data é a do dia local ("AAAA-MM-DD"): um treino registrado às 23h30 fica no dia
//   de hoje, e não no de amanhã (ver dominio/datas.js).
// - A intensidade vai de 1 a 10. Ela pode ficar vazia (null) só quando um treino do
//   Modo Treinador (V1b) é encerrado sem confirmar. No registro rápido ela é obrigatória.
// - A carga não é guardada: é sempre calculada (dominio/carga.js).
import { ehModalidade, ehContexto } from './catalogo.js';
import { ehDataValida, ehHoraValida } from './datas.js';

export const DURACAO_SESSAO = Object.freeze({ min: 5, max: 300, passo: 5 });
export const TAMANHO_MAXIMO_NOTA = 500;

/** Nome da faixa de intensidade, mostrado ao lado do título "Intensidade". */
export function nomeIntensidade(intensidade) {
  if (!intensidade) return '';
  if (intensidade <= 3) return 'Leve';
  if (intensidade <= 6) return 'Moderada';
  if (intensidade <= 8) return 'Forte';
  return 'Máxima';
}

/** Confere os campos. Devolve a lista de problemas (vazia = tudo certo). */
export function validarSessao({ data, horaInicio, modalidade, contexto, duracaoMin, intensidade, nota }, { exigirIntensidade = true } = {}) {
  const erros = [];
  if (!ehModalidade(modalidade)) erros.push('Escolha a modalidade.');
  if (!ehDataValida(data)) erros.push('Escolha a data.');
  if (!ehHoraValida(horaInicio)) erros.push('Informe o horário.');
  if (!ehContexto(contexto)) erros.push('Escolha o contexto.');
  if (!Number.isInteger(duracaoMin) || duracaoMin < DURACAO_SESSAO.min || duracaoMin > DURACAO_SESSAO.max) {
    erros.push(`A duração precisa ficar entre ${DURACAO_SESSAO.min} e ${DURACAO_SESSAO.max} minutos.`);
  }
  const semIntensidade = intensidade === null || intensidade === undefined;
  if (semIntensidade ? exigirIntensidade : !(Number.isInteger(intensidade) && intensidade >= 1 && intensidade <= 10)) {
    erros.push('Escolha a intensidade, de 1 a 10.');
  }
  if (nota !== undefined && nota !== null && (typeof nota !== 'string' || nota.length > TAMANHO_MAXIMO_NOTA)) {
    erros.push(`A nota pode ter até ${TAMANHO_MAXIMO_NOTA} letras.`);
  }
  return erros;
}

function montar(campos, extras) {
  const nota = (campos.nota ?? '').trim();
  const sessao = {
    data: campos.data,
    horaInicio: campos.horaInicio,
    modalidade: campos.modalidade,
    contexto: campos.contexto,
    duracaoMin: campos.duracaoMin,
    intensidade: campos.intensidade ?? null,
    nota,
    ...extras,
  };
  const erros = validarSessao(sessao);
  if (erros.length) throw new Error(erros[0]);
  return sessao;
}

/**
 * Sessão de um agendamento (concluir). Data, hora, modalidade e contexto vêm dele;
 * a data é a do agendamento, mesmo num registro atrasado.
 * @param {object} agendamento
 * @param {object} campos { duracaoMin, intensidade, nota }
 * @param {object} contexto { agora: number, gerarId }
 */
export function sessaoDoAgendamento(agendamento, { duracaoMin, intensidade, nota }, { agora, gerarId }) {
  return montar(
    { data: agendamento.data, horaInicio: agendamento.hora, modalidade: agendamento.modalidade, contexto: agendamento.contexto, duracaoMin, intensidade, nota },
    { id: gerarId(), agendamentoId: agendamento.id, criadaEm: agora, editadaEm: null },
  );
}

/**
 * Sessão avulsa (sem agendamento).
 * @param {object} campos { data, horaInicio, modalidade, contexto, duracaoMin, intensidade, nota }
 */
export function sessaoAvulsa(campos, { agora, gerarId }) {
  return montar(campos, { id: gerarId(), agendamentoId: null, criadaEm: agora, editadaEm: null });
}

/**
 * Edita uma sessão. Numa sessão ligada a um agendamento, data, hora, modalidade e
 * contexto continuam os do agendamento; só duração, intensidade e nota mudam.
 */
export function editarSessao(sessao, campos, { agora }) {
  const permitidos = sessao.agendamentoId
    ? { duracaoMin: campos.duracaoMin, intensidade: campos.intensidade, nota: campos.nota }
    : campos;
  const definidos = Object.fromEntries(Object.entries(permitidos).filter(([, v]) => v !== undefined));
  // Os outros campos (id, agendamentoId, criadaEm e, na V1b, blocosExecutados e
  // modeloId) passam como estão.
  const { data, horaInicio, modalidade, contexto, duracaoMin, intensidade, nota, ...outros } = sessao;
  return montar({ ...sessao, ...definidos }, { ...outros, editadaEm: agora });
}
