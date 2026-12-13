// CHECK-IN DO DIA (funções puras)
// -------------------------------
// Um por dia, e a data é a chave. Energia de 1 a 5 e dor em 4 níveis: dois toques.
// Cada toque já salva. Por isso um check-in pode ter só a energia (dor ainda null)
// até o segundo toque. Tocar de novo na mesma opção troca a resposta, não apaga.
import { ehDataValida } from './datas.js';

export const NIVEIS_DOR = [
  { id: 'nenhuma', nome: 'Nenhuma' },
  { id: 'leve', nome: 'Leve' },
  { id: 'moderada', nome: 'Moderada' },
  { id: 'forte', nome: 'Forte' },
];
export const TAMANHO_MAXIMO_LOCAL_DOR = 60;

const ehDor = (valor) => NIVEIS_DOR.some((n) => n.id === valor);
export const nomeDor = (id) => NIVEIS_DOR.find((n) => n.id === id)?.nome ?? '';

/** Confere um check-in. Devolve a lista de problemas. */
export function validarCheckin({ data, energia, dor, localDor }) {
  const erros = [];
  if (!ehDataValida(data)) erros.push('Data inválida.');
  if (energia !== null && !(Number.isInteger(energia) && energia >= 1 && energia <= 5)) erros.push('A energia vai de 1 a 5.');
  if (dor !== null && !ehDor(dor)) erros.push('Escolha o nível de dor.');
  if (energia === null && dor === null) erros.push('Responda energia ou dor.');
  if (localDor && (typeof localDor !== 'string' || localDor.length > TAMANHO_MAXIMO_LOCAL_DOR)) erros.push('O local da dor pode ter até 60 letras.');
  return erros;
}

/**
 * Junta uma resposta nova ao check-in do dia (que pode ainda não existir).
 * @param {object|undefined} atual  check-in salvo do dia
 * @param {string} data
 * @param {object} mudanca  { energia?, dor?, localDor? }
 */
export function atualizarCheckin(atual, data, mudanca) {
  const novo = { data, energia: null, dor: null, ...(atual ?? {}), ...mudanca, data };
  // Sem dor, não faz sentido guardar onde dói.
  const local = (novo.localDor ?? '').trim();
  if (novo.dor === 'nenhuma' || novo.dor === null || !local) delete novo.localDor;
  else novo.localDor = local;
  const erros = validarCheckin(novo);
  if (erros.length) throw new Error(erros[0]);
  return novo;
}

/** "Energia 4 · Dor leve (joelho)" */
export function resumoCheckin({ energia, dor, localDor }) {
  const partes = [];
  if (energia) partes.push(`Energia ${energia}`);
  if (dor) partes.push(dor === 'nenhuma' ? 'Sem dor' : `Dor ${nomeDor(dor).toLowerCase()}${localDor ? ` (${localDor})` : ''}`);
  return partes.join(' · ');
}
