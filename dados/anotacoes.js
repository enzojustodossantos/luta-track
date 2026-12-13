// Repositório de Anotacao.
// Campos: id, data, texto, modalidade (opcional), sessaoId (opcional).
import { banco } from './banco.js';
import { criarRepositorio, faixa } from './repositorio.js';

export const anotacoes = {
  ...criarRepositorio('anotacoes'),
  /** Anotações de "inicio" a "fim", inclusive. */
  porPeriodo: (inicio, fim) => banco().getAllFromIndex('anotacoes', 'data', faixa(inicio, fim)),
  /** Anotações ligadas a uma sessão. */
  porSessao: (sessaoId) => banco().getAllFromIndex('anotacoes', 'sessaoId', sessaoId),
};
