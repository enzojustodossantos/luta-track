// Repositório de RotinaFixa.
// Campos: id, modalidade, diaSemana (0 = domingo), hora, duracaoPrevistaMin, contexto,
// titulo, ativa, vigenteDesde, vigenteAte (opcional).
import { criarRepositorio } from './repositorio.js';

const base = criarRepositorio('rotinas');

export const rotinas = {
  ...base,
  /** Rotinas ativas (as que geram agendamentos). */
  async listarAtivas() {
    return (await base.listar()).filter((r) => r.ativa);
  },
};
