// REGISTRO RÁPIDO: folha que sobe de baixo para registrar ou editar um treino.
//
// Três usos:
// - concluir um agendamento: duração já preenchida com a prevista; escolher a
//   intensidade e tocar em Salvar (o protótipo pede no máximo 3 toques + intensidade);
// - registrar treino avulso: também escolhe modalidade, contexto, data e horário;
// - editar uma sessão salva: os mesmos campos, mais o botão Excluir.
//
// A carga (duração × intensidade) aparece ao vivo enquanto você escolhe.
import { el } from './dom.js';
import { abrirFolha } from './folha.js';
import { contador } from './contador.js';
import { grupoOpcoes } from './opcoes.js';
import { MODALIDADES, CONTEXTOS, nomeModalidade, nomeContexto } from '../dominio/catalogo.js';
import { DURACAO_SESSAO, TAMANHO_MAXIMO_NOTA, nomeIntensidade } from '../dominio/sessoes.js';
import { cargaDaSessao } from '../dominio/carga.js';
import { hoje, horaLocal, formatarDataCurta } from '../dominio/datas.js';
import { concluirAgendamento, registrarAvulsa, editarSessaoSalva, excluirSessao } from '../dados/registro.js';

const DURACAO_PADRAO_AVULSA = 60;

/** Concluir um agendamento (pendente, sem registro ou não realizado). */
export function abrirConcluir(ag, { titulo, aoSalvar }) {
  abrirRegistro({
    titulo: 'Concluir treino',
    rotulo: `${nomeModalidade(ag.modalidade)} · ${titulo} ${ag.hora}`,
    modalidade: ag.modalidade,
    inicial: { duracaoMin: ag.duracaoPrevistaMin, intensidade: null, nota: '' },
    dica: 'Preenchido com a duração prevista.',
    salvar: (campos) => concluirAgendamento(ag.id, campos),
    aoSalvar,
  });
}

/** Registrar um treino sem agendamento. */
export function abrirAvulsa({ aoSalvar }) {
  abrirRegistro({
    titulo: 'Registrar treino',
    avulsa: true,
    inicial: { data: hoje(), horaInicio: horaLocal(new Date()), modalidade: undefined, contexto: 'sozinho', duracaoMin: DURACAO_PADRAO_AVULSA, intensidade: null, nota: '' },
    salvar: (campos) => registrarAvulsa(campos),
    aoSalvar,
  });
}

/** Editar (ou excluir) uma sessão salva. */
export function abrirEdicaoSessao(sessao, { aoSalvar }) {
  const avulsa = !sessao.agendamentoId;
  abrirRegistro({
    titulo: 'Editar treino',
    rotulo: avulsa ? undefined : `${nomeModalidade(sessao.modalidade)} · ${formatarDataCurta(sessao.data)} ${sessao.horaInicio}`,
    modalidade: sessao.modalidade,
    avulsa,
    inicial: sessao,
    salvar: (campos) => editarSessaoSalva(sessao.id, campos),
    excluir: () => excluirSessao(sessao.id),
    textoExcluir: avulsa ? 'O treino sai do histórico.' : 'O treino sai do histórico e a aula volta a ficar pendente.',
    aoSalvar,
  });
}

function campo(rotulo, conteudo, extra) {
  return el('div', { classe: 'campo' }, [el('div', { classe: 'linha-espacada rotulo-linha' }, [el('p', { classe: 'rotulo-campo', texto: rotulo }), extra ?? null]), conteudo]);
}

