// BANCO DE DADOS (IndexedDB, pela biblioteca idb)
// -----------------------------------------------
// Só os arquivos da pasta dados/ falam com o banco. As telas usam os repositórios
// (rotinas.js, agendamentos.js, ...), nunca o IndexedDB direto.
//
// Duas "versões" diferentes aparecem aqui:
// - VERSAO_ESTRUTURA: versão do IndexedDB. Muda quando criamos um store ou índice novo.
//   O próprio IndexedDB chama a função de upgrade para isso.
// - VERSAO_ESQUEMA (esquema.js): versão do FORMATO dos dados. Muda quando um registro
//   muda de forma. As mudanças são funções sobre JSON em migracoes.js, as mesmas usadas
//   ao importar backups antigos. Ela fica guardada no store "meta".
import { openDB } from 'idb';
import { VERSAO_ESQUEMA, STORES_DO_USUARIO } from './esquema.js';
import { migrar, MIGRACOES } from './migracoes.js';

const NOME_BANCO = 'luta-track';
const VERSAO_ESTRUTURA = 1;

let conexao = null;

/**
 * Abre o banco (criando os stores na primeira vez) e aplica as migrações pendentes.
 * Chamado uma vez ao iniciar o app.
 * @param {object} [opcoes] usado pelos testes para trocar o nome e as migrações
 */
export async function abrirBanco({ nome = NOME_BANCO, migracoes = MIGRACOES, versaoEsquema = VERSAO_ESQUEMA } = {}) {
  conexao = await openDB(nome, VERSAO_ESTRUTURA, {
    upgrade(db, versaoAntiga, _versaoNova, transacao) {
      criarEstrutura(db, versaoAntiga, transacao, versaoEsquema);
    },
    // Outra aba abriu uma versão mais nova do banco: fechamos esta conexão para não travá-la.
    blocking() {
      conexao?.close();
      conexao = null;
    },
  });
  await aplicarMigracoes(conexao, migracoes, versaoEsquema);
  return conexao;
}

/** Conexão aberta. Os repositórios usam esta função. */
export function banco() {
  if (!conexao) throw new Error('O banco ainda não foi aberto.');
  return conexao;
}

/** Fecha a conexão (usado nos testes). */
export function fecharBanco() {
  conexao?.close();
  conexao = null;
}

/**
 * Cria os stores e índices. "versaoAntiga" é 0 quando o banco ainda não existe.
 * Cada bloco "if (versaoAntiga < N)" cria o que a versão N trouxe; assim um aparelho
 * que pulou versões recebe tudo em ordem.
 */
function criarEstrutura(db, versaoAntiga, transacao, versaoEsquema) {
  if (versaoAntiga < 1) {
    // ---------- V1a ----------
    db.createObjectStore('rotinas', { keyPath: 'id' });

    const agendamentos = db.createObjectStore('agendamentos', { keyPath: 'id' });
    // chaveOcorrencia = rotinaId + data original. Único: impede gerar duas vezes o
    // mesmo dia da mesma rotina. Agendamentos extras e reagendados não têm esse campo,
    // e registros sem o campo simplesmente não entram no índice (não colidem).
    agendamentos.createIndex('chaveOcorrencia', 'chaveOcorrencia', { unique: true });
    agendamentos.createIndex('data', 'data');
    agendamentos.createIndex('rotinaId', 'rotinaId');

    const sessoes = db.createObjectStore('sessoes', { keyPath: 'id' });
    sessoes.createIndex('data', 'data');
    // Único: um agendamento tem no máximo uma sessão realizada.
    // Sessões avulsas não têm agendamentoId e ficam fora do índice.
    sessoes.createIndex('agendamentoId', 'agendamentoId', { unique: true });

    db.createObjectStore('checkins', { keyPath: 'data' }); // um por dia: a data é a chave

    const anotacoes = db.createObjectStore('anotacoes', { keyPath: 'id' });
    anotacoes.createIndex('data', 'data');
    anotacoes.createIndex('sessaoId', 'sessaoId');

    db.createObjectStore('configuracoes', { keyPath: 'id' }); // registro único, id 'config'

    // ---------- V1b (criados já, mas só usados na V1b) ----------
    db.createObjectStore('modelos', { keyPath: 'id' });
    db.createObjectStore('sessaoAtiva', { keyPath: 'id' }); // registro único, id 'atual'

    // ---------- Interno ----------
    db.createObjectStore('meta', { keyPath: 'chave' });
    // Banco novo já nasce no formato atual.
    transacao.objectStore('meta').put({ chave: 'versaoEsquema', valor: versaoEsquema });
  }
}

/** Versão do formato dos dados guardada no aparelho. */
export async function lerVersaoEsquema(db = banco()) {
  const registro = await db.get('meta', 'versaoEsquema');
  return registro?.valor;
}

/** Se os dados do aparelho estão numa versão antiga, converte com as migrações. */
async function aplicarMigracoes(db, migracoes, versaoEsquema) {
  const versaoGuardada = await lerVersaoEsquema(db);
  if (versaoGuardada === versaoEsquema) return;
  // migrar() recusa dados mais novos que o app (por exemplo, depois de voltar uma versão).
  const migrados = migrar(await lerTudo(db), versaoGuardada, migracoes, versaoEsquema);
  await gravarTudo(migrados, db, versaoEsquema);
}

/**
 * Lê todos os dados do usuário numa única transação (uma "foto" coerente).
 * @returns {Promise<object>} { rotinas: [...], agendamentos: [...], ... }
 */
export async function lerTudo(db = banco()) {
  const transacao = db.transaction(STORES_DO_USUARIO, 'readonly');
  const listas = await Promise.all(STORES_DO_USUARIO.map((nome) => transacao.objectStore(nome).getAll()));
  await transacao.done;
  return Object.fromEntries(STORES_DO_USUARIO.map((nome, i) => [nome, listas[i]]));
}

/**
 * APAGA todos os dados do usuário e grava os novos, numa ÚNICA transação.
 * Se qualquer registro falhar (por exemplo, chave repetida), nada é gravado e os
 * dados anteriores ficam intactos. Usado pelas migrações e pela importação de backup.
 * @param {object} dados  { rotinas: [...], agendamentos: [...], ... }
 */
export async function gravarTudo(dados, db = banco(), versaoEsquema = VERSAO_ESQUEMA) {
  const transacao = db.transaction([...STORES_DO_USUARIO, 'meta'], 'readwrite');
  const operacoes = [];
  for (const nome of STORES_DO_USUARIO) {
    const store = transacao.objectStore(nome);
    operacoes.push(store.clear());
    for (const registro of dados[nome] ?? []) operacoes.push(store.put(registro));
  }
  operacoes.push(transacao.objectStore('meta').put({ chave: 'versaoEsquema', valor: versaoEsquema }));
  // Esperar as operações E o fim da transação: se uma falhar, a transação inteira é desfeita.
  await Promise.all([...operacoes, transacao.done]);
}
