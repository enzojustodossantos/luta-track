// REGRAS DO PAINEL HOJE (funções puras)
// -------------------------------------
// - Pendências: agendamentos dos 7 dias ANTES de hoje (de ontem para trás) que ainda
//   estão pendentes. Aparecem no topo com a pergunta "Fez?". Os mais antigos
//   continuam pendentes e aparecem no histórico do Progresso. Os de hoje ficam na
//   agenda de hoje.
// - Aviso de backup: quando o último backup tiver mais dias que o lembrete escolhido
//   (7 por padrão). Sem nenhum backup, o aviso aparece assim que existir algum dado.
import { somarDias, compararDatas, diasEntre, dataLocal } from './datas.js';
import { ordenarAgendamentos } from './agendamentos.js';

export const DIAS_PENDENCIAS = 7;

/** Pendências "Fez?", da mais antiga para a mais recente. */
export function pendenciasDoHoje(agendamentos, hoje) {
  const inicio = somarDias(hoje, -DIAS_PENDENCIAS);
  const fim = somarDias(hoje, -1);
  return ordenarAgendamentos(
    agendamentos.filter((a) => a.estado === 'pendente' && compararDatas(a.data, inicio) >= 0 && compararDatas(a.data, fim) <= 0),
  );
}

/**
 * Diz se o aviso de backup aparece.
 * @param {object} config  { ultimoBackupEm: timestamp|null, lembreteBackupDias }
 * @param {string} hoje
 * @param {boolean} temDados  existe algum dado para proteger?
 * @returns {{ mostrar: boolean, dias: number|null }}  dias desde o último backup (null se nunca)
 */
export function avisoDeBackup({ ultimoBackupEm, lembreteBackupDias = 7 }, hoje, temDados) {
  if (!ultimoBackupEm) return { mostrar: temDados, dias: null };
  const dias = diasEntre(dataLocal(new Date(ultimoBackupEm)), hoje);
  return { mostrar: dias > lembreteBackupDias, dias };
}
