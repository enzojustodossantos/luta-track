import { describe, it, expect } from 'vitest';
import { migrar, MIGRACOES } from '../dados/migracoes.js';
import { VERSAO_ESQUEMA, dadosVazios, STORES_DO_USUARIO } from '../dados/esquema.js';

// Migrações de exemplo, só para testar o mecanismo.
const exemplo = {
  2: (dados) => ({ ...dados, anotacoes: dados.anotacoes.map((a) => ({ ...a, tipo: 'livre' })) }),
  3: (dados) => ({ ...dados, anotacoes: dados.anotacoes.map(({ texto, ...resto }) => ({ ...resto, conteudo: texto })) }),
};

describe('migrar', () => {
  it('a versão atual é a 1 e não tem migrações', () => {
    expect(VERSAO_ESQUEMA).toBe(1);
    expect(Object.keys(MIGRACOES)).toEqual([]);
  });

  it('dados já na versão atual voltam iguais', () => {
    const dados = { ...dadosVazios(), anotacoes: [{ id: 'a', texto: 'oi' }] };
    expect(migrar(dados, VERSAO_ESQUEMA)).toEqual(dados);
  });

  it('aplica as migrações em ordem até a versão final', () => {
    const dados = { anotacoes: [{ id: 'a', texto: 'oi' }] };
    expect(migrar(dados, 1, exemplo, 3)).toEqual({ anotacoes: [{ id: 'a', tipo: 'livre', conteudo: 'oi' }] });
    expect(migrar(dados, 2, exemplo, 3)).toEqual({ anotacoes: [{ id: 'a', conteudo: 'oi' }] });
  });

  it('não altera o objeto original', () => {
    const dados = { anotacoes: [{ id: 'a', texto: 'oi' }] };
    migrar(dados, 1, exemplo, 3);
    expect(dados).toEqual({ anotacoes: [{ id: 'a', texto: 'oi' }] });
  });

  it('recusa dados de uma versão mais nova que a do app', () => {
    expect(() => migrar(dadosVazios(), VERSAO_ESQUEMA + 1)).toThrow(/mais nova/);
  });

  it('recusa versão inválida e migração faltando', () => {
    expect(() => migrar(dadosVazios(), 0)).toThrow(/inválida/);
    expect(() => migrar(dadosVazios(), '1')).toThrow(/inválida/);
    expect(() => migrar({}, 1, { 3: (d) => d }, 3)).toThrow(/versão 2/);
  });
});

describe('esquema', () => {
  it('backup inclui os stores do usuário e não a sessão ativa', () => {
    expect(STORES_DO_USUARIO).toContain('agendamentos');
    expect(STORES_DO_USUARIO).toContain('modelos');
    expect(STORES_DO_USUARIO).not.toContain('sessaoAtiva');
    expect(Object.keys(dadosVazios())).toEqual(STORES_DO_USUARIO);
  });
});
