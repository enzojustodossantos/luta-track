// Repositório de SessaoRealizada.
// Salvar, editar e excluir junto com o agendamento ligado entram na Etapa 8.
import { banco } from './banco.js';
import { criarRepositorio, faixa } from './repositorio.js';

export const sessoes = {
  ...criarRepositorio('sessoes'),
  /** Sessões de "inicio" a "fim", inclusive. */
  porPeriodo: (inicio, fim) => banco().getAllFromIndex('sessoes', 'data', faixa(inicio, fim)),
  /** A sessão ligada a um agendamento, se houver (no máximo uma). */
  porAgendamento: (agendamentoId) => banco().getFromIndex('sessoes', 'agendamentoId', agendamentoId),
};
