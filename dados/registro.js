// REGISTRO DE SESSÕES NO BANCO
// ----------------------------
// Concluir um agendamento e excluir uma sessão mexem em dois registros (a sessão e o
// agendamento). Os dois são gravados numa ÚNICA transação: se uma parte falhar,
// nada é salvo. Dentro da transação só esperamos operações do próprio banco.
import { banco } from './banco.js';
import { novoId } from './ids.js';
import { sessaoDoAgendamento, sessaoAvulsa, editarSessao } from '../dominio/sessoes.js';
import { concluir, voltarParaPendente } from '../dominio/estados.js';

/**
 * Concluir: cria a sessão e marca o agendamento como concluído, juntos.
 * Vale para pendente, "sem registro" e não realizado (registro atrasado).
 * @param {string} agendamentoId
 * @param {object} campos { duracaoMin, intensidade, nota }
 */
export async function concluirAgendamento(agendamentoId, campos, agora = Date.now()) {
  const tx = banco().transaction(['agendamentos', 'sessoes'], 'readwrite');
  tx.done.catch(() => {}); // o erro já chega pela operação que falhou; evita aviso solto
  const agendamentos = tx.objectStore('agendamentos');
  const sessoes = tx.objectStore('sessoes');
  const ag = await agendamentos.get(agendamentoId);
  if (!ag) throw new Error('Este agendamento não existe mais.');
  const concluido = concluir(ag); // lança erro se a transição não for permitida
  const sessao = sessaoDoAgendamento(ag, campos, { agora, gerarId: novoId });
  await sessoes.add(sessao); // o índice único de agendamentoId impede duas sessões
  await agendamentos.put(concluido);
  await tx.done;
  return sessao;
}

/** Sessão avulsa (sem agendamento). */
export async function registrarAvulsa(campos, agora = Date.now()) {
  const sessao = sessaoAvulsa(campos, { agora, gerarId: novoId });
  await banco().add('sessoes', sessao);
  return sessao;
}

/** Edita duração, intensidade e nota (e, na avulsa, também data, hora, modalidade e contexto). */
export async function editarSessaoSalva(id, campos, agora = Date.now()) {
  const tx = banco().transaction('sessoes', 'readwrite');
  tx.done.catch(() => {}); // o erro já chega pela operação que falhou; evita aviso solto
  const atual = await tx.store.get(id);
  if (!atual) throw new Error('Esta sessão não existe mais.');
  const editada = editarSessao(atual, campos, { agora });
  await tx.store.put(editada);
  await tx.done;
  return editada;
}

/**
 * Exclui a sessão. O agendamento ligado volta para pendente, e as anotações ligadas
 * continuam existindo, só sem a ligação (para não perder o que você escreveu).
 */
export async function excluirSessao(id) {
  const tx = banco().transaction(['sessoes', 'agendamentos', 'anotacoes'], 'readwrite');
  tx.done.catch(() => {}); // o erro já chega pela operação que falhou; evita aviso solto
  const sessoes = tx.objectStore('sessoes');
  const sessao = await sessoes.get(id);
  if (!sessao) throw new Error('Esta sessão não existe mais.');

  if (sessao.agendamentoId) {
    const agendamentos = tx.objectStore('agendamentos');
    const ag = await agendamentos.get(sessao.agendamentoId);
    if (ag?.estado === 'concluido') await agendamentos.put(voltarParaPendente(ag));
  }

  const anotacoes = tx.objectStore('anotacoes');
  for (const anotacao of await anotacoes.index('sessaoId').getAll(id)) {
    const { sessaoId, ...semLigacao } = anotacao;
    await anotacoes.put(semLigacao);
  }

  await sessoes.delete(id);
  await tx.done;
}
