# LUTA TRACK — Especificação técnica

Dec 12, 2026 · @Pão do Ben

## Resumo

O LUTA TRACK é um PWA pessoal, usado no celular, para planejar, executar e registrar treinos de Boxe, Muay Thai, MMA e BJJ. Funciona offline e guarda os dados no próprio aparelho. Este documento consolida as decisões aprovadas e foi revisado na auditoria técnica final. Com ele, o planejamento está fechado e serve de base para a implementação.

Decisões fechadas:

- **Navegação:** 5 abas (Hoje, Treinar, Diário, Técnicas, Progresso) e Configurações à parte.
- **Rotina:** Rotina fixa → Agendamento → Sessão realizada, com 5 estados de agendamento.
- **Carga:** duração em minutos × intensidade (1 a 10), calculada só com sessões realizadas. É indicador, não limite.
- **Modo Treinador:** gerado por regras na V1, sem IA, com timer baseado no horário de término.
- **Arquitetura:** PWA com Service Worker e IndexedDB, backup em JSON.
- **IA:** por copiar e colar a partir da V2. Nenhuma sugestão é aplicada sem prévia e aprovação.
- **Versões:** V1a, V1b, V1.5 (uso real), V2 e V3.

Neste documento, cada função está marcada com a versão em que entra.

## Estrutura das abas

As cinco abas ficam na barra inferior. A aba Técnicas fica oculta até a V2, porque não tem conteúdo antes disso; a rota já existe na arquitetura. Configurações fica num ícone de engrenagem no topo da aba Hoje.

### Hoje

- **\[V1a\]** Lista do dia: agendamentos da rotina fixa e extras, separados, cada um com horário, modalidade e estado.
- **\[V1a\]** Ações em cada agendamento: concluir (abre o registro rápido), marcar como não realizado, cancelar ou reagendar.
- **\[V1a\]** Pendências de dias anteriores: agendamentos dos últimos 7 dias ainda pendentes aparecem no topo com a pergunta "Fez?". Os mais antigos continuam pendentes e aparecem no histórico do Progresso.
- **\[V1a\]** Check-in do dia: energia e dor, em dois toques.
- **\[V1a\]** Carga do dia e dos últimos 7 dias, com indicador em relação à média recente.
- **\[V1a\]** Botões "Registrar treino" (sessão avulsa) e "Adicionar extra" (agendamento).
- **\[V1a\]** Próximos compromissos: os agendamentos dos próximos 3 dias.
- **\[V1a\]** Aviso de backup quando o último tiver mais de 7 dias.
- **\[V1b\]** Botão "Treinar agora", que abre o Modo Treinador.

### Treinar

- **\[V1b\]** Repetir o último treino.
- **\[V1b\]** Modelos salvos: usar, editar, duplicar e excluir.
- **\[V1b\]** Montar treino: as seis perguntas, já preenchidas com as últimas escolhas.
- **\[V1b\]** Prévia editável: adicionar, excluir, editar, reordenar e duplicar blocos; ajustar o tempo total (por exemplo, de 60 para 35 min).
- **\[V1b\]** Execução com timer, sons e voz básica com combos.
- **\[V1b\]** Tela final: intensidade e nota, com salvamento automático como sessão realizada. Se o treino começou de um agendamento, conclui esse agendamento. Se começou pela aba Treinar e existe um agendamento pendente hoje da mesma modalidade, oferece concluí-lo junto (desmarcado por padrão).
- **\[V1b\]** Contexto "com parceiro" (Modo Parceiro): blocos em dupla com rodízio de papéis.

### Diário

- **\[V1a\]** Anotações simples: texto, data e modalidade opcional, ligadas ou não a uma sessão.
- **\[V2\]** Tipos de anotação: professor, sparring, vídeo e livre.
- **\[V2\]** Ligação de anotações a técnicas.
- **\[V2\]** Anotação de vídeo: miniatura e referência ao vídeo na galeria.
- **\[V2\]** Busca por texto, com filtros de tipo, modalidade e período.

### Técnicas

- **\[V2\]** Mapa de evolução por modalidade: técnicas com status aprendendo, treinando ou dominada.
- **\[V2\]** Página da técnica: status, histórico de mudanças de status e anotações ligadas.
- **\[V3\]** Flashcards de revisão.

### Progresso

- **\[V1a\]** Histórico de sessões realizadas, com edição.
- **\[V1a\]** Carga diária, semanal e histórico de carga.
- **\[V2\]** Relatório mensal: número de treinos, horas por modalidade, frequência e faltas (cancelados não contam).
- **\[V2\]** Metas por modalidade.
- **\[V2\]** Exportar o resumo de 4 semanas para IA e importar a resposta, com prévia.
- **\[V3\]** Conquistas.

### Configurações

- **\[V1a\]** Rotina fixa: criar, editar, pausar e encerrar.
- **\[V1a\]** Backup: exportar, importar com prévia e definir o lembrete.
- **\[V1b\]** Equipamentos disponíveis.
- **\[V1b\]** Voz: ligar ou desligar, velocidade e frequência das orientações.
- **\[V1b\]** Sons: ligar ou desligar e testar.
- **\[V3\]** Voz avançada.

## Modelo de dados

