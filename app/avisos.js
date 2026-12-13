// Avisos fixos no topo da tela, como "Atualização disponível".
// Cada aviso tem um id: mostrar o mesmo id de novo não duplica o aviso.
import { el } from './dom.js';

const area = () => document.getElementById('avisos');

/**
 * Mostra um aviso.
 * @param {object} opcoes
 * @param {string} opcoes.id      identificador do aviso
 * @param {string} opcoes.titulo  linha em negrito
 * @param {string} [opcoes.texto] linha de explicação
 * @param {string} [opcoes.tipo]  'pendencia' deixa o aviso amarelo
 * @param {Array<{rotulo: string, aoClicar: Function, destaque?: boolean}>} [opcoes.botoes]
 */
export function mostrarAviso({ id, titulo, texto, tipo, botoes = [] }) {
  if (document.getElementById(`aviso-${id}`)) return;
  const aviso = el('div', { id: `aviso-${id}`, classe: `aviso ${tipo ? `aviso-${tipo}` : ''}`, role: 'status' }, [
    el('div', { classe: 'aviso-texto' }, [el('strong', { texto: titulo }), texto ? el('span', { classe: 'texto-intermediario', texto }) : null]),
    ...botoes.map((b) =>
      el('button', { classe: `botao ${b.destaque ? 'botao-destaque' : ''}`, type: 'button', texto: b.rotulo, aoClicar: b.aoClicar }),
    ),
  ]);
  area().append(aviso);
}

/** Tira um aviso da tela, se ele estiver aparecendo. */
export function esconderAviso(id) {
  document.getElementById(`aviso-${id}`)?.remove();
}
