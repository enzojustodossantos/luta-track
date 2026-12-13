import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';
import { pluginServiceWorker } from './scripts/plugin-sw.js';

const pacote = JSON.parse(readFileSync('package.json', 'utf8'));

export default defineConfig({
  // BASE: '/' para Netlify. Para GitHub Pages num repositório comum, use
  // BASE=/nome-do-repositorio/ npm run build (veja o README).
  base: process.env.BASE ?? '/',
  define: {
    // Versão do package.json, mostrada no app.
    __VERSAO_APP__: JSON.stringify(pacote.version),
  },
  plugins: [pluginServiceWorker()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
  test: {
    include: ['testes/**/*.test.js'],
    environment: 'node',
    // Os testes rodam no fuso de São Paulo, o mesmo do celular, para pegar erros de
    // data perto da meia-noite (o caso das 23h30).
    env: { TZ: 'America/Sao_Paulo' },
  },
});
