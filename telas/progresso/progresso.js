// Aba Progresso: calendário do mês, carga semanal (8 semanas) e histórico do mês
// com edição. Rota: #progresso ou #progresso/AAAA-MM (mês exibido).
// Os cartões de resumo do mês (treinos, horas, faltas) são do relatório mensal da V2.
import { el, anexar } from '../../app/dom.js';
import { icone } from '../../app/icones.js';
import { montarHash } from '../../app/rotas.js';
import { abrirEdicaoSessao } from '../../app/registro-rapido.js';
import { sessoes } from '../../dados/sessoes.js';
import { agendamentos } from '../../dados/agendamentos.js';
import { rotinas } from '../../dados/rotinas.js';
import { checkins } from '../../dados/checkins.js';
import { anotacoes } from '../../dados/anotacoes.js';
import { nomeModalidade, nomeContexto } from '../../dominio/catalogo.js';
import { hoje as dataDeHoje, somarDias, formatarDataCurta, nomeMes, compararDatas } from '../../dominio/datas.js';
import { cargaDaSessao, cargasSemanais, indicadorDeCarga, DIAS_INDICADOR, DIAS_MEDIA } from '../../dominio/carga.js';
import { resumoCheckin } from '../../dominio/checkin.js';
import { lerMes, limitesDoMes, somarMes, semanasDoCalendario, marcasDoMes, historicoDoMes, rotuloSemana } from '../../dominio/progresso.js';
import { tituloDoAgendamento, abrirAcoes } from '../hoje/agenda.js';
import { formatarCarga } from '../hoje/carga.js';
import { abrirAnotacao } from '../diario/diario.js';

const SEMANAS_GRAFICO = 8;
const ALTURA_BARRAS = 120; // igual a .barra-trilho-alto no tema
const ALTURA_ROTULOS = 21; // espaço + linha do rótulo embaixo de cada barra
const LETRAS_SEMANA = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D']; // segunda a domingo

export async function desenhar(tela, { partes = [] } = {}) {
  const hoje = dataDeHoje();
  const mes = lerMes(partes[0], hoje);
  const { inicio, fim } = limitesDoMes(mes);
  // O gráfico olha 8 semanas até a semana atual; o indicador, 35 dias até hoje.
  const inicioCarga = somarDias(hoje, -Math.max(SEMANAS_GRAFICO * 7 + 6, DIAS_INDICADOR + DIAS_MEDIA));

  const [doMes, agDoMes, recentes, primeira, todasRotinas, checkinsDoMes, anotacoesDoMes] = await Promise.all([
    sessoes.porPeriodo(inicio, fim),
    agendamentos.porPeriodo(inicio, fim),
    sessoes.porPeriodo(inicioCarga, hoje),
    sessoes.primeiraData(),
    rotinas.listar(),
    checkins.porPeriodo(inicio, fim),
    anotacoes.porPeriodo(inicio, fim),
  ]);
  const rotinasPorId = new Map(todasRotinas.map((r) => [r.id, r]));
  const agPorId = new Map(agDoMes.map((a) => [a.id, a]));
  const checkinPorDia = new Map(checkinsDoMes.map((c) => [c.data, c]));
  const anotacoesPorDia = new Map();
  for (const a of anotacoesDoMes) {
    if (!anotacoesPorDia.has(a.data)) anotacoesPorDia.set(a.data, []);
    anotacoesPorDia.get(a.data).push(a);
  }
  const aoMudar = () => {
    tela.replaceChildren();
    desenhar(tela, { partes });
  };

  // Título de uma sessão: o da rotina do agendamento, quando houver, ou o contexto.
  const tituloDaSessao = (s) => {
    const ag = agPorId.get(s.agendamentoId);
    return ag ? tituloDoAgendamento(ag, rotinasPorId) : nomeContexto(s.contexto);
  };

  anexar(
    tela,
    cabecalhoComMes(mes, hoje),
    calendario(mes, hoje, marcasDoMes(doMes, agDoMes, hoje)),
    graficoSemanal(recentes, hoje, primeira),
    el('h2', { classe: 'titulo-secao', texto: 'Histórico' }),
    ...historico(historicoDoMes(doMes, agDoMes, hoje), { checkinPorDia, anotacoesPorDia, tituloDaSessao, rotinasPorId, aoMudar }),
  );
}

function cabecalhoComMes(mes, hoje) {
  const [ano, m] = mes.split('-').map(Number);
  const nome = nomeMes(m - 1);
  const rotulo = ano === Number(hoje.slice(0, 4)) ? nome : `${nome} ${ano}`;
  const ehMesAtual = mes === hoje.slice(0, 7);
  return el('header', { classe: 'cabecalho' }, [
    el('div', { classe: 'cabecalho-linha' }, [
      el('h1', { classe: 'titulo-tela', texto: 'Progresso' }),
      el('nav', { classe: 'navegacao-mes', 'aria-label': 'Mês' }, [
        el('a', { classe: 'botao-mes', href: montarHash('progresso', somarMes(mes, -1)), 'aria-label': 'Mês anterior' }, [icone('voltar', 20)]),
        el('span', { classe: 'nome-mes', texto: rotulo.charAt(0).toUpperCase() + rotulo.slice(1) }),
        // Não há o que ver depois do mês atual.
        ehMesAtual
          ? el('span', { classe: 'botao-mes desativado', 'aria-hidden': 'true' }, [icone('avancar', 20)])
          : el('a', { classe: 'botao-mes', href: montarHash('progresso', somarMes(mes, 1)), 'aria-label': 'Próximo mês' }, [icone('avancar', 20)]),
      ]),
    ]),
  ]);
}

