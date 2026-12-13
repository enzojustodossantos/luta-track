import { describe, it, expect } from 'vitest';
import { montarServiceWorker } from '../scripts/plugin-sw.js';

const modelo = "const VERSAO = '__VERSAO__';\nconst ARQUIVOS = __ARQUIVOS__;";

describe('montarServiceWorker', () => {
  it('inclui a página inicial e os arquivos, sem o próprio sw.js', () => {
    const sw = montarServiceWorker(modelo, [
      { caminho: 'index.html', conteudo: 'a' },
      { caminho: 'assets/inicio-123.js', conteudo: 'b' },
      { caminho: 'sw.js', conteudo: 'c' },
      { caminho: 'fontes/LICENCA-inter.txt', conteudo: 'd' },
    ]);
    expect(sw).toContain('"./"');
    expect(sw).toContain('"./index.html"');
    expect(sw).toContain('"./assets/inicio-123.js"');
    expect(sw).not.toContain('"./sw.js"');
    expect(sw).not.toContain('LICENCA');
    expect(sw).not.toContain('__VERSAO__');
    expect(sw).not.toContain('__ARQUIVOS__');
  });

  it('muda a versão quando o conteúdo de um arquivo muda', () => {
    const v1 = montarServiceWorker(modelo, [{ caminho: 'index.html', conteudo: 'a' }]);
    const v1denovo = montarServiceWorker(modelo, [{ caminho: 'index.html', conteudo: 'a' }]);
    const v2 = montarServiceWorker(modelo, [{ caminho: 'index.html', conteudo: 'b' }]);
    expect(v1).toBe(v1denovo);
    expect(v1).not.toBe(v2);
  });
});
