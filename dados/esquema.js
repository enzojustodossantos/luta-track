// ESQUEMA DOS DADOS
// -----------------
// Nomes dos stores (as "tabelas" do IndexedDB) e a versão do esquema.
// Fica num arquivo separado e sem dependências para ser usado tanto pelo banco
// quanto pelas migrações e pelo backup (e pelos testes).

/**
 * Versão do formato dos dados do usuário.
 * Sempre que o formato mudar, aumente este número e escreva a migração em migracoes.js.
 * O mesmo número vai no arquivo de backup (campo versaoEsquema).
 */
export const VERSAO_ESQUEMA = 1;

/** Stores com dados do usuário. São estes que entram no backup. */
export const STORES_DO_USUARIO = [
  'rotinas', // RotinaFixa (V1a)
  'agendamentos', // Agendamento (V1a)
  'sessoes', // SessaoRealizada (V1a)
  'checkins', // CheckIn (V1a) — chave é a data, um por dia
  'anotacoes', // Anotacao (V1a)
  'configuracoes', // Configuracoes (V1a) — registro único
  'modelos', // ModeloTreino (V1b)
];

/**
 * Stores internos, que NÃO entram no backup:
 * - sessaoAtiva: treino em andamento (V1b), só serve para retomar no mesmo aparelho;
 * - meta: informações do próprio banco, como a versão do esquema.
 */
export const STORES_INTERNOS = ['sessaoAtiva', 'meta'];

/** Dados vazios: um objeto com uma lista vazia por store do usuário. */
export function dadosVazios() {
  return Object.fromEntries(STORES_DO_USUARIO.map((nome) => [nome, []]));
}