function calendario(mes, hoje, marcas) {
  const cabeca = LETRAS_SEMANA.map((letra) => el('span', { classe: 'calendario-letra', 'aria-hidden': 'true', texto: letra }));
  const dias = semanasDoCalendario(mes)
    .flat()
    .map((data) => {
      if (!data) return el('span', { classe: 'calendario-dia vazio' });
      const marca = marcas.get(data);
      const pontos = [
        ...(marca?.modalidades ?? []).map((mod) => el('span', { classe: 'ponto-modalidade', dados: { modalidade: mod } })),
        marca?.falta ? el('span', { classe: 'ponto-falta' }) : null,
        marca?.semRegistro ? el('span', { classe: 'ponto-sem-registro' }) : null,
      ].filter(Boolean);
      // Para leitores de tela, o dia é descrito em palavras.
      const descricao = [
        formatarDataCurta(data),
        marca?.modalidades.length ? marca.modalidades.map(nomeModalidade).join(', ') : null,
        marca?.falta ? 'falta' : null,
        marca?.semRegistro ? 'sem registro' : null,
      ]
        .filter(Boolean)
        .join(', ');
      const classes = ['calendario-dia'];
      if (data === hoje) classes.push('hoje');
      if (compararDatas(data, hoje) > 0) classes.push('futuro');
      return el('span', { classe: classes.join(' '), 'aria-label': descricao, role: 'img' }, [
        el('span', { classe: 'calendario-numero', texto: String(Number(data.slice(8))) }),
        el('span', { classe: 'calendario-pontos', 'aria-hidden': 'true' }, pontos.slice(0, 4)),
      ]);
    });

  const legenda = [
    ['boxe', 'Boxe'],
    ['muay-thai', 'Muay Thai'],
    ['mma', 'MMA'],
    ['bjj', 'BJJ'],
  ].map(([id, nome]) => el('span', { classe: 'legenda-item' }, [el('span', { classe: 'ponto-modalidade', dados: { modalidade: id } }), el('span', { texto: nome })]));

  return el('div', { classe: 'cartao' }, [
    el('div', { classe: 'calendario' }, [...cabeca, ...dias]),
    el('div', { classe: 'legenda' }, [
      ...legenda,
      el('span', { classe: 'legenda-item' }, [el('span', { classe: 'ponto-falta' }), el('span', { texto: 'Falta' })]),
      el('span', { classe: 'legenda-item' }, [el('span', { classe: 'ponto-sem-registro' }), el('span', { texto: 'Sem registro' })]),
    ]),
  ]);
}

function graficoSemanal(recentes, hoje, primeira) {
  const semanas = cargasSemanais(recentes, hoje, SEMANAS_GRAFICO);
  // A linha tracejada é a mesma "média recente" do Hoje (por semana).
  const { media } = indicadorDeCarga(recentes, hoje, primeira);
  const maior = Math.max(1, media ?? 0, ...semanas.map((w) => w.carga));

  const area = el('div', { classe: 'grafico-semanal' }, [
    ...semanas.map((w, i) => {
      const atual = i === semanas.length - 1;
      const coluna = el('div', { classe: 'barra-coluna' }, [
        el('div', { classe: 'barra-trilho barra-trilho-alto' }, [el('div', { classe: `barra barra-semana${atual ? ' atual' : ''}` })]),
        el('span', { classe: 'barra-rotulo', texto: rotuloSemana(w.inicio) }),
      ]);
      coluna.querySelector('.barra').style.height = w.carga ? `${Math.max(4, (w.carga / maior) * 100)}%` : '3px';
      coluna.title = `${rotuloSemana(w.inicio)}: ${formatarCarga(w.carga)}`;
      return coluna;
    }),
  ]);
  if (media !== null) {
    const linha = el('div', { classe: 'linha-media' }, [el('span', { texto: `média ${formatarCarga(media)}` })]);
    // A linha fica na altura da média dentro da área das barras (120 px de altura),
    // acima da faixa dos rótulos das semanas.
    linha.style.bottom = `${ALTURA_ROTULOS + (media / maior) * ALTURA_BARRAS}px`;
    area.append(linha);
  }

  return el('div', { classe: 'cartao' }, [
    el('div', { classe: 'linha-espacada' }, [
      el('h3', { classe: 'titulo-cartao', texto: 'Carga semanal' }),
      el('span', { classe: 'texto-secundario texto-pequeno', texto: 'seg–dom · últimas 8 semanas' }),
    ]),
    el('p', { classe: 'sr-only', texto: semanas.map((w) => `Semana de ${rotuloSemana(w.inicio)}: ${w.carga}`).join('. ') }),
    area,
  ]);
}

