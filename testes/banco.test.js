// Testes do banco com um IndexedDB simulado (fake-indexeddb), que roda no computador.
import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { abrirBanco, fecharBanco, banco, lerTudo, gravarTudo, lerVersaoEsquema } from '../dados/banco.js';
import { dadosVazios, VERSAO_ESQUEMA } from '../dados/esquema.js';
import { agendamentos } from '../dados/agendamentos.js';
import { sessoes } from '../dados/sessoes.js';
import { checkins } from '../dados/checkins.js';
import { configuracoes } from '../dados/configuracoes.js';
import { rotinas } from '../dados/rotinas.js';

let contador = 0;
// Cada teste usa um banco com nome novo, para começar do zero.
const nomeNovo = () => `teste-${++contador}`;

beforeEach(async () => {
  await abrirBanco({ nome: nomeNovo() });
});
afterEach(() => fecharBanco());

describe('estrutura', () => {
  it('cria os stores da V1a e da V1b', () => {
    const nomes = [...banco().objectStoreNames];
    for (const n of ['rotinas', 'agendamentos', 'sessoes', 'checkins', 'anotacoes', 'configuracoes', 'modelos', 'sessaoAtiva', 'meta']) {
      expect(nomes).toContain(n);
    }
  });

  it('banco novo nasce na versão atual do esquema', async () => {
    expect(await lerVersaoEsquema()).toBe(VERSAO_ESQUEMA);
  });
});

describe('índices', () => {
  it('chaveOcorrencia não deixa gerar a mesma ocorrência duas vezes', async () => {
    await agendamentos.salvar({ id: 'a1', data: '2026-12-14', chaveOcorrencia: 'r1|2026-12-14' });
    await expect(agendamentos.salvar({ id: 'a2', data: '2026-12-14', chaveOcorrencia: 'r1|2026-12-14' })).rejects.toThrow();
  });

  it('extras e reagendados (sem chaveOcorrencia) não colidem entre si', async () => {
    await agendamentos.salvar({ id: 'e1', data: '2026-12-14' });
    await agendamentos.salvar({ id: 'e2', data: '2026-12-14' });
    await agendamentos.salvar({ id: 'e3', data: '2026-12-14', chaveOcorrencia: null });
    await agendamentos.salvar({ id: 'e4', data: '2026-12-14', chaveOcorrencia: null });
    expect(await agendamentos.porData('2026-12-14')).toHaveLength(4);
  });

  it('um agendamento tem no máximo uma sessão; avulsas não colidem', async () => {
    await sessoes.salvar({ id: 's1', data: '2026-12-12', agendamentoId: 'a1' });
    await expect(sessoes.salvar({ id: 's2', data: '2026-12-12', agendamentoId: 'a1' })).rejects.toThrow();
    await sessoes.salvar({ id: 's3', data: '2026-12-12' });
    await sessoes.salvar({ id: 's4', data: '2026-12-12' });
    expect((await sessoes.porAgendamento('a1')).id).toBe('s1');
  });

  it('busca por período inclui as duas pontas', async () => {
    for (const data of ['2026-12-01', '2026-12-07', '2026-12-08', '2026-12-14', '2026-12-15']) {
      await sessoes.salvar({ id: data, data });
    }
    const achadas = (await sessoes.porPeriodo('2026-12-07', '2026-12-14')).map((s) => s.data);
    expect(achadas).toEqual(['2026-12-07', '2026-12-08', '2026-12-14']);
  });
});

describe('repositórios', () => {
  it('check-in é um por dia (a data é a chave)', async () => {
    await checkins.salvar({ data: '2026-12-12', energia: 3, dor: 'leve' });
    await checkins.salvar({ data: '2026-12-12', energia: 4, dor: 'nenhuma' });
    expect(await checkins.contar()).toBe(1);
    expect((await checkins.obter('2026-12-12')).energia).toBe(4);
  });

  it('configurações começam com os padrões e mudam só o informado', async () => {
    expect((await configuracoes.obter()).lembreteBackupDias).toBe(7);
    await configuracoes.atualizar({ ultimoBackupEm: 123 });
    const c = await configuracoes.obter();
    expect(c.ultimoBackupEm).toBe(123);
    expect(c.lembreteBackupDias).toBe(7);
  });

  it('lista só as rotinas ativas', async () => {
    await rotinas.salvar({ id: 'r1', ativa: true });
    await rotinas.salvar({ id: 'r2', ativa: false });
    expect((await rotinas.listarAtivas()).map((r) => r.id)).toEqual(['r1']);
  });
});

describe('lerTudo e gravarTudo', () => {
  it('gravar e ler devolve os mesmos dados', async () => {
    const dados = {
      ...dadosVazios(),
      rotinas: [{ id: 'r1', ativa: true }],
      agendamentos: [{ id: 'a1', data: '2026-12-14', chaveOcorrencia: 'r1|2026-12-14' }],
      checkins: [{ data: '2026-12-12', energia: 4, dor: 'leve' }],
    };
    await gravarTudo(dados);
    expect(await lerTudo()).toEqual(dados);
  });

  it('apaga o que existia antes', async () => {
    await rotinas.salvar({ id: 'velha', ativa: true });
    await gravarTudo({ ...dadosVazios(), rotinas: [{ id: 'nova', ativa: true }] });
    expect((await rotinas.listar()).map((r) => r.id)).toEqual(['nova']);
  });

  it('se um registro falhar, nada é gravado e os dados anteriores ficam intactos', async () => {
    await rotinas.salvar({ id: 'original', ativa: true });
    const ruins = {
      ...dadosVazios(),
      rotinas: [{ id: 'nova', ativa: true }],
      // Duas ocorrências iguais: o índice único faz a transação falhar.
      agendamentos: [
        { id: 'a1', data: '2026-12-14', chaveOcorrencia: 'r1|2026-12-14' },
        { id: 'a2', data: '2026-12-14', chaveOcorrencia: 'r1|2026-12-14' },
      ],
    };
    await expect(gravarTudo(ruins)).rejects.toThrow();
    expect((await rotinas.listar()).map((r) => r.id)).toEqual(['original']);
    expect(await agendamentos.contar()).toBe(0);
  });
});

describe('migração ao abrir o app', () => {
  it('converte os dados quando o aparelho está numa versão antiga', async () => {
    const nome = nomeNovo();
    // Aparelho com dados da "versão 1".
    await abrirBanco({ nome, versaoEsquema: 1 });
    await gravarTudo({ ...dadosVazios(), anotacoes: [{ id: 'n1', data: '2026-12-12', texto: 'oi' }] }, banco(), 1);
    fecharBanco();

    // App novo, na "versão 2", com uma migração que acrescenta o tipo.
    const migracoes = { 2: (d) => ({ ...d, anotacoes: d.anotacoes.map((a) => ({ ...a, tipo: 'livre' })) }) };
    await abrirBanco({ nome, versaoEsquema: 2, migracoes });
    expect(await lerVersaoEsquema()).toBe(2);
    expect((await lerTudo()).anotacoes).toEqual([{ id: 'n1', data: '2026-12-12', texto: 'oi', tipo: 'livre' }]);
  });

  it('recusa abrir dados de uma versão mais nova que o app', async () => {
    const nome = nomeNovo();
    await abrirBanco({ nome, versaoEsquema: 3 });
    fecharBanco();
    await expect(abrirBanco({ nome, versaoEsquema: 2 })).rejects.toThrow(/mais nova/);
  });
});
