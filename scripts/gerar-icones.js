// Gera os ícones PNG do app a partir de um desenho em SVG.
// O iPhone exige PNG no ícone da tela inicial (apple-touch-icon), por isso o SVG não basta.
// Rode com: npm run icones
import sharp from 'sharp';
import { mkdirSync, writeFileSync } from 'node:fs';

const destino = 'public/icones';
mkdirSync(destino, { recursive: true });

// Desenho: fundo escuro do app e as letras "LT" em laranja, feitas com retângulos
// (sem depender de fonte instalada no computador). "margem" afasta o desenho das bordas,
// porque o ícone "maskable" do Android pode ser cortado em círculo.
function desenhar({ margem = 0, cantos = 0 } = {}) {
  const t = 512;
  const area = t - margem * 2; // área útil do desenho
  const e = area / 512; // escala
  const x = (v) => margem + v * e;
  const r = (v) => v * e;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${t}" height="${t}" viewBox="0 0 ${t} ${t}">
  <rect width="${t}" height="${t}" rx="${cantos}" fill="#0B0C0E"/>
  <g fill="#FF5A1F">
    <!-- L -->
    <rect x="${x(112)}" y="${x(136)}" width="${r(56)}" height="${r(240)}" rx="${r(6)}"/>
    <rect x="${x(112)}" y="${x(320)}" width="${r(140)}" height="${r(56)}" rx="${r(6)}"/>
    <!-- T -->
    <rect x="${x(232)}" y="${x(136)}" width="${r(176)}" height="${r(56)}" rx="${r(6)}"/>
    <rect x="${x(292)}" y="${x(136)}" width="${r(56)}" height="${r(240)}" rx="${r(6)}"/>
  </g>
</svg>`;
}

const normal = desenhar();
const maskable = desenhar({ margem: 64 });

writeFileSync(`${destino}/icone.svg`, desenhar({ cantos: 112 }));
await sharp(Buffer.from(normal)).resize(192, 192).png().toFile(`${destino}/icone-192.png`);
await sharp(Buffer.from(normal)).resize(512, 512).png().toFile(`${destino}/icone-512.png`);
await sharp(Buffer.from(maskable)).resize(512, 512).png().toFile(`${destino}/icone-maskable-512.png`);
// 180x180 é o tamanho que o iPhone usa na tela inicial. Sem transparência.
await sharp(Buffer.from(normal)).resize(180, 180).flatten({ background: '#0B0C0E' }).png().toFile(`${destino}/apple-touch-icon.png`);
console.log('ícones gerados em', destino);
