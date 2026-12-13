import { describe, it, expect } from 'vitest';
import { lerMes, limitesDoMes, somarMes, semanasDoCalendario, marcasDoMes, historicoDoMes, rotuloSemana } from '../dominio/progresso.js';

const HOJE = '2026-12-13';

describe('mês', () => {
  it('lê da rota ou usa o mês de hoje', () => {
    expect(lerMes('2026-11', HOJE)).toBe('2026-11');
    expect(lerMes(undefined, HOJE)).toBe('2026-12');
    expect(lerMes('2026-13', HOJE)).toBe('2026-12');
    expect(lerMes('<b>', HOJE)).toBe('2026-12');
  });

  it('limites, com fevereiro bissexto', () => {
    expect(limitesDoMes('2026-12')).toEqual({ inicio: '2026-12-01', fim: '2026-12-31' });
    expect(limitesDoMes('2028-02').fim).toBe('2028-02-29');
    expect(limitesDoMes('2026-02').fim).toBe('2026-02-28');
  });

  it('anterior e seguinte, virando o ano', () => {
    expect(somarMes('2026-12', 1)).toBe('2027-01');
    expect(somarMes('2026-01', -1)).toBe('2025-12');
  });
});

describe('calendário', () => {
  it('dezembro de 2026 começa numa terça: uma casa vazia antes, semana de segunda', () => {
    const semanas = semanasDoCalendario('2026-12');
    expect(semanas[0]).toEqual([null, '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06']);
    expect(semanas[1][0]).toBe('2026-12-07'); // segunda
    expect(semanas.at(-1)).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', null, null, null]);
    expect(semanas.every((s) => s.length === 7)).toBe(true);
  });

  it('mês que começa no domingo tem seis casas vazias antes', () => {
    expect(semanasDoCalendario('2026-11')[0].filter((d) => d === null)).toHaveLength(6);
  });
});

describe('marcas e histórico', () => {
  const sessoes = [
    { id: 's1', data: '2026-12-11', horaInicio: '19:00', modalidade: 'bjj' },
    { id: 's2', data: '2026-12-11', horaInicio: '07:00', modalidade: 'boxe' },
  ];
  const agendamentos = [
    { id: 'a1', data: '2026-12-04', hora: '19:00', estado: 'nao-realizado' },
    { id: 'a2', data: '2026-12-10', hora: '19:00', estado: 'pendente' },
    { id: 'a3', data: HOJE, hora: '19:00', estado: 'pendente' }, // hoje: ainda não é "sem registro"
    { id: 'a4', data: '2026-12-09', hora: '19:00', estado: 'cancelado' }, // não é falta
  ];

  it('pontos por treino (em ordem de horário), falta e sem registro', () => {
    const m = marcasDoMes(sessoes, agendamentos, HOJE);
    expect(m.get('2026-12-11')).toEqual({ modalidades: ['boxe', 'bjj'], falta: false, semRegistro: false });
    expect(m.get('2026-12-04').falta).toBe(true);
    expect(m.get('2026-12-10').semRegistro).toBe(true);
    expect(m.has(HOJE)).toBe(false);
    expect(m.has('2026-12-09')).toBe(false);
  });

  it('histórico por dia, mais recente primeiro', () => {
    const h = historicoDoMes(sessoes, agendamentos, HOJE);
    expect(h.map((d) => d.data)).toEqual(['2026-12-11', '2026-12-10', '2026-12-04']);
    expect(h[0].sessoes.map((s) => s.id)).toEqual(['s1', 's2']); // noite antes da manhã
    expect(h[1].semRegistro.map((a) => a.id)).toEqual(['a2']);
    expect(h[2].faltas.map((a) => a.id)).toEqual(['a1']);
  });

  it('rótulo da semana', () => {
    expect(rotuloSemana('2026-12-07')).toBe('7/12');
  });
});
