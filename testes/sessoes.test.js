import { describe, it, expect } from 'vitest';
import { sessaoDoAgendamento, sessaoAvulsa, editarSessao, validarSessao, nomeIntensidade } from '../dominio/sessoes.js';
import { cargaDaSessao } from '../dominio/carga.js';
import { dataLocal, horaLocal } from '../dominio/datas.js';

const ag = { id: 'ag1', data: '2026-12-10', hora: '19:00', modalidade: 'bjj', contexto: 'aula', duracaoPrevistaMin: 90, estado: 'pendente' };
const ctx = { agora: 1000, gerarId: () => 's1' };
const avulsa = { data: '2026-12-13', horaInicio: '07:00', modalidade: 'boxe', contexto: 'sozinho', duracaoMin: 45, intensidade: 6, nota: '' };

describe('sessão', () => {
  it('do agendamento: usa data, hora, modalidade e contexto dele (registro atrasado fica no dia da aula)', () => {
    const s = sessaoDoAgendamento(ag, { duracaoMin: 90, intensidade: 7, nota: '  passagem de guarda ' }, ctx);
    expect(s).toEqual({
      id: 's1',
      agendamentoId: 'ag1',
      data: '2026-12-10',
      horaInicio: '19:00',
      modalidade: 'bjj',
      contexto: 'aula',
      duracaoMin: 90,
      intensidade: 7,
      nota: 'passagem de guarda',
      criadaEm: 1000,
      editadaEm: null,
    });
  });

  it('registro rápido exige intensidade de 1 a 10', () => {
    expect(() => sessaoDoAgendamento(ag, { duracaoMin: 90, intensidade: null }, ctx)).toThrow(/intensidade/);
    expect(() => sessaoDoAgendamento(ag, { duracaoMin: 90, intensidade: 11 }, ctx)).toThrow(/intensidade/);
    expect(() => sessaoDoAgendamento(ag, { duracaoMin: 0, intensidade: 5 }, ctx)).toThrow(/duração/);
  });

  it('sem intensidade é aceita quando não é exigida (fim de treino sem confirmar, V1b)', () => {
    expect(validarSessao({ ...avulsa, intensidade: null }, { exigirIntensidade: false })).toEqual([]);
  });

  it('avulsa não tem agendamento', () => {
    const s = sessaoAvulsa(avulsa, ctx);
    expect(s.agendamentoId).toBeNull();
    expect(s).toMatchObject({ data: '2026-12-13', modalidade: 'boxe', intensidade: 6 });
  });

  it('avulsa às 23h30 grava a data de hoje (local), não a de amanhã', () => {
    const instante = new Date(2026, 11, 13, 23, 30); // 13/12, 23h30 em São Paulo
    const s = sessaoAvulsa({ ...avulsa, data: dataLocal(instante), horaInicio: horaLocal(instante) }, ctx);
    expect(s.data).toBe('2026-12-13');
    expect(s.horaInicio).toBe('23:30');
  });

  it('editar sessão ligada muda só duração, intensidade e nota', () => {
    const s = sessaoDoAgendamento(ag, { duracaoMin: 90, intensidade: 7 }, ctx);
    const e = editarSessao(s, { duracaoMin: 60, intensidade: 9, data: '2026-12-11', modalidade: 'boxe' }, { agora: 2000 });
    expect(e).toMatchObject({ id: 's1', agendamentoId: 'ag1', data: '2026-12-10', modalidade: 'bjj', duracaoMin: 60, intensidade: 9, criadaEm: 1000, editadaEm: 2000 });
  });

  it('editar avulsa pode mudar tudo, e valida', () => {
    const s = sessaoAvulsa(avulsa, ctx);
    expect(editarSessao(s, { data: '2026-12-12', modalidade: 'mma' }, { agora: 2000 })).toMatchObject({ data: '2026-12-12', modalidade: 'mma', editadaEm: 2000 });
    expect(() => editarSessao(s, { intensidade: 0 }, { agora: 2000 })).toThrow(/intensidade/);
  });

  it('nome da intensidade', () => {
    expect([1, 3, 4, 6, 7, 8, 9, 10].map(nomeIntensidade)).toEqual(['Leve', 'Leve', 'Moderada', 'Moderada', 'Forte', 'Forte', 'Máxima', 'Máxima']);
  });
});

describe('carga da sessão', () => {
  it('duração × intensidade; sem intensidade fica de fora', () => {
    expect(cargaDaSessao({ duracaoMin: 90, intensidade: 7 })).toBe(630);
    expect(cargaDaSessao({ duracaoMin: 90, intensidade: null })).toBeNull();
  });
});
