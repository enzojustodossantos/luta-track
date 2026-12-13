// Aba Hoje. Nesta etapa: agenda de hoje, treino extra e próximos dias.
// Pendências, check-in, carga e aviso de backup entram na Etapa 11.
import { el, anexar } from '../../app/dom.js';
import { cabecalho } from '../../app/cabecalho.js';
import { hoje as dataDeHoje, formatarDataLonga, somarDias } from '../../dominio/datas.js';
import { ordenarAgendamentos } from '../../dominio/agendamentos.js';
import { agendamentos } from '../../dados/agendamentos.js';
import { rotinas } from '../../dados/rotinas.js';
import { cartaoAgendamento, linhaProximo, abrirFormulario } from './agenda.js';

/** Quantos dias depois de hoje aparecem em "Próximos dias". */
const DIAS_PROXIMOS = 3;

export async function desenhar(tela) {
  const hoje = dataDeHoje();
  const [doDia, proximos, todasRotinas] = await Promise.all([
    agendamentos.porData(hoje),
    agendamentos.porPeriodo(somarDias(hoje, 1), somarDias(hoje, DIAS_PROXIMOS)),
    rotinas.listar(),
  ]);
  const rotinasPorId = new Map(todasRotinas.map((r) => [r.id, r]));

  // Depois de qualquer ação, a tela é desenhada de novo com os dados do banco.
  const aoMudar = () => {
    tela.replaceChildren();
    desenhar(tela);
  };
  const contexto = { hoje, rotinasPorId, aoMudar };

  const cartoesDoDia = await Promise.all(ordenarAgendamentos(doDia).map((ag) => cartaoAgendamento(ag, contexto)));
  // Em "Próximos dias" não mostramos o original de um reagendamento (o novo já aparece).
  const proximosVisiveis = ordenarAgendamentos(proximos).filter((a) => a.estado !== 'reagendado');

  anexar(
    tela,
    cabecalho({ titulo: 'Hoje', subtitulo: formatarDataLonga(hoje), acao: { rotulo: 'Configurações', icone: 'engrenagem', href: '#config' } }),
    el('h2', { classe: 'titulo-secao', texto: 'Agenda de hoje' }),
    cartoesDoDia.length
      ? el('div', { classe: 'lista-cartoes' }, cartoesDoDia)
      : el('div', { classe: 'cartao' }, [el('p', { classe: 'texto-secundario', texto: todasRotinas.length ? 'Nenhum treino marcado para hoje.' : 'Nenhum treino marcado. Cadastre suas aulas fixas em Configurações.' })]),
    el('button', { classe: 'botao botao-tracejado', type: 'button', texto: '+ Adicionar treino extra', aoClicar: () => abrirFormulario({ aoMudar }) }),
    el('h2', { classe: 'titulo-secao', texto: 'Próximos dias' }),
    proximosVisiveis.length
      ? el('div', { classe: 'cartao lista-proximos' }, proximosVisiveis.map((ag) => linhaProximo(ag, contexto)))
      : el('div', { classe: 'cartao' }, [el('p', { classe: 'texto-secundario', texto: 'Nada marcado nos próximos 3 dias.' })]),
  );
}
