// Cartão "Carga · últimos 7 dias" do Hoje: número grande, média recente, faixa e
// barras de cada dia. A conta está em dominio/carga.js.
import { el } from '../../app/dom.js';
import { sessoes } from '../../dados/sessoes.js';
import { somarDias, nomeDiaSemana, diaSemana } from '../../dominio/datas.js';
import { indicadorDeCarga, cargasPorDia, cargaDaSessao, textoDaFaixa, DIAS_INDICADOR, DIAS_MEDIA } from '../../dominio/carga.js';

const ROTULO_FAIXA = { abaixo: 'Abaixo do normal', dentro: 'Dentro do normal', acima: 'Acima do normal' };

/** 1395 → "1.395" */
export const formatarCarga = (n) => Math.round(n).toLocaleString('pt-BR');

export async function cartaoCarga(hoje) {
  // Só as sessões necessárias: os 7 dias e os 28 antes deles.
  const inicio = somarDias(hoje, -(DIAS_INDICADOR + DIAS_MEDIA - 1));
  const [recentes, primeira] = await Promise.all([sessoes.porPeriodo(inicio, hoje), sessoes.primeiraData()]);
  const indicador = indicadorDeCarga(recentes, hoje, primeira);

  const dias = cargasPorDia(recentes, somarDias(hoje, -(DIAS_INDICADOR - 1)), hoje);
  const maior = Math.max(1, ...dias.map((d) => d.carga));

  // Cada barra usa a cor da modalidade que mais pesou no dia.
  const modalidadeDoDia = (data) => {
    let melhor = null;
    for (const s of recentes) {
      if (s.data !== data) continue;
      const carga = cargaDaSessao(s) ?? 0;
      if (!melhor || carga > melhor.carga) melhor = { carga, modalidade: s.modalidade };
    }
    return melhor?.modalidade;
  };

  const barras = el(
    'div',
    { classe: 'barras-carga', role: 'img', 'aria-label': dias.map((d) => `${nomeDiaSemana(diaSemana(d.data))}: ${d.carga}`).join(', ') },
    dias.map((d) => {
      const coluna = el('div', { classe: 'barra-coluna' }, [
        el('div', { classe: 'barra-trilho' }, [el('div', { classe: 'barra', dados: { modalidade: modalidadeDoDia(d.data) } })]),
        el('span', { classe: 'barra-rotulo', texto: nomeDiaSemana(diaSemana(d.data), true) }),
      ]);
      // Altura proporcional ao maior dia; um dia com treino tem pelo menos um risco visível.
      coluna.querySelector('.barra').style.height = d.carga ? `${Math.max(6, (d.carga / maior) * 100)}%` : '3px';
      return coluna;
    }),
  );

  const detalhe =
    indicador.faixa === null
      ? el('p', { classe: 'texto-secundario texto-pequeno', texto: 'O indicador aparece depois de 14 dias de registros.' })
      : el('div', { classe: 'linha-espacada linha-carga' }, [
          el('span', { classe: 'texto-secundario texto-pequeno', texto: `média recente ${formatarCarga(indicador.media)} por semana` }),
          el('span', { classe: 'selo-faixa', dados: { faixa: indicador.faixa }, title: textoDaFaixa(indicador.faixa), texto: ROTULO_FAIXA[indicador.faixa] }),
        ]);

  return el('div', { classe: 'cartao cartao-carga' }, [
    el('div', { classe: 'linha-espacada' }, [
      el('h3', { classe: 'titulo-cartao', texto: 'Carga · últimos 7 dias' }),
      el('span', { classe: 'texto-secundario texto-pequeno', texto: `hoje: ${formatarCarga(indicador.hoje)}` }),
    ]),
    el('p', { classe: 'numero carga-grande', texto: formatarCarga(indicador.ultimos7) }),
    detalhe,
    barras,
  ]);
}
