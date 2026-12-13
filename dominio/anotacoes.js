// ANOTAÇÕES SIMPLES (funções puras)
// ---------------------------------
// Texto, data e modalidade opcional, ligadas ou não a uma sessão.
// (Tipos, técnicas e vídeo são da V2.)
import { ehDataValida, compararDatas } from './datas.js';
import { ehModalidade } from './catalogo.js';

export const TAMANHO_MAXIMO_ANOTACAO = 2000;

export function validarAnotacao({ data, texto, modalidade, sessaoId }) {
  const erros = [];
  if (!ehDataValida(data)) erros.push('Escolha a data.');
  if (typeof texto !== 'string' || !texto.trim()) erros.push('Escreva a anotação.');
  else if (texto.length > TAMANHO_MAXIMO_ANOTACAO) erros.push(`A anotação pode ter até ${TAMANHO_MAXIMO_ANOTACAO} letras.`);
  if (modalidade != null && !ehModalidade(modalidade)) erros.push('Modalidade inválida.');
  if (sessaoId != null && (typeof sessaoId !== 'string' || !sessaoId)) erros.push('Treino inválido.');
  return erros;
}

function limpar(campos) {
  const anotacao = { data: campos.data, texto: (campos.texto ?? '').trim() };
  // Campos opcionais só entram quando têm valor.
  if (campos.modalidade) anotacao.modalidade = campos.modalidade;
  if (campos.sessaoId) anotacao.sessaoId = campos.sessaoId;
  return anotacao;
}

/** @param {object} campos { data, texto, modalidade?, sessaoId? } */
export function criarAnotacao(campos, { gerarId }) {
  const anotacao = { id: gerarId(), ...limpar(campos) };
  const erros = validarAnotacao(anotacao);
  if (erros.length) throw new Error(erros[0]);
  return anotacao;
}

export function editarAnotacao(anotacao, campos) {
  const { data, texto, modalidade, sessaoId, ...outros } = anotacao; // outros: id e, na V2, tipo etc.
  const nova = { ...outros, ...limpar({ data, texto, modalidade, sessaoId, ...campos }) };
  const erros = validarAnotacao(nova);
  if (erros.length) throw new Error(erros[0]);
  return nova;
}

/** Mais recentes primeiro (por data; no mesmo dia, mantém a ordem recebida). */
export const ordenarAnotacoes = (lista) => [...lista].sort((a, b) => compararDatas(b.data, a.data));