Cada entidade vira um store no IndexedDB, com um id único gerado no aparelho (UUID). As datas do dia são guardadas como texto local "AAAA-MM-DD", e os instantes como timestamp, para evitar erro de fuso. A data local é sempre montada com ano, mês e dia do próprio aparelho, nunca com toISOString, que usa UTC e muda o dia depois das 21h em São Paulo.

### Planejamento e registro (V1a)

- **RotinaFixa:** id, modalidade, diaSemana (0 = domingo a 6 = sábado, o padrão do JavaScript), hora, duracaoPrevistaMin, contexto (aula, sozinho, parceiro), titulo, ativa, vigenteDesde, vigenteAte (opcional).
- **Agendamento:** id, data, hora, modalidade, contexto, duracaoPrevistaMin, origem (rotina, extra ou reagendamento), rotinaId e chaveOcorrencia (só quando origem = rotina; chaveOcorrencia = rotinaId + data original, com índice único), editado (sim ou não), estado, reagendadoParaId e reagendadoDeId (se houver), motivo (opcional), modeloId (opcional, V1b). O agendamento criado por reagendamento não tem chaveOcorrencia, para nunca colidir com uma ocorrência da rotina.
- **SessaoRealizada:** id, data, horaInicio, modalidade, contexto, duracaoMin, intensidade (1 a 10, ou vazia quando o treino foi encerrado sem confirmar), nota, agendamentoId (opcional; vazio = sessão avulsa), blocosExecutados (cópia dos blocos, V1b), modeloId (opcional), criadaEm, editadaEm.
- **CheckIn:** data (um por dia), energia (1 a 5), dor (nenhuma, leve, moderada, forte), localDor (texto opcional).
- **Anotacao:** id, data, texto, modalidade (opcional), sessaoId (opcional). Na V2 ganha tipo, tecnicaIds e video (miniatura e referência).
- **Configuracoes:** registro único com ultimoBackupEm, lembreteBackupDias, ultimasEscolhasTreinador, equipamentos, voz e sons.

A carga não é guardada. Ela é sempre calculada a partir de duracaoMin × intensidade, para continuar certa quando uma sessão for editada.

### Treino (V1b)

- **ModeloTreino:** id, nome, modalidade, contexto, objetivo, nivel, blocos, origem (regra, usuário ou duplicado), criadoEm, usadoEm.
- **Bloco** (dentro do modelo, não é store próprio): id, tipo (aquecimento, técnica, movimentação, prática, condicionamento, volta à calma), nome, rounds, duracaoRoundSeg, descansoSeg, instrucoes, equipamentos, prioridade (essencial, reduzível ou opcional), voz (modo e lista de combos). O bloco guarda o próprio texto das instruções e as sequências dos combos, e não só ids do conteúdo embutido. Assim, modelos e histórico continuam funcionando quando o conteúdo for atualizado.
- **SessaoAtiva:** um registro só, com o treino em andamento: blocos, índice do bloco e do round, fase (trabalho ou descanso), terminaEm (timestamp), pausadoRestanteSeg. Serve para recuperar o treino se o app for fechado. É gravada a cada mudança de fase, pausa ou edição durante o treino, e apagada quando a sessão é salva ou descartada.

### Conteúdo embutido (V1b, somente leitura)

Vem dentro do app, em arquivos JSON versionados. Não é dado do usuário e não entra no backup.

- **Exercicio:** id, modalidade, tipoBloco, contextos, equipamentosNecessarios, nivel, instrucoes, dicasVoz.
- **Combo:** id, modalidade (boxe ou muay thai), sequencia (por exemplo, "1-2-chute"), nivel.
- **MoldeTreino:** modalidade, objetivo, lista de tipos de bloco com porcentagem do tempo e prioridade. São 16 moldes (4 modalidades × 4 objetivos). Contexto e nível não criam moldes novos: o contexto filtra os exercícios e o nível ajusta rounds, tempo de round e complexidade dos combos.

### Acompanhamento (V2)

- **Tecnica:** id, modalidade, nome, categoria (por exemplo, guarda ou montada), status, historicoStatus (data e status).
- **Meta:** id, modalidade, descricao, tipo (frequência, horas ou técnica), alvo, período, concluída.
- **SugestaoIA:** id, criadaEm, textoEnviado, respostaBruta, itensPropostos, estado (rascunho, aprovada ou descartada).

### Relações

- Uma RotinaFixa gera vários Agendamentos, no máximo um por data.
- Um Agendamento tem no máximo uma SessaoRealizada.
- Uma SessaoRealizada pode não ter Agendamento (sessão avulsa).
- Um Agendamento reagendado aponta para o novo, e o novo aponta de volta.
- Uma Anotacao pode estar ligada a uma SessaoRealizada e, na V2, a várias Técnicas.
- Um ModeloTreino pode ser usado por várias SessoesRealizadas, que guardam uma cópia dos blocos. Editar o modelo não altera o histórico.

### Formato do backup

Um arquivo JSON com app ("luta-track"), versaoEsquema, exportadoEm e um objeto dados com todos os stores do usuário. O campo versaoEsquema permite migrar backups antigos quando o modelo mudar. As migrações são funções sobre os dados em JSON, e as mesmas funções atualizam o banco ao abrir o app e convertem backups antigos na importação. Um backup de versão mais nova que o app é recusado. SessaoAtiva e o conteúdo embutido não entram no backup.

## Regras de funcionamento

### Geração de agendamentos a partir da rotina

