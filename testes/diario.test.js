import { describe, it, expect } from 'vitest';
import { atualizarCheckin, validarCheckin, resumoCheckin } from '../dominio/checkin.js';
import { criarAnotacao, editarAnotacao, ordenarAnotacoes } from '../dominio/anotacoes.js';

const DIA = '2026-12-13';

describe('check-in', () => {
  it('dois toques: primeiro a energia, depois a dor', () => {
    const um = atualizarCheckin(undefined, DIA, { energia: 4 });
    expect(um).toEqual({ data: DIA, energia: 4, dor: null });
    const dois = atualizarCheckin(um, DIA, { dor: 'leve' });
    expect(dois).toEqual({ data: DIA, energia: 4, dor: 'leve' });
  });

  it('a ordem não importa, e tocar de novo troca a resposta', () => {
    const c = atualizarCheckin(atualizarCheckin(undefined, DIA, { dor: 'forte' }), DIA, { energia: 2 });
    expect(atualizarCheckin(c, DIA, { energia: 5 })).toMatchObject({ energia: 5, dor: 'forte' });
  });

  it('local da dor só fica quando há dor', () => {
    const c = atualizarCheckin({ data: DIA, energia: 3, dor: 'moderada' }, DIA, { localDor: ' joelho ' });
    expect(c.localDor).toBe('joelho');
    expect(atualizarCheckin(c, DIA, { dor: 'nenhuma' })).not.toHaveProperty('localDor');
  });

  it('valores fora da escala são recusados', () => {
    expect(() => atualizarCheckin(undefined, DIA, { energia: 6 })).toThrow(/1 a 5/);
    expect(() => atualizarCheckin(undefined, DIA, { dor: 'muita' })).toThrow(/dor/);
    expect(validarCheckin({ data: DIA, energia: null, dor: null })).toContain('Responda energia ou dor.');
  });

  it('resumo', () => {
    expect(resumoCheckin({ energia: 4, dor: 'leve', localDor: 'joelho' })).toBe('Energia 4 · Dor leve (joelho)');
    expect(resumoCheckin({ energia: 3, dor: 'nenhuma' })).toBe('Energia 3 · Sem dor');
    expect(resumoCheckin({ energia: 2, dor: null })).toBe('Energia 2');
  });
});

describe('anotações', () => {
  const gerarId = () => 'n1';

  it('cria com texto limpo e sem campos opcionais vazios', () => {
    expect(criarAnotacao({ data: DIA, texto: '  jab mais solto  ', modalidade: null, sessaoId: '' }, { gerarId })).toEqual({ id: 'n1', data: DIA, texto: 'jab mais solto' });
  });

  it('modalidade e sessão opcionais', () => {
    expect(criarAnotacao({ data: DIA, texto: 'x', modalidade: 'bjj', sessaoId: 's1' }, { gerarId })).toMatchObject({ modalidade: 'bjj', sessaoId: 's1' });
  });

  it('recusa texto vazio, data errada e modalidade inválida', () => {
    expect(() => criarAnotacao({ data: DIA, texto: '   ' }, { gerarId })).toThrow(/Escreva/);
    expect(() => criarAnotacao({ data: '13/12/2026', texto: 'x' }, { gerarId })).toThrow(/data/);
    expect(() => criarAnotacao({ data: DIA, texto: 'x', modalidade: 'judo' }, { gerarId })).toThrow(/Modalidade/);
  });

  it('editar troca campos, pode tirar modalidade e ligação, e mantém o id', () => {
    const a = criarAnotacao({ data: DIA, texto: 'x', modalidade: 'bjj', sessaoId: 's1' }, { gerarId });
    expect(editarAnotacao(a, { texto: 'y', modalidade: null, sessaoId: null })).toEqual({ id: 'n1', data: DIA, texto: 'y' });
  });

  it('texto com HTML fica como texto (a tela usa textContent)', () => {
    expect(criarAnotacao({ data: DIA, texto: '<img src=x onerror=alert(1)>' }, { gerarId }).texto).toBe('<img src=x onerror=alert(1)>');
  });

  it('mais recentes primeiro', () => {
    const lista = [{ id: 'a', data: '2026-12-01' }, { id: 'b', data: '2026-12-13' }, { id: 'c', data: '2026-12-05' }];
    expect(ordenarAnotacoes(lista).map((n) => n.id)).toEqual(['b', 'c', 'a']);
  });
});
