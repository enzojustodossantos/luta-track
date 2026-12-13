import { describe, it, expect } from 'vitest';
import { lerRota, montarHash, abasDaBarra } from '../app/rotas.js';

describe('lerRota', () => {
  it('sem hash abre o Hoje', () => {
    expect(lerRota('')).toEqual({ nome: 'hoje', partes: [] });
    expect(lerRota('#')).toEqual({ nome: 'hoje', partes: [] });
  });

  it('lê a rota e as partes', () => {
    expect(lerRota('#progresso')).toEqual({ nome: 'progresso', partes: [] });
    expect(lerRota('#config/rotina')).toEqual({ nome: 'config', partes: ['rotina'] });
    expect(lerRota('#/diario')).toEqual({ nome: 'diario', partes: [] });
  });

  it('rota desconhecida volta para o Hoje', () => {
    expect(lerRota('#nada')).toEqual({ nome: 'hoje', partes: [] });
    expect(lerRota('#toString')).toEqual({ nome: 'hoje', partes: [] });
  });

  it('a rota de Técnicas existe mesmo fora da barra', () => {
    expect(lerRota('#tecnicas').nome).toBe('tecnicas');
  });
});

describe('montarHash', () => {
  it('monta o hash com as partes', () => {
    expect(montarHash('config', 'rotina')).toBe('#config/rotina');
    expect(lerRota(montarHash('diario', 'a b'))).toEqual({ nome: 'diario', partes: ['a b'] });
  });
});

describe('abasDaBarra', () => {
  it('mostra Hoje, Treinar, Diário e Progresso, nessa ordem', () => {
    expect(abasDaBarra().map((a) => a.nome)).toEqual(['hoje', 'treinar', 'diario', 'progresso']);
  });
});
