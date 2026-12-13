// OPERAÇÕES DA AGENDA NO BANCO
// ----------------------------
// As regras ficam em dominio/ (agendamentos.js e estados.js); aqui só lemos, chamamos
// a regra e gravamos. Tudo o que mexe em mais de um registro roda numa ÚNICA transação:
// se uma parte falhar, nada é salvo.
//
// Cuidado com transações do IndexedDB: elas se fecham sozinhas quando o código espera
// algo que não é do banco (um fetch, um setTimeout...). Por isso, dentro delas, só
// esperamos operações do próprio banco; as regras de dominio/ são síncronas.
import { banco } from './banco.js';
import { novoId } from './ids.js';
import { hoje as dataDeHoje } from '../dominio/datas.js';
import { planejarSincronizacao, planejarMudancaDeRotina, criarExtra, editarAgendamento } from '../dominio/agendamentos.js';
import { marcarNaoRealizado, cancelar, desfazerCancelamento, reagendar, desfazerReagendamento } from '../dominio/estados.js';

/** Grava o resultado de um plano: apaga e cria, dentro da transação recebida. */
async function aplicarPlano(store, { apagarIds = [], criar = [] }) {
  for (const id of apagarIds) await store.delete(id);
  for (const ag of criar) await store.add(ag); // add: o índice único recusa duplicatas
}

/**
 * Ao abrir o app: cria o que falta da rotina para os próximos 14 dias.
 * @returns {Promise<number>} quantos agendamentos foram criados
 */
export async function sincronizarAgenda(hoje = dataDeHoje()) {
  const tx = banco().transaction(['rotinas', 'agendamentos'], 'readwrite');
  tx.done.catch(() => {}); // o erro já chega pela operação que falhou; evita aviso solto
  const ativas = (await tx.objectStore('rotinas').getAll()).filter((r) => r.ativa && !r.vigenteAte);
  const store = tx.objectStore('agendamentos');
  const existentes = (await store.getAll()).filter((a) => a.chaveOcorrencia);
  const criar = planejarSincronizacao(ativas, existentes, { hoje, gerarId: novoId });
  await aplicarPlano(store, { criar });
  await tx.done;
  return criar.length;
}

/**
 * Grava rotinas novas ou alteradas (criar, editar, pausar, reativar, encerrar) e
 * ajusta a agenda delas, tudo junto.
 * @param {object[]} lista  rotinas já com os dados novos
 */
export async function salvarRotinas(lista, hoje = dataDeHoje()) {
  const tx = banco().transaction(['rotinas', 'agendamentos'], 'readwrite');
  tx.done.catch(() => {}); // o erro já chega pela operação que falhou; evita aviso solto
  const rotinas = tx.objectStore('rotinas');
  const agendamentos = tx.objectStore('agendamentos');
  for (const rotina of lista) {
    await rotinas.put(rotina);
    const daRotina = await agendamentos.index('rotinaId').getAll(rotina.id);
    await aplicarPlano(agendamentos, planejarMudancaDeRotina(rotina, daRotina, { hoje, gerarId: novoId }));
  }
  await tx.done;
}

/** Muda um agendamento só, conferindo a regra antes. */
async function alterarUm(id, regra) {
  const tx = banco().transaction('agendamentos', 'readwrite');
  tx.done.catch(() => {}); // o erro já chega pela operação que falhou; evita aviso solto
  const atual = await tx.store.get(id);
  if (!atual) throw new Error('Este agendamento não existe mais.');
  const novo = regra(atual);
  await tx.store.put(novo);
  await tx.done;
  return novo;
}

export async function adicionarExtra(campos) {
  const extra = criarExtra(campos, { gerarId: novoId });
  await banco().add('agendamentos', extra);
  return extra;
}

export const editar = (id, campos) => alterarUm(id, (a) => editarAgendamento(a, campos));
export const naoRealizado = (id, motivo) => alterarUm(id, (a) => marcarNaoRealizado(a, motivo));
export const cancelarAgendamento = (id, motivo) => alterarUm(id, (a) => cancelar(a, motivo));

/** Reagendar: o original e o novo são gravados juntos. */
export async function reagendarAgendamento(id, { data, hora }) {
  const tx = banco().transaction('agendamentos', 'readwrite');
  tx.done.catch(() => {}); // o erro já chega pela operação que falhou; evita aviso solto
  const atual = await tx.store.get(id);
  if (!atual) throw new Error('Este agendamento não existe mais.');
  const { original, novo } = reagendar(atual, { data, hora }, { gerarId: novoId });
  await tx.store.add(novo);
  await tx.store.put(original);
  await tx.done;
  return { original, novo };
}

/** Desfaz um cancelamento ou um reagendamento (este apaga o novo, numa transação só). */
export async function desfazer(id) {
  const tx = banco().transaction('agendamentos', 'readwrite');
  tx.done.catch(() => {}); // o erro já chega pela operação que falhou; evita aviso solto
  const atual = await tx.store.get(id);
  if (!atual) throw new Error('Este agendamento não existe mais.');
  if (atual.estado === 'cancelado') {
    await tx.store.put(desfazerCancelamento(atual));
  } else {
    const novo = atual.reagendadoParaId ? await tx.store.get(atual.reagendadoParaId) : undefined;
    const { original, apagarId } = desfazerReagendamento(atual, novo);
    if (apagarId) await tx.store.delete(apagarId);
    await tx.store.put(original);
  }
  await tx.done;
}
