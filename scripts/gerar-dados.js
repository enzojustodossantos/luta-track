// GERADOR DE DADOS DE TESTE (fora do app publicado)
// ---------------------------------------------------
// Cria um arquivo de backup com 1 ano de dados fictícios (cerca de 400 treinos),
// para medir o desempenho do app com bastante histórico.
//
// Uso:
//   npm run dados-teste                  → dados-teste/luta-track-dados-teste.json
//   npm run dados-teste -- arquivo.json  → grava no caminho escolhido
//
// Depois, no app: Configurações → Backup → Importar. ATENÇÃO: importar SUBSTITUI
// todos os dados do aparelho. Use num navegador de teste, ou faça antes um backup
// dos seus dados reais para voltar depois.
//
// Os dados usam as mesmas regras do app (dominio/), então o arquivo passa pela
// validação da importação. O sorteio usa uma semente fixa: rodar de novo gera o
// mesmo arquivo (útil para comparar medições).
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { criarRotinas } from '../dominio/rotinas.js';
import { gerarOcorrencias, criarExtra } from '../dominio/agendamentos.js';
import { concluir, marcarNaoRealizado, cancelar } from '../dominio/estados.js';
import { sessaoDoAgendamento, sessaoAvulsa } from '../dominio/sessoes.js';
import { atualizarCheckin, NIVEIS_DOR } from '../dominio/checkin.js';
import { criarAnotacao } from '../dominio/anotacoes.js';
import { somarDias, listaDeDatas, hoje as dataDeHoje, paraDate } from '../dominio/datas.js';
import { montarBackup } from '../dados/backup.js';
import { dadosVazios } from '../dados/esquema.js';
import { CONFIGURACOES_PADRAO } from '../dados/configuracoes.js';

/** Sorteio com semente (mulberry32): mesmo resultado a cada execução. */
function sorteador(semente) {
  let a = semente >>> 0;
  const proximo = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    numero: proximo,
    chance: (p) => proximo() < p,
    inteiro: (min, max) => min + Math.floor(proximo() * (max - min + 1)),
    item: (lista) => lista[Math.floor(proximo() * lista.length)],
  };
}

const NOTAS = [
  'Passagem de guarda melhorou, mas ainda perco a base no final.',
  'Jab mais solto hoje. Lembrar de voltar a guarda depois do direto.',
  'Sparring leve, cansei no terceiro round.',
  'Professor corrigiu o chute: girar mais o pé de apoio.',
  'Raspagem de gancho funcionou duas vezes no rola.',
  'Clinch: segurar a nuca com as duas mãos e puxar para baixo.',
  'Treino de cardio pesado, joelho reclamou um pouco.',
  'Queda de dupla perna: entrar mais baixo.',
];
const LOCAIS_DOR = ['joelho', 'ombro', 'lombar', 'punho', 'canela'];

/**
 * Gera os dados de um ano até "hoje" (inclusive).
 * @returns {object} dados no formato do banco (stores do usuário)
 */
