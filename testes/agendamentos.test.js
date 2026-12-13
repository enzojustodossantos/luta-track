import { describe, it, expect } from 'vitest';
import {
  JANELA_DIAS,
  chaveOcorrencia,
  rotinaValeNaData,
  gerarOcorrencias,
  planejarSincronizacao,
  planejarMudancaDeRotina,
  criarExtra,
  editarAgendamento,
  ordenarAgendamentos,
} from '../dominio/agendamentos.js';
import { editarRotina, pausarRotina, reativarRotina, encerrarRotina } from '../dominio/rotinas.js';
import { diaSemana } from '../dominio/datas.js';

const HOJE = '2026-12-13'; // domingo
let n = 0;
const gerarId = () => `a${++n}`;

// BJJ segunda (1) e quarta (3) não existem numa rotina só: cada rotina tem um dia.
const rotinaSeg = { id: 'r-seg', modalidade: 'bjj', diaSemana: 1, hora: '19:00', duracaoPrevistaMin: 90, contexto: 'aula', titulo: 'Aula', ativa: true, vigenteDesde: '2026-12-01' };

describe('geração da agenda', () => {
  it('domingo é o dia 0', () => {
    expect(diaSemana(HOJE)).toBe(0);
  });

  it('gera as segundas dos próximos 14 dias, a partir de hoje', () => {
    const novos = gerarOcorrencias(rotinaSeg, { hoje: HOJE, chavesExistentes: new Set(), gerarId });
    expect(novos.map((a) => a.data)).toEqual(['2026-12-14', '2026-12-21']);
    expect(novos[0]).toMatchObject({
      hora: '19:00',
      modalidade: 'bjj',
      contexto: 'aula',
      duracaoPrevistaMin: 90,
      origem: 'rotina',
      rotinaId: 'r-seg',
      chaveOcorrencia: 'r-seg|2026-12-14',
      editado: false,
      estado: 'pendente',
    });
  });

  it('inclui hoje quando a aula é hoje, e a janela tem 14 dias', () => {
    const domingo = { ...rotinaSeg, id: 'r-dom', diaSemana: 0 };
    const datas = gerarOcorrencias(domingo, { hoje: HOJE, chavesExistentes: new Set(), gerarId }).map((a) => a.data);
    expect(datas).toEqual(['2026-12-13', '2026-12-20']); // 27/12 seria o 15º dia
    expect(JANELA_DIAS).toBe(14);
  });

  it('nunca gera dias passados (app fechado por semanas)', () => {
    const datas = gerarOcorrencias(rotinaSeg, { hoje: HOJE, chavesExistentes: new Set(), gerarId }).map((a) => a.data);
    expect(datas.every((d) => d >= HOJE)).toBe(true);
  });

  it('não duplica o que já existe', () => {
    const existentes = new Set([chaveOcorrencia('r-seg', '2026-12-14')]);
    expect(gerarOcorrencias(rotinaSeg, { hoje: HOJE, chavesExistentes: existentes, gerarId }).map((a) => a.data)).toEqual(['2026-12-21']);
  });

  it('rotina pausada, encerrada ou que só começa depois não gera', () => {
    expect(rotinaValeNaData(pausarRotina(rotinaSeg), '2026-12-14')).toBe(false);
    expect(rotinaValeNaData(encerrarRotina(rotinaSeg, HOJE), '2026-12-14')).toBe(false);
    expect(rotinaValeNaData({ ...rotinaSeg, vigenteDesde: '2026-12-15' }, '2026-12-14')).toBe(false);
  });

  it('sincronização junta todas as rotinas e ignora o que existe', () => {
    const rotinaQua = { ...rotinaSeg, id: 'r-qua', diaSemana: 3 };
    const existentes = [{ chaveOcorrencia: 'r-qua|2026-12-16' }, { origem: 'extra' }];
    const novos = planejarSincronizacao([rotinaSeg, rotinaQua], existentes, { hoje: HOJE, gerarId });
    expect(novos.map((a) => a.chaveOcorrencia).sort()).toEqual(['r-qua|2026-12-23', 'r-seg|2026-12-14', 'r-seg|2026-12-21']);
  });
});

