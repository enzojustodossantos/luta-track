// REGRAS DA ROTINA FIXA (funções puras, sem tela e sem banco)
// ------------------------------------------------------------
// Uma RotinaFixa é UMA aula fixa por semana: modalidade, dia da semana, hora,
// duração prevista, contexto e título. Quem treina BJJ segunda e quarta tem duas
// rotinas. Para facilitar, o formulário de criação aceita vários dias de uma vez e
// cria uma rotina para cada dia.
//
// Situações:
// - ativa:     gera agendamentos;
// - pausada:   ativa = false, pode ser reativada;
// - encerrada: tem vigenteAte. Fica no histórico e não volta.
//
// O efeito nos agendamentos (gerar, apagar e gerar de novo) entra na Etapa 7.
import { ehModalidade, ehContexto, nomeContexto } from './catalogo.js';
import { ehHoraValida, ehDataValida, somarDias } from './datas.js';

export const DURACAO = Object.freeze({ min: 5, max: 300, passo: 5, padrao: 60 });
export const TAMANHO_MAXIMO_TITULO = 60;

/** Título sugerido quando você não escreve um: "Aula", "Sozinho" ou "Com parceiro". */
export function tituloPadrao(contexto) {
  return nomeContexto(contexto);
}

/**
 * Confere os campos de uma rotina. Devolve a lista de problemas (vazia = tudo certo).
 * @param {object} campos { modalidade, diaSemana, hora, duracaoPrevistaMin, contexto, titulo }
 */
export function validarRotina({ modalidade, diaSemana, hora, duracaoPrevistaMin, contexto, titulo }) {
  const erros = [];
  if (!ehModalidade(modalidade)) erros.push('Escolha a modalidade.');
  if (!Number.isInteger(diaSemana) || diaSemana < 0 || diaSemana > 6) erros.push('Escolha o dia da semana.');
  if (!ehHoraValida(hora)) erros.push('Informe o horário.');
  if (!Number.isInteger(duracaoPrevistaMin) || duracaoPrevistaMin < DURACAO.min || duracaoPrevistaMin > DURACAO.max) {
    erros.push(`A duração precisa ficar entre ${DURACAO.min} e ${DURACAO.max} minutos.`);
  }
  if (!ehContexto(contexto)) erros.push('Escolha o contexto.');
  if (typeof titulo !== 'string' || titulo.trim().length > TAMANHO_MAXIMO_TITULO) {
    erros.push(`O título pode ter até ${TAMANHO_MAXIMO_TITULO} letras.`);
  }
  return erros;
}

function limparTitulo(titulo, contexto) {
  const limpo = (titulo ?? '').trim();
  return limpo || tituloPadrao(contexto);
}

/**
 * Cria as rotinas de um formulário (uma por dia escolhido).
 * @param {object} campos  { modalidade, dias: number[], hora, duracaoPrevistaMin, contexto, titulo }
 * @param {object} contexto { hoje: 'AAAA-MM-DD', gerarId: () => string }
 * @returns {object[]} rotinas novas
 */
export function criarRotinas({ dias, ...campos }, { hoje, gerarId }) {
  if (!Array.isArray(dias) || dias.length === 0) throw new Error('Escolha pelo menos um dia da semana.');
  const unicos = [...new Set(dias)];
  return unicos.map((diaSemana) => {
    const dados = { ...campos, diaSemana, titulo: campos.titulo ?? '' };
    const erros = validarRotina(dados);
    if (erros.length) throw new Error(erros[0]);
    return {
      id: gerarId(),
      modalidade: dados.modalidade,
      diaSemana,
      hora: dados.hora,
      duracaoPrevistaMin: dados.duracaoPrevistaMin,
      contexto: dados.contexto,
      titulo: limparTitulo(dados.titulo, dados.contexto),
      ativa: true,
      vigenteDesde: hoje,
    };
  });
}

/**
 * Aplica uma edição. Mantém id, situação (ativa ou pausada) e vigência.
 * @returns {object} rotina editada
 */
export function editarRotina(rotina, campos) {
  if (situacaoRotina(rotina) === 'encerrada') throw new Error('Uma rotina encerrada não pode ser editada.');
  const dados = { ...rotina, ...campos };
  const erros = validarRotina(dados);
  if (erros.length) throw new Error(erros[0]);
  return { ...dados, titulo: limparTitulo(dados.titulo, dados.contexto) };
}

/** Pausa: deixa de gerar agendamentos até ser reativada. */
export function pausarRotina(rotina) {
  if (situacaoRotina(rotina) !== 'ativa') throw new Error('Só uma rotina ativa pode ser pausada.');
  return { ...rotina, ativa: false };
}

/** Reativa uma rotina pausada. */
export function reativarRotina(rotina) {
  if (situacaoRotina(rotina) !== 'pausada') throw new Error('Só uma rotina pausada pode ser reativada.');
  return { ...rotina, ativa: true };
}

/**
 * Encerra a rotina. Ela vale até ONTEM: de hoje em diante não gera mais nada
 * (os agendamentos de hoje em diante, pendentes e não editados, saem na Etapa 7).
 */
export function encerrarRotina(rotina, hoje) {
  if (situacaoRotina(rotina) === 'encerrada') throw new Error('A rotina já está encerrada.');
  if (!ehDataValida(hoje)) throw new Error('Data inválida.');
  return { ...rotina, ativa: false, vigenteAte: somarDias(hoje, -1) };
}

/** 'ativa', 'pausada' ou 'encerrada'. */
export function situacaoRotina(rotina) {
  if (rotina.vigenteAte) return 'encerrada';
  return rotina.ativa ? 'ativa' : 'pausada';
}

/** Posição do dia na semana começando na segunda (seg = 0 ... dom = 6). */
export const posicaoNaSemana = (diaSemana) => (diaSemana + 6) % 7;

/** Ordena por dia (segunda primeiro) e depois por horário. Não altera a lista original. */
export function ordenarRotinas(lista) {
  return [...lista].sort((a, b) => posicaoNaSemana(a.diaSemana) - posicaoNaSemana(b.diaSemana) || a.hora.localeCompare(b.hora));
}
