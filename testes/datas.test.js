import { describe, it, expect } from 'vitest';
import {
  dataLocal,
  horaLocal,
  ehDataValida,
  ehHoraValida,
  somarDias,
  diasEntre,
  diaSemana,
  inicioSemana,
  listaDeDatas,
  compararDatas,
  formatarDataLonga,
  formatarDataCurta,
  formatarDiaDaSemana,
} from '../dominio/datas.js';

describe('fuso dos testes', () => {
  it('roda no horário de São Paulo (UTC-3)', () => {
    expect(new Date(2026, 11, 12, 12).getTimezoneOffset()).toBe(180);
  });
});

describe('dataLocal', () => {
  it('registro às 23h30 grava a data de hoje, não a de amanhã', () => {
    const as2330 = new Date(2026, 11, 12, 23, 30); // 12/12/2026 23:30 em São Paulo
    expect(dataLocal(as2330)).toBe('2026-12-12');
    // É exatamente o erro que a regra evita: em UTC já é dia 13.
    expect(as2330.toISOString().slice(0, 10)).toBe('2026-12-13');
  });

  it('vale também logo depois da meia-noite e às 21h', () => {
    expect(dataLocal(new Date(2026, 11, 13, 0, 5))).toBe('2026-12-13');
    expect(dataLocal(new Date(2026, 11, 12, 21, 0))).toBe('2026-12-12');
  });

  it('completa mês e dia com zero', () => {
    expect(dataLocal(new Date(2027, 0, 5, 10))).toBe('2027-01-05');
  });
});

describe('horaLocal', () => {
  it('formata HH:MM', () => {
    expect(horaLocal(new Date(2026, 11, 12, 7, 5))).toBe('07:05');
    expect(horaLocal(new Date(2026, 11, 12, 23, 30))).toBe('23:30');
  });
});

describe('validação', () => {
  it('aceita datas reais e recusa as que não existem', () => {
    expect(ehDataValida('2026-12-12')).toBe(true);
    expect(ehDataValida('2028-02-29')).toBe(true); // ano bissexto
    expect(ehDataValida('2026-02-29')).toBe(false);
    expect(ehDataValida('2026-13-01')).toBe(false);
    expect(ehDataValida('12/12/2026')).toBe(false);
    expect(ehDataValida(undefined)).toBe(false);
  });

  it('aceita horas de 00:00 a 23:59', () => {
    expect(ehHoraValida('00:00')).toBe(true);
    expect(ehHoraValida('23:59')).toBe(true);
    expect(ehHoraValida('24:00')).toBe(false);
    expect(ehHoraValida('7:00')).toBe(false);
  });
});

describe('somarDias e diasEntre', () => {
  it('vira mês e ano', () => {
    expect(somarDias('2026-12-31', 1)).toBe('2027-01-01');
    expect(somarDias('2027-03-01', -1)).toBe('2027-02-28');
    expect(somarDias('2026-12-12', 14)).toBe('2026-12-26');
  });

  it('não pula nem repete dia na antiga troca de horário de verão', () => {
    // Em 04/11/2018 São Paulo adiantou o relógio à meia-noite: esse dia não teve 00:00.
    expect(somarDias('2018-11-03', 1)).toBe('2018-11-04');
    expect(somarDias('2018-11-04', 1)).toBe('2018-11-05');
    expect(diasEntre('2018-11-01', '2018-11-10')).toBe(9);
    // Fim do horário de verão (17/02/2018): 23h repetida.
    expect(somarDias('2018-02-17', 1)).toBe('2018-02-18');
  });

  it('conta dias entre datas', () => {
    expect(diasEntre('2026-12-01', '2026-12-12')).toBe(11);
    expect(diasEntre('2026-12-12', '2026-12-01')).toBe(-11);
    expect(diasEntre('2026-12-12', '2026-12-12')).toBe(0);
    expect(diasEntre('2026-01-01', '2027-01-01')).toBe(365);
  });
});

describe('dia da semana (0 = domingo)', () => {
  it('segue o padrão do JavaScript', () => {
    expect(diaSemana('2026-12-13')).toBe(0); // domingo
    expect(diaSemana('2026-12-14')).toBe(1); // segunda
    expect(diaSemana('2026-12-12')).toBe(6); // sábado
  });
});

describe('inicioSemana (segunda a domingo)', () => {
  it('volta para a segunda-feira', () => {
    expect(inicioSemana('2026-12-07')).toBe('2026-12-07'); // segunda
    expect(inicioSemana('2026-12-10')).toBe('2026-12-07'); // quinta
    expect(inicioSemana('2026-12-13')).toBe('2026-12-07'); // domingo fica na semana anterior
    expect(inicioSemana('2026-12-14')).toBe('2026-12-14');
    expect(inicioSemana('2027-01-01')).toBe('2026-12-28'); // atravessa o ano
  });
});

describe('listaDeDatas e compararDatas', () => {
  it('lista as datas com as duas pontas', () => {
    expect(listaDeDatas('2026-12-30', '2027-01-01')).toEqual(['2026-12-30', '2026-12-31', '2027-01-01']);
    expect(listaDeDatas('2026-12-12', '2026-12-12')).toEqual(['2026-12-12']);
  });

  it('compara pela ordem do texto', () => {
    expect(compararDatas('2026-12-01', '2026-12-12')).toBe(-1);
    expect(compararDatas('2027-01-01', '2026-12-31')).toBe(1);
    expect(compararDatas('2026-12-12', '2026-12-12')).toBe(0);
  });
});

describe('textos para a tela', () => {
  it('formata como no protótipo', () => {
    expect(formatarDataLonga('2026-12-12')).toBe('Sábado, 12 de dezembro');
    expect(formatarDataCurta('2026-12-11')).toBe('Sex, 11/12');
    expect(formatarDiaDaSemana('2026-12-14')).toBe('Seg, 14');
  });
});
