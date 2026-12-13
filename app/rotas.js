// Lista das rotas (telas) do app e leitura do endereço.
//
// O app usa "roteamento por hash": a tela atual fica depois do # no endereço,
// por exemplo  .../luta-track/#progresso  ou  .../#config/rotina.
// Vantagem: trocar de tela não pede nada ao servidor, então funciona offline,
// e o botão voltar do navegador continua funcionando.
//
// Este arquivo não mexe na tela, só com textos. Por isso dá para testar no computador.

/**
 * naBarra: aparece na barra de abas de baixo.
 * Técnicas tem rota, mas fica fora da barra até a V2 (decisão 11 da especificação).
 * Configurações abre pela engrenagem do Hoje.
 */
export const ROTAS = {
  hoje: { titulo: 'Hoje', icone: 'calendario', naBarra: true },
  treinar: { titulo: 'Treinar', icone: 'cronometro', naBarra: true },
  diario: { titulo: 'Diário', icone: 'diario', naBarra: true },
  tecnicas: { titulo: 'Técnicas', icone: 'diario', naBarra: false },
  progresso: { titulo: 'Progresso', icone: 'grafico', naBarra: true },
  config: { titulo: 'Configurações', icone: 'engrenagem', naBarra: false },
};

export const ROTA_PADRAO = 'hoje';

/**
 * Lê o hash do endereço e diz qual tela abrir.
 * '#config/rotina' → { nome: 'config', partes: ['rotina'] }
 * '' ou '#qualquer-coisa-que-nao-existe' → { nome: 'hoje', partes: [] }
 * @param {string} hash  valor de location.hash
 */
export function lerRota(hash) {
  const texto = (hash || '').replace(/^#\/?/, ''); // tira o "#" (e um "/" logo depois, se houver)
  const [nome, ...partes] = texto.split('/').filter(Boolean).map(decodeURIComponent);
  if (!nome || !Object.hasOwn(ROTAS, nome)) return { nome: ROTA_PADRAO, partes: [] };
  return { nome, partes };
}

/** Monta o hash de uma rota: montarHash('config', 'rotina') → '#config/rotina' */
export function montarHash(nome, ...partes) {
  return '#' + [nome, ...partes].map(encodeURIComponent).join('/');
}

/** Rotas que aparecem na barra de abas, na ordem. */
export function abasDaBarra() {
  return Object.entries(ROTAS)
    .filter(([, rota]) => rota.naBarra)
    .map(([nome, rota]) => ({ nome, ...rota }));
}