- Ao abrir o app, ele cria, de hoje em diante, os agendamentos das rotinas ativas para os próximos 14 dias que ainda não existem. O índice único de chaveOcorrencia impede duplicatas.
- Nunca gera dias passados. Aulas de um período em que o app ficou fechado não viram pendências.
- Editar um agendamento muda só aquele registro e marca editado = sim. A rotina e as semanas seguintes não mudam.
- Editar a rotina fixa apaga os agendamentos de hoje em diante que estão pendentes e não editados, e gera de novo com os dados atuais. Passados, concluídos, cancelados, reagendados e editados ficam como estão. Isso cobre também a troca de dia da semana.
- Pausar ou encerrar uma rotina apaga os agendamentos de hoje em diante que estão pendentes e não editados, e mantém o resto. Reativar volta a gerar normalmente.

### Estados do agendamento

- **Pendente:** estado inicial.
- **Concluído:** tem uma SessaoRealizada ligada. Muda automaticamente quando a sessão é salva.
- **Não realizado:** marcado por você. É o único estado que conta como falta.
- **Cancelado:** a aula não aconteceu ou foi desmarcada. Não conta como falta.
- **Reagendado:** o original fica com esse estado e aponta para um novo agendamento (origem reagendamento) com outra data ou hora. Não conta como falta.

O app nunca marca "não realizado" sozinho. Um agendamento passado que continua pendente aparece no Hoje como "sem registro", perguntando se você fez. Assim, um esquecimento de registro não vira falta errada.

Excluir uma sessão realizada devolve o agendamento ligado para pendente.

Transições permitidas:

- Pendente pode ir para concluído, não realizado, cancelado ou reagendado.
- Não realizado pode ir para concluído, para o registro atrasado.
- Cancelado e reagendado podem ser desfeitos e voltar a pendente. Desfazer um reagendamento apaga o novo agendamento se ele ainda estiver pendente; se ele já tiver outro estado, o desfazer é bloqueado.
- Concluído só sai desse estado quando a sessão ligada é excluída.

Concluir, excluir uma sessão e reagendar alteram os dois registros envolvidos numa única transação do IndexedDB. Se uma parte falhar, nada é salvo.

### Carga

- **Carga da sessão:** duracaoMin × intensidade. Uma sessão sem intensidade fica fora dos cálculos e aparece como pendência no Hoje.
- **Carga diária:** soma das sessões do dia.
- **Carga semanal (histórico e relatório):** soma de segunda a domingo.
- **Indicador do Hoje:** soma dos últimos 7 dias corridos, incluindo hoje, comparada com a média semanal dos 28 dias anteriores a eles (soma desses 28 dias ÷ 4). Usar dias corridos evita comparar uma semana pela metade com semanas inteiras.
- **Faixas:** "abaixo" se ficar mais de 30% abaixo da média, "dentro" entre -30% e +30%, e "acima" se passar de 30%.
- **Histórico curto:** com menos de 14 dias desde o primeiro registro, o app mostra só os números, sem indicador. Entre 14 e 35 dias, a média usa só os dias que existem: soma ÷ número de dias × 7.
- **Dias sem treino** contam como zero. Férias baixam a média, e a volta pode aparecer como "acima", o que é o comportamento esperado.
- **Texto:** o indicador é informativo ("últimos 7 dias bem acima do seu normal"), sem bloquear nada e sem linguagem médica.

### Geração do treino por regras (V1b)

1. Escolhe um dos 16 moldes pela modalidade e pelo objetivo.
2. Divide o tempo disponível entre os blocos pelas porcentagens do molde.
3. Ajusta rounds e tempo de round pelo nível.
4. Para cada bloco, sorteia exercícios do conteúdo filtrando por modalidade, tipo de bloco, contexto, nível e equipamentos marcados, sem repetir o mesmo exercício no treino.
5. Se não houver exercício possível com os equipamentos marcados, usa a alternativa sem equipamento, como sombra no lugar do saco. O conteúdo garante que essa alternativa sempre exista.
6. Com contexto "com parceiro", usa exercícios em dupla e alterna os papéis a cada round.
7. Com contexto "aula", não gera treino. Oferece só o registro.
8. Na V1b, o objetivo "revisão" significa revisar os fundamentos da modalidade, porque ainda não existe a lista de técnicas. Na V2, passa a priorizar as técnicas com status "treinando".

### Adaptação de tempo (por exemplo, de 60 para 35 min)

1. Remove os blocos opcionais, do fim para o começo, até caber ou acabarem.
2. Se ainda passar, reduz os rounds dos blocos reduzíveis, de forma proporcional, mantendo pelo menos 1 round em cada.
3. Se ainda passar, reduz o tempo dos rounds dos blocos essenciais, até no mínimo 60% do original.
4. Aquecimento e volta à calma nunca somem; só encurtam.
5. O resultado aparece na prévia, mostrando o que foi cortado, para você ajustar antes de começar.

### Timer

