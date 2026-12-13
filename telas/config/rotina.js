// Rotina fixa em Configurações: a lista (seção) e o formulário de criar/editar.
// Rotas: #config/rotina/nova  e  #config/rotina/<id>
import { el, anexar } from '../../app/dom.js';
import { cabecalho } from '../../app/cabecalho.js';
import { grupoOpcoes } from '../../app/opcoes.js';
import { contador } from '../../app/contador.js';
import { montarHash } from '../../app/rotas.js';
import { rotinas } from '../../dados/rotinas.js';
import { salvarRotinas } from '../../dados/agenda.js';
import { novoId } from '../../dados/ids.js';
import { MODALIDADES, CONTEXTOS, nomeModalidade } from '../../dominio/catalogo.js';
import { hoje, nomeDiaSemana, formatarDataCurta } from '../../dominio/datas.js';
import {
  DURACAO,
  TAMANHO_MAXIMO_TITULO,
  criarRotinas,
  editarRotina,
  pausarRotina,
  reativarRotina,
  encerrarRotina,
  situacaoRotina,
  ordenarRotinas,
  tituloPadrao,
} from '../../dominio/rotinas.js';

// Dias na ordem da semana do app (segunda primeiro), com o número do JavaScript (0 = domingo).
const DIAS = [1, 2, 3, 4, 5, 6, 0].map((dia) => ({ valor: dia, rotulo: nomeDiaSemana(dia, true), rotuloAcessivel: nomeDiaSemana(dia) }));

const TEXTO_SITUACAO = { ativa: 'Ativa', pausada: 'Pausada', encerrada: 'Encerrada' };

// ---------- Lista (seção de Configurações) ----------

/** Cartão de uma rotina na lista. Tocar abre o formulário. */
function cartaoRotina(rotina) {
  const situacao = situacaoRotina(rotina);
  return el('a', { classe: 'cartao cartao-link', href: montarHash('config', 'rotina', rotina.id), dados: { modalidade: rotina.modalidade, situacao } }, [
    el('div', { classe: 'linha-espacada' }, [
      el('span', { classe: 'horario numero', texto: `${nomeDiaSemana(rotina.diaSemana, true)} · ${rotina.hora}` }),
      el('span', { classe: 'etiqueta-modalidade', texto: nomeModalidade(rotina.modalidade) }),
    ]),
    el('p', { classe: 'linha-principal', texto: `${rotina.titulo} · ${rotina.duracaoPrevistaMin} min` }),
    el('p', {
      classe: 'linha-detalhe',
      texto: situacao === 'encerrada' ? `Encerrada (valeu até ${formatarDataCurta(rotina.vigenteAte)})` : TEXTO_SITUACAO[situacao],
    }),
  ]);
}

/** Seção "Rotina fixa" da tela de Configurações. */
export async function secaoRotinas() {
  const todas = ordenarRotinas(await rotinas.listar());
  const vigentes = todas.filter((r) => situacaoRotina(r) !== 'encerrada');
  const encerradas = todas.filter((r) => situacaoRotina(r) === 'encerrada');

  return el('div', {}, [
    vigentes.length === 0
      ? el('div', { classe: 'cartao' }, [el('p', { classe: 'texto-secundario', texto: 'Nenhuma aula fixa ainda. Cadastre as aulas que se repetem toda semana.' })])
      : null,
    ...vigentes.map(cartaoRotina),
    el('a', { classe: 'botao botao-tracejado', href: montarHash('config', 'rotina', 'nova'), texto: '+ Adicionar aula fixa' }),
    encerradas.length
      ? el('details', { classe: 'encerradas' }, [el('summary', { texto: `Encerradas (${encerradas.length})` }), ...encerradas.map(cartaoRotina)])
      : null,
  ]);
}

// ---------- Formulário ----------

/**
 * Desenha o formulário.
 * @param {HTMLElement} tela
 * @param {string} id  'nova' ou o id de uma rotina
 */
