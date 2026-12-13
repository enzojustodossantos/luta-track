// Ponto de entrada do app: carrega o tema, monta a barra de abas, liga o roteador,
// os avisos e o Service Worker.
import './tema.css';
import { avisarSeNaoInstalado } from './modo-instalado.js';
import { registrarServiceWorker } from './atualizacao.js';
import { criarBarraAbas } from './barra-abas.js';
import { iniciarRoteador } from './roteador.js';

function iniciar() {
  const conteudo = document.getElementById('conteudo');
  const barra = criarBarraAbas();
  document.body.append(barra);
  iniciarRoteador(conteudo, barra);

  avisarSeNaoInstalado();

  // Em desenvolvimento (npm run dev) o Service Worker fica desligado, porque ele
  // guardaria arquivos em cache e esconderia as mudanças que você acabou de fazer.
  if (import.meta.env.PROD) {
    registrarServiceWorker().catch((erro) => console.error('Falha ao registrar o Service Worker', erro));
  }
}

iniciar();
