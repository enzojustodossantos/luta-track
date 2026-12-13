// CARGA (funções puras)
// ---------------------
// Carga da sessão = duração em minutos × intensidade (1 a 10).
// Uma sessão sem intensidade fica fora da carga.
// (Carga diária, semanal e o indicador dos 7 dias entram na Etapa 9.)

/** Carga de uma sessão, ou null se ela não tem intensidade. */
export function cargaDaSessao({ duracaoMin, intensidade }) {
  if (!Number.isInteger(intensidade) || !Number.isFinite(duracaoMin)) return null;
  return duracaoMin * intensidade;
}