function historico(dias, { checkinPorDia, anotacoesPorDia, tituloDaSessao, rotinasPorId, aoMudar }) {
  if (dias.length === 0 && checkinPorDia.size === 0 && anotacoesPorDia.size === 0) {
    return [el('div', { classe: 'cartao' }, [el('p', { classe: 'texto-secundario', texto: 'Nenhum treino registrado neste mês.' })])];
  }
  // Dias só com check-in ou anotação também entram, para eles aparecerem no histórico.
  const porData = new Map(dias.map((d) => [d.data, d]));
  for (const data of [...checkinPorDia.keys(), ...anotacoesPorDia.keys()]) {
    if (!porData.has(data)) porData.set(data, { data, sessoes: [], semRegistro: [], faltas: [] });
  }
  const ordenados = [...porData.values()].sort((a, b) => compararDatas(b.data, a.data));

  return ordenados.map((dia) => {
    const checkin = checkinPorDia.get(dia.data);
    return el('section', { classe: 'dia-historico', 'aria-label': formatarDataCurta(dia.data) }, [
      el('p', { classe: 'dia-historico-titulo' }, [
        el('span', { texto: formatarDataCurta(dia.data) }),
        checkin ? el('span', { classe: 'texto-secundario', texto: ` · ${resumoCheckin(checkin)}` }) : null,
      ]),
      ...dia.semRegistro.map((ag) => {
        const titulo = tituloDoAgendamento(ag, rotinasPorId);
        return el(
          'button',
          { classe: 'cartao cartao-pendencia item-historico', type: 'button', aoClicar: () => abrirAcoes(ag, { titulo, aoMudar }) },
          [
            el('span', { classe: 'item-historico-texto' }, [
              el('span', { classe: 'linha-principal', texto: `${nomeModalidade(ag.modalidade)} · ${titulo} ${ag.hora}` }),
              el('span', { classe: 'linha-detalhe texto-pendente', texto: 'Sem registro · toque para responder' }),
            ]),
          ],
        );
      }),
      ...dia.faltas.map((ag) =>
        el('button', { classe: 'cartao item-historico', type: 'button', dados: { modalidade: ag.modalidade, estado: 'nao-realizado' }, aoClicar: () => abrirAcoes(ag, { titulo: tituloDoAgendamento(ag, rotinasPorId), aoMudar }) }, [
          el('span', { classe: 'item-historico-texto' }, [
            el('span', { classe: 'linha-principal', texto: `${nomeModalidade(ag.modalidade)} · ${tituloDoAgendamento(ag, rotinasPorId)} ${ag.hora}` }),
            el('span', { classe: 'linha-detalhe', texto: ag.motivo ? `Falta · ${ag.motivo}` : 'Falta' }),
          ]),
        ]),
      ),
      ...dia.sessoes.map((s) => {
        const carga = cargaDaSessao(s);
        return el(
          'button',
          { classe: 'cartao item-historico', type: 'button', dados: { modalidade: s.modalidade }, 'aria-label': `Editar treino de ${nomeModalidade(s.modalidade)}`, aoClicar: () => abrirEdicaoSessao(s, { aoSalvar: aoMudar }) },
          [
            el('span', { classe: 'item-historico-texto' }, [
              el('span', { classe: 'linha-principal', texto: `${nomeModalidade(s.modalidade)} · ${tituloDaSessao(s)}` }),
              el('span', { classe: 'linha-detalhe', texto: `${s.duracaoMin} min · ${s.intensidade ? `intensidade ${s.intensidade}` : 'sem intensidade'}` }),
              s.nota ? el('span', { classe: 'linha-detalhe nota-historico', texto: s.nota }) : null,
            ]),
            el('span', { classe: 'item-historico-carga' }, [
              el('span', { classe: 'numero', texto: carga === null ? '–' : formatarCarga(carga) }),
              el('span', { classe: 'texto-secundario texto-pequeno', texto: 'carga' }),
            ]),
            el('span', { classe: 'item-historico-editar', 'aria-hidden': 'true' }, [icone('lapis', 18)]),
          ],
        );
      }),
      ...(anotacoesPorDia.get(dia.data) ?? []).map((a) =>
        el('button', { classe: 'cartao item-historico', type: 'button', 'aria-label': 'Editar anotação', aoClicar: () => abrirAnotacao({ anotacao: a, aoMudar }) }, [
          el('span', { classe: 'item-historico-texto' }, [
            el('span', { classe: 'linha-detalhe', texto: a.modalidade ? `Anotação · ${nomeModalidade(a.modalidade)}` : 'Anotação' }),
            // textContent: o texto aparece como foi escrito, nunca vira HTML.
            el('span', { classe: 'texto-anotacao-historico', texto: a.texto }),
          ]),
          el('span', { classe: 'item-historico-editar', 'aria-hidden': 'true' }, [icone('lapis', 18)]),
        ]),
      ),
    ]);
  });
}
