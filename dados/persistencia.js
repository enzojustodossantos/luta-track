// Armazenamento persistente.
// Sem isso, o sistema pode apagar os dados do app quando falta espaço no aparelho.
// Pedimos ao abrir o app (a especificação pede "na primeira abertura"; pedir de novo
// quando ainda não foi concedido não tem efeito colateral).

/** Pede o armazenamento persistente. Devolve true se os dados estão protegidos. */
export async function pedirArmazenamentoPersistente() {
  if (!navigator.storage?.persist) return false; // navegador sem suporte
  if (await navigator.storage.persisted()) return true;
  return navigator.storage.persist();
}

/** Diz se o armazenamento já é persistente (sem pedir). */
export async function armazenamentoEhPersistente() {
  return (await navigator.storage?.persisted?.()) ?? false;
}
