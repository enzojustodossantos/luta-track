// Repositório genérico: as operações básicas de um store.
// Cada entidade (rotinas.js, agendamentos.js...) parte daqui e acrescenta as
// buscas que precisa. As telas usam esses repositórios, nunca o banco direto.
import { banco } from './banco.js';

/** Faixa de chaves de "inicio" a "fim", com as duas pontas. */
export function faixa(inicio, fim) {
  return IDBKeyRange.bound(inicio, fim);
}

/**
 * @param {string} nomeStore
 */
export function criarRepositorio(nomeStore) {
  return {
    /** Um registro pela chave, ou undefined. */
    obter: (chave) => banco().get(nomeStore, chave),
    /** Todos os registros. */
    listar: () => banco().getAll(nomeStore),
    /** Grava (cria ou substitui) e devolve o registro. */
    async salvar(registro) {
      await banco().put(nomeStore, registro);
      return registro;
    },
    /** Apaga pela chave. */
    excluir: (chave) => banco().delete(nomeStore, chave),
    /** Quantidade de registros. */
    contar: () => banco().count(nomeStore),
  };
}
