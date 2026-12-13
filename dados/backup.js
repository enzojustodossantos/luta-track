// BACKUP
// ------
// Formato do arquivo (especificação, "Formato do backup"):
//   {
//     "app": "luta-track",
//     "versaoEsquema": 1,
//     "exportadoEm": 1765584000000,      ← instante (timestamp em milissegundos)
//     "dados": { "rotinas": [...], "agendamentos": [...], ... }
//   }
// SessaoAtiva e o conteúdo embutido não entram no backup.
//
// Segurança: o arquivo vem de fora e é tratado como NÃO confiável. Ele só é lido com
// JSON.parse (nunca executado) e é conferido campo a campo antes de qualquer gravação.
// Os textos dele só aparecem na tela com textContent.
import { STORES_DO_USUARIO, VERSAO_ESQUEMA } from './esquema.js';
import { migrar, MIGRACOES } from './migracoes.js';
import { lerTudo, gravarTudo } from './banco.js';
import { ehDataValida, dataLocal, horaLocal } from '../dominio/datas.js';

export const NOME_APP = 'luta-track';

/** Tamanho máximo aceito na importação. 1 ano de uso dá bem menos de 1 MB. */
export const TAMANHO_MAXIMO_BYTES = 20 * 1024 * 1024;

/** Erro com uma mensagem pronta para mostrar na tela. */
export class ErroBackup extends Error {}

// ---------- Exportar ----------

/**
 * Monta o objeto do backup (função pura).
 * @param {object} dados  { rotinas: [...], ... }
 * @param {number} agora  timestamp
 */
export function montarBackup(dados, agora = Date.now()) {
  return {
    app: NOME_APP,
    versaoEsquema: VERSAO_ESQUEMA,
    exportadoEm: agora,
    // Só os stores do usuário, na ordem do esquema.
    dados: Object.fromEntries(STORES_DO_USUARIO.map((nome) => [nome, dados[nome] ?? []])),
  };
}

/** Nome do arquivo: luta-track-backup-2026-12-13-1930.json (data e hora locais). */
export function nomeDoArquivo(agora = Date.now()) {
  const instante = new Date(agora);
  return `${NOME_APP}-backup-${dataLocal(instante)}-${horaLocal(instante).replace(':', '')}.json`;
}

/**
 * Lê todos os dados do aparelho e devolve o arquivo pronto para salvar.
 * @returns {Promise<{nome: string, texto: string, backup: object}>}
 */
export async function prepararExportacao(agora = Date.now()) {
  const backup = montarBackup(await lerTudo(), agora);
  return { nome: nomeDoArquivo(agora), texto: JSON.stringify(backup, null, 1), backup };
}

// ---------- Importar ----------

/** Qual campo é a chave de cada store (igual ao keyPath do banco). */
const CHAVE_DO_STORE = {
  rotinas: 'id',
  agendamentos: 'id',
  sessoes: 'id',
  checkins: 'data',
  anotacoes: 'id',
  configuracoes: 'id',
  modelos: 'id',
};

/** Stores em que o campo "data" é obrigatório e precisa ser uma data válida. */
const STORES_COM_DATA = ['agendamentos', 'sessoes', 'checkins', 'anotacoes'];

const ehObjeto = (valor) => typeof valor === 'object' && valor !== null && !Array.isArray(valor);

/**
 * Lê o texto de um arquivo de backup, confere tudo e converte para a versão atual.
 * Não grava nada. Se algo estiver errado, lança ErroBackup com a explicação.
 * @param {string} texto
 * @param {object} [migracoes] usado pelos testes
 * @param {number} [versaoApp] usado pelos testes
 * @returns {{ versaoOriginal: number, exportadoEm: number, dados: object }}
 */
