import { describe, it, expect } from 'vitest';
import {
  validarRotina,
  criarRotinas,
  editarRotina,
  pausarRotina,
  reativarRotina,
  encerrarRotina,
  situacaoRotina,
  ordenarRotinas,
  tituloPadrao,
} from '../dominio/rotinas.js';

const campos = { modalidade: 'bjj', diaSemana: 1, hora: '19:00', duracaoPrevistaMin: 90, contexto: 'aula', titulo: '' };
let n = 0;
const ctx = { hoje: '2026-12-13', gerarId: () => `id${++n}` };

describe('validarRotina', () => {
  it('aceita campos corretos', () => {
    expect(validarRotina(campos)).toEqual([]);
  });

  it('aponta cada campo errado', () => {
    expect(validarRotina({ ...campos, modalidade: 'judo' })).toContain('Escolha a modalidade.');
    expect(validarRotina({ ...campos, diaSemana: 7 })).toContain('Escolha o dia da semana.');
    expect(validarRotina({ ...campos, hora: '25:00' })).toContain('Informe o horário.');
    expect(validarRotina({ ...campos, duracaoPrevistaMin: 0 })[0]).toMatch(/duração/);
    expect(validarRotina({ ...campos, duracaoPrevistaMin: 301 })[0]).toMatch(/duração/);
    expect(validarRotina({ ...campos, contexto: 'online' })).toContain('Escolha o contexto.');
    expect(validarRotina({ ...campos, titulo: 'x'.repeat(61) })[0]).toMatch(/título/);
  });
});

describe('criarRotinas', () => {
  it('cria uma rotina por dia, ativa desde hoje e com título padrão', () => {
    const { diaSemana, ...resto } = campos;
    const criadas = criarRotinas({ ...resto, dias: [1, 3] }, ctx);
    expect(criadas).toHaveLength(2);
    expect(criadas.map((r) => r.diaSemana)).toEqual([1, 3]);
    for (const r of criadas) {
      expect(r).toMatchObject({ modalidade: 'bjj', hora: '19:00', duracaoPrevistaMin: 90, contexto: 'aula', titulo: 'Aula', ativa: true, vigenteDesde: '2026-12-13' });
      expect(r).not.toHaveProperty('vigenteAte');
    }
    expect(new Set(criadas.map((r) => r.id)).size).toBe(2);
  });

  it('domingo é o dia 0, e dias repetidos viram uma rotina só', () => {
    const { diaSemana, ...resto } = campos;
    expect(criarRotinas({ ...resto, dias: [0, 0] }, ctx).map((r) => r.diaSemana)).toEqual([0]);
  });

  it('mantém o título escrito, sem espaços nas pontas', () => {
    const { diaSemana, ...resto } = campos;
    expect(criarRotinas({ ...resto, titulo: '  Saco sozinho ', contexto: 'sozinho', dias: [5] }, ctx)[0].titulo).toBe('Saco sozinho');
  });

  it('recusa sem dia ou com campo inválido', () => {
    const { diaSemana, ...resto } = campos;
    expect(() => criarRotinas({ ...resto, dias: [] }, ctx)).toThrow(/dia da semana/);
    expect(() => criarRotinas({ ...resto, hora: '', dias: [1] }, ctx)).toThrow(/horário/);
  });
});

describe('situações', () => {
  const base = () => criarRotinas({ ...campos, dias: [1] }, ctx)[0];

  it('ativa → pausada → ativa', () => {
    const r = base();
    expect(situacaoRotina(r)).toBe('ativa');
    const pausada = pausarRotina(r);
    expect(situacaoRotina(pausada)).toBe('pausada');
    expect(situacaoRotina(reativarRotina(pausada))).toBe('ativa');
  });

  it('encerrar vale até ontem e não volta', () => {
    const encerrada = encerrarRotina(base(), '2026-12-13');
    expect(encerrada.vigenteAte).toBe('2026-12-12');
    expect(encerrada.ativa).toBe(false);
    expect(situacaoRotina(encerrada)).toBe('encerrada');
    expect(() => reativarRotina(encerrada)).toThrow();
    expect(() => editarRotina(encerrada, { hora: '20:00' })).toThrow(/encerrada/);
    expect(() => encerrarRotina(encerrada, '2026-12-14')).toThrow();
  });

  it('transições proibidas lançam erro', () => {
    expect(() => reativarRotina(base())).toThrow();
    expect(() => pausarRotina(pausarRotina(base()))).toThrow();
  });

  it('pausar e encerrar não alteram o objeto original', () => {
    const r = base();
    pausarRotina(r);
    encerrarRotina(r, '2026-12-13');
    expect(r.ativa).toBe(true);
    expect(r).not.toHaveProperty('vigenteAte');
  });
});

describe('editarRotina', () => {
  it('troca os campos e mantém id, situação e vigência', () => {
    const r = pausarRotina(criarRotinas({ ...campos, dias: [1] }, ctx)[0]);
    const editada = editarRotina(r, { diaSemana: 2, hora: '20:00', titulo: '' });
    expect(editada).toMatchObject({ id: r.id, diaSemana: 2, hora: '20:00', ativa: false, vigenteDesde: r.vigenteDesde, titulo: 'Aula' });
  });

  it('recusa campo inválido', () => {
    const r = criarRotinas({ ...campos, dias: [1] }, ctx)[0];
    expect(() => editarRotina(r, { duracaoPrevistaMin: 2 })).toThrow(/duração/);
  });
});

describe('ordenarRotinas e tituloPadrao', () => {
  it('ordena de segunda a domingo e por horário', () => {
    const lista = [
      { id: 'dom', diaSemana: 0, hora: '10:00' },
      { id: 'seg-noite', diaSemana: 1, hora: '19:00' },
      { id: 'sab', diaSemana: 6, hora: '09:00' },
      { id: 'seg-manha', diaSemana: 1, hora: '07:00' },
    ];
    expect(ordenarRotinas(lista).map((r) => r.id)).toEqual(['seg-manha', 'seg-noite', 'sab', 'dom']);
  });

  it('título padrão vem do contexto', () => {
    expect(tituloPadrao('aula')).toBe('Aula');
    expect(tituloPadrao('parceiro')).toBe('Com parceiro');
  });
});
