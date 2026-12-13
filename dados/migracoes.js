// MIGRAÇÕES DOS DADOS
// -------------------
// Quando o formato dos dados mudar (por exemplo, um campo novo ou renomeado),
// a mudança é escrita aqui como uma função sobre os dados em JSON.
//
// A MESMA função é usada em dois lugares (decisão 14 da auditoria):
// 1. ao abrir o app, para atualizar o banco do aparelho;
// 2. ao importar um backup antigo, para convertê-lo antes de gravar.
// Assim os dois caminhos nunca divergem.
//
// Formato dos dados: { rotinas: [...], agendamentos: [...], sessoes: [...], ... }
// (um objeto com uma lista de registros por store, igual ao "dados" do backup).
import { VERSAO_ESQUEMA } from './esquema.js';

/**
 * Lista de migrações. A chave é a versão de DESTINO.
 * A função recebe os dados na versão anterior e devolve os dados na versão da chave.
 * Ela não deve alterar o objeto recebido: deve devolver um novo.
 *
 * Exemplo (quando existir a versão 2):
 *   2: (dados) => ({
 *     ...dados,
 *     anotacoes: dados.anotacoes.map((a) => ({ ...a, tipo: 'livre' })),
 *   }),
 */
export const MIGRACOES = {
  // Versão 1 é a primeira: ainda não há migrações.
};

/**
 * Leva os dados de uma versão até a versão atual do app.
 * @param {object} dados       dados na versão "deVersao"
 * @param {number} deVersao    versão em que os dados estão
 * @param {object} [migracoes] lista de migrações (os testes passam uma lista de exemplo)
 * @param {number} [paraVersao] versão final (padrão: a do app)
 * @returns {object} dados na versão final
 */
export function migrar(dados, deVersao, migracoes = MIGRACOES, paraVersao = VERSAO_ESQUEMA) {
  if (!Number.isInteger(deVersao) || deVersao < 1) {
    throw new Error(`Versão de esquema inválida: ${deVersao}`);
  }
  if (deVersao > paraVersao) {
    // Dados de uma versão mais nova do app: não sabemos ler. Recusar é mais seguro.
    throw new Error(`Os dados são da versão ${deVersao}, mais nova que a deste app (${paraVersao}). Atualize o app.`);
  }
  let atual = dados;
  for (let versao = deVersao + 1; versao <= paraVersao; versao++) {
    const migracao = migracoes[versao];
    if (typeof migracao !== 'function') throw new Error(`Falta a migração para a versão ${versao}.`);
    atual = migracao(atual);
  }
  return atual;
}
