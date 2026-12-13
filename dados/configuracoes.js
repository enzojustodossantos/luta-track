// Repositório de Configuracoes: um registro único, com id 'config'.
// Se ainda não existir, devolvemos os valores padrão (sem gravar).
import { banco } from './banco.js';

const ID = 'config';

/** Valores padrão. Os campos da V1b ficam vazios até a V1b. */
export const CONFIGURACOES_PADRAO = Object.freeze({
  id: ID,
  ultimoBackupEm: null, // timestamp do último backup exportado
  lembreteBackupDias: 7, // decisão 6: lembrete a cada 7 dias
  ultimasEscolhasTreinador: null, // V1b
  equipamentos: [], // V1b
  voz: null, // V1b
  sons: null, // V1b
});

export const configuracoes = {
  /** Configurações atuais, completadas com os valores padrão. */
  async obter() {
    const salvo = await banco().get('configuracoes', ID);
    return { ...CONFIGURACOES_PADRAO, ...salvo, id: ID };
  },
  /** Muda só os campos informados: atualizar({ lembreteBackupDias: 14 }). */
  async atualizar(campos) {
    const novo = { ...(await this.obter()), ...campos, id: ID };
    await banco().put('configuracoes', novo);
    return novo;
  },
};
