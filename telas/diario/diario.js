// Aba Diário: anotações simples (texto, data, modalidade opcional, ligadas ou não
// a um treino). Mais recentes primeiro, agrupadas por dia.
import { el, anexar } from '../../app/dom.js';
import { cabecalho } from '../../app/cabecalho.js';
import { abrirFolha } from '../../app/folha.js';
import { grupoOpcoes } from '../../app/opcoes.js';
import { anotacoes } from '../../dados/anotacoes.js';
import { sessoes } from '../../dados/sessoes.js';
import { novoId } from '../../dados/ids.js';
import { MODALIDADES, nomeModalidade, nomeContexto } from '../../dominio/catalogo.js';
import { TAMANHO_MAXIMO_ANOTACAO, criarAnotacao, editarAnotacao, ordenarAnotacoes } from '../../dominio/anotacoes.js';
import { hoje as dataDeHoje, formatarDataLonga } from '../../dominio/datas.js';

const descreverSessao = (s) => `${nomeModalidade(s.modalidade)} · ${s.horaInicio} · ${nomeContexto(s.contexto)} · ${s.duracaoMin} min`;

export async function desenhar(tela) {
  const [todas, todasSessoes] = await Promise.all([anotacoes.listar(), sessoes.listar()]);
  const sessoesPorId = new Map(todasSessoes.map((s) => [s.id, s]));
  const aoMudar = () => {
    tela.replaceChildren();
    desenhar(tela);
  };

  // Agrupa por dia, mantendo a ordem (mais recentes primeiro).
  const grupos = new Map();
  for (const a of ordenarAnotacoes(todas)) {
    if (!grupos.has(a.data)) grupos.set(a.data, []);
    grupos.get(a.data).push(a);
  }

  anexar(
    tela,
    cabecalho({ titulo: 'Diário' }),
    el('button', { classe: 'botao botao-tracejado botao-largo', type: 'button', texto: '+ Nova anotação', aoClicar: () => abrirAnotacao({ aoMudar }) }),
    todas.length === 0
      ? el('div', { classe: 'cartao' }, [el('p', { classe: 'texto-secundario', texto: 'Nenhuma anotação ainda. Anote o que o professor corrigiu, o que funcionou no sparring ou o que quer treinar.' })])
      : null,
    ...[...grupos].flatMap(([data, lista]) => [
      el('h2', { classe: 'titulo-secao', texto: formatarDataLonga(data) }),
      ...lista.map((a) => cartaoAnotacao(a, sessoesPorId.get(a.sessaoId), aoMudar)),
    ]),
  );
}

function cartaoAnotacao(anotacao, sessao, aoMudar) {
  return el(
    'button',
    {
      classe: 'cartao cartao-anotacao',
      type: 'button',
      dados: anotacao.modalidade ? { modalidade: anotacao.modalidade } : undefined,
      'aria-label': 'Editar anotação',
      aoClicar: () => abrirAnotacao({ anotacao, aoMudar }),
    },
    [
      anotacao.modalidade ? el('span', { classe: 'etiqueta-modalidade', texto: nomeModalidade(anotacao.modalidade) }) : null,
      // textContent: o texto aparece exatamente como foi escrito, nunca vira HTML.
      el('span', { classe: 'texto-anotacao', texto: anotacao.texto }),
      sessao ? el('span', { classe: 'linha-detalhe', texto: `Treino: ${descreverSessao(sessao)}` }) : null,
    ],
  );
}

/** Folha de nova anotação ou de edição. */
export function abrirAnotacao({ anotacao, aoMudar, data: dataInicial }) {
  const editando = Boolean(anotacao);
  const inicial = anotacao ?? { data: dataInicial ?? dataDeHoje(), texto: '' };

  const data = el('input', { classe: 'campo-entrada', type: 'date', value: inicial.data, max: dataDeHoje(), 'aria-label': 'Data' });
  const texto = el('textarea', {
    classe: 'campo-entrada campo-nota',
    rows: 5,
    maxlength: TAMANHO_MAXIMO_ANOTACAO,
    placeholder: 'Ex.: o professor corrigiu a base na passagem; no sparring o jab entrou fácil',
    'aria-label': 'Anotação',
  });
  texto.value = inicial.texto;
  const modalidade = grupoOpcoes({
    // "Nenhuma" usa texto vazio: a anotação fica sem modalidade.
    itens: [{ valor: '', rotulo: 'Nenhuma' }, ...MODALIDADES.map((m) => ({ valor: m.id, rotulo: m.nome }))],
    valor: inicial.modalidade ?? '',
    colunas: 3,
  });

  // Treino do mesmo dia para ligar (opcional). A lista muda quando a data muda.
  const treino = el('select', { classe: 'campo-entrada', 'aria-label': 'Treino ligado' });
  async function carregarTreinos() {
    const doDia = (await sessoes.porPeriodo(data.value, data.value)).sort((a, b) => a.horaInicio.localeCompare(b.horaInicio));
    const escolhido = treino.value || inicial.sessaoId || '';
    treino.replaceChildren(
      el('option', { value: '', texto: doDia.length ? 'Nenhum' : 'Nenhum treino neste dia' }),
      ...doDia.map((s) => el('option', { value: s.id, texto: descreverSessao(s) })),
    );
    treino.value = doDia.some((s) => s.id === escolhido) ? escolhido : '';
  }
  data.addEventListener('change', carregarTreinos);
  carregarTreinos();

  const erro = el('p', { classe: 'erros-formulario', role: 'alert' });
  const campo = (rotulo, conteudo) => el('div', { classe: 'campo' }, [el('p', { classe: 'rotulo-campo', texto: rotulo }), conteudo]);

  const salvar = el('button', {
    classe: 'botao botao-principal folha-confirmar',
    type: 'button',
    texto: 'Salvar',
    aoClicar: async () => {
      const campos = { data: data.value, texto: texto.value, modalidade: modalidade.valor() || null, sessaoId: treino.value || null };
      try {
        await anotacoes.salvar(editando ? editarAnotacao(anotacao, campos) : criarAnotacao(campos, { gerarId: novoId }));
        folha.fechar();
        aoMudar?.();
      } catch (e) {
        erro.textContent = e.message;
      }
    },
  });

  let confirmando = false;
  const excluir = editando
    ? el('button', {
        classe: 'botao botao-perigo folha-confirmar',
        type: 'button',
        texto: 'Excluir anotação',
        aoClicar: async () => {
          if (!confirmando) {
            confirmando = true;
            excluir.textContent = 'Toque de novo para excluir';
            return;
          }
          await anotacoes.excluir(anotacao.id);
          folha.fechar();
          aoMudar?.();
        },
      })
    : null;

  const folha = abrirFolha({
    titulo: editando ? 'Editar anotação' : 'Nova anotação',
    conteudo: [campo('Anotação', texto), campo('Data', data), campo('Modalidade (opcional)', modalidade.elemento), campo('Treino (opcional)', treino), erro, salvar, excluir],
  });
}
