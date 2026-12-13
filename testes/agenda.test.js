// Operações da agenda num IndexedDB simulado.
import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { abrirBanco, fecharBanco } from '../dados/banco.js';
import { agendamentos } from '../dados/agendamentos.js';
import { rotinas } from '../dados/rotinas.js';
import { sincronizarAgenda, salvarRotinas, adicionarExtra, editar, cancelarAgendamento, naoRealizado, reagendarAgendamento, desfazer } from '../dados/agenda.js';
import { criarRotinas, editarRotina, pausarRotina, reativarRotina, encerrarRotina } from '../dominio/rotinas.js';

const HOJE = '2026-12-13'; // domingo
let contador = 0;
beforeEach(() => abrirBanco({ nome: `agenda-${++contador}` }));
afterEach(() => fecharBanco());

let n = 0;
const novaRotina = (dias = [1]) =>
  criarRotinas({ modalidade: 'bjj', dias, hora: '19:00', duracaoPrevistaMin: 90, contexto: 'aula', titulo: '' }, { hoje: HOJE, gerarId: () => `r${++n}` });

const datas = async () => (await agendamentos.listar()).map((a) => `${a.data} ${a.hora} ${a.estado}`).sort();

describe('rotina e agenda', () => {
  it('criar a rotina já gera a agenda, e sincronizar de novo não duplica', async () => {
    await salvarRotinas(novaRotina([1, 3]), HOJE);
    expect(await datas()).toEqual(['2026-12-14 19:00 pendente', '2026-12-16 19:00 pendente', '2026-12-21 19:00 pendente', '2026-12-23 19:00 pendente']);
    expect(await sincronizarAgenda(HOJE)).toBe(0);
    expect(await agendamentos.contar()).toBe(4);
  });

  it('dias depois, sincronizar completa a janela sem criar dias passados', async () => {
    await salvarRotinas(novaRotina([1]), HOJE);
    expect(await sincronizarAgenda('2026-12-30')).toBe(2); // 04/01 e 11/01
    expect(await datas()).toEqual([
      '2026-12-14 19:00 pendente',
      '2026-12-21 19:00 pendente',
      '2027-01-04 19:00 pendente',
      '2027-01-11 19:00 pendente',
    ]);
  });

  it('trocar o dia move os futuros pendentes e mantém editados e passados', async () => {
    const r = { ...novaRotina([1])[0], vigenteDesde: '2026-12-01' };
    await salvarRotinas([r], '2026-12-06'); // gera 07/12 (vai ficar no passado), 14/12
    const lista = await agendamentos.listar();
    const dia14 = lista.find((a) => a.data === '2026-12-14');
    await editar(dia14.id, { hora: '18:00' });

    await salvarRotinas([editarRotina(r, { diaSemana: 3 })], HOJE);
    expect(await datas()).toEqual([
      '2026-12-07 19:00 pendente', // passado: fica
      '2026-12-14 18:00 pendente', // editado: fica
      '2026-12-16 19:00 pendente', // novos na quarta
      '2026-12-23 19:00 pendente',
    ]);
  });

  it('pausar apaga os futuros pendentes; cancelado fica; reativar volta', async () => {
    const [r] = novaRotina([1]);
    await salvarRotinas([r], HOJE);
    const [primeiro] = (await agendamentos.listar()).sort((a, b) => a.data.localeCompare(b.data));
    await cancelarAgendamento(primeiro.id);

    await salvarRotinas([pausarRotina(r)], HOJE);
    expect(await datas()).toEqual(['2026-12-14 19:00 cancelado']);

    await salvarRotinas([reativarRotina(pausarRotina(r))], HOJE);
    // 14/12 continua ocupado pelo cancelado; 21/12 volta.
    expect(await datas()).toEqual(['2026-12-14 19:00 cancelado', '2026-12-21 19:00 pendente']);

    await salvarRotinas([encerrarRotina(r, HOJE)], HOJE);
    expect(await datas()).toEqual(['2026-12-14 19:00 cancelado']);
    expect((await rotinas.obter(r.id)).vigenteAte).toBe('2026-12-12');
  });
});

describe('estados no banco', () => {
  const extra = () => adicionarExtra({ data: '2026-12-14', hora: '07:00', modalidade: 'boxe', contexto: 'sozinho', duracaoPrevistaMin: 45 });

  it('extra no mesmo dia de uma aula fica separado', async () => {
    await salvarRotinas(novaRotina([1]), HOJE);
    await extra();
    expect((await agendamentos.porData('2026-12-14')).map((a) => a.origem).sort()).toEqual(['extra', 'rotina']);
  });

  it('reagendar grava os dois ligados; desfazer volta e apaga o novo', async () => {
    const ag = await extra();
    const { novo } = await reagendarAgendamento(ag.id, { data: '2026-12-15', hora: '07:00' });
    expect((await agendamentos.obter(ag.id)).reagendadoParaId).toBe(novo.id);
    expect((await agendamentos.obter(novo.id)).reagendadoDeId).toBe(ag.id);

    await desfazer(ag.id);
    expect((await agendamentos.obter(ag.id)).estado).toBe('pendente');
    expect(await agendamentos.obter(novo.id)).toBeUndefined();
  });

  it('voltar ao original a partir do agendamento novo', async () => {
    const ag = await extra();
    const { novo } = await reagendarAgendamento(ag.id, { data: '2026-12-15', hora: '07:00' });
    await desfazer((await agendamentos.obter(novo.id)).reagendadoDeId);
    expect((await agendamentos.obter(ag.id)).estado).toBe('pendente');
    expect(await agendamentos.contar()).toBe(1);
  });

  it('desfazer bloqueado não altera nada', async () => {
    const ag = await extra();
    const { novo } = await reagendarAgendamento(ag.id, { data: '2026-12-15', hora: '07:00' });
    await naoRealizado(novo.id);
    await expect(desfazer(ag.id)).rejects.toThrow(/Não realizado/);
    expect((await agendamentos.obter(ag.id)).estado).toBe('reagendado');
    expect((await agendamentos.obter(novo.id)).estado).toBe('nao-realizado');
  });

  it('reagendar com dados inválidos não grava nada', async () => {
    const ag = await extra();
    await expect(reagendarAgendamento(ag.id, { data: '2026-13-01', hora: '07:00' })).rejects.toThrow();
    expect(await agendamentos.contar()).toBe(1);
    expect((await agendamentos.obter(ag.id)).estado).toBe('pendente');
  });

  it('transição proibida é recusada', async () => {
    const ag = await extra();
    await naoRealizado(ag.id);
    await expect(cancelarAgendamento(ag.id)).rejects.toThrow();
  });
});
