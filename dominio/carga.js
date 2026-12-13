// CARGA (funções puras)
// ---------------------
// - Carga da sessão: duração em minutos × intensidade (1 a 10). Uma sessão sem
//   intensidade fica fora de todos os cálculos (e aparece como pendência no Hoje).
// - Carga diária: soma das sessões do dia.
// - Carga semanal (histórico): soma de segunda a domingo.
// - Indicador do Hoje: soma dos últimos 7 dias corridos (incluindo hoje) comparada
//   com a média semanal dos 28 dias anteriores a eles (soma ÷ 4). Dias corridos evitam
//   comparar uma semana pela metade com semanas inteiras.
// - Faixas: "abaixo" se ficar mais de 30% abaixo da média, "dentro" de -30% a +30%,
//   "acima" se passar de 30%.
// - Histórico curto: com menos de 14 dias desde o primeiro registro, só os números,
//   sem indicador. Entre 14 e 35 dias, a média usa só os dias que existem:
//   soma ÷ número de dias × 7.
// - Dias sem treino contam como zero. A carga é indicador, não limite.
import { somarDias, diasEntre, inicioSemana, listaDeDatas, compararDatas } from './datas.js';

export const DIAS_INDICADOR = 7;
export const DIAS_MEDIA = 28;
export const DIAS_MINIMOS_INDICADOR = 14;
export const LIMITE_FAIXA = 0.3;

/** Carga de uma sessão, ou null se ela não tem intensidade. */
export function cargaDaSessao({ duracaoMin, intensidade }) {
  if (!Number.isInteger(intensidade) || !Number.isFinite(duracaoMin)) return null;
  return duracaoMin * intensidade;
}

/** Soma da carga das sessões de "inicio" a "fim" (inclusive). */
export function somaDoPeriodo(sessoes, inicio, fim) {
  let soma = 0;
  for (const s of sessoes) {
    if (compararDatas(s.data, inicio) < 0 || compararDatas(s.data, fim) > 0) continue;
    soma += cargaDaSessao(s) ?? 0;
  }
  return soma;
}

/** Carga de um dia. */
export const cargaDoDia = (sessoes, data) => somaDoPeriodo(sessoes, data, data);

/** Carga de cada dia de "inicio" a "fim", com zero nos dias sem treino. */
export function cargasPorDia(sessoes, inicio, fim) {
  const porDia = new Map();
  for (const s of sessoes) porDia.set(s.data, (porDia.get(s.data) ?? 0) + (cargaDaSessao(s) ?? 0));
  return listaDeDatas(inicio, fim).map((data) => ({ data, carga: porDia.get(data) ?? 0 }));
}

/** Carga da semana (segunda a domingo) que contém "data". */
export function cargaDaSemana(sessoes, data) {
  const inicio = inicioSemana(data);
  const fim = somarDias(inicio, 6);
  return { inicio, fim, carga: somaDoPeriodo(sessoes, inicio, fim) };
}

/** As últimas "quantas" semanas até a que contém "data", da mais antiga para a atual. */
export function cargasSemanais(sessoes, data, quantas) {
  const atual = inicioSemana(data);
  return Array.from({ length: quantas }, (_, i) => cargaDaSemana(sessoes, somarDias(atual, -7 * (quantas - 1 - i))));
}

/** Sessões que ainda precisam da intensidade (ficam fora da carga). */
export const sessoesSemIntensidade = (sessoes) => sessoes.filter((s) => cargaDaSessao(s) === null);

/** Faixa da carga atual em relação à média. */
export function faixaDaCarga(atual, media) {
  // Média zero (por exemplo, 4 semanas sem treinar): não dá para calcular a
  // porcentagem. Qualquer treino conta como acima; nenhum treino, como dentro.
  if (media === 0) return atual > 0 ? 'acima' : 'dentro';
  const variacao = (atual - media) / media;
  if (variacao < -LIMITE_FAIXA) return 'abaixo';
  if (variacao > LIMITE_FAIXA) return 'acima';
  return 'dentro';
}

const TEXTOS_FAIXA = {
  abaixo: 'Últimos 7 dias abaixo do seu normal',
  dentro: 'Últimos 7 dias dentro do seu normal',
  acima: 'Últimos 7 dias bem acima do seu normal',
};
export const textoDaFaixa = (faixa) => TEXTOS_FAIXA[faixa] ?? '';

/**
 * Indicador do Hoje.
 * @param {object[]} sessoes  todas as sessões (ou pelo menos as dos últimos 35 dias e a primeira de todas)
 * @param {string} hoje
 * @param {string|null} [primeiraData]  data do primeiro registro; se não vier, usa a sessão mais antiga da lista
 * @returns {{ hoje: number, ultimos7: number, media: number|null, faixa: string|null, diasDeHistorico: number }}
 */
export function indicadorDeCarga(sessoes, hoje, primeiraData) {
  const primeira = primeiraData ?? sessoes.reduce((menor, s) => (menor === null || compararDatas(s.data, menor) < 0 ? s.data : menor), null);
  const inicio7 = somarDias(hoje, -(DIAS_INDICADOR - 1));
  const resultado = {
    hoje: cargaDoDia(sessoes, hoje),
    ultimos7: somaDoPeriodo(sessoes, inicio7, hoje),
    media: null,
    faixa: null,
    diasDeHistorico: primeira ? diasEntre(primeira, hoje) : 0,
  };
  if (!primeira || resultado.diasDeHistorico < DIAS_MINIMOS_INDICADOR) return resultado;

  // Janela da média: os 28 dias antes dos últimos 7. Com histórico curto, ela começa
  // no primeiro registro e a soma é levada para "por semana" (÷ dias × 7).
  const fimMedia = somarDias(inicio7, -1);
  const inicioCheio = somarDias(fimMedia, -(DIAS_MEDIA - 1));
  const inicioMedia = compararDatas(primeira, inicioCheio) > 0 ? primeira : inicioCheio;
  const dias = diasEntre(inicioMedia, fimMedia) + 1;
  const media = (somaDoPeriodo(sessoes, inicioMedia, fimMedia) / dias) * 7;

  resultado.media = Math.round(media);
  resultado.faixa = faixaDaCarga(resultado.ultimos7, media);
  return resultado;
}
