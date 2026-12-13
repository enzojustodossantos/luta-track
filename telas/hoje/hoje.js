// Aba Hoje, de cima para baixo (como no protótipo):
// aviso de backup, pendências "Fez?" dos últimos 7 dias, treinos sem intensidade,
// check-in, agenda de hoje (com os avulsos), extra e registrar treino, carga e
// próximos 3 dias. "Treinar agora" entra na V1b.
import { el, anexar } from '../../app/dom.js';
import { cabecalho } from '../../app/cabecalho.js';
import { hoje as dataDeHoje, formatarDataLonga, somarDias } from '../../dominio/datas.js';
import { ordenarAgendamentos } from '../../dominio/agendamentos.js';
import { agendamentos } from '../../dados/agendamentos.js';
import { rotinas } from '../../dados/rotinas.js';
import { sessoes } from '../../dados/sessoes.js';
import { abrirAvulsa } from '../../app/registro-rapido.js';
import { cartaoCarga } from './carga.js';
import { cartaoCheckin } from './checkin.js';
import { cartaoPendencia, cartaoSemIntensidade, cartaoAvisoBackup } from './pendencias.js';
import { configuracoes } from '../../dados/configuracoes.js';
import { pendenciasDoHoje, avisoDeBackup, DIAS_PENDENCIAS } from '../../dominio/painel.js';
import { sessoesSemIntensidade } from '../../dominio/carga.js';
import { cartaoAgendamento, cartaoSessaoAvulsa, linhaProximo, abrirFormulario } from './agenda.js';

/** Quantos dias depois de hoje aparecem em "Próximos dias". */
const DIAS_PROXIMOS = 3;

export async function desenhar(tela) {
  const hoje = dataDeHoje();
  const [doDia, sessoesDoDia, proximos, todasRotinas, passados, todasSessoes, config] = await Promise.all([
    agendamentos.porData(hoje),
    sessoes.porPeriodo(hoje, hoje),
    agendamentos.porPeriodo(somarDias(hoje, 1), somarDias(hoje, DIAS_PROXIMOS)),
    rotinas.listar(),
    agendamentos.porPeriodo(somarDias(hoje, -DIAS_PENDENCIAS), somarDias(hoje, -1)),
    sessoes.listar(),
    configuracoes.obter(),
  ]);
  const pendencias = pendenciasDoHoje(passados, hoje);
  const semIntensidade = sessoesSemIntensidade(todasSessoes);
  const backup = avisoDeBackup(config, hoje, todasRotinas.length > 0 || todasSessoes.length > 0);
  const rotinasPorId = new Map(todasRotinas.map((r) => [r.id, r]));

  // Depois de qualquer ação, a tela é desenhada de novo com os dados do banco.
  const aoMudar = () => {
    tela.replaceChildren();
    desenhar(tela);
  };
  const contexto = { hoje, rotinasPorId, aoMudar };

  // Agendamentos e treinos avulsos do dia, juntos em ordem de horário.
  const itens = [
    ...doDia.map((ag) => ({ hora: ag.hora, montar: () => cartaoAgendamento(ag, contexto) })),
    ...sessoesDoDia.filter((s) => !s.agendamentoId).map((s) => ({ hora: s.horaInicio, montar: () => cartaoSessaoAvulsa(s, contexto) })),
  ].sort((a, b) => a.hora.localeCompare(b.hora));
  const cartoesDoDia = await Promise.all(itens.map((item) => item.montar()));
  // Em "Próximos dias" não mostramos o original de um reagendamento (o novo já aparece).
  const proximosVisiveis = ordenarAgendamentos(proximos).filter((a) => a.estado !== 'reagendado');

  anexar(
    tela,
    cabecalho({ titulo: 'Hoje', subtitulo: formatarDataLonga(hoje), acao: { rotulo: 'Configurações', icone: 'engrenagem', href: '#config' } }),
    backup.mostrar ? cartaoAvisoBackup(backup) : null,
    ...pendencias.map((ag) => cartaoPendencia(ag, contexto)),
    ...semIntensidade.map((sessao) => cartaoSemIntensidade(sessao, contexto)),
    await cartaoCheckin(hoje),
    el('h2', { classe: 'titulo-secao', texto: 'Agenda de hoje' }),
    cartoesDoDia.length
      ? el('div', { classe: 'lista-cartoes' }, cartoesDoDia)
      : el('div', { classe: 'cartao' }, [el('p', { classe: 'texto-secundario', texto: todasRotinas.length ? 'Nenhum treino marcado para hoje.' : 'Nenhum treino marcado. Cadastre suas aulas fixas em Configurações.' })]),
    // "Registrar treino" é secundário (sem a cor de destaque): o destaque fica para
    // "Treinar agora", na V1b.
    el('div', { classe: 'linha-botoes linha-botoes-hoje' }, [
      el('button', { classe: 'botao botao-tracejado', type: 'button', texto: '+ Adicionar treino extra', aoClicar: () => abrirFormulario({ aoMudar }) }),
      el('button', { classe: 'botao', type: 'button', texto: 'Registrar treino', aoClicar: () => abrirAvulsa({ aoSalvar: aoMudar }) }),
    ]),
    await cartaoCarga(hoje),
    el('h2', { classe: 'titulo-secao', texto: 'Próximos dias' }),
    proximosVisiveis.length
      ? el('div', { classe: 'cartao lista-proximos' }, proximosVisiveis.map((ag) => linhaProximo(ag, contexto)))
      : el('div', { classe: 'cartao' }, [el('p', { classe: 'texto-secundario', texto: 'Nada marcado nos próximos 3 dias.' })]),
  );
}