- Cada fase guarda terminaEm (o instante em que termina). O tempo restante é sempre terminaEm menos agora, nunca uma contagem de segundos.
- Ao voltar para o app, ele recalcula. Se uma ou mais fases acabaram durante a suspensão, avança até a fase certa sem tocar os sons atrasados.
- Na volta, o app também limpa a fila da voz (para não falar avisos velhos de uma vez), pede de novo a tela ligada e tenta reativar o áudio. Se o iPhone não deixar reativar sem toque, aparece "Toque para reativar o som", sem parar o timer.
- Pausar guarda o tempo restante. Continuar recria o terminaEm.
- Pular, repetir e alterar a duração recalculam o terminaEm e o tempo total restante.
- A SessaoAtiva é gravada a cada mudança de fase, pausa ou edição. Se o app fechar, ele oferece retomar o treino ao abrir.
- Se o treino deveria ter terminado há mais de 30 minutos quando o app for reaberto, ele oferece "Finalizar e registrar" ou "Descartar", em vez de retomar.
- A duração real é o tempo entre iniciar e terminar menos as pausas. Ao finalizar um treino recuperado, limita-se ao tempo planejado.
- Ao terminar, abre a tela final e a sessão é salva assim que você confirma a intensidade. Se sair sem confirmar, salva com intensidade vazia e aparece como pendência no Hoje.
- O timer não usa internet. Ficar sem conexão não muda nada no treino.

### Voz (V1b)

- **Modo básico:** início, aviso de 10 segundos, fim, descanso e troca de bloco.
- **Combos:** em blocos de saco ou sombra de boxe e muay thai, fala combos da biblioteca em intervalos definidos pela frequência escolhida.
- A voz é um complemento. Os sons e a tela já bastam para o treino funcionar.

### IA por copiar e colar (V2)

1. O app gera um texto com o resumo das últimas 4 semanas (rotina, sessões, carga semanal, check-ins, faltas e anotações recentes) e as instruções do formato de resposta.
2. Você copia e cola numa IA externa.
3. A IA responde com um bloco JSON com versao, tipo (plano semanal ou treino) e uma lista de itens.
4. Você cola a resposta no app. Ele valida o formato e mostra os erros, se houver.
5. A prévia mostra cada item proposto, que pode ser editado, aceito ou recusado.
6. Só os itens aprovados viram agendamentos extras ou modelos. A rotina fixa nunca é alterada pela IA.

## Dependências

A ordem abaixo é a ordem de construção. Cada item depende dos anteriores da mesma lista.

### V1a

1. **Base:** estrutura do PWA, Service Worker, camada de acesso ao IndexedDB com versão de esquema e navegação das abas.
2. **Backup:** exportar e importar. Vem cedo porque protege os dados de todos os testes seguintes.
3. **Rotina fixa:** cadastro em Configurações.
4. **Agendamentos:** geração pela rotina, extras e estados. Depende da rotina.
5. **Sessões realizadas e registro rápido.** Dependem dos agendamentos para concluir.
6. **Carga e histórico.** Dependem das sessões.
7. **Check-in e anotações simples.** Só dependem da base.
8. **Painel Hoje.** Reúne os itens 4 a 7 e o aviso de backup.

### V1b

1. **Conteúdo embutido:** exercícios, combos e moldes. Sem isso o gerador não tem o que montar. É o item mais trabalhoso fora do código.
2. **Equipamentos** em Configurações.
3. **Gerador por regras e adaptação de tempo.** Dependem do conteúdo e dos equipamentos.
4. **Editor de blocos, prévia e modelos** (salvar, duplicar, repetir o último).
5. **Motor do timer e SessaoAtiva.** Pode ser feito em paralelo com os itens 1 a 4, com um treino de teste fixo.
6. **Sons e voz.** Dependem do timer.
7. **Tela final.** Depende do timer e grava uma sessão realizada da V1a.

### V2 e V3

- O Diário completo depende de Técnicas para ligar anotações a técnicas. As duas podem ser feitas juntas.
- O relatório mensal e as metas dependem de semanas de sessões reais, vindas da V1.5.
- A IA por copiar e colar depende do histórico, da carga, dos check-ins e dos modelos. Só funciona bem com 4 semanas de uso.
- Os flashcards dependem de Técnicas.
- As conquistas dependem de metas e do histórico.
- A integração segura com IA (proxy) depende de o formato de copiar e colar estar estável, porque usa o mesmo formato.

## Arquitetura técnica

A recomendação é um PWA estático, sem servidor próprio, em HTML, CSS e JavaScript com módulos ES. Isso mantém o app leve, sem custo de hospedagem e no mesmo nível do que você está estudando.

### Peças

