// Copia as fontes (Inter e Barlow Condensed) do node_modules para public/fontes/.
// Assim o app usa arquivos locais, funciona offline e não depende do Google Fonts.
// Rode com: npm run fontes  (só precisa rodar de novo se atualizar os pacotes de fonte)
import { copyFileSync, mkdirSync } from 'node:fs';

const destino = 'public/fontes';
mkdirSync(destino, { recursive: true });

// Só o subconjunto "latin", que cobre o português (acentos e ç).
const arquivos = [
  ['@fontsource/inter/files/inter-latin-400-normal.woff2', 'inter-400.woff2'],
  ['@fontsource/inter/files/inter-latin-500-normal.woff2', 'inter-500.woff2'],
  ['@fontsource/inter/files/inter-latin-600-normal.woff2', 'inter-600.woff2'],
  ['@fontsource/inter/files/inter-latin-700-normal.woff2', 'inter-700.woff2'],
  ['@fontsource/barlow-condensed/files/barlow-condensed-latin-600-normal.woff2', 'barlow-condensed-600.woff2'],
  ['@fontsource/barlow-condensed/files/barlow-condensed-latin-700-normal.woff2', 'barlow-condensed-700.woff2'],
];

for (const [origem, nome] of arquivos) {
  copyFileSync(`node_modules/${origem}`, `${destino}/${nome}`);
  console.log('copiado:', nome);
}

// As duas fontes usam a licença SIL Open Font License, que pede que a licença
// acompanhe os arquivos quando eles são distribuídos junto com o app.
copyFileSync('node_modules/@fontsource/inter/LICENSE', `${destino}/LICENCA-inter.txt`);
copyFileSync('node_modules/@fontsource/barlow-condensed/LICENSE', `${destino}/LICENCA-barlow-condensed.txt`);
console.log('licenças copiadas');
