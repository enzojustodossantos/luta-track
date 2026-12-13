// Salvar um arquivo gerado pelo app (o backup).
//
// No iPhone, o caminho é o menu de compartilhar (Web Share com arquivo): ele deixa
// "Salvar em Arquivos", mandar por mensagem etc. Se o navegador não suportar, o
// arquivo é baixado do jeito comum.
//
// Atenção: o iPhone só abre o menu de compartilhar logo depois de um toque. Por isso
// quem chama esta função deve ter o texto do arquivo PRONTO antes do toque, e chamar
// salvarArquivo direto no clique, sem esperar outra coisa antes.

/**
 * @param {string} nome   nome do arquivo
 * @param {string} texto  conteúdo
 * @returns {Promise<'compartilhado'|'baixado'|'cancelado'>}
 */
export async function salvarArquivo(nome, texto, tipo = 'application/json') {
  const arquivo = new File([texto], nome, { type: tipo });

  if (navigator.canShare?.({ files: [arquivo] })) {
    try {
      await navigator.share({ files: [arquivo], title: nome });
      return 'compartilhado';
    } catch (erro) {
      // Você fechou o menu sem escolher nada: não é erro, só não salvou.
      if (erro?.name === 'AbortError') return 'cancelado';
      // Outro problema (por exemplo, o toque "expirou"): tenta o download comum.
    }
  }

  baixar(arquivo);
  return 'baixado';
}

function baixar(arquivo) {
  const url = URL.createObjectURL(arquivo);
  const link = document.createElement('a');
  link.href = url;
  link.download = arquivo.name;
  document.body.append(link);
  link.click();
  link.remove();
  // Dá um tempo para o navegador começar o download antes de liberar a memória.
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