- **Interface:** JavaScript puro organizado em módulos, uma pasta por aba. Um roteador simples por hash (#hoje, #treinar) troca as telas.
- **Build:** Vite, só para juntar os arquivos e gerar a versão final. Opcional na V1a; o app pode rodar direto dos módulos.
- **Dados:** IndexedDB por meio da biblioteca idb (cerca de 1 KB), que deixa o código mais simples e mais seguro que a API nativa. Um módulo de repositório por entidade, e nenhuma tela acessa o banco direto.
- **Migrações:** cada mudança no modelo aumenta a versão do esquema e tem uma função de migração, usada também na importação de backups antigos.
- **Offline:** Service Worker que guarda os arquivos do app e o conteúdo embutido (cache-first). Ao detectar uma nova versão, mostra "Atualização disponível" e só recarrega quando você toca, nunca no meio de um treino.
- **Instalação:** manifest com nome, ícones, cor de tema e display standalone.
- **Persistência:** pedir navigator.storage.persist() na primeira abertura, para reduzir o risco de o sistema apagar os dados.
- **Timer:** módulo isolado e sem dependência de interface, uma máquina de estados baseada em terminaEm. A tela só lê o estado e redesenha 4 vezes por segundo.
- **Áudio:** Web Audio API para os bipes, liberada no toque em "Iniciar". Sem arquivos de som externos.
- **Voz:** speechSynthesis com voz em português do Brasil, velocidade configurável. Se não houver voz pt-BR, a voz fica desligada e o app avisa.
- **Tela ligada:** Screen Wake Lock, pedido ao iniciar o treino e pedido de novo sempre que o app volta para a frente.
- **Hospedagem:** GitHub Pages, Netlify ou Cloudflare Pages, de graça e com HTTPS (obrigatório para PWA). A Hostinger também serve.

### Regras de robustez

- **Versão mínima:** iOS 16.4. A tela ligada durante o treino exige iOS 18.4; abaixo disso o app avisa e segue funcionando.
- **Modo instalado:** o app detecta quando foi aberto pelo Safari, e não pelo ícone, e mostra um aviso, porque os dados dos dois são separados.
- **Ids:** crypto.randomUUID.
- **Exportação:** pelo menu de compartilhar do iPhone (Web Share com arquivo), que salva em Arquivos ou envia para onde você quiser. Se não for suportado, usa download.
- **Importação:** valida o arquivo (app, versaoEsquema, estrutura), migra se for antigo, mostra a prévia e, depois da confirmação, apaga e grava tudo numa única transação. Se falhar no meio, os dados anteriores ficam intactos.
- **Dados externos:** backups e respostas da IA são tratados como não confiáveis. Só JSON.parse, nunca execução de código, e todo texto vindo de dados entra na tela como texto puro, nunca como HTML.
- **Atualização do app:** o código e o conteúdo embutido ficam no mesmo cache versionado, para nunca rodar código novo com conteúdo velho ou o contrário.
- **Testes automáticos:** as regras de **dominio/** (geração de agendamentos, estados, carga, adaptação de tempo, avanço do timer, migrações) têm testes simples que rodam no computador.
- **Validação do conteúdo:** um teste confere que cada combinação de modalidade, tipo de bloco e contexto tem pelo menos 3 exercícios, sendo pelo menos 1 sem equipamento.

### Organização das pastas

- **app/:** inicialização, roteador e componentes comuns.
- **telas/:** hoje, treinar, diario, tecnicas, progresso, config.
- **dados/:** banco, repositórios, migrações e backup.
- **dominio/:** regras puras, sem interface: agendamentos, carga, gerador, adaptação de tempo e timer.
- **conteudo/:** JSON de exercícios, combos e moldes.
- **sw.js** e **manifest.json** na raiz.

As regras ficam em **dominio/** separadas da interface. Assim dá para testá-las com testes automáticos simples (geração de agendamentos, carga, adaptação de tempo, avanço do timer) sem abrir o celular.

### IA

- **V2:** nenhuma integração técnica. O app só gera o texto e lê a resposta colada.
- **V3 (se valer a pena):** um Cloudflare Worker como intermediário guardando a chave da API. O app chama o Worker, nunca a API direto. O Worker deve aceitar só chamadas do seu app (um segredo próprio), e a conta da API deve ter limite de gasto mensal.

## Critérios de conclusão

Uma versão só está concluída quando todos os itens passarem no iPhone real, com o app instalado na tela inicial.

### V1a

- [ ] O app instala na tela inicial, abre sem barra do navegador e funciona em modo avião.
- [ ] Aberto pelo Safari em vez do ícone, mostra o aviso de modo instalado.
- [ ] Uma rotina com 4 aulas semanais gera os agendamentos dos próximos 14 dias, sem duplicar ao reabrir o app várias vezes.
- [ ] Ficar 3 dias sem abrir o app não cria pendências desses dias.
- [ ] Alterar o horário de um agendamento não muda a rotina nem as semanas seguintes.
- [ ] Trocar o dia da semana de uma rotina move os agendamentos futuros pendentes e mantém os editados e os passados.
- [ ] Pausar e reativar uma rotina remove e recria os agendamentos futuros corretamente.
- [ ] Um treino extra no mesmo dia de uma aula aparece como item separado, e os dois somam na carga quando concluídos.
- [ ] Todas as transições de estado permitidas funcionam, as proibidas não aparecem, e só "não realizado" conta como falta.
- [ ] Reagendar cria o novo agendamento ligado ao original, e desfazer volta o original para pendente.
- [ ] Um agendamento passado sem registro aparece no Hoje perguntando "Fez?".
- [ ] Registrar uma sessão às 23h30 grava a data de hoje, não a de amanhã.
- [ ] O registro rápido leva no máximo 3 toques mais a intensidade.
- [ ] Editar ou excluir uma sessão atualiza a carga e o estado do agendamento.
- [ ] Carga diária, semanal, indicador de 7 dias e média batem com o cálculo manual em 5 casos de teste, incluindo histórico curto e sessão sem intensidade.
- [ ] Check-in e anotações simples são salvos e aparecem no histórico.
- [ ] Exportar, apagar os dados, importar com prévia e confirmar devolve tudo igual.
- [ ] Importar um arquivo corrompido ou de outro app mostra erro e não altera nada.
- [ ] O aviso de backup aparece depois do prazo.
- [ ] Com 1 ano de dados de teste (cerca de 400 sessões), o app abre em menos de 2 segundos.
- [ ] Os testes automáticos de dominio/ passam.

### V1b

- [ ] Montar um treino leva no máximo 3 toques quando as últimas escolhas se repetem.
- [ ] O teste de validação do conteúdo passa.
- [ ] O gerador cria treinos válidos nas 4 modalidades, 4 objetivos, 3 níveis e nos contextos sozinho e com parceiro, inclusive com "nenhum equipamento", sem bloco vazio e sem exercício repetido.
- [ ] Adaptar 60 para 35 minutos dá um treino de 35 min (com tolerância de 1 min), mantendo aquecimento, volta à calma e os blocos essenciais.
- [ ] Na prévia dá para adicionar, excluir, editar, reordenar e duplicar blocos.
- [ ] Salvar modelo, duplicar modelo e repetir o último treino funcionam.
- [ ] O timer termina um treino de 45 min com erro de no máximo 1 segundo.
- [ ] Bloquear a tela por 2 minutos no meio de um round e voltar mostra o tempo restante certo, na fase certa, sem disparar avisos atrasados.
- [ ] Pausar com a tela bloqueada e voltar mantém o tempo pausado.
- [ ] Fechar o app no meio do treino e reabrir oferece retomar de onde parou.
- [ ] Reabrir depois do fim previsto mais 30 minutos oferece finalizar ou descartar.
- [ ] Pausar, continuar, pular, repetir e mudar a duração atualizam o tempo total restante.
- [ ] A tela não apaga durante o treino no iOS 18.4 ou mais novo.
- [ ] Os sons de início, fim e aviso de 10 segundos tocam com a tela ligada, e o comportamento com a chave de silêncio e com música tocando está testado e anotado.
- [ ] Depois de desbloquear a tela, o som volta, ou aparece o aviso "Toque para reativar o som".
- [ ] A voz fala em português os avisos e os combos, e respeita velocidade, frequência e o botão de desligar.
- [ ] Ao terminar, a sessão é salva com a duração real e conclui o agendamento de origem, se houver.
- [ ] Editar uma sessão concluída funciona e não altera o modelo de origem.
- [ ] Atualizar o conteúdo embutido não quebra modelos nem sessões antigas.
- [ ] Uma atualização do app durante um treino não recarrega a tela.
- [ ] Os botões da tela de treino têm pelo menos 64 pontos de altura e dá para usar com luva.

### V1.5

- [ ] Duas semanas de uso real, com pelo menos 6 treinos feitos pelo Modo Treinador.
- [ ] Os dados continuam lá depois de reiniciar o celular e ficar 7 dias sem abrir o app.
- [ ] Um backup feito no começo do período é restaurado com sucesso no fim.
- [ ] Lista de problemas encontrados, com cada um corrigido ou adiado de propósito.

## Riscos no iPhone

Os riscos maiores são perder dados e o timer, porque afetam o uso de todo dia. Cada um já vem com uma forma de reduzir o problema.

### Dados

- **Safari e app instalado não compartilham dados.** O que for salvo abrindo o link no Safari não aparece no app da tela inicial, e o contrário também. Use sempre pelo ícone. O app mostra um aviso quando for aberto fora do modo instalado.
- **Remover o ícone apaga os dados.** O backup e o lembrete são a proteção. Fazer um backup antes de qualquer teste grande.
- **Limite de espaço.** Os dados de texto são pequenos. O risco vem das miniaturas de vídeo da V2, que devem ser pequenas (cerca de 320 px, em JPEG).
- **Referência ao vídeo da galeria.** Um app web não consegue guardar um link permanente para um arquivo do app Fotos. Na V2, a "referência" deve ser a miniatura, a data da anotação e uma descrição sua, para você achar o vídeo depois. O nome de arquivo que o iPhone entrega costuma ser genérico e não ajuda. Abrir o vídeo direto pelo app não é possível.

### Timer, som e voz

- **App em segundo plano ou tela bloqueada:** o iOS pausa a página. O tempo fica certo por causa do terminaEm, mas nenhum som ou voz toca nesse intervalo. Isso já está aceito na especificação.
- **Tela ligada:** o Wake Lock só funciona em app instalado a partir do iOS 18.4. Em versões anteriores, o app avisa para aumentar o "Bloqueio Automático" nos Ajustes.
- **Chave de silencioso:** com o iPhone no modo silencioso, os bipes podem não tocar. Testar logo no começo da V1b e, se for o caso, mostrar um aviso na tela de treino.
- **Primeiro som:** áudio e voz só começam depois de um toque. O botão "Iniciar" faz isso. Retomar um treino depois de reabrir o app também precisa de um toque.
- **Música junto:** se você ouvir Spotify durante o treino, os bipes e a voz podem abaixar ou interromper a música. Testar e documentar o comportamento.
- **Qualidade da voz:** a voz pt-BR do sistema é robótica, e algumas vozes melhores precisam ser baixadas nos Ajustes do iPhone. Testar com combos de verdade.
- **Vibração:** não existe no iPhone para apps web. Fica fora da especificação.

### Experiência

- **Uso com luva e suor:** toque impreciso. Botões grandes, espaço entre eles e confirmação para ações destrutivas durante o treino (como encerrar).
- **Teclado cobrindo campos:** nos formulários de registro e anotação, o campo ativo precisa rolar para ficar visível.
- **Entalhe e barra inferior:** respeitar as áreas seguras da tela, principalmente na barra de abas.
- **Atualizações:** o Service Worker pode manter uma versão antiga. O aviso "Atualização disponível" resolve isso sem recarregar no meio de um treino.
- **Volume de registro:** se registrar der trabalho, o histórico para. Os critérios de "3 toques" existem para isso.

## Decisões finais

Estas são as decisões que estavam pendentes, revisadas na auditoria. Oito foram aprovadas como estavam ou com um ajuste pequeno, duas foram alteradas e uma foi acrescentada. A especificação acima já está de acordo com todas elas.

1. **Pendência em vez de falta automática — aprovada, com ajuste.** Evita falta falsa por esquecimento. Ajuste: o Hoje mostra só as pendências dos últimos 7 dias, para a lista não crescer sem fim; as antigas ficam no histórico.
2. **Semana de segunda a domingo — alterada.** Continua valendo para o histórico e o relatório, mas o indicador do Hoje passa a usar os últimos 7 dias corridos. Com a semana do calendário, na segunda-feira o indicador comparava 1 dia com semanas inteiras e ficava sem sentido até o fim da semana.
3. **Faixa de ±30% — aprovada.** É um ponto de partida razoável. Fica como uma constante no código, fácil de ajustar depois da V1.5, sem tela de configuração.
4. **Escalas do check-in — aprovadas.** Energia de 1 a 5 e dor em 4 níveis são rápidas de responder com dois toques.
5. **Janela de 14 dias — aprovada, com regra explícita.** A geração é sempre de hoje em diante, nunca retroativa.
6. **Lembrete de backup dentro do app a cada 7 dias — aprovado.** Notificação no iPhone exigiria servidor, o que contraria a arquitetura.
7. **Referência de vídeo (V2) — aprovada, com correção.** A referência passa a ser miniatura, data e uma descrição sua. O nome do arquivo foi retirado, porque o iPhone costuma entregar um nome genérico.
8. **Prioridade dos blocos — aprovada.** O molde define a prioridade padrão, e ela pode ser trocada no editor de blocos.
9. **SessaoAtiva — aprovada, com ajuste.** Passa a ser gravada também na pausa e em edições durante o treino, e ganha a regra de finalizar ou descartar depois de 30 minutos do fim previsto.
10. **Biblioteca inicial de conteúdo — alterada.** No lugar de quantidades fixas, vale uma regra de cobertura: cada combinação de modalidade, tipo de bloco e contexto tem pelo menos 3 exercícios, sendo 1 sem equipamento, e boxe e muay thai têm 20 combos cada, distribuídos pelos 3 níveis. O Claude escreve o primeiro rascunho e você revisa, porque quem treina é quem sabe se o exercício faz sentido.
11. **Aba Técnicas oculta até a V2 — acrescentada.** Na V1 ela ficaria vazia. A navegação aprovada de 5 abas continua sendo o destino final, e a rota já existe desde a V1a.

## Auditoria técnica

A arquitetura se mantém. A auditoria encontrou 14 problemas, nenhum que exija redesenho; todos já estão corrigidos nas seções acima. Os mais graves eram o erro de data depois das 21h, a duplicação de agendamentos reagendados e o conteúdo embutido quebrando modelos antigos.

### Modelo de dados e rotina

1. **Colisão no reagendamento.** O índice rotinaId + data podia bater com o agendamento reagendado. Correção: campo chaveOcorrencia, só nos agendamentos vindos da rotina.
2. **Edição da rotina sem como saber o que foi editado.** A regra citava agendamentos "não editados", mas o campo não existia. Correção: campo editado e regra de apagar e gerar de novo.
3. **Transições de estado indefinidas.** Não estava claro o que podia virar o quê, nem como desfazer. Correção: lista de transições permitidas e transação única nas mudanças que tocam dois registros.
4. **Treino da aba Treinar sem ligação com o agendamento.** Um extra feito pela aba Treinar ficaria pendente para sempre. Correção: a tela final oferece concluir o agendamento pendente do dia da mesma modalidade.
5. **Sessão sem intensidade.** A especificação permitia, mas o modelo e a carga não tratavam. Correção: intensidade pode ficar vazia, sai da carga e vira pendência.

### Datas e carga

6. **Data errada à noite.** Gerar a data com toISOString grava o dia seguinte depois das 21h em São Paulo. Correção: data local montada a partir do aparelho e teste de registro às 23h30.
7. **Dia da semana ambíguo.** "0 a 6" sem dizer onde começa, enquanto a carga usa semana de segunda. Correção: 0 = domingo, explicitado.
8. **Indicador de carga sem sentido no começo da semana.** Correção: últimos 7 dias corridos contra a média dos 28 dias anteriores, com regra para histórico curto.

### Timer

9. **Retomada sem limite.** Reabrir o app horas depois tentaria retomar um treino já vencido. Correção: finalizar ou descartar depois de 30 minutos do fim previsto, e duração real limitada ao planejado.
10. **Áudio e voz depois do desbloqueio.** O iPhone pode manter o áudio suspenso e soltar a fila de voz acumulada. Correção: limpar a fila, tentar reativar o áudio e mostrar "Toque para reativar o som" se precisar.

### Gerador e conteúdo

11. **Explosão de moldes.** Modalidade × objetivo × contexto × nível daria 144 moldes. Correção: 16 moldes; contexto filtra exercícios e nível ajusta parâmetros.
12. **Objetivo "revisão" sem dados na V1b.** Sem a lista de técnicas, não havia o que revisar. Correção: na V1b significa fundamentos; na V2 usa Técnicas.
13. **Conteúdo atualizado quebrando modelos antigos.** Se os blocos guardassem só ids de exercícios, uma atualização do conteúdo quebraria modelos e histórico. Correção: blocos guardam o próprio texto.

### Armazenamento e segurança

14. **Dois caminhos de migração.** Atualizar o banco e converter backups antigos podiam divergir. Correção: um só conjunto de migrações sobre JSON, importação em transação única e dados externos tratados como texto, nunca como HTML ou código.

### Itens verificados sem problema

- **PWA no iPhone:** viável para o escopo definido. As limitações (sem som com a tela bloqueada, wake lock só no iOS 18.4, sem vibração) já estavam aceitas, e agora há versão mínima definida.
- **Offline:** não há nenhuma função da V1 que dependa de internet. A IA da V2 também não, porque é copiar e colar.
- **Dependências entre versões:** a ordem está correta. A única dependência que não é de código é o conteúdo da V1b, que agora tem regra de cobertura e responsável definidos.
- **Critérios de conclusão:** eram bons, mas faltavam testes de data, transições, importação inválida, desempenho e recuperação do áudio. Foram acrescentados. O teste de 7 dias sem abrir foi para a V1.5, porque não dá para fazer na hora.

## Checklist de implementação

A ordem segue as dependências. Cada etapa termina com o app funcionando no iPhone, para os erros aparecerem cedo.

### V1a

- [ ] **Projeto:** estrutura de pastas, manifest, ícones, Service Worker com cache versionado e aviso de atualização, publicação na hospedagem com HTTPS.
- [ ] **Instalação:** testar no iPhone pelo ícone, com o aviso de modo instalado.
- [ ] **Navegação:** roteador por hash, barra de abas (Técnicas oculta), áreas seguras da tela.
- [ ] **Utilitários de data:** data local, dia da semana e semana de segunda, com testes, incluindo o caso das 23h30.
- [ ] **Banco:** IndexedDB com idb, stores da V1a e V1b, índices (chaveOcorrencia único, data, agendamentoId), versaoEsquema, sistema de migrações sobre JSON e pedido de armazenamento persistente.
- [ ] **Backup:** exportar (Web Share ou download), validar, migrar, prévia, confirmar e importar em transação única. Testar com arquivo corrompido.
- [ ] **Rotina fixa:** tela em Configurações para criar, editar, pausar, reativar e encerrar.
- [ ] **Agendamentos:** geração de 14 dias sem retroativo, regra de edição da rotina, extras, transições de estado, reagendar e desfazer. Testes de dominio/ para tudo.
- [ ] **Sessões:** registro rápido, sessão avulsa, concluir agendamento na mesma transação, editar e excluir.
- [ ] **Carga:** cálculos diário, semanal, indicador de 7 dias e histórico curto, com testes. Telas no Hoje e no Progresso.
- [ ] **Check-in e anotações simples.**
- [ ] **Painel Hoje:** agendamentos do dia, pendências de 7 dias, check-in, carga, próximos 3 dias, aviso de backup.
- [ ] **Progresso:** histórico com edição e histórico de carga.
- [ ] **Dados de teste:** gerador de 1 ano de dados fictícios para medir desempenho.
- [ ] **Fechamento:** passar todos os critérios da V1a no iPhone.

### V1b

- [ ] **Conteúdo:** rascunho do Claude com exercícios, combos e 16 moldes; sua revisão; teste de cobertura passando.
- [ ] **Equipamentos e preferências** de voz e som em Configurações.
- [ ] **Motor do timer** em dominio/, com terminaEm, pausa, pular, repetir, alterar duração, recuperação e testes. Pode começar em paralelo com o conteúdo, usando um treino fixo de teste.
- [ ] **SessaoAtiva:** gravação e retomada, incluindo a regra dos 30 minutos.
- [ ] **Gerador por regras e adaptação de tempo**, com testes nas combinações de modalidade, objetivo, nível e contexto.
- [ ] **Configuração do treino** com as últimas escolhas, **prévia e editor de blocos**.
- [ ] **Modelos:** salvar, duplicar, excluir e repetir o último.
- [ ] **Tela de execução:** timer grande, botões de 64 pontos, tela ligada.
- [ ] **Sons** com Web Audio e reativação depois do desbloqueio. Testar chave de silêncio e música.
- [ ] **Voz:** avisos básicos e combos, com velocidade, frequência e limpeza da fila.
- [ ] **Tela final:** intensidade, nota, conclusão do agendamento e oferta de concluir o pendente do dia.
- [ ] **Botão "Treinar agora"** no Hoje e no agendamento.
- [ ] **Fechamento:** passar todos os critérios da V1b no iPhone.

### V1.5

- [ ] Backup no primeiro dia.
- [ ] Duas semanas de uso real, anotando cada problema no Diário do próprio app.
- [ ] Restaurar o backup inicial num teste e confirmar que funciona.
- [ ] Corrigir ou adiar de propósito cada problema, e só então abrir a V2.
