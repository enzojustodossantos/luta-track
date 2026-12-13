// Carga: cinco casos conferidos com o cálculo manual (comentado em cada um),
// incluindo histórico curto e sessão sem intensidade.
import { describe, it, expect } from 'vitest';
import {
  cargaDaSessao,
  cargaDoDia,
  cargasPorDia,
  cargaDaSemana,
  cargasSemanais,
  sessoesSemIntensidade,
  faixaDaCarga,
  indicadorDeCarga,
} from '../dominio/carga.js';

// Hoje é domingo, 13/12/2026.
// Últimos 7 dias: 07/12 a 13/12. Média: os 28 dias antes, 09/11 a 06/12.
const HOJE = '2026-12-13';
const s = (data, duracaoMin, intensidade) => ({ data, duracaoMin, intensidade });

describe('carga da sessão e do dia', () => {
  it('duração × intensidade; sem intensidade fica de fora', () => {
    expect(cargaDaSessao(s(HOJE, 90, 7))).toBe(630);
    expect(cargaDaSessao(s(HOJE, 90, null))).toBeNull();
  });

  it('aula e extra no mesmo dia somam', () => {
    expect(cargaDoDia([s(HOJE, 90, 7), s(HOJE, 45, 6), s('2026-12-12', 60, 5)], HOJE)).toBe(630 + 270);
  });

  it('dias sem treino contam como zero', () => {
    expect(cargasPorDia([s('2026-12-12', 60, 5)], '2026-12-11', HOJE)).toEqual([
      { data: '2026-12-11', carga: 0 },
      { data: '2026-12-12', carga: 300 },
      { data: '2026-12-13', carga: 0 },
    ]);
  });

  it('lista as sessões sem intensidade', () => {
    expect(sessoesSemIntensidade([s(HOJE, 60, 5), s(HOJE, 30, null)])).toEqual([s(HOJE, 30, null)]);
  });
});

describe('carga semanal (segunda a domingo)', () => {
  const sessoes = [s('2026-12-06', 60, 5), s('2026-12-07', 60, 5), s('2026-12-13', 60, 6), s('2026-12-14', 60, 7)];

  it('domingo fecha a semana que começou na segunda', () => {
    // 07/12 (seg) 300 + 13/12 (dom) 360 = 660; 06/12 é da semana anterior; 14/12, da próxima.
    expect(cargaDaSemana(sessoes, HOJE)).toEqual({ inicio: '2026-12-07', fim: '2026-12-13', carga: 660 });
  });

  it('últimas semanas, da mais antiga para a atual', () => {
    expect(cargasSemanais(sessoes, HOJE, 3).map((w) => [w.inicio, w.carga])).toEqual([
      ['2026-11-23', 0],
      ['2026-11-30', 300],
      ['2026-12-07', 660],
    ]);
  });
});

describe('faixas', () => {
  it('de -30% a +30% é dentro; fora disso, abaixo ou acima', () => {
    expect(faixaDaCarga(350, 500)).toBe('dentro'); // -30% exatos
    expect(faixaDaCarga(345, 500)).toBe('abaixo');
    expect(faixaDaCarga(650, 500)).toBe('dentro'); // +30% exatos
    expect(faixaDaCarga(655, 500)).toBe('acima');
  });

  it('média zero: treino conta como acima, sem treino como dentro', () => {
    expect(faixaDaCarga(300, 0)).toBe('acima');
    expect(faixaDaCarga(0, 0)).toBe('dentro');
  });
});

describe('indicador do Hoje: 5 casos com o cálculo manual', () => {
  it('caso 1: sem nenhum registro', () => {
    expect(indicadorDeCarga([], HOJE)).toEqual({ hoje: 0, ultimos7: 0, media: null, faixa: null, diasDeHistorico: 0 });
  });

  it('caso 2: histórico curto (12 dias): só os números, sem indicador', () => {
    // 01/12: 60×5 = 300 (fora dos 7 dias); 10/12: 90×7 = 630; 13/12: 45×6 = 270.
    // Últimos 7 = 630 + 270 = 900. Hoje = 270.
    const sessoes = [s('2026-12-01', 60, 5), s('2026-12-10', 90, 7), s(HOJE, 45, 6)];
    expect(indicadorDeCarga(sessoes, HOJE)).toEqual({ hoje: 270, ultimos7: 900, media: null, faixa: null, diasDeHistorico: 12 });
  });

  it('caso 3: entre 14 e 35 dias, com sessão sem intensidade', () => {
    // Primeiro registro 25/11 (18 dias). A média usa 25/11 a 06/12 = 12 dias.
    // Soma: 25/11 300 + 01/12 360 + 05/12 sem intensidade (0) = 660.
    // Média = 660 ÷ 12 × 7 = 385. Últimos 7: 08/12 360 + 12/12 420 = 780.
    // (780 − 385) ÷ 385 = +103% → acima.
    const sessoes = [
      s('2026-11-25', 60, 5),
      s('2026-12-01', 60, 6),
      s('2026-12-05', 60, null),
      s('2026-12-08', 60, 6),
      s('2026-12-12', 60, 7),
    ];
    expect(indicadorDeCarga(sessoes, HOJE)).toEqual({ hoje: 0, ultimos7: 780, media: 385, faixa: 'acima', diasDeHistorico: 18 });
  });

  // Histórico longo: um treino de 100 min × 5 = 500 por semana nas 4 semanas da média.
  const historico = [s('2026-10-01', 60, 5), s('2026-11-09', 100, 5), s('2026-11-16', 100, 5), s('2026-11-23', 100, 5), s('2026-11-30', 100, 5)];

  it('caso 4: histórico longo, dentro do normal, ignorando a sessão sem intensidade', () => {
    // Média = 2000 ÷ 4 = 500. Últimos 7: 07/12 500 + 10/12 sem intensidade = 500 → dentro.
    // 01/10 fica fora da janela de 28 dias.
    const sessoes = [...historico, s('2026-12-07', 100, 5), s('2026-12-10', 60, null)];
    expect(indicadorDeCarga(sessoes, HOJE)).toMatchObject({ ultimos7: 500, media: 500, faixa: 'dentro' });
  });

  it('caso 5: histórico longo, semana fraca → abaixo', () => {
    // Últimos 7: 07/12 70 × 4 = 280. (280 − 500) ÷ 500 = −44% → abaixo.
    const sessoes = [...historico, s('2026-12-07', 70, 4)];
    expect(indicadorDeCarga(sessoes, HOJE)).toMatchObject({ ultimos7: 280, media: 500, faixa: 'abaixo' });
  });

  it('com 35 dias de histórico a média já é a de 28 dias ÷ 4', () => {
    // Primeiro registro em 08/11 (35 dias): fora da janela, que começa em 09/11.
    const sessoes = [s('2026-11-08', 60, 5), s('2026-11-10', 100, 6)];
    expect(indicadorDeCarga(sessoes, HOJE)).toMatchObject({ media: 150, diasDeHistorico: 35 });
  });

  it('com exatamente 14 dias já mostra o indicador', () => {
    // Primeiro registro 29/11. Média: 29/11 a 06/12 = 8 dias; 300 ÷ 8 × 7 = 262,5 → 263.
    const r = indicadorDeCarga([s('2026-11-29', 60, 5)], HOJE);
    expect(r).toMatchObject({ diasDeHistorico: 14, media: 263, faixa: 'abaixo', ultimos7: 0 });
  });
});
