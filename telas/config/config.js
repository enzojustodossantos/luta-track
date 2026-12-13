// Configurações: abre pela engrenagem do Hoje.
// Rotina fixa entra na Etapa 6.
import { el } from '../../app/dom.js';
import { cabecalho } from '../../app/cabecalho.js';
import { armazenamentoEhPersistente, pedirArmazenamentoPersistente } from '../../dados/persistencia.js';
import { secaoBackup } from './backup.js';

export async function desenhar(tela, _rota, mensagemInicial) {
  const persistente = await armazenamentoEhPersistente();

  // Redesenha a tela inteira (depois de importar um backup), mostrando uma mensagem.
  const recarregar = (mensagem) => {
    tela.replaceChildren();
    desenhar(tela, _rota, mensagem);
  };

  tela.append(
    cabecalho({ titulo: 'Configurações', voltar: { rotulo: 'Hoje', href: '#hoje' } }),
    mensagemInicial ? el('div', { classe: 'cartao cartao-sucesso', role: 'status' }, [el('p', { texto: mensagemInicial })]) : null,
    el('h2', { classe: 'titulo-secao', texto: 'Rotina fixa' }),
    el('div', { classe: 'cartao' }, [el('p', { classe: 'texto-secundario', texto: 'Em breve: suas aulas fixas da semana.' })]),
    el('h2', { classe: 'titulo-secao', texto: 'Backup' }),
    await secaoBackup(recarregar),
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
