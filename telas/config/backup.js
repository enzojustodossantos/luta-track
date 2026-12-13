// Seção "Backup" de Configurações: exportar, importar com prévia e lembrete.
import { el } from '../../app/dom.js';
import { salvarArquivo } from '../../app/arquivos.js';
import { configuracoes } from '../../dados/configuracoes.js';
import { lerTudo } from '../../dados/banco.js';
import { sincronizarAgenda } from '../../dados/agenda.js';
import {
  prepararExportacao,
  lerArquivoDeBackup,
  aplicarImportacao,
  resumir,
  ErroBackup,
  TAMANHO_MAXIMO_BYTES,
} from '../../dados/backup.js';
import { dataLocal, horaLocal, hoje, diasEntre, formatarDataCurta } from '../../dominio/datas.js';

const OPCOES_LEMBRETE = [3, 7, 14, 30];

const ROTULOS_RESUMO = {
  rotinas: 'Rotinas fixas',
  agendamentos: 'Agendamentos',
  sessoes: 'Sessões',
  checkins: 'Check-ins',
  anotacoes: 'Anotações',
};

/** "Sex, 11/12 às 19:30" */
function descreverInstante(timestamp) {
  const instante = new Date(timestamp);
  return `${formatarDataCurta(dataLocal(instante))} às ${horaLocal(instante)}`;
}

/** "Último backup: Sex, 11/12 às 19:30 (há 2 dias)" */
function textoUltimoBackup(timestamp) {
  if (!timestamp) return 'Nenhum backup feito ainda.';
  const dias = diasEntre(dataLocal(new Date(timestamp)), hoje());
  const quando = dias === 0 ? 'hoje' : dias === 1 ? 'ontem' : `há ${dias} dias`;
  return `Último backup: ${descreverInstante(timestamp)} (${quando}).`;
}

/**
 * Monta a seção.
 * @param {() => void} recarregarTela  redesenha Configurações depois de importar
 */
export async function secaoBackup(recarregarTela) {
  const config = await configuracoes.obter();
  // O arquivo é preparado já ao abrir a tela, para o toque em "Exportar" abrir o menu
  // de compartilhar na hora (o iPhone exige isso). Nesta tela os dados não mudam.
  let exportacao = await prepararExportacao();

  const ultimo = el('p', { classe: 'texto-intermediario', texto: textoUltimoBackup(config.ultimoBackupEm) });
  const mensagem = el('p', { classe: 'mensagem', role: 'status', 'aria-live': 'polite' });
  const previa = el('div');

  function avisar(texto, tipo = 'info') {
    mensagem.textContent = texto;
    mensagem.dataset.tipo = tipo;
  }

  // ---------- Exportar ----------
  const botaoExportar = el('button', {
    classe: 'botao',
    type: 'button',
    texto: 'Exportar',
    aoClicar: async () => {
      avisar('');
      const resultado = await salvarArquivo(exportacao.nome, exportacao.texto);
      if (resultado === 'cancelado') return avisar('Backup não salvo.');
      const agora = Date.now();
      await configuracoes.atualizar({ ultimoBackupEm: agora });
      ultimo.textContent = textoUltimoBackup(agora);
      avisar(resultado === 'compartilhado' ? 'Backup pronto. Guarde o arquivo em Arquivos ou num lugar seguro.' : 'Backup baixado.', 'ok');
      exportacao = await prepararExportacao(); // já deixa o próximo pronto
    },
  });

  // ---------- Importar ----------
  const seletor = el('input', { type: 'file', accept: 'application/json,.json', hidden: true });
  seletor.addEventListener('change', async () => {
    const arquivo = seletor.files?.[0];
    seletor.value = ''; // permite escolher o mesmo arquivo de novo depois
    if (!arquivo) return;
    avisar('');
    previa.replaceChildren();
    try {
      if (arquivo.size > TAMANHO_MAXIMO_BYTES) throw new ErroBackup('O arquivo é grande demais para ser um backup do LUTA TRACK.');
      const lido = lerArquivoDeBackup(await arquivo.text());
      previa.replaceChildren(await montarPrevia(lido));
    } catch (erro) {
      avisar(erro instanceof ErroBackup ? erro.message : 'Não foi possível ler o arquivo.', 'erro');
    }
  });

  const botaoImportar = el('button', { classe: 'botao', type: 'button', texto: 'Importar', aoClicar: () => seletor.click() });

  async function montarPrevia(lido) {
    const noBackup = resumir(lido.dados);
    const noAparelho = resumir(await lerTudo());
    const tabela = el('table', { classe: 'tabela-previa' }, [
      el('thead', {}, [el('tr', {}, [el('th', { texto: '' }), el('th', { texto: 'No backup' }), el('th', { texto: 'Agora' })])]),
      el(
        'tbody',
        {},
        Object.entries(ROTULOS_RESUMO).map(([chave, rotulo]) =>
          el('tr', {}, [el('td', { texto: rotulo }), el('td', { classe: 'numero', texto: noBackup[chave] }), el('td', { classe: 'numero', texto: noAparelho[chave] })]),
        ),
      ),
    ]);

    const confirmar = el('button', {
      classe: 'botao botao-principal',
      type: 'button',
      texto: 'Substituir meus dados',
      aoClicar: async () => {
        confirmar.disabled = true;
        try {
          await aplicarImportacao(lido.dados);
          // O backup pode ser antigo: completa a agenda dos próximos 14 dias.
          await sincronizarAgenda().catch(() => {});
          previa.replaceChildren();
          recarregarTela('Backup importado. Seus dados foram substituídos.');
        } catch (erro) {
          confirmar.disabled = false;
          avisar(erro instanceof ErroBackup ? erro.message : 'Não foi possível importar. Nada foi alterado.', 'erro');
        }
      },
    });

    return el('div', { classe: 'cartao cartao-pendencia' }, [
      el('h3', { classe: 'titulo-cartao', texto: 'Prévia da importação' }),
      el('p', { classe: 'texto-intermediario', texto: `Backup de ${descreverInstante(lido.exportadoEm)}.` }),
      tabela,
      el('p', { classe: 'texto-intermediario', texto: 'Importar apaga os dados atuais deste aparelho e coloca os do backup no lugar.' }),
      el('div', { classe: 'pilha-botoes' }, [
        confirmar,
        el('button', { classe: 'botao', type: 'button', texto: 'Cancelar', aoClicar: () => previa.replaceChildren() }),
      ]),
    ]);
  }

  // ---------- Lembrete ----------
  const botoesLembrete = OPCOES_LEMBRETE.map((dias) =>
    el('button', {
      classe: 'botao',
      type: 'button',
      texto: `${dias} dias`,
      'aria-pressed': String(config.lembreteBackupDias === dias),
      aoClicar: async () => {
        await configuracoes.atualizar({ lembreteBackupDias: dias });
        for (const b of botoesLembrete) b.setAttribute('aria-pressed', String(b === botoesLembrete[OPCOES_LEMBRETE.indexOf(dias)]));
      },
    }),
  );

  return el('div', {}, [
    el('div', { classe: 'cartao' }, [
      ultimo,
      el('div', { classe: 'linha-botoes' }, [botaoExportar, botaoImportar]),
      seletor,
      mensagem,
    ]),
    previa,
    el('div', { classe: 'cartao' }, [
      el('p', { classe: 'rotulo-campo', texto: 'Lembrar de fazer backup a cada' }),
      el('div', { classe: 'grade-opcoes grade-4' }, botoesLembrete),
    ]),
  ]);
}
