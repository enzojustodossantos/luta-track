// Plugin do Vite que monta o dist/sw.js no fim do build.
//
// Por que precisa: o Vite põe um código no nome dos arquivos (ex.: inicio-a1b2c3.js),
// que muda a cada alteração. O Service Worker precisa saber esses nomes para guardá-los
// no cache. Este plugin lista os arquivos gerados, calcula uma versão a partir do
// conteúdo deles e escreve isso no sw.js.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

// Arquivos que não vão para o cache.
const IGNORAR = new Set(['sw.js', '_headers', '_redirects']);

/** Lista todos os arquivos de uma pasta, incluindo subpastas. */
export function listarArquivos(pasta) {
  const resultado = [];
  for (const nome of readdirSync(pasta)) {
    const caminho = join(pasta, nome);
    if (statSync(caminho).isDirectory()) resultado.push(...listarArquivos(caminho));
    else resultado.push(caminho);
  }
  return resultado;
}

/**
 * Função pura (testada em testes/plugin-sw.test.js): recebe o modelo do sw.js,
 * os caminhos relativos e o conteúdo de cada arquivo, e devolve o sw.js final.
 * @param {string} modelo  texto do sw.js com __VERSAO__ e __ARQUIVOS__
 * @param {Array<{caminho: string, conteudo: Buffer|string}>} arquivos
 */
export function montarServiceWorker(modelo, arquivos) {
  const lista = arquivos
    .filter((a) => !IGNORAR.has(a.caminho) && !a.caminho.endsWith('.txt'))
    .sort((a, b) => a.caminho.localeCompare(b.caminho));

  // A versão é um resumo (hash) do conteúdo de todos os arquivos.
  // Qualquer mudança em qualquer arquivo gera uma versão nova; nada muda, nada muda.
  // O próprio modelo do sw.js entra no cálculo: mudar só a lógica do cache também gera versão nova.
  const hash = createHash('sha256');
  hash.update(modelo);
  for (const a of lista) {
    hash.update(a.caminho);
    hash.update(a.conteudo);
  }
  const versao = hash.digest('hex').slice(0, 12);

  // './' é a própria página inicial; os outros caminhos ficam relativos ao sw.js.
  const urls = ['./', ...lista.map((a) => `./${a.caminho}`)];
  return modelo.replace("'__VERSAO__'", JSON.stringify(versao)).replace('__ARQUIVOS__', JSON.stringify(urls, null, 2));
}

export function pluginServiceWorker() {
  let pastaSaida;
  return {
    name: 'luta-track-service-worker',
    apply: 'build', // só no build; em desenvolvimento não há Service Worker
    configResolved(config) {
      pastaSaida = config.build.outDir;
    },
    // closeBundle roda depois que tudo (inclusive a pasta public/) já foi gravado em dist/.
    closeBundle() {
      const arquivos = listarArquivos(pastaSaida).map((caminho) => ({
        caminho: relative(pastaSaida, caminho).split(sep).join('/'),
        conteudo: readFileSync(caminho),
      }));
      const modelo = readFileSync('sw.js', 'utf8');
      writeFileSync(join(pastaSaida, 'sw.js'), montarServiceWorker(modelo, arquivos));
      console.log(`sw.js gerado com ${arquivos.length} arquivos no cache`);
    },
  };
}
