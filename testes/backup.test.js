import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  montarBackup,
  nomeDoArquivo,
  prepararExportacao,
  lerArquivoDeBackup,
  aplicarImportacao,
  resumir,
  ErroBackup,
} from '../dados/backup.js';
import { abrirBanco, fecharBanco, lerTudo, gravarTudo } from '../dados/banco.js';
import { dadosVazios, VERSAO_ESQUEMA } from '../dados/esquema.js';
import { rotinas } from '../dados/rotinas.js';

// Um conjunto pequeno de dados realistas.
function dadosExemplo() {
  return {
    ...dadosVazios(),
    rotinas: [{ id: 'r1', modalidade: 'bjj', diaSemana: 1, hora: '19:00', duracaoPrevistaMin: 90, contexto: 'aula', titulo: 'Aula', ativa: true, vigenteDesde: '2026-12-01' }],
    agendamentos: [
      { id: 'a1', data: '2026-12-14', hora: '19:00', modalidade: 'bjj', origem: 'rotina', rotinaId: 'r1', chaveOcorrencia: 'r1|2026-12-14', editado: false, estado: 'pendente' },
      { id: 'a2', data: '2026-12-14', hora: '07:00', modalidade: 'boxe', origem: 'extra', editado: false, estado: 'pendente' },
    ],
    sessoes: [{ id: 's1', data: '2026-12-12', horaInicio: '10:00', modalidade: 'bjj', duracaoMin: 90, intensidade: 7, criadaEm: 1, editadaEm: 1 }],
    checkins: [{ data: '2026-12-12', energia: 4, dor: 'leve' }],
    anotacoes: [{ id: 'n1', data: '2026-12-12', texto: '<img src=x onerror=alert(1)> passagem de guarda' }],
    configuracoes: [{ id: 'config', lembreteBackupDias: 7, ultimoBackupEm: null }],
  };
}

const textoDe = (objeto) => JSON.stringify(objeto);
const backupValido = () => montarBackup(dadosExemplo(), 1765584000000);

describe('montarBackup', () => {
  it('tem app, versão, data e todos os stores do usuário', () => {
    const b = backupValido();
    expect(b.app).toBe('luta-track');
    expect(b.versaoEsquema).toBe(VERSAO_ESQUEMA);
    expect(b.exportadoEm).toBe(1765584000000);
    expect(Object.keys(b.dados)).toEqual(Object.keys(dadosVazios()));
    expect(b.dados).not.toHaveProperty('sessaoAtiva');
  });

  it('nome do arquivo usa data e hora locais (23h30 continua no mesmo dia)', () => {
    expect(nomeDoArquivo(new Date(2026, 11, 12, 23, 30).getTime())).toBe('luta-track-backup-2026-12-12-2330.json');
  });
});

describe('lerArquivoDeBackup: arquivos válidos', () => {
  it('aceita um backup válido e devolve os dados', () => {
    const lido = lerArquivoDeBackup(textoDe(backupValido()));
    expect(lido.versaoOriginal).toBe(VERSAO_ESQUEMA);
    expect(lido.dados).toEqual(dadosExemplo());
  });

  it('stores ausentes viram listas vazias e chaves desconhecidas são ignoradas', () => {
    const b = { app: 'luta-track', versaoEsquema: 1, exportadoEm: 1, dados: { rotinas: [], sessaoAtiva: [{ id: 'x' }], outraCoisa: 5 } };
    const lido = lerArquivoDeBackup(textoDe(b));
    expect(lido.dados).toEqual(dadosVazios());
  });

  it('converte backup antigo com as migrações', () => {
    const antigo = { app: 'luta-track', versaoEsquema: 1, exportadoEm: 1, dados: { anotacoes: [{ id: 'n1', data: '2026-12-12', texto: 'oi' }] } };
    const migracoes = { 2: (d) => ({ ...d, anotacoes: d.anotacoes.map((a) => ({ ...a, tipo: 'livre' })) }) };
    const lido = lerArquivoDeBackup(textoDe(antigo), migracoes, 2);
    expect(lido.versaoOriginal).toBe(1);
    expect(lido.dados.anotacoes[0].tipo).toBe('livre');
  });
});