export function lerArquivoDeBackup(texto, migracoes = MIGRACOES, versaoApp = VERSAO_ESQUEMA) {
  if (typeof texto !== 'string' || texto.trim() === '') throw new ErroBackup('O arquivo está vazio.');
  if (texto.length > TAMANHO_MAXIMO_BYTES) throw new ErroBackup('O arquivo é grande demais para ser um backup do LUTA TRACK.');

  let conteudo;
  try {
    conteudo = JSON.parse(texto);
  } catch {
    throw new ErroBackup('O arquivo está corrompido ou não é um backup (não é um JSON válido).');
  }

  if (!ehObjeto(conteudo) || conteudo.app !== NOME_APP) {
    throw new ErroBackup('Este arquivo não é um backup do LUTA TRACK.');
  }
  const { versaoEsquema, exportadoEm, dados } = conteudo;
  if (!Number.isInteger(versaoEsquema) || versaoEsquema < 1) {
    throw new ErroBackup('O backup não informa uma versão válida.');
  }
  if (versaoEsquema > versaoApp) {
    throw new ErroBackup(`Este backup foi feito numa versão mais nova do app (formato ${versaoEsquema}). Atualize o app antes de importar.`);
  }
  if (!Number.isFinite(exportadoEm)) throw new ErroBackup('O backup não informa quando foi feito.');
  if (!ehObjeto(dados)) throw new ErroBackup('O backup não tem a parte de dados.');

  // Antes de migrar, cada store presente precisa ser uma lista de registros.
  conferirListas(dados);

  let migrados;
  try {
    migrados = migrar(dados, versaoEsquema, migracoes, versaoApp);
  } catch (erro) {
    throw new ErroBackup(`Não foi possível converter este backup: ${erro.message}`);
  }

  // Depois de migrar, só ficam os stores conhecidos (qualquer outra chave é ignorada),
  // e cada registro precisa ter chave e datas válidas.
  const limpos = Object.fromEntries(STORES_DO_USUARIO.map((nome) => [nome, migrados[nome] ?? []]));
  conferirListas(limpos);
  conferirRegistros(limpos);

  return { versaoOriginal: versaoEsquema, exportadoEm, dados: limpos };
}

function conferirListas(dados) {
  for (const nome of STORES_DO_USUARIO) {
    if (dados[nome] === undefined) continue;
    if (!Array.isArray(dados[nome])) throw new ErroBackup(`A parte "${nome}" do backup está corrompida.`);
    if (!dados[nome].every(ehObjeto)) throw new ErroBackup(`A parte "${nome}" do backup tem registros inválidos.`);
  }
}

function conferirRegistros(dados) {
  for (const nome of STORES_DO_USUARIO) {
    const campoChave = CHAVE_DO_STORE[nome];
    const vistas = new Set();
    for (const registro of dados[nome]) {
      const chave = registro[campoChave];
      if (typeof chave !== 'string' || chave === '') {
        throw new ErroBackup(`Um registro de "${nome}" está sem identificação.`);
      }
      if (vistas.has(chave)) throw new ErroBackup(`O backup tem registros repetidos em "${nome}".`);
      vistas.add(chave);
      if (STORES_COM_DATA.includes(nome) && !ehDataValida(registro.data)) {
        throw new ErroBackup(`Um registro de "${nome}" tem data inválida.`);
      }
    }
  }
  if (dados.configuracoes.some((c) => c.id !== 'config')) {
    throw new ErroBackup('As configurações do backup estão corrompidas.');
  }
}

/** Quantos registros há de cada tipo (para a prévia). */
export function resumir(dados) {
  return {
    rotinas: dados.rotinas?.length ?? 0,
    agendamentos: dados.agendamentos?.length ?? 0,
    sessoes: dados.sessoes?.length ?? 0,
    checkins: dados.checkins?.length ?? 0,
    anotacoes: dados.anotacoes?.length ?? 0,
  };
}

/**
 * Substitui TODOS os dados do aparelho pelos do backup, numa única transação.
 * Se falhar no meio, os dados anteriores ficam intactos.
 * @param {object} dados  os "dados" devolvidos por lerArquivoDeBackup
 */
export async function aplicarImportacao(dados) {
  try {
    await gravarTudo(dados);
  } catch (erro) {
    console.error(erro);
    throw new ErroBackup('Não foi possível importar: o backup tem dados conflitantes. Nada foi alterado.');
  }
}
