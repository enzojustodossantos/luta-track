// Configurações: abre pela engrenagem do Hoje.
// Rotina fixa entra na Etapa 6 e Backup na Etapa 5.
import { el } from '../../app/dom.js';
import { cabecalho } from '../../app/cabecalho.js';
import { armazenamentoEhPersistente, pedirArmazenamentoPersistente } from '../../dados/persistencia.js';

export async function desenhar(tela) {
  const persistente = await armazenamentoEhPersistente();
  tela.append(
    cabecalho({ titulo: 'Configurações', voltar: { rotulo: 'Hoje', href: '#hoje' } }),
    el('h2', { classe: 'titulo-secao', texto: 'Rotina fixa' }),
    el('div', { classe: 'cartao' }, [el('p', { classe: 'texto-secundario', texto: 'Em breve: suas aulas fixas da semana.' })]),
    el('h2', { classe: 'titulo-secao', texto: 'Backup' }),
    el('div', { classe: 'cartao' }, [el('p', { classe: 'texto-secundario', texto: 'Em breve: exportar e importar seus dados.' })]),
    el('p', { classe: 'rodape-versao texto-secundario', texto: `LUTA TRACK · versão ${__VERSAO_APP__}` }),
    linhaArmazenamento(persistente),
  );
}

// Mostra se o sistema prometeu não apagar os dados quando faltar espaço.
// O iPhone decide sozinho se aceita o pedido (feito ao abrir o app). Quando ainda não
// aceitou, oferecemos um botão: um pedido feito a partir de um toque seu às vezes é
// aceito quando o automático não foi. Se continuar recusado, o backup é a proteção.
function linhaArmazenamento(persistente) {
  const linha = el('p', { classe: 'rodape-versao texto-secundario', texto: textoArmazenamento(persistente) });
  if (persistente) return linha;

  const botao = el('button', {
    classe: 'botao rodape-botao',
    type: 'button',
    texto: 'Pedir proteção dos dados',
    aoClicar: async () => {
      botao.disabled = true;
      const aceito = await pedirArmazenamentoPersistente().catch(() => false);
      linha.textContent = textoArmazenamento(aceito);
      if (aceito) botao.remove();
      else {
        botao.disabled = false;
        botao.textContent = 'O iPhone recusou. Tentar de novo';
      }
    },
  });
  return el('div', { classe: 'rodape-armazenamento' }, [linha, botao]);
}

function textoArmazenamento(persistente) {
  return persistente ? 'Armazenamento persistente: ativado' : 'Armazenamento persistente: não ativado';
}
