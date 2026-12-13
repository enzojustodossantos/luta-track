// Configurações: abre pela engrenagem do Hoje.
// Rotina fixa entra na Etapa 6 e Backup na Etapa 5.
import { el } from '../../app/dom.js';
import { cabecalho } from '../../app/cabecalho.js';
import { armazenamentoEhPersistente } from '../../dados/persistencia.js';

export async function desenhar(tela) {
  const persistente = await armazenamentoEhPersistente();
  tela.append(
    cabecalho({ titulo: 'Configurações', voltar: { rotulo: 'Hoje', href: '#hoje' } }),
    el('h2', { classe: 'titulo-secao', texto: 'Rotina fixa' }),
    el('div', { classe: 'cartao' }, [el('p', { classe: 'texto-secundario', texto: 'Em breve: suas aulas fixas da semana.' })]),
    el('h2', { classe: 'titulo-secao', texto: 'Backup' }),
    el('div', { classe: 'cartao' }, [el('p', { classe: 'texto-secundario', texto: 'Em breve: exportar e importar seus dados.' })]),
    el('p', { classe: 'rodape-versao texto-secundario', texto: `LUTA TRACK · versão ${__VERSAO_APP__}` }),
    // Mostra se o sistema prometeu não apagar os dados quando faltar espaço.
    el('p', {
      classe: 'rodape-versao texto-secundario',
      texto: persistente ? 'Armazenamento persistente: ativado' : 'Armazenamento persistente: não ativado',
    }),
  );
}
