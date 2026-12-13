// Detecta se o app foi aberto pelo ícone da tela inicial ou pelo Safari.
//
// Por que isso importa: no iPhone, o Safari e o app instalado guardam os dados em
// lugares separados. O que for salvo num não aparece no outro. Então avisamos quando
// o app está aberto fora do modo instalado.
import { mostrarAviso, esconderAviso } from './avisos.js';

export function estaInstalado() {
  // navigator.standalone é a forma antiga do iPhone; display-mode é a forma padrão.
  return window.navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
}

export function avisarSeNaoInstalado() {
  if (estaInstalado()) return;
  // "Entendi" esconde o aviso só até fechar a aba. Na próxima abertura ele volta.
  if (sessionStorage.getItem('aviso-instalado-visto')) return;
  mostrarAviso({
    id: 'modo-instalado',
    tipo: 'pendencia',
    titulo: 'Aberto pelo navegador',
    texto: 'Os dados daqui ficam separados do app. Instale: Compartilhar → Adicionar à Tela de Início, e abra pelo ícone.',
    botoes: [
      {
        rotulo: 'Entendi',
        aoClicar: () => {
          sessionStorage.setItem('aviso-instalado-visto', '1');
          esconderAviso('modo-instalado');
        },
      },
    ],
  });
}
