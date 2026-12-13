// REGRAS DO PROGRESSO (funções puras): mês exibido, calendário e marcas de cada dia.
import { ehDataValida, diaSemana, listaDeDatas, compararDatas, dataLocal } from './datas.js';
import { posicaoNaSemana } from './rotinas.js';

const doisDigitos = (n) => String(n).padStart(2, '0');

/** Lê "AAAA-MM" da rota; se não vier ou for inválido, usa o mês de hoje. */
export function lerMes(texto, hoje) {
  if (typeof texto === 'string' && /^\d{4}-\d{2}$/.test(texto) && ehDataValida(`${texto}-01`)) return texto;
  return hoje.slice(0, 7);
}

/** Primeiro e último dia do mês "AAAA-MM". */
export function limitesDoMes(mes) {
  const [ano, m] = mes.split('-').map(Number);
  // Dia 0 do mês seguinte é o último dia deste (new Date usa mês 0 = janeiro).
  const ultimo = new Date(ano, m, 0).getDate();
  return { inicio: `${mes}-01`, fim: `${mes}-${doisDigitos(ultimo)}` };
}

/** Mês anterior ou seguinte: somarMes("2026-12", 1) → "2027-01". */
export function somarMes(mes, quantos) {
  const [ano, m] = mes.split('-').map(Number);
  const d = new Date(ano, m - 1 + quantos, 1);
  return dataLocal(d).slice(0, 7);
}

/**
 * Semanas do calendário (segunda a domingo). Dias de fora do mês viram null.
 * @returns {(string|null)[][]}
 */
export function semanasDoCalendario(mes) {
  const { inicio, fim } = limitesDoMes(mes);
  const celulas = [...Array(posicaoNaSemana(diaSemana(inicio))).fill(null), ...listaDeDatas(inicio, fim)];
  while (celulas.length % 7) celulas.push(null);
  const semanas = [];
  for (let i = 0; i < celulas.length; i += 7) semanas.push(celulas.slice(i, i + 7));
  return semanas;
}

/**
 * Marcas de cada dia do calendário:
 * - um ponto por treino feito, na cor da modalidade;
 * - falta: agendamento "não realizado" (o único que conta como falta);
 * - sem registro: agendamento passado ainda pendente.
 * @returns {Map<string, { modalidades: string[], falta: boolean, semRegistro: boolean }>}
 */
export function marcasDoMes(sessoes, agendamentos, hoje) {
  const marcas = new Map();
  const de = (data) => {
    if (!marcas.has(data)) marcas.set(data, { modalidades: [], falta: false, semRegistro: false });
    return marcas.get(data);
  };
  for (const s of [...sessoes].sort((a, b) => a.horaInicio.localeCompare(b.horaInicio))) de(s.data).modalidades.push(s.modalidade);
  for (const a of agendamentos) {
    if (a.estado === 'nao-realizado') de(a.data).falta = true;
    if (a.estado === 'pendente' && compararDatas(a.data, hoje) < 0) de(a.data).semRegistro = true;
  }
  return marcas;
}

/**
 * Itens do histórico do mês, agrupados por dia (mais recente primeiro):
 * treinos feitos, aulas sem registro e faltas.
 * @returns {{ data: string, sessoes: object[], semRegistro: object[], faltas: object[] }[]}
 */
export function historicoDoMes(sessoes, agendamentos, hoje) {
  const dias = new Map();
  const de = (data) => {
    if (!dias.has(data)) dias.set(data, { data, sessoes: [], semRegistro: [], faltas: [] });
    return dias.get(data);
  };
  for (const s of sessoes) de(s.data).sessoes.push(s);
  for (const a of agendamentos) {
    if (a.estado === 'pendente' && compararDatas(a.data, hoje) < 0) de(a.data).semRegistro.push(a);
    if (a.estado === 'nao-realizado') de(a.data).faltas.push(a);
  }
  for (const dia of dias.values()) {
    dia.sessoes.sort((a, b) => b.horaInicio.localeCompare(a.horaInicio));
    dia.semRegistro.sort((a, b) => a.hora.localeCompare(b.hora));
  }
  return [...dias.values()].sort((a, b) => compararDatas(b.data, a.data));
}

/** "7/12" para o rótulo da barra da semana. */
export const rotuloSemana = (inicio) => `${Number(inicio.slice(8))}/${Number(inicio.slice(5, 7))}`;

