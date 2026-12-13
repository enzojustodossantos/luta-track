// UTILITÁRIOS DE DATA
// -------------------
// Regra do app: a data do dia é sempre um TEXTO local no formato "AAAA-MM-DD",
// montado com getFullYear / getMonth / getDate do próprio aparelho.
//
// Por que não usar toISOString()? Ele devolve a data em UTC (horário de Londres).
// Em São Paulo (UTC-3), às 23h30 do dia 12 já é dia 13 em UTC, e o treino seria
// gravado no dia errado. Por isso toISOString nunca é usado para datas do dia.
//
// Para fazer contas (somar dias, ver o dia da semana), o texto vira um Date ao
// MEIO-DIA local. Meio-dia fica longe da meia-noite, então mudanças de horário de
// verão (que acontecem perto da meia-noite) nunca empurram a data para outro dia.
//
// Dia da semana: 0 = domingo ... 6 = sábado, igual ao getDay() do JavaScript.
// Semana do histórico: de segunda a domingo.

const DIAS_SEMANA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const DIAS_SEMANA_CURTOS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

/** Completa com zero à esquerda: 5 → "05". */
const doisDigitos = (n) => String(n).padStart(2, '0');

/**
 * Data local de um instante, como texto "AAAA-MM-DD".
 * @param {Date} [instante=new Date()]
 */
export function dataLocal(instante = new Date()) {
  return `${instante.getFullYear()}-${doisDigitos(instante.getMonth() + 1)}-${doisDigitos(instante.getDate())}`;
}

/** Data de hoje no aparelho. */
export function hoje() {
  return dataLocal(new Date());
}

/**
 * Hora local de um instante, como texto "HH:MM".
 * @param {Date} [instante=new Date()]
 */
export function horaLocal(instante = new Date()) {
  return `${doisDigitos(instante.getHours())}:${doisDigitos(instante.getMinutes())}`;
}

/** Confere se o texto é uma data real no formato "AAAA-MM-DD" (ex.: rejeita 2026-02-30). */
export function ehDataValida(texto) {
  if (typeof texto !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(texto)) return false;
  const [ano, mes, dia] = texto.split('-').map(Number);
  const d = new Date(ano, mes - 1, dia, 12);
  return d.getFullYear() === ano && d.getMonth() === mes - 1 && d.getDate() === dia;
}

/** Confere se o texto é uma hora válida "HH:MM" (00:00 a 23:59). */
export function ehHoraValida(texto) {
  return typeof texto === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(texto);
}

/**
 * Transforma "AAAA-MM-DD" num Date ao meio-dia local (só para fazer contas).
 * @param {string} texto
 */
export function paraDate(texto) {
  if (!ehDataValida(texto)) throw new Error(`Data inválida: ${texto}`);
  const [ano, mes, dia] = texto.split('-').map(Number);
  return new Date(ano, mes - 1, dia, 12);
}

/**
 * Soma (ou subtrai, com número negativo) dias a uma data.
 * somarDias('2026-12-31', 1) → '2027-01-01'
 */
export function somarDias(texto, dias) {
  const d = paraDate(texto);
  d.setDate(d.getDate() + dias); // o Date cuida da virada de mês e de ano
  return dataLocal(d);
}

/**
 * Quantos dias de "inicio" até "fim" (positivo se fim é depois).
 * diasEntre('2026-12-01', '2026-12-12') → 11
 */
export function diasEntre(inicio, fim) {
  // Date.UTC conta dias corridos sem horário de verão no meio do caminho.
  const [a1, m1, d1] = inicio.split('-').map(Number);
  const [a2, m2, d2] = fim.split('-').map(Number);
  return Math.round((Date.UTC(a2, m2 - 1, d2) - Date.UTC(a1, m1 - 1, d1)) / 86400000);
}

/** Dia da semana: 0 = domingo ... 6 = sábado. */
export function diaSemana(texto) {
  return paraDate(texto).getDay();
}

/**
 * Segunda-feira da semana da data (semana de segunda a domingo).
 * inicioSemana('2026-12-13') (domingo) → '2026-12-07'
 */
export function inicioSemana(texto) {
  // getDay: domingo = 0. Quantos dias voltar até a segunda: dom → 6, seg → 0, ter → 1...
  const voltar = (diaSemana(texto) + 6) % 7;
  return somarDias(texto, -voltar);
}

/**
 * Lista de datas de "inicio" até "fim", incluindo as duas pontas.
 * listaDeDatas('2026-12-30', '2027-01-01') → ['2026-12-30', '2026-12-31', '2027-01-01']
 */
export function listaDeDatas(inicio, fim) {
  const total = diasEntre(inicio, fim);
  const datas = [];
  for (let i = 0; i <= total; i++) datas.push(somarDias(inicio, i));
  return datas;
}

/** Compara duas datas em texto. Como o formato é AAAA-MM-DD, a ordem do texto já é a ordem das datas. */
export function compararDatas(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

// ---------- Textos para a tela ----------

/** "Sábado, 12 de dezembro" */
export function formatarDataLonga(texto) {
  const d = paraDate(texto);
  return `${DIAS_SEMANA[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]}`;
}

/** "Sex, 11/12" */
export function formatarDataCurta(texto) {
  const d = paraDate(texto);
  return `${DIAS_SEMANA_CURTOS[d.getDay()]}, ${doisDigitos(d.getDate())}/${doisDigitos(d.getMonth() + 1)}`;
}

/** "Seg, 14" */
export function formatarDiaDaSemana(texto) {
  const d = paraDate(texto);
  return `${DIAS_SEMANA_CURTOS[d.getDay()]}, ${d.getDate()}`;
}

/** Nome do dia da semana: nomeDiaSemana(0) → "Domingo"; curto → "Dom". */
export function nomeDiaSemana(numero, curto = false) {
  return (curto ? DIAS_SEMANA_CURTOS : DIAS_SEMANA)[numero];
}

/** Nome do mês: nomeMes(11) → "dezembro" (0 = janeiro). */
export function nomeMes(numero) {
  return MESES[numero];
}
