// Ids únicos gerados no próprio aparelho (UUID), como pede a especificação.
// crypto.randomUUID existe no iPhone desde o iOS 15.4 (o app exige 16.4).
export function novoId() {
  return crypto.randomUUID();
}
