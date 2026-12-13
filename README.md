# LUTA TRACK

PWA pessoal para planejar, executar e registrar treinos de Boxe, Muay Thai, MMA e BJJ.
Funciona offline e guarda os dados no próprio aparelho (IndexedDB).

- App publicado: https://enzojustodossantos.github.io/luta-track/
- Especificação: [docs/especificacao.md](docs/especificacao.md)
- Protótipo visual: [docs/telas/](docs/telas/)

## Pré-requisitos

- [Node.js](https://nodejs.org) 20 ou mais novo (o projeto foi montado com o Node 26).
- Instalar as dependências uma vez:

```powershell
npm install
```

## Desenvolvimento

```powershell
npm run dev
```

Abre em `http://localhost:5173`. As mudanças no código aparecem na hora.

- Em desenvolvimento o **Service Worker fica desligado**, para o cache não esconder suas mudanças.
- Para abrir no celular na mesma rede Wi-Fi, use o endereço "Network" que o comando mostra
  (por exemplo `http://192.168.0.10:5173`). Assim dá para ver o layout, mas **instalar na tela
  inicial e testar offline exige HTTPS**: use a versão publicada para isso.

### Testar a versão final no computador

```powershell
npm run build
```

```powershell
npm run preview
```

Abre em `http://localhost:4173`, já com Service Worker e cache offline.

## Testes

```powershell
npm test
```

Os testes ficam em `testes/` e usam o Vitest. Para rodar sem parar enquanto edita: `npm run test:watch`.

## Estrutura

| Pasta | O que tem |
|---|---|
| `app/` | Inicialização, roteador, componentes comuns e `tema.css` (todas as cores e medidas) |
| `telas/` | Uma subpasta por aba: hoje, treinar, diario, tecnicas, progresso, config |
| `dados/` | Banco (IndexedDB), repositórios, migrações e backup |
| `dominio/` | Regras puras, sem interface, todas com testes |
| `conteudo/` | JSON de exercícios, combos e moldes (V1b) |
| `public/` | `manifest.json`, ícones e fontes. O Vite copia tudo para a raiz do `dist/` |
| `sw.js` | Modelo do Service Worker. O build gera `dist/sw.js` com a lista de arquivos e a versão |
| `testes/` | Testes do Vitest |
| `scripts/` | Ferramentas que não vão para o app: fontes, ícones, plugin do Service Worker e dados de teste |

Scripts auxiliares:

- `npm run fontes`: copia Inter e Barlow Condensed para `public/fontes/` (só ao atualizar as fontes).
- `npm run icones`: gera os ícones PNG em `public/icones/` a partir do desenho em SVG.
- `npm run dados-teste`: gera `dados-teste/luta-track-dados-teste.json`, um backup com 1 ano de dados fictícios (cerca de 400 treinos) para testar o desempenho. Importe em Configurações → Backup. **A importação substitui todos os dados do aparelho**: use um navegador de teste ou faça antes um backup dos dados reais. A pasta `dados-teste/` não vai para o Git.

## Como as atualizações chegam ao iPhone

Cada `npm run build` gera uma versão nova do cache, calculada a partir do conteúdo dos arquivos.
Quando você abre o app depois de publicar, ele baixa a versão nova em segundo plano e mostra
**"Atualização disponível"**. O app só troca de versão quando você toca em **Atualizar**.

## Publicar

O app é só um site estático: publicar é enviar a pasta `dist/` para uma hospedagem com HTTPS.

### GitHub Pages (em uso)

O arquivo `.github/workflows/pages.yml` publica sozinho a cada `git push` na branch `main`:
roda os testes, faz o build com `BASE=/luta-track/` e publica a pasta `dist/`.
O andamento aparece na aba **Actions** do repositório.

Observação: o GitHub Pages não deixa configurar cabeçalhos de cache. O aviso de atualização
continua funcionando, mas pode demorar alguns minutos a mais para aparecer.

### Netlify (alternativa)

O arquivo `netlify.toml` já tem o comando de build e os cabeçalhos de cache.

**Opção A: ligado ao GitHub (publica sozinho a cada push)**

1. Suba o projeto para um repositório no GitHub.
2. No Netlify: **Add new site → Import an existing project → GitHub** e escolha o repositório.
3. O Netlify lê o `netlify.toml` (build `npm run build`, pasta `dist`). Clique em **Deploy**.

**Opção B: pelo terminal, sem GitHub**

```powershell
npx netlify-cli login
```

```powershell
npm run build; npx netlify-cli deploy --prod --dir=dist
```

Na primeira vez ele pergunta se é um site novo e qual nome usar.

Atenção: se a sua equipe no Netlify exigir login de visitantes (Visitor access → Netlify Team login),
o site responde 401 e o iPhone não consegue abrir o app. Desligue essa opção no site.

## Instalar no iPhone

1. Abra o endereço publicado no **Safari** (precisa ser o Safari, e o endereço precisa ser HTTPS).
2. Toque em **Compartilhar** (quadrado com a seta para cima).
3. Toque em **Adicionar à Tela de Início** e depois em **Adicionar**.
4. Abra sempre pelo **ícone**. O app abre em tela cheia, sem a barra do Safari.

Importante:

- O Safari e o app instalado **não compartilham dados**. Se o app avisar "Aberto pelo navegador",
  feche e abra pelo ícone.
- **Remover o ícone apaga os dados.** Faça backup antes (Configurações → Backup).
- Para testar offline: abra o app uma vez com internet, ative o modo avião e abra de novo.
- Versão mínima: iOS 16.4.
