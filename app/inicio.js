// Ponto de entrada do app: carrega o tema, abre o banco, monta a barra de abas,
// liga o roteador, os avisos e o Service Worker.
import './tema.css';
import { el } from './dom.js';
import { avisarSeNaoInstalado } from './modo-instalado.js';
import { registrarServiceWorker } from './atualizacao.js';
import { criarBarraAbas } from './barra-abas.js';
import { iniciarRoteador } from './roteador.js';
import { abrirBanco } from '../dados/banco.js';
import { pedirArmazenamentoPersistente } from '../dados/persistencia.js';
import { sincronizarAgenda } from '../dados/agenda.js';
import { hoje } from '../dominio/datas.js';

async function iniciar() {
  const conteudo = document.getElementById('conteudo');

  // O Service Worker vem primeiro: mesmo que o banco falhe, uma versão corrigida
  // do app ainda consegue chegar pelo aviso de atualização.
  // Em desenvolvimento (npm run dev) ele fica desligado, porque guardaria arquivos
  // em cache e esconderia as mudanças que você acabou de fazer.
  if (import.meta.env.PROD) {
    registrarServiceWorker().catch((erro) => console.error('Falha ao registrar o Service Worker', erro));
  }
  avisarSeNaoInstalado();

  try {
    await abrirBanco();
  } catch (erro) {
    console.error(erro);
    mostrarErroDoBanco(conteudo, erro);
    return;
  }

  await sincronizarComSeguranca();
  acompanharVirada();

  // Não esperamos a resposta: o app abre normalmente enquanto o pedido é feito.
  pedirArmazenamentoPersistente().catch(() => {});

  const barra = criarBarraAbas();
  document.body.append(barra);
  iniciarRoteador(conteudo, barra);
}

// Cria na agenda o que falta da rotina fixa (próximos 14 dias). Se falhar, o app
// abre mesmo assim: na próxima abertura ele tenta de novo.
async function sincronizarComSeguranca() {
  try {
    await sincronizarAgenda();
  } catch (erro) {
    console.error('Falha ao atualizar a agenda', erro);
  }
}

// No iPhone o app pode ficar dias aberto em segundo plano. Quando ele volta para a
// tela num dia diferente, atualizamos a agenda e redesenhamos a tela atual.
function acompanharVirada() {
  let dia = hoje();
  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState !== 'visible' || hoje() === dia) return;
    dia = hoje();
    await sincronizarComSeguranca();
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  });
}

function mostrarErroDoBanco(conteudo, erro) {
  conteudo.replaceChildren(
    el('section', { classe: 'tela' }, [
      el('h1', { classe: 'titulo-tela', texto: 'LUTA TRACK' }),
      el('div', { classe: 'cartao cartao-pendencia' }, [
        el('p', { texto: 'Não foi possível abrir os dados deste aparelho.' }),
        // A mensagem entra como texto (textContent), nunca como HTML.
        el('p', { classe: 'texto-secundario', texto: String(erro?.message ?? erro) }),
        el('p', { classe: 'texto-secundario', texto: 'Feche o app e abra de novo. Se continuar, não apague o app: os dados ainda estão no aparelho.' }),
      ]),
    ]),
  );
}

iniciar();
