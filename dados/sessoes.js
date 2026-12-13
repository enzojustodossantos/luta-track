// Repositório de SessaoRealizada.
// Salvar, editar e excluir junto com o agendamento ligado: ver dados/registro.js.
import { banco } from './banco.js';
import { criarRepositorio, faixa } from './repositorio.js';

export const sessoes = {
  ...criarRepositorio('sessoes'),
  /** Sessões de "inicio" a "fim", inclusive. */
  porPeriodo: (inicio, fim) => banco().getAllFromIndex('sessoes', 'data', faixa(inicio, fim)),
  /** A sessão ligada a um agendamento, se houver (no máximo uma). */
  porAgendamento: (agendamentoId) => banco().getFromIndex('sessoes', 'agendamentoId', agendamentoId),
  /** Data da sessão mais antiga (o "primeiro registro" da carga), ou null. */
  async primeiraData() {
    // O índice de data já vem em ordem: o primeiro item do cursor é o mais antigo.
    const cursor = await banco().transaction('sessoes').store.index('data').openCursor();
    return cursor?.value.data ?? null;
  },
};
