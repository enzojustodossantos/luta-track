// Registro de sessões num IndexedDB simulado.
import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { abrirBanco, fecharBanco } from '../dados/banco.js';
import { agendamentos } from '../dados/agendamentos.js';
import { sessoes } from '../dados/sessoes.js';
import { anotacoes } from '../dados/anotacoes.js';
import { adicionarExtra, naoRealizado } from '../dados/agenda.js';
import { concluirAgendamento, registrarAvulsa, editarSessaoSalva, excluirSessao } from '../dados/registro.js';
import { cargaDaSessao } from '../dominio/carga.js';

let contador = 0;
beforeEach(() => abrirBanco({ nome: `registro-${++contador}` }));
afterEach(() => fecharBanco());

const extra = () => adicionarExtra({ data: '2026-12-13', hora: '18:00', modalidade: 'boxe', contexto: 'sozinho', duracaoPrevistaMin: 45 });

describe('concluir', () => {
  it('cria a sessão e conclui o agendamento juntos', async () => {
    const ag = await extra();
    const s = await concluirAgendamento(ag.id, { duracaoMin: 50, intensidade: 7, nota: '' });
    expect((await agendamentos.obter(ag.id)).estado).toBe('concluido');
    expect(await sessoes.porAgendamento(ag.id)).toEqual(s);
    expect(cargaDaSessao(s)).toBe(350);
  });

  it('registro atrasado: não realizado vira concluído', async () => {
    const ag = await extra();
    await naoRealizado(ag.id);
    await concluirAgendamento(ag.id, { duracaoMin: 45, intensidade: 5 });
    expect((await agendamentos.obter(ag.id)).estado).toBe('concluido');
  });

  it('sem intensidade não grava nada', async () => {
    const ag = await extra();
    await expect(concluirAgendamento(ag.id, { duracaoMin: 45, intensidade: null })).rejects.toThrow(/intensidade/);
    expect((await agendamentos.obter(ag.id)).estado).toBe('pendente');
    expect(await sessoes.contar()).toBe(0);
  });

  it('concluir duas vezes é recusado e não cria segunda sessão', async () => {
    const ag = await extra();
    await concluirAgendamento(ag.id, { duracaoMin: 45, intensidade: 5 });
    await expect(concluirAgendamento(ag.id, { duracaoMin: 45, intensidade: 5 })).rejects.toThrow();
    expect(await sessoes.contar()).toBe(1);
  });

  it('se gravar a sessão falhar, o agendamento não fica concluído', async () => {
    const ag = await extra();
    // Uma sessão "órfã" que já usa esse agendamentoId faz o índice único recusar a nova.
    await sessoes.salvar({ id: 'velha', agendamentoId: ag.id, data: '2026-12-13' });
    await expect(concluirAgendamento(ag.id, { duracaoMin: 45, intensidade: 5 })).rejects.toThrow();
    expect((await agendamentos.obter(ag.id)).estado).toBe('pendente');
  });
});

describe('avulsa, editar e excluir', () => {
  const campos = { data: '2026-12-13', horaInicio: '07:00', modalidade: 'mma', contexto: 'sozinho', duracaoMin: 30, intensidade: 8, nota: '' };

  it('primeiraData devolve a sessão mais antiga', async () => {
    expect(await sessoes.primeiraData()).toBeNull();
    await registrarAvulsa({ ...campos, data: '2026-12-10' });
    await registrarAvulsa({ ...campos, data: '2026-11-02' });
    await registrarAvulsa({ ...campos, data: '2026-12-01' });
    expect(await sessoes.primeiraData()).toBe('2026-11-02');
  });

  it('avulsa fica sem agendamento, e várias avulsas convivem', async () => {
    await registrarAvulsa(campos);
    await registrarAvulsa(campos);
    expect((await sessoes.listar()).map((s) => s.agendamentoId)).toEqual([null, null]);
  });

  it('editar muda a carga', async () => {
    const s = await registrarAvulsa(campos);
    const e = await editarSessaoSalva(s.id, { intensidade: 4 });
    expect(cargaDaSessao(e)).toBe(120);
    expect(e.editadaEm).toBeTypeOf('number');
  });

  it('excluir volta o agendamento para pendente e mantém as anotações sem ligação', async () => {
    const ag = await extra();
    const s = await concluirAgendamento(ag.id, { duracaoMin: 45, intensidade: 5 });
    await anotacoes.salvar({ id: 'n1', data: '2026-12-13', texto: 'jab mais solto', sessaoId: s.id });

    await excluirSessao(s.id);
    expect(await sessoes.obter(s.id)).toBeUndefined();
    expect((await agendamentos.obter(ag.id)).estado).toBe('pendente');
    const nota = await anotacoes.obter('n1');
    expect(nota.texto).toBe('jab mais solto');
    expect(nota).not.toHaveProperty('sessaoId');

    // E dá para concluir de novo.
    await concluirAgendamento(ag.id, { duracaoMin: 45, intensidade: 6 });
    expect((await agendamentos.obter(ag.id)).estado).toBe('concluido');
  });
});