describe('mudança na rotina', () => {
  // Agenda de uma rotina de segunda com vários casos.
  const agenda = () => [
    { id: 'passado', data: '2026-12-07', estado: 'pendente', editado: false, rotinaId: 'r-seg', chaveOcorrencia: 'r-seg|2026-12-07' },
    { id: 'futuro', data: '2026-12-14', estado: 'pendente', editado: false, rotinaId: 'r-seg', chaveOcorrencia: 'r-seg|2026-12-14' },
    { id: 'editado', data: '2026-12-22', estado: 'pendente', editado: true, rotinaId: 'r-seg', chaveOcorrencia: 'r-seg|2026-12-21' },
    { id: 'cancelado', data: '2026-12-28', estado: 'cancelado', editado: false, rotinaId: 'r-seg', chaveOcorrencia: 'r-seg|2026-12-28' },
  ];

  it('trocar o dia move os futuros pendentes e mantém editados e passados', () => {
    const quarta = editarRotina(rotinaSeg, { diaSemana: 3 });
    const plano = planejarMudancaDeRotina(quarta, agenda(), { hoje: HOJE, gerarId });
    expect(plano.apagarIds).toEqual(['futuro']);
    expect(plano.criar.map((a) => a.data)).toEqual(['2026-12-16', '2026-12-23']);
  });

  it('trocar o horário gera de novo com o horário novo, sem repetir a data editada', () => {
    const plano = planejarMudancaDeRotina(editarRotina(rotinaSeg, { hora: '20:00' }), agenda(), { hoje: HOJE, gerarId });
    expect(plano.apagarIds).toEqual(['futuro']);
    // 21/12 continua ocupada pelo agendamento editado (que foi movido para 22/12).
    expect(plano.criar.map((a) => [a.data, a.hora])).toEqual([['2026-12-14', '20:00']]);
  });

  it('pausar ou encerrar apaga os futuros pendentes e não cria nada', () => {
    for (const rotina of [pausarRotina(rotinaSeg), encerrarRotina(rotinaSeg, HOJE)]) {
      const plano = planejarMudancaDeRotina(rotina, agenda(), { hoje: HOJE, gerarId });
      expect(plano.apagarIds).toEqual(['futuro']);
      expect(plano.criar).toEqual([]);
    }
  });

  it('reativar volta a gerar', () => {
    const pausada = pausarRotina(rotinaSeg);
    const plano = planejarMudancaDeRotina(reativarRotina(pausada), [], { hoje: HOJE, gerarId });
    expect(plano.criar.map((a) => a.data)).toEqual(['2026-12-14', '2026-12-21']);
  });
});

describe('extras e edição', () => {
  const campos = { data: '2026-12-14', hora: '07:00', modalidade: 'boxe', contexto: 'sozinho', duracaoPrevistaMin: 45 };

  it('extra é separado, sem rotina e sem chave', () => {
    const extra = criarExtra(campos, { gerarId });
    expect(extra).toMatchObject({ ...campos, origem: 'extra', estado: 'pendente', editado: false });
    expect(extra).not.toHaveProperty('chaveOcorrencia');
    expect(extra).not.toHaveProperty('rotinaId');
  });

  it('extra recusa campos inválidos', () => {
    expect(() => criarExtra({ ...campos, data: '2026-02-30' }, { gerarId })).toThrow(/data/);
    expect(() => criarExtra({ ...campos, modalidade: '' }, { gerarId })).toThrow(/modalidade/);
  });

  it('editar muda só aquele registro, marca editado e mantém a chave', () => {
    const [ag] = gerarOcorrencias(rotinaSeg, { hoje: HOJE, chavesExistentes: new Set(), gerarId });
    const editado = editarAgendamento(ag, { data: '2026-12-15', hora: '18:00' });
    expect(editado).toMatchObject({ id: ag.id, data: '2026-12-15', hora: '18:00', editado: true, chaveOcorrencia: 'r-seg|2026-12-14', origem: 'rotina' });
  });

  it('só edita pendentes', () => {
    expect(() => editarAgendamento({ ...criarExtra(campos, { gerarId }), estado: 'cancelado' }, { hora: '08:00' })).toThrow(/pendente/);
  });

  it('ordena por data e hora', () => {
    const lista = [
      { id: 'b', data: '2026-12-14', hora: '19:00' },
      { id: 'c', data: '2026-12-15', hora: '06:00' },
      { id: 'a', data: '2026-12-14', hora: '07:00' },
    ];
    expect(ordenarAgendamentos(lista).map((a) => a.id)).toEqual(['a', 'b', 'c']);
  });
});