function abrirRegistro({ titulo, rotulo, modalidade: modalidadeFixa, avulsa = false, inicial, dica, salvar, excluir, textoExcluir, aoSalvar }) {
  // ---------- campos ----------
  const cargaTexto = el('span', { classe: 'carga-valor numero' });
  const nomeFaixa = el('span', { classe: 'rotulo-intensidade' });

  function atualizarCarga() {
    const intensidade = intensidadeGrupo.valor() ?? null;
    const duracaoMin = duracao.valor();
    nomeFaixa.textContent = nomeIntensidade(intensidade);
    const carga = cargaDaSessao({ duracaoMin, intensidade });
    cargaTexto.textContent = carga === null ? `${duracaoMin} × –` : `${duracaoMin} × ${intensidade} = ${carga}`;
  }

  const duracao = contador({
    valor: inicial.duracaoMin,
    min: DURACAO_SESSAO.min,
    max: DURACAO_SESSAO.max,
    passo: DURACAO_SESSAO.passo,
    rotulo: 'Duração',
    aoMudar: atualizarCarga,
  });
  const intensidadeGrupo = grupoOpcoes({
    itens: Array.from({ length: 10 }, (_, i) => ({ valor: i + 1, rotulo: String(i + 1), rotuloAcessivel: `Intensidade ${i + 1}` })),
    valor: inicial.intensidade ?? undefined,
    colunas: 5,
    aoMudar: atualizarCarga,
  });
  intensidadeGrupo.elemento.classList.add('grade-intensidade');

  const nota = el('textarea', {
    classe: 'campo-entrada campo-nota',
    rows: 3,
    maxlength: TAMANHO_MAXIMO_NOTA,
    placeholder: 'Ex.: trabalhei passagem de guarda, cansei no 3º rola',
    'aria-label': 'Nota',
  });
  nota.value = inicial.nota ?? ''; // value, e não texto do HTML: a nota entra sempre como texto

  // Só na avulsa: modalidade, contexto, data e horário.
  let extras = null;
  if (avulsa) {
    extras = {
      modalidade: grupoOpcoes({ itens: MODALIDADES.map((m) => ({ valor: m.id, rotulo: m.nome })), valor: inicial.modalidade, colunas: 4 }),
      contexto: grupoOpcoes({ itens: CONTEXTOS.map((c) => ({ valor: c.id, rotulo: c.nome })), valor: inicial.contexto, colunas: 3 }),
      data: el('input', { classe: 'campo-entrada', type: 'date', value: inicial.data, max: hoje(), 'aria-label': 'Data' }),
      hora: el('input', { classe: 'campo-entrada', type: 'time', value: inicial.horaInicio, 'aria-label': 'Horário' }),
    };
  }

  const erro = el('p', { classe: 'erros-formulario', role: 'alert' });

  function lerCampos() {
    const campos = { duracaoMin: duracao.valor(), intensidade: intensidadeGrupo.valor() ?? null, nota: nota.value };
    if (extras) {
      Object.assign(campos, {
        modalidade: extras.modalidade.valor(),
        contexto: extras.contexto.valor(),
        data: extras.data.value,
        horaInicio: extras.hora.value,
      });
    }
    return campos;
  }

  const botaoSalvar = el('button', {
    classe: 'botao botao-principal folha-confirmar',
    type: 'button',
    texto: 'Salvar',
    aoClicar: async () => {
      erro.textContent = '';
      botaoSalvar.disabled = true;
      try {
        await salvar(lerCampos());
        folha.fechar();
        aoSalvar?.();
      } catch (e) {
        erro.textContent = e.message;
        erro.scrollIntoView({ block: 'center', behavior: 'smooth' });
      } finally {
        botaoSalvar.disabled = false;
      }
    },
  });

  // Excluir pede um segundo toque, porque não tem volta.
  let confirmandoExclusao = false;
  const botaoExcluir = excluir
    ? el('button', {
        classe: 'botao botao-perigo folha-confirmar',
        type: 'button',
        texto: 'Excluir treino',
        aoClicar: async () => {
          if (!confirmandoExclusao) {
            confirmandoExclusao = true;
            botaoExcluir.textContent = 'Toque de novo para excluir';
            return;
          }
          try {
            await excluir();
            folha.fechar();
            aoSalvar?.();
          } catch (e) {
            erro.textContent = e.message;
          }
        },
      })
    : null;

  atualizarCarga();

  const folha = abrirFolha({
    titulo,
    rotulo,
    modalidade: modalidadeFixa,
    conteudo: [
      extras ? campo('Modalidade', extras.modalidade.elemento) : null,
      extras ? el('div', { classe: 'linha-campos' }, [campo('Data', extras.data), campo('Horário', extras.hora)]) : null,
      extras ? campo('Contexto', extras.contexto.elemento) : null,
      campo('Duração', el('div', {}, [duracao.elemento, dica ? el('p', { classe: 'dica-campo', texto: dica }) : null])),
      campo('Intensidade', intensidadeGrupo.elemento, nomeFaixa),
      el('div', { classe: 'caixa-carga' }, [el('span', { classe: 'texto-secundario', texto: 'Carga desta sessão' }), cargaTexto]),
      campo('Nota (opcional)', nota),
      erro,
      botaoSalvar,
      botaoExcluir,
      botaoExcluir ? el('p', { classe: 'texto-secundario texto-pequeno', texto: textoExcluir }) : null,
    ],
  });
}

/** Texto curto de uma sessão: "Boxe · Sozinho · 45 min · intensidade 6". */
export function resumoSessao(sessao) {
  const intensidade = sessao.intensidade ? `intensidade ${sessao.intensidade}` : 'sem intensidade';
  return `${nomeContexto(sessao.contexto)} · ${sessao.duracaoMin} min · ${intensidade}`;
}
