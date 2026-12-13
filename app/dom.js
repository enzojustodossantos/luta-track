// Ajudantes pequenos para montar elementos da tela.
//
// Regra de segurança: todo texto entra com textContent, nunca com innerHTML.
// Assim, um texto vindo de dados ou de um backup (por exemplo "<img onerror=...>")
// aparece como texto e nunca vira código na página.

/**
 * Cria um elemento.
 * @param {string} tag   nome da tag, por exemplo 'div' ou 'button'
 * @param {object} props atributos e propriedades: { classe, texto, aoClicar, ...atributos }
 * @param {Array}  filhos elementos ou textos a colocar dentro
 */
export function el(tag, props = {}, filhos = []) {
  const elemento = document.createElement(tag);
  for (const [chave, valor] of Object.entries(props)) {
    if (valor === undefined || valor === null || valor === false) continue;
    if (chave === 'classe') elemento.className = valor;
    else if (chave === 'texto') elemento.textContent = valor;
    else if (chave === 'aoClicar') elemento.addEventListener('click', valor);
    else if (chave === 'dados') Object.assign(elemento.dataset, valor);
    else elemento.setAttribute(chave, valor === true ? '' : valor);
  }
  for (const filho of [].concat(filhos)) {
    if (filho === null || filho === undefined || filho === false) continue;
    // Textos viram nós de texto (seguros); elementos entram como estão.
    elemento.append(typeof filho === 'string' || typeof filho === 'number' ? String(filho) : filho);
  }
  return elemento;
}

/** Remove tudo de dentro de um elemento. */
export function limpar(elemento) {
  elemento.replaceChildren();
}

/**
 * Coloca filhos dentro de um elemento, pulando null, undefined e false.
 * (O append do navegador escreveria "null" como texto.)
 */
export function anexar(pai, ...filhos) {
  pai.append(...filhos.filter((f) => f !== null && f !== undefined && f !== false));
}