export function gerarDados({ hoje = dataDeHoje(), dias = 365, semente = 42 } = {}) {
  const sorte = sorteador(semente);
  let contador = 0;
  const gerarId = () => `teste-${(++contador).toString(36).padStart(6, '0')}`;
  const inicio = somarDias(hoje, -(dias - 1));
  const agora = (data, hora = '21:00') => paraDate(data).setHours(Number(hora.slice(0, 2)), Number(hora.slice(3)));

  // Rotina fixa: BJJ seg e qua, Muay Thai ter e qui, Boxe sábado de manhã.
  const ctx = { hoje: inicio, gerarId };
  const rotinas = [
    ...criarRotinas({ modalidade: 'bjj', dias: [1, 3], hora: '19:00', duracaoPrevistaMin: 90, contexto: 'aula', titulo: 'Aula' }, ctx),
    ...criarRotinas({ modalidade: 'muay-thai', dias: [2, 4], hora: '19:30', duracaoPrevistaMin: 60, contexto: 'aula', titulo: 'Aula' }, ctx),
    ...criarRotinas({ modalidade: 'boxe', dias: [6], hora: '10:00', duracaoPrevistaMin: 60, contexto: 'aula', titulo: 'Aula de sábado' }, ctx),
  ];

  // Agendamentos da rotina no ano todo (a geração normal só cria 14 dias à frente;
  // aqui simulamos que o app foi aberto todo dia).
  const agendamentos = rotinas.flatMap((r) => gerarOcorrencias(r, { hoje: inicio, chavesExistentes: new Set(), gerarId, dias }));
  const sessoes = [];
  const intensidade = () => sorte.inteiro(4, 9);
  const duracao = (prevista) => Math.max(15, prevista + sorte.item([-15, 0, 0, 0, 15]));

  const finais = agendamentos.map((ag) => {
    if (ag.data === hoje) return ag; // a aula de hoje fica pendente
    const ultimosDias = ag.data >= somarDias(hoje, -5);
    const r = sorte.numero();
    if (ultimosDias && r < 0.25) return ag; // algumas "sem registro" nos últimos dias
    if (r < 0.08) return marcarNaoRealizado(ag, sorte.chance(0.5) ? sorte.item(['gripe', 'trabalho', 'cansaço']) : '');
    if (r < 0.13) return cancelar(ag, sorte.chance(0.5) ? 'academia fechada' : '');
    const sessao = sessaoDoAgendamento(
      ag,
      { duracaoMin: duracao(ag.duracaoPrevistaMin), intensidade: intensidade(), nota: sorte.chance(0.15) ? sorte.item(NOTAS) : '' },
      { agora: agora(ag.data, ag.hora), gerarId },
    );
    sessoes.push(sessao);
    return concluir(ag);
  });

  // Extras (agendados e concluídos) e treinos avulsos ao longo do ano.
  for (const data of listaDeDatas(inicio, somarDias(hoje, -1))) {
    if (sorte.chance(0.32)) {
      const extra = criarExtra(
        { data, hora: sorte.item(['07:00', '12:00', '18:00']), modalidade: sorte.item(['boxe', 'mma', 'muay-thai']), contexto: sorte.item(['sozinho', 'parceiro']), duracaoPrevistaMin: sorte.item([30, 45, 60]) },
        { gerarId },
      );
      sessoes.push(sessaoDoAgendamento(extra, { duracaoMin: extra.duracaoPrevistaMin, intensidade: intensidade(), nota: '' }, { agora: agora(data), gerarId }));
      finais.push(concluir(extra));
    } else if (sorte.chance(0.22)) {
      sessoes.push(
        sessaoAvulsa(
          { data, horaInicio: '06:30', modalidade: sorte.item(['boxe', 'mma']), contexto: 'sozinho', duracaoMin: sorte.item([20, 30, 40]), intensidade: intensidade(), nota: '' },
          { agora: agora(data), gerarId },
        ),
      );
    }
  }

  // Check-in na maioria dos dias; anotações em alguns treinos.
  const checkins = [];
  for (const data of listaDeDatas(inicio, hoje)) {
    if (!sorte.chance(0.75)) continue;
    const dor = sorte.chance(0.7) ? 'nenhuma' : sorte.item(NIVEIS_DOR.slice(1)).id;
    checkins.push(atualizarCheckin(undefined, data, { energia: sorte.inteiro(2, 5), dor, localDor: dor === 'nenhuma' ? '' : sorte.item(LOCAIS_DOR) }));
  }
  const anotacoes = sessoes
    .filter(() => sorte.chance(0.15))
    .map((s) => criarAnotacao({ data: s.data, texto: sorte.item(NOTAS), modalidade: s.modalidade, sessaoId: s.id }, { gerarId }));

  return {
    ...dadosVazios(),
    rotinas,
    agendamentos: finais,
    sessoes,
    checkins,
    anotacoes,
    configuracoes: [{ ...CONFIGURACOES_PADRAO, ultimoBackupEm: agora(somarDias(hoje, -2)) }],
  };
}

// Execução pela linha de comando (e não quando um teste importa este arquivo).
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const destino = resolve(process.argv[2] ?? resolve(raiz, 'dados-teste', 'luta-track-dados-teste.json'));
  const dados = gerarDados();
  mkdirSync(dirname(destino), { recursive: true });
  writeFileSync(destino, JSON.stringify(montarBackup(dados), null, 1));
  const n = (store) => dados[store].length;
  console.log(`Arquivo: ${destino}`);
  console.log(`Rotinas ${n('rotinas')} · agendamentos ${n('agendamentos')} · sessões ${n('sessoes')} · check-ins ${n('checkins')} · anotações ${n('anotacoes')}`);
}