describe('lerArquivoDeBackup: arquivos ruins', () => {
  const casos = [
    ['vazio', '', /vazio/],
    ['JSON corrompido', '{"app": "luta-track", "dados": {', /corrompido/],
    ['texto qualquer', 'olá', /corrompido/],
    ['lista em vez de objeto', '[]', /não é um backup/],
    ['outro app', textoDe({ app: 'outro-app', versaoEsquema: 1, exportadoEm: 1, dados: {} }), /não é um backup/],
    ['sem versão', textoDe({ app: 'luta-track', exportadoEm: 1, dados: {} }), /versão válida/],
    ['versão mais nova', textoDe({ app: 'luta-track', versaoEsquema: VERSAO_ESQUEMA + 1, exportadoEm: 1, dados: {} }), /mais nova/],
    ['sem data de exportação', textoDe({ app: 'luta-track', versaoEsquema: 1, dados: {} }), /quando foi feito/],
    ['sem dados', textoDe({ app: 'luta-track', versaoEsquema: 1, exportadoEm: 1 }), /parte de dados/],
    ['store que não é lista', textoDe({ app: 'luta-track', versaoEsquema: 1, exportadoEm: 1, dados: { sessoes: {} } }), /corrompida/],
    ['registro que não é objeto', textoDe({ app: 'luta-track', versaoEsquema: 1, exportadoEm: 1, dados: { sessoes: [5] } }), /inválidos/],
    ['registro sem id', textoDe({ app: 'luta-track', versaoEsquema: 1, exportadoEm: 1, dados: { rotinas: [{ ativa: true }] } }), /sem identificação/],
    ['ids repetidos', textoDe({ app: 'luta-track', versaoEsquema: 1, exportadoEm: 1, dados: { rotinas: [{ id: 'r' }, { id: 'r' }] } }), /repetidos/],
    ['data inválida', textoDe({ app: 'luta-track', versaoEsquema: 1, exportadoEm: 1, dados: { sessoes: [{ id: 's', data: '12/12/2026' }] } }), /data inválida/],
    ['check-in sem data', textoDe({ app: 'luta-track', versaoEsquema: 1, exportadoEm: 1, dados: { checkins: [{ energia: 3 }] } }), /sem identificação/],
    ['configurações estranhas', textoDe({ app: 'luta-track', versaoEsquema: 1, exportadoEm: 1, dados: { configuracoes: [{ id: 'outra' }] } }), /configurações/],
  ];
  for (const [nome, texto, mensagem] of casos) {
    it(`recusa: ${nome}`, () => {
      expect(() => lerArquivoDeBackup(texto)).toThrow(ErroBackup);
      expect(() => lerArquivoDeBackup(texto)).toThrow(mensagem);
    });
  }
});

describe('resumir', () => {
  it('conta os registros para a prévia', () => {
    expect(resumir(dadosExemplo())).toEqual({ rotinas: 1, agendamentos: 2, sessoes: 1, checkins: 1, anotacoes: 1 });
  });
});

describe('exportar e importar no banco', () => {
  let n = 0;
  beforeEach(async () => {
    await abrirBanco({ nome: `backup-${++n}` });
  });
  afterEach(() => fecharBanco());

  it('exportar, apagar, importar e confirmar devolve tudo igual', async () => {
    await gravarTudo(dadosExemplo());
    const { texto } = await prepararExportacao(1765584000000);

    await gravarTudo(dadosVazios()); // apaga tudo
    expect(await rotinas.contar()).toBe(0);

    const lido = lerArquivoDeBackup(texto);
    await aplicarImportacao(lido.dados);
    expect(await lerTudo()).toEqual(dadosExemplo());
  });

  it('importação com conflito não altera nada', async () => {
    await gravarTudo(dadosExemplo());
    const conflitante = {
      ...dadosVazios(),
      agendamentos: [
        { id: 'x1', data: '2026-12-20', chaveOcorrencia: 'r1|2026-12-20' },
        { id: 'x2', data: '2026-12-20', chaveOcorrencia: 'r1|2026-12-20' },
      ],
    };
    // Passa na leitura (ids diferentes), mas o índice único recusa na gravação.
    const lido = lerArquivoDeBackup(textoDe(montarBackup(conflitante, 1)));
    await expect(aplicarImportacao(lido.dados)).rejects.toThrow(/Nada foi alterado/);
    expect(await lerTudo()).toEqual(dadosExemplo());
  });
});
