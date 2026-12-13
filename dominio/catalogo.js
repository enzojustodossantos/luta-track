// Listas fixas do app: modalidades e contextos, com os nomes que aparecem na tela.
// O "id" é o que fica gravado nos dados; o "nome" é só para mostrar.

export const MODALIDADES = [
  { id: 'boxe', nome: 'Boxe' },
  { id: 'muay-thai', nome: 'Muay Thai' },
  { id: 'mma', nome: 'MMA' },
  { id: 'bjj', nome: 'BJJ' },
];

export const CONTEXTOS = [
  { id: 'aula', nome: 'Aula' },
  { id: 'sozinho', nome: 'Sozinho' },
  { id: 'parceiro', nome: 'Com parceiro' },
];

const nomePorId = (lista) => Object.fromEntries(lista.map((item) => [item.id, item.nome]));
const NOMES_MODALIDADE = nomePorId(MODALIDADES);
const NOMES_CONTEXTO = nomePorId(CONTEXTOS);

export const ehModalidade = (id) => Object.hasOwn(NOMES_MODALIDADE, id);
export const ehContexto = (id) => Object.hasOwn(NOMES_CONTEXTO, id);
export const nomeModalidade = (id) => NOMES_MODALIDADE[id] ?? id;
export const nomeContexto = (id) => NOMES_CONTEXTO[id] ?? id;
