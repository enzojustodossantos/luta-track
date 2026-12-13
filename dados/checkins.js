// Repositório de CheckIn: um por dia, e a própria data é a chave.
// Campos: data, energia (1 a 5), dor (nenhuma, leve, moderada, forte), localDor (opcional).
import { banco } from './banco.js';
import { criarRepositorio, faixa } from './repositorio.js';

export const checkins = {
  ...criarRepositorio('checkins'),
  /** Check-ins de "inicio" a "fim", inclusive. */
  porPeriodo: (inicio, fim) => banco().getAll('checkins', faixa(inicio, fim)),
};
