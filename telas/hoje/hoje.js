// Aba Hoje. Por enquanto só o cabeçalho; o painel completo vem na Etapa 11.
import { el, anexar } from '../../app/dom.js';
import { cabecalho } from '../../app/cabecalho.js';
import { hoje, formatarDataLonga } from '../../dominio/datas.js';

export function desenhar(tela) {
  anexar(
    tela,
    cabecalho({ titulo: 'Hoje', subtitulo: formatarDataLonga(hoje()), acao: { rotulo: 'Configurações', icone: 'engrenagem', href: '#config' } }),
    el('div', { classe: 'cartao' }, [
      el('p', { classe: 'texto-intermediario', texto: 'Aqui vão aparecer a agenda do dia, o check-in, a carga e os próximos treinos.' }),
    ]),
  );
}
