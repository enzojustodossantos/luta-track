// ESTADOS DO AGENDAMENTO (funções puras)
// --------------------------------------
// pendente → concluido | nao-realizado | cancelado | reagendado
// nao-realizado → concluido (registro atrasado)
// cancelado → pendente (desfazer)
// reagendado → pendente (desfazer; só se o novo agendamento ainda estiver pendente)
// concluido → pendente (só quando a sessão ligada é excluída)
//
// O app nunca marca "não realizado" sozinho: um agendamento passado ainda pendente
// aparece como "sem registro" e pergunta se você fez.
import { compararDatas } from './datas.js';
import { validarCamposAgendamento } from './agendamentos.js';

export const ESTADOS = Object.freeze({
  PENDENTE: 'pendente',
  CONCLUIDO: 'concluido',
  NAO_REALIZADO: 'nao-realizado',
  CANCELADO: 'cancelado',
  REAGENDADO: 'reagendado',
});

export const NOMES_ESTADO = {
  pendente: 'Pendente',
  concluido: 'Concluído',
  'nao-realizado': 'Não realizado',
  cancelado: 'Cancelado',
  reagendado: 'Reagendado',
};

const TRANSICOES = {
  pendente: ['concluido', 'nao-realizado', 'cancelado', 'reagendado'],
  'nao-realizado': ['concluido'],
  cancelado: ['pendente'],
  reagendado: ['pendente'],
  concluido: ['pendente'],
};

export const podeIrPara = (agendamento, novoEstado) => (TRANSICOES[agendamento.estado] ?? []).includes(novoEstado);

function conferir(agendamento, novoEstado) {
  if (!podeIrPara(agendamento, novoEstado)) {
    throw new Error(`Não dá para passar de "${NOMES_ESTADO[agendamento.estado]}" para "${NOMES_ESTADO[novoEstado]}".`);
  }
}

/** Só "não realizado" conta como falta. */
export const contaComoFalta = (agendamento) => agendamento.estado === ESTADOS.NAO_REALIZADO;

/** Passado e ainda pendente: aparece como "sem registro" (não é falta). */
export const estaSemRegistro = (agendamento, hoje) =>
  agendamento.estado === ESTADOS.PENDENTE && compararDatas(agendamento.data, hoje) < 0;

/** Que ações a tela mostra para este agendamento. Ações proibidas não aparecem. */
export function acoesPermitidas(agendamento) {
  switch (agendamento.estado) {
    case 'pendente':
      // Um agendamento criado por reagendamento também oferece voltar ao horário
      // original. É o mesmo "desfazer reagendamento", feito a partir do agendamento
      // novo (o original fica escondido em "Próximos dias").
      return agendamento.reagendadoDeId
        ? ['concluir', 'nao-realizado', 'cancelar', 'reagendar', 'editar', 'voltar-original']
        : ['concluir', 'nao-realizado', 'cancelar', 'reagendar', 'editar'];
    case 'nao-realizado':
      return ['concluir'];
    case 'cancelado':
    case 'reagendado':
      return ['desfazer'];
    default:
      return []; // concluído: muda só pela sessão (editar ou excluir)
  }
}

const semMotivo = ({ motivo, ...resto }) => resto;

/** Concluir: chamado junto com o salvamento da sessão (mesma transação). */
export function concluir(agendamento) {
  conferir(agendamento, ESTADOS.CONCLUIDO);
  return { ...semMotivo(agendamento), estado: ESTADOS.CONCLUIDO };
}

export function marcarNaoRealizado(agendamento, motivo) {
  conferir(agendamento, ESTADOS.NAO_REALIZADO);
  return comMotivo({ ...agendamento, estado: ESTADOS.NAO_REALIZADO }, motivo);
}

export function cancelar(agendamento, motivo) {
  conferir(agendamento, ESTADOS.CANCELADO);
  return comMotivo({ ...agendamento, estado: ESTADOS.CANCELADO }, motivo);
}

function comMotivo(agendamento, motivo) {
  const texto = (motivo ?? '').trim();
  return texto ? { ...agendamento, motivo: texto } : semMotivo(agendamento);
}

/** Volta um cancelado para pendente. */
export function desfazerCancelamento(agendamento) {
  if (agendamento.estado !== ESTADOS.CANCELADO) throw new Error('Este agendamento não está cancelado.');
  return { ...semMotivo(agendamento), estado: ESTADOS.PENDENTE };
}

/** Volta um concluído para pendente: só quando a sessão ligada foi excluída. */
export function voltarParaPendente(agendamento) {
  conferir(agendamento, ESTADOS.PENDENTE);
  if (agendamento.estado !== ESTADOS.CONCLUIDO) throw new Error('Use desfazer para este agendamento.');
  return { ...agendamento, estado: ESTADOS.PENDENTE };
}

/**
 * Reagendar: o original vira "reagendado" e aponta para um novo agendamento
 * (origem reagendamento, sem chaveOcorrencia) com a nova data ou hora.
 * @returns {{ original: object, novo: object }}  os dois são gravados juntos
 */
export function reagendar(agendamento, { data, hora }, { gerarId }) {
  conferir(agendamento, ESTADOS.REAGENDADO);
  if (data === agendamento.data && hora === agendamento.hora) throw new Error('Escolha outra data ou outro horário.');
  const novo = {
    id: gerarId(),
    data,
    hora,
    modalidade: agendamento.modalidade,
    contexto: agendamento.contexto,
    duracaoPrevistaMin: agendamento.duracaoPrevistaMin,
    origem: 'reagendamento',
    editado: false,
    estado: ESTADOS.PENDENTE,
    reagendadoDeId: agendamento.id,
  };
  const erros = validarCamposAgendamento(novo);
  if (erros.length) throw new Error(erros[0]);
  return { original: { ...semMotivo(agendamento), estado: ESTADOS.REAGENDADO, reagendadoParaId: novo.id }, novo };
}

/**
 * Desfazer reagendamento: o original volta a pendente e o novo é apagado.
 * Bloqueado se o novo já saiu de pendente (por exemplo, já foi concluído).
 * @param {object} original
 * @param {object|undefined} novo  o agendamento apontado por reagendadoParaId
 * @returns {{ original: object, apagarId: string|null }}
 */
export function desfazerReagendamento(original, novo) {
  if (original.estado !== ESTADOS.REAGENDADO) throw new Error('Este agendamento não está reagendado.');
  if (novo && novo.estado !== ESTADOS.PENDENTE) {
    throw new Error(`Não dá para desfazer: o novo agendamento já está "${NOMES_ESTADO[novo.estado]}".`);
  }
  const { reagendadoParaId, ...resto } = original;
  return { original: { ...resto, estado: ESTADOS.PENDENTE }, apagarId: novo ? novo.id : null };
}
