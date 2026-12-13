import { describe, it, expect } from 'vitest';
import {
  ESTADOS,
  podeIrPara,
  contaComoFalta,
  estaSemRegistro,
  acoesPermitidas,
  concluir,
  marcarNaoRealizado,
  cancelar,
  desfazerCancelamento,
  voltarParaPendente,
  reagendar,
  desfazerReagendamento,
} from '../dominio/estados.js';

const base = { id: 'x', data: '2026-12-14', hora: '19:00', modalidade: 'bjj', contexto: 'aula', duracaoPrevistaMin: 90, origem: 'rotina', rotinaId: 'r', chaveOcorrencia: 'r|2026-12-14', editado: false, estado: 'pendente' };
const gerarId = () => 'novo';
const com = (estado) => ({ ...base, estado });

describe('transições', () => {
  it('pendente vai para os quatro estados', () => {
    for (const e of ['concluido', 'nao-realizado', 'cancelado', 'reagendado']) expect(podeIrPara(base, e)).toBe(true);
  });

  it('não realizado só vai para concluído (registro atrasado)', () => {
    const nr = marcarNaoRealizado(base);
    expect(concluir(nr).estado).toBe('concluido');
    expect(() => cancelar(nr)).toThrow();
    expect(() => reagendar(nr, { data: '2026-12-15', hora: '19:00' }, { gerarId })).toThrow();
  });

  it('concluído não vai para não realizado, cancelado nem reagendado', () => {
    const c = concluir(base);
    expect(() => marcarNaoRealizado(c)).toThrow();
    expect(() => cancelar(c)).toThrow();
    expect(() => reagendar(c, { data: '2026-12-15', hora: '19:00' }, { gerarId })).toThrow();
  });

  it('concluído volta a pendente quando a sessão é excluída', () => {
    expect(voltarParaPendente(concluir(base)).estado).toBe('pendente');
    expect(() => voltarParaPendente(cancelar(base))).toThrow();
  });

  it('cancelado pode ser desfeito e perde o motivo', () => {
    const c = cancelar(base, '  academia fechada ');
    expect(c).toMatchObject({ estado: 'cancelado', motivo: 'academia fechada' });
    const volta = desfazerCancelamento(c);
    expect(volta.estado).toBe('pendente');
    expect(volta).not.toHaveProperty('motivo');
  });

  it('motivo vazio não é gravado', () => {
    expect(marcarNaoRealizado(base, '   ')).not.toHaveProperty('motivo');
  });

  it('as ações mostradas seguem as transições', () => {
    expect(acoesPermitidas(base)).toEqual(['concluir', 'nao-realizado', 'cancelar', 'reagendar', 'editar']);
    expect(acoesPermitidas(com('nao-realizado'))).toEqual(['concluir']);
    expect(acoesPermitidas(com('cancelado'))).toEqual(['desfazer']);
    expect(acoesPermitidas(com('reagendado'))).toEqual(['desfazer']);
    expect(acoesPermitidas(com('concluido'))).toEqual([]);
    const { novo } = reagendar(base, { data: '2026-12-15', hora: '20:00' }, { gerarId });
    expect(acoesPermitidas(novo)).toContain('voltar-original');
    expect(acoesPermitidas(cancelar(novo))).not.toContain('voltar-original');
  });
});

describe('faltas e sem registro', () => {
  it('só "não realizado" conta como falta', () => {
    for (const e of Object.values(ESTADOS)) expect(contaComoFalta(com(e))).toBe(e === 'nao-realizado');
  });

  it('passado e pendente fica "sem registro", não falta', () => {
    expect(estaSemRegistro(base, '2026-12-15')).toBe(true);
    expect(estaSemRegistro(base, '2026-12-14')).toBe(false); // hoje ainda não
    expect(estaSemRegistro(com('cancelado'), '2026-12-15')).toBe(false);
    expect(contaComoFalta(base)).toBe(false);
  });
});

describe('reagendar e desfazer', () => {
  it('cria o novo ligado ao original, sem chave de ocorrência', () => {
    const { original, novo } = reagendar(base, { data: '2026-12-15', hora: '20:00' }, { gerarId });
    expect(original).toMatchObject({ estado: 'reagendado', reagendadoParaId: 'novo', chaveOcorrencia: 'r|2026-12-14' });
    expect(novo).toMatchObject({ id: 'novo', data: '2026-12-15', hora: '20:00', origem: 'reagendamento', estado: 'pendente', reagendadoDeId: 'x', modalidade: 'bjj', duracaoPrevistaMin: 90 });
    expect(novo).not.toHaveProperty('chaveOcorrencia');
    expect(novo).not.toHaveProperty('rotinaId');
  });

  it('recusa a mesma data e hora, ou data inválida', () => {
    expect(() => reagendar(base, { data: base.data, hora: base.hora }, { gerarId })).toThrow(/outra/);
    expect(() => reagendar(base, { data: '', hora: '20:00' }, { gerarId })).toThrow(/data/);
  });

  it('desfazer volta o original e apaga o novo pendente', () => {
    const { original, novo } = reagendar(base, { data: '2026-12-15', hora: '20:00' }, { gerarId });
    const r = desfazerReagendamento(original, novo);
    expect(r.apagarId).toBe('novo');
    expect(r.original.estado).toBe('pendente');
    expect(r.original).not.toHaveProperty('reagendadoParaId');
  });

  it('desfazer é bloqueado se o novo já mudou de estado', () => {
    const { original, novo } = reagendar(base, { data: '2026-12-15', hora: '20:00' }, { gerarId });
    expect(() => desfazerReagendamento(original, concluir(novo))).toThrow(/Concluído/);
    expect(() => desfazerReagendamento(original, cancelar(novo))).toThrow(/Cancelado/);
  });

  it('desfazer funciona se o novo não existe mais', () => {
    const { original } = reagendar(base, { data: '2026-12-15', hora: '20:00' }, { gerarId });
    expect(desfazerReagendamento(original, undefined)).toMatchObject({ apagarId: null, original: { estado: 'pendente' } });
  });
});
