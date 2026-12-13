// Repositório de Agendamento.
// As operações que mudam dois registros juntos (concluir, reagendar...) entram na
// Etapa 7, sempre numa única transação.
import { banco } from './banco.js';
import { criarRepositorio, faixa } from './repositorio.js';

export const agendamentos = {
  ...criarRepositorio('agendamentos'),
  /** Agendamentos de um dia ("AAAA-MM-DD"). */
  porData: (data) => banco().getAllFromIndex('agendamentos', 'data', data),
  /** Agendamentos de "inicio" a "fim", inclusive. */
  porPeriodo: (inicio, fim) => banco().getAllFromIndex('agendamentos', 'data', faixa(inicio, fim)),
  /** Agendamentos gerados por uma rotina. */
  porRotina: (rotinaId) => banco().getAllFromIndex('agendamentos', 'rotinaId', rotinaId),
  /** O agendamento de uma ocorrência da rotina (rotinaId + data original), se existir. */
  porChaveOcorrencia: (chave) => banco().getFromIndex('agendamentos', 'chaveOcorrencia', chave),
};
