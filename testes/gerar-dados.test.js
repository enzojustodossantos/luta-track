// O arquivo de dados de teste precisa passar pela mesma validação da importação.
import { describe, it, expect } from 'vitest';
import { gerarDados } from '../scripts/gerar-dados.js';
import { montarBackup, lerArquivoDeBackup } from '../dados/backup.js';
import { contaComoFalta } from '../dominio/estados.js';

const HOJE = '2026-12-13';

describe('gerador de dados de teste', () => {
  const dados = gerarDados({ hoje: HOJE });

  it('tem cerca de 400 sessões em 1 ano', () => {
    expect(dados.sessoes.length).toBeGreaterThan(350);
    expect(dados.sessoes.length).toBeLessThan(450);
    expect(dados.sessoes.every((s) => s.data >= '2025-12-14' && s.data < HOJE)).toBe(true);
  });

  it('passa pela validação da importação', () => {
    const lido = lerArquivoDeBackup(JSON.stringify(montarBackup(dados)));
    expect(lido.dados.sessoes).toHaveLength(dados.sessoes.length);
  });

  it('cada sessão ligada aponta para um agendamento concluído, sem repetir', () => {
    const porId = new Map(dados.agendamentos.map((a) => [a.id, a]));
    const ligadas = dados.sessoes.filter((s) => s.agendamentoId);
    expect(new Set(ligadas.map((s) => s.agendamentoId)).size).toBe(ligadas.length);
    for (const s of ligadas) expect(porId.get(s.agendamentoId)?.estado).toBe('concluido');
    // E todo concluído tem a sua sessão.
    const concluidos = dados.agendamentos.filter((a) => a.estado === 'concluido');
    expect(concluidos.length).toBe(ligadas.length);
  });

  it('tem faltas, cancelados e pendências recentes, e chaves de ocorrência únicas', () => {
    expect(dados.agendamentos.some(contaComoFalta)).toBe(true);
    expect(dados.agendamentos.some((a) => a.estado === 'cancelado')).toBe(true);
    expect(dados.agendamentos.some((a) => a.estado === 'pendente' && a.data < HOJE)).toBe(true);
    const chaves = dados.agendamentos.map((a) => a.chaveOcorrencia).filter(Boolean);
    expect(new Set(chaves).size).toBe(chaves.length);
  });

  it('a mesma semente gera os mesmos dados', () => {
    expect(JSON.stringify(gerarDados({ hoje: HOJE }))).toBe(JSON.stringify(dados));
  });
});