export async function desenharFormularioRotina(tela, id) {
  const criando = id === 'nova';
  const rotina = criando ? null : await rotinas.obter(id);
  const voltar = { rotulo: 'Configurações', href: '#config' };

  if (!criando && !rotina) {
    anexar(tela, cabecalho({ titulo: 'Aula fixa', voltar }), el('div', { classe: 'cartao' }, [el('p', { texto: 'Esta aula fixa não existe mais.' })]));
    return;
  }

  const situacao = rotina ? situacaoRotina(rotina) : 'ativa';
  if (situacao === 'encerrada') {
    anexar(
    tela,
      cabecalho({ titulo: 'Aula fixa', voltar }),
      cartaoRotina(rotina),
      el('p', { classe: 'texto-secundario', texto: 'Esta aula fixa foi encerrada. Os treinos já registrados continuam no histórico.' }),
    );
    return;
  }

  // Valores iniciais: os da rotina, ou padrões para uma nova.
  const inicial = rotina ?? { modalidade: undefined, hora: '19:00', duracaoPrevistaMin: DURACAO.padrao, contexto: 'aula', titulo: '' };

  const modalidade = grupoOpcoes({
    itens: MODALIDADES.map((m) => ({ valor: m.id, rotulo: m.nome })),
    valor: inicial.modalidade,
    colunas: 4,
  });
  // Criando: pode escolher vários dias (vira uma rotina por dia). Editando: um dia só.
  const dias = grupoOpcoes({
    itens: DIAS,
    valor: criando ? [] : inicial.diaSemana,
    multiplo: criando,
    colunas: 7,
  });
  dias.elemento.classList.add('grade-dias');

  const hora = el('input', { classe: 'campo-entrada numero-campo', type: 'time', value: inicial.hora, required: true, 'aria-label': 'Horário' });
  const duracao = contador({ valor: inicial.duracaoPrevistaMin, min: DURACAO.min, max: DURACAO.max, passo: DURACAO.passo, rotulo: 'Duração' });

  const titulo = el('input', {
    classe: 'campo-entrada',
    type: 'text',
    maxlength: TAMANHO_MAXIMO_TITULO,
    value: rotina?.titulo ?? '',
    placeholder: `Ex.: ${tituloPadrao(inicial.contexto)}`,
    'aria-label': 'Título',
  });
  const contexto = grupoOpcoes({
    itens: CONTEXTOS.map((c) => ({ valor: c.id, rotulo: c.nome })),
    valor: inicial.contexto,
    colunas: 3,
    // O exemplo do título acompanha o contexto escolhido.
    aoMudar: (valor) => titulo.setAttribute('placeholder', `Ex.: ${tituloPadrao(valor)}`),
  });

  const erros = el('p', { classe: 'erros-formulario', role: 'alert' });

  function lerCampos() {
    return {
      modalidade: modalidade.valor(),
      hora: hora.value,
      duracaoPrevistaMin: duracao.valor(),
      contexto: contexto.valor(),
      titulo: titulo.value,
    };
  }

  async function salvar() {
    erros.textContent = '';
    try {
      if (criando) {
        const novas = criarRotinas({ ...lerCampos(), dias: dias.valor() }, { hoje: hoje(), gerarId: novoId });
        await salvarRotinas(novas);
      } else {
        await salvarRotinas([editarRotina(rotina, { ...lerCampos(), diaSemana: dias.valor() })]);
      }
      location.hash = '#config';
    } catch (erro) {
      erros.textContent = erro.message;
      erros.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  }

  const campo = (rotulo, conteudo) => el('div', { classe: 'campo' }, [el('p', { classe: 'rotulo-campo', texto: rotulo }), conteudo]);

  anexar(
    tela,
    cabecalho({ titulo: criando ? 'Nova aula fixa' : 'Editar aula fixa', voltar }),
    el('div', { classe: 'cartao' }, [
      campo('Modalidade', modalidade.elemento),
      campo(criando ? 'Dias da semana' : 'Dia da semana', dias.elemento),
      campo('Horário', hora),
      campo('Duração prevista', duracao.elemento),
      campo('Contexto', contexto.elemento),
      campo('Título (opcional)', titulo),
    ]),
    erros,
    el('button', { classe: 'botao botao-principal', type: 'button', texto: 'Salvar', aoClicar: salvar }),
    criando ? null : acoesDaRotina(rotina),
  );
}

/** Pausar/reativar e encerrar (só na edição). */
function acoesDaRotina(rotina) {
  const situacao = situacaoRotina(rotina);

  const pausarOuReativar = el('button', {
    classe: 'botao',
    type: 'button',
    texto: situacao === 'ativa' ? 'Pausar' : 'Reativar',
    aoClicar: async () => {
      await salvarRotinas([situacao === 'ativa' ? pausarRotina(rotina) : reativarRotina(rotina)]);
      location.hash = '#config';
    },
  });

  // Encerrar não tem volta: o primeiro toque só pede confirmação.
  let confirmando = false;
  const encerrar = el('button', {
    classe: 'botao botao-perigo',
    type: 'button',
    texto: 'Encerrar',
    aoClicar: async () => {
      if (!confirmando) {
        confirmando = true;
        encerrar.textContent = 'Toque de novo para encerrar';
        return;
      }
      await salvarRotinas([encerrarRotina(rotina, hoje())]);
      location.hash = '#config';
    },
  });

  return el('div', { classe: 'pilha-botoes' }, [
    pausarOuReativar,
    encerrar,
    el('p', {
      classe: 'texto-secundario texto-pequeno',
      texto: 'Pausar para de criar esta aula na agenda até você reativar. Encerrar tira a aula da rotina de vez; os treinos já feitos ficam no histórico.',
    }),
  ]);
}
