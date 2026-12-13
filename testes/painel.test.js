import { describe, it, expect } from 'vitest';
import { pendenciasDoHoje, avisoDeBackup } from '../dominio/painel.js';

const HOJE = '2026-12-13';
const ag = (id, data, estado = 'pendente', hora = '19:00') => ({ id, data, hora, estado });

describe('pendências "Fez?"', () => {
  it('só os pendentes dos 7 dias antes de hoje, do mais antigo ao mais recente', () => {
    const lista = [
      ag('hoje', HOJE), // hoje fica na agenda de hoje
      ag('ontem', '2026-12-12'),
      ag('sete', '2026-12-06'),
      ag('oito', '2026-12-05'), // mais antigo: só no histórico
      ag('feito', '2026-12-10', 'concluido'),
      ag('cancelado', '2026-12-11', 'cancelado'),
      ag('nr', '2026-12-09', 'nao-realizado'),
      ag('amanha', '2026-12-14'),
    ];
    expect(pendenciasDoHoje(lista, HOJE).map((a) => a.id)).toEqual(['sete', 'ontem']);
  });

  it('no mesmo dia, ordena pelo horário', () => {
    expect(pendenciasDoHoje([ag('noite', '2026-12-12', 'pendente', '19:00'), ag('manha', '2026-12-12', 'pendente', '07:00')], HOJE).map((a) => a.id)).toEqual(['manha', 'noite']);
  });
});

describe('aviso de backup', () => {
  const em = (data, hora = 12) => new Date(`${data}T${String(hora).padStart(2, '0')}:00:00`).getTime();

  it('aparece com mais dias que o lembrete', () => {
    expect(avisoDeBackup({ ultimoBackupEm: em('2026-12-06'), lembreteBackupDias: 7 }, HOJE, true)).toEqual({ mostrar: false, dias: 7 });
    expect(avisoDeBackup({ ultimoBackupEm: em('2026-12-05'), lembreteBackupDias: 7 }, HOJE, true)).toEqual({ mostrar: true, dias: 8 });
    expect(avisoDeBackup({ ultimoBackupEm: em('2026-12-09'), lembreteBackupDias: 3 }, HOJE, true).mostrar).toBe(true);
  });

  it('conta pelo dia local: backup às 23h30 de ontem é de ontem', () => {
    expect(avisoDeBackup({ ultimoBackupEm: new Date(2026, 11, 12, 23, 30).getTime(), lembreteBackupDias: 7 }, HOJE, true).dias).toBe(1);
  });

  it('sem nenhum backup: só avisa se já existe algum dado', () => {
    expect(avisoDeBackup({ ultimoBackupEm: null }, HOJE, false)).toEqual({ mostrar: false, dias: null });
    expect(avisoDeBackup({ ultimoBackupEm: null }, HOJE, true)).toEqual({ mostrar: true, dias: null });
  });
});
