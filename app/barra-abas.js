// Barra de abas fixa embaixo da tela.
// Cada aba é um link comum para "#nome": o navegador troca o hash e o roteador
// percebe a mudança. Não precisa de código de clique.
import { el } from './dom.js';
import { icone } from './icones.js';
import { abasDaBarra, montarHash } from './rotas.js';

export function criarBarraAbas() {
  const barra = el('nav', { classe: 'barra-abas', 'aria-label': 'Abas' });
  for (const aba of abasDaBarra()) {
    barra.append(
      el('a', { classe: 'aba', href: montarHash(aba.nome), dados: { aba: aba.nome } }, [icone(aba.icone), el('span', { texto: aba.titulo })]),
    );
  }
  return barra;
}

/** Destaca a aba da tela atual. Telas fora da barra (Configurações) não destacam nenhuma. */
export function marcarAbaAtiva(barra, nomeRota) {
  for (const link of barra.querySelectorAll('.aba')) {
    if (link.dataset.aba === nomeRota) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
}
