// Ícones de traço em SVG, desenhados aqui mesmo (sem arquivos e sem emoji).
//
// Cada ícone é uma lista de formas simples num quadro de 24×24.
// O traço usa "currentColor": o ícone pega a cor do texto do elemento onde está,
// então fica laranja na aba ativa e cinza nas outras sem precisar de outro arquivo.

const SVG = 'http://www.w3.org/2000/svg';

// [tag, atributos]
const DESENHOS = {
  calendario: [
    ['rect', { x: 3.5, y: 5, width: 17, height: 15.5, rx: 2.5 }],
    ['path', { d: 'M3.5 10h17M8 3v4M16 3v4' }],
  ],
  cronometro: [
    ['circle', { cx: 12, cy: 13.5, r: 7.5 }],
    ['path', { d: 'M12 9.5v4l2.5 2M10 2.5h4M12 2.5V6M18.5 6.5l1.5-1.5' }],
  ],
  diario: [
    ['path', { d: 'M6.5 3h8l4 4v13a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z' }],
    ['path', { d: 'M9 11h6M9 15h6M9 7h3' }],
  ],
  grafico: [['path', { d: 'M3.5 20.5h17M7 17v-4M12 17V7M17 17v-6' }]],
  engrenagem: [
    ['circle', { cx: 12, cy: 12, r: 3 }],
    [
      'path',
      {
        // Contorno de engrenagem com 8 dentes.
        d: 'M10.3 3.5h3.4l.5 2.3 1.6.9 2.2-.8 1.7 2.9-1.8 1.6v1.8l1.8 1.6-1.7 2.9-2.2-.8-1.6.9-.5 2.3h-3.4l-.5-2.3-1.6-.9-2.2.8-1.7-2.9 1.8-1.6v-1.8L4.3 8.8 6 5.9l2.2.8 1.6-.9z',
      },
    ],
  ],
  voltar: [['path', { d: 'M15 5l-7 7 7 7' }]],
  avancar: [['path', { d: 'M9 5l7 7-7 7' }]],
  lapis: [['path', { d: 'M4 20l1-4.5L15.5 5a2.1 2.1 0 0 1 3 3L8 18.5zM13.5 7l3 3' }]],
  confirmar: [['path', { d: 'M5 12.5l4.5 4.5L19 7.5' }]],
  relogio: [
    ['circle', { cx: 12, cy: 12, r: 8.5 }],
    ['path', { d: 'M12 7.5V12l3 2' }],
  ],
};

/**
 * Cria um ícone.
 * @param {keyof DESENHOS} nome
 * @param {number} [tamanho=24] em pixels
 */
export function icone(nome, tamanho = 24) {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', tamanho);
  svg.setAttribute('height', tamanho);
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.8');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true'); // o nome vai no texto do botão, não no desenho
  for (const [tag, atributos] of DESENHOS[nome] ?? []) {
    const forma = document.createElementNS(SVG, tag);
    for (const [chave, valor] of Object.entries(atributos)) forma.setAttribute(chave, valor);
    svg.append(forma);
  }
  return svg;
}
