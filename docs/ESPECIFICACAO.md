# Projeto: Riala · Residência, painel de estudos (foco Einstein, Medicina Intensiva)

Você vai construir um app web pessoal, em português do Brasil, para uma única pessoa: **Riala**. Leia este documento inteiro, salve-o no repositório como `docs/ESPECIFICACAO.md`, crie um `CLAUDE.md` curto com as regras das seções 2 e 12 e só então comece pela Fase 1. Trabalhe uma fase por vez: ao fim de cada uma, rode os testes, faça commit, me diga como testar no iPad e espere meu ok.

## 1. Quem usa

- Estou no internato e presto as provas em 2027, para início em 2028.
- Vaga desejada: **Medicina Intensiva, acesso direto**.
- Estudo 14 h líquidas por semana (2 h por dia). Em dia de simulado são 10 h, somando prova e correção.
- Hoje faço 1 simulado por mês e quero aumentar a frequência.
- Já uso: MedCel (plataforma de questões), Anki e provas antigas na íntegra.
- Respondo provas de dois jeitos: no PDF, com Apple Pencil, ou no site do MedCel.
- Aparelhos: iPad e iPhone, no Safari. O computador é secundário.

**O app complementa o MedCel e o Anki; não os substitui.** A pergunta que ele precisa responder todo dia é: "o que eu faço nas minhas próximas 2 horas para subir minha nota no Einstein?"

### Personalização
- Nome do app na Tela de Início: **Riala**. Título: **Riala · Residência**. Ícone original com a letra R.
- O nome vem de um campo em Configurações (padrão: "Riala"), usado em toda a interface; não o espalhe fixo pelo código. O nome do ícone fica no manifesto do PWA e só muda com novo deploy.
- Use o nome onde ele ajuda: saudação da tela Hoje conforme o horário ("Bom dia, Riala. Hoje são 2 h: 12 cards e 20 questões de Cirurgia"), relatório de prova, resumo semanal e telas vazias. No máximo uma vez por tela.
- As explicações da IA falam diretamente com Riala ("você marcou B porque..."), mas o nome não precisa ser enviado ao Gemini.
- Não presuma gênero: evite "aprovado/a", "bem-vindo/a" e similares, ou ofereça a escolha em Configurações.
- O site é público: antes do login, mostre só o nome do app e o formulário, sem sobrenome, faculdade ou dados de estudo.

## 2. Restrições inegociáveis

1. Custo zero: GitHub Pages, Firebase no plano Spark e Gemini no plano gratuito. Não use nada que exija cartão.
2. É um site estático: não existe servidor nem segredo no código.
3. A chave do Gemini é digitada por mim em Configurações e fica só no armazenamento local de cada aparelho. Nunca vai para o repositório, o Firestore, os logs ou o backup exportado.
4. PDFs e enunciados de provas **nunca** entram no repositório, que é público. Eles ficam no aparelho e na área privada do Firestore. Adicione `*.pdf` ao `.gitignore`.
5. Tudo, menos a IA, funciona offline e sem chave do Gemini. Há sempre um caminho manual.
6. A IA nunca calcula nota. Nota, percentuais e prioridade são calculados em código, com testes.
7. Não invente estatísticas de cobrança. Todo número sobre "o que o Einstein cobra" vem de provas que eu importei e mostra o tamanho da amostra.
8. Não automatize login nem raspagem do MedCel.

## 3. Stack

- Vite, React, TypeScript estrito e Tailwind; `HashRouter` (o GitHub Pages não faz rewrite) e `base` configurado com o nome do repositório.
- PWA instalável, com ícone, tela cheia e service worker. Avise quando houver versão nova.
- Firebase Auth e Cloud Firestore, com cache persistente offline.
- IndexedDB (Dexie) para a cópia local dos PDFs e para imagens temporárias de páginas.
- `pdfjs-dist` para texto e renderização, `ts-fsrs` para repetição espaçada, uma biblioteca leve de gráficos, Vitest e Playwright (WebKit, com tamanhos de iPad e iPhone).
- Deploy por GitHub Actions.

Confira a documentação atual de cada serviço antes de integrar.

### Cuidados com Firebase
- **Cloud Storage exige o plano pago (Blaze): não use.** Os PDFs sincronizam pelo próprio Firestore, em partes, como descrito a seguir.
- Login por e-mail e senha. Evite popup e redirect do Google, que falham em PWA instalado no iOS.
- Regras do Firestore: tudo em `users/{uid}/...`, com leitura e escrita apenas para o meu UID, fixado nas regras. Escreva testes para elas com o emulador.
- A configuração web do Firebase pode ser pública; quem protege os dados são as regras.
- Um documento por questão ou por resposta em lote, respeitando o limite de 1 MB por documento. Use agregados para não reler o histórico inteiro a cada abertura.

### Sincronização dos PDFs
- Crie a interface `ArmazenamentoPdf` (`enviar`, `baixar`, `remover`, `uso`), para poder trocar de serviço sem mexer no resto. Implemente só a versão Firestore agora.
- Divida o arquivo em partes de até 900 KB (tipo `Bytes`), em `users/{uid}/pdfs/{pdfId}/partes/{n}`. O documento pai guarda nome, tamanho, número de partes, SHA-256 e status. Só marque "completo" depois da última parte.
- Use o SDK `firebase/firestore/lite` para as partes, para que não ocupem o cache offline do Firestore. Desative a indexação do campo de bytes.
- Envio em fila persistente, retomável, com progresso. No outro aparelho, o PDF aparece na lista na hora e só baixa quando eu tocar; confira o SHA-256 e guarde no IndexedDB.
- Não envie arquivo repetido (mesmo SHA-256). PDF anotado é outra versão do original: guarde os dois só se eu pedir.
- O plano gratuito tem 1 GiB no total, somando PDFs e dados de estudo. Reserve **700 MB para PDFs**, mostre o uso em Configurações, avise em 80% e bloqueie novos envios em 100%, sem afetar os demais dados. Some os tamanhos dos documentos pai para calcular o uso.
- Limite por arquivo: 25 MB. Acima disso, mantenha só no aparelho e ofereça gerar uma cópia mais leve, sem perder a legibilidade das marcas do Pencil.
- Opção "liberar espaço": apaga o PDF da nuvem, do aparelho ou de ambos, e mantém questões, respostas e explicações.
- O backup em JSON não inclui os PDFs. Avise isso na tela de backup.
- Alternativa futura, caso o espaço acabe: Google Drive com o escopo `drive.file`. Não implemente agora.

### Cuidados com Gemini
- Chamada direta do navegador. Modelos **configuráveis** em Configurações, com um botão "testar chave" e a lista de modelos lida da API.
- Padrões em dezembro de 2026: `gemini-3.8-flash` para visão e explicações; `gemini-3.5-flash-lite` para classificação em lote.
- Limites gratuitos observados: cerca de 20 chamadas/dia e 5/min no Flash; cerca de 500/dia no Flash-Lite. Eles mudam; confira no AI Studio.
- Projete para uma prova de 100 questões caber em **até 15 chamadas Flash**: agrupe páginas e questões, use saída JSON com schema e guarde cada resposta em cache.
- Fila persistente: se der erro 429 ou o app fechar, continua de onde parou. Mostre "faltam 12 explicações, retomo amanhã".
- No plano gratuito o Google pode usar os dados enviados para melhorar produtos. Avise isso na tela da chave, junto com "nunca envie dados de pacientes".
- Oriente a não ativar faturamento no projeto da chave, para não haver cobrança.

## 4. Dados das provas (editáveis no app)

Pré-carregue como "referência do ciclo 2026/2027, conferir no edital novo". Cada campo tem fonte e status "confirmado" ou "a confirmar". Datas de 2027 começam vazias.

| Prova | Objetiva (acesso direto) | Alternativas | Duração | Etapas | Aplicação no último ciclo |
|---|---|---|---|---|---|
| Einstein | 75 | 4 | a confirmar | objetiva 50%, prática 40%, currículo 10% | 02/11/2026 |
| ENAMED | 100 | 4 | 5 h | nota por TRI; usada no Enare | 13/09/2026 |
| SUS-SP | 100 (a confirmar; 20 por área) | 5 | 5 h | objetiva; demais regras a confirmar | a confirmar |
| UNESP | 100 | 4 | 4 h | objetiva 90%, currículo 10% (a confirmar) | 12/12/2026 |
| Sírio-Libanês | 100 | 5 | 5 h | objetiva 50%, prática 50% | 27/09/2026 |

- Einstein, SUS-SP, UNESP e Sírio são aplicados pela **VUNESP**; o ENAMED é do Inep. Na UNESP, as questões são de uma comissão da própria faculdade.
- O Einstein já teve outra banca. Registre ano e banca de cada prova; as edições VUNESP pesam mais no perfil.
- Prática do Einstein (referência): 5 estações clínicas de 8 min e 2 de habilidades de 4 min.
- Corte preliminar da 1ª fase do Einstein 2027 em Medicina Intensiva: **52,70** (mínimo do edital: 50). Outras vagas para comparação: Clínica Médica 75,68; Anestesiologia 74,32. No Sírio 2025, Medicina Intensiva teve corte final de 74,00.
- Esse corte só convoca para a 2ª fase, com cerca de 5 vagas em disputa. Por isso, **a meta padrão é 75% no Einstein**, editável. Mostre meta e corte como linhas separadas e nunca sugira aprovação por passar do corte.
- Percentual de acerto no ENAMED **não** é a nota TRI. Mostre só "acertos" e explique a diferença.

## 5. Telas

Navegação: barra inferior no iPhone; barra lateral no iPad em paisagem.

1. **Hoje**: plano das próximas 2 h em blocos, cards vencidos, cronômetro de um toque, horas da semana (x de 14) e dias até a próxima prova.
2. **Provas**: importar, corrigir e consultar histórico.
3. **Erros**: caderno de erros com filtros por prova, área, tema, motivo e status.
4. **Revisar**: flashcards.
5. **Evolução**: metas e gráficos.
6. **Mais**: 2ª fase e currículo, cronograma, metas, configurações, backup e tutorial.

**Tutorial guiado**: abre uma vez por conta, no primeiro login, e pode ser revisto em Mais → Tutorial. Ao entregar uma fase, atualizar os passos e a versão em `src/tutorial/passos.ts`.

## 6. Correção de provas (o coração do app)

### Entrada
- **A. PDF com Apple Pencil**: envio o PDF marcado e o gabarito, em PDF ou texto colado.
- **B. PDF limpo e marcação na tela**: grade de respostas rápida, com botões grandes, usável ao lado do PDF em Split View.
- **C. MedCel**: registro rápido (área, tema, quantidade, acertos, tempo) ou captura de tela do resultado, lida pela IA e conferida por mim. Se eu tiver o PDF, uso o fluxo A.

### Fluxo
1. Informo prova, ano, banca e **versão ou tipo do caderno**, porque a VUNESP pode ter mais de uma, com gabaritos diferentes.
2. Extraia o texto com pdf.js. Se a página não tiver texto, renderize e mande para visão. Renderize uma página por vez, para não estourar a memória do Safari.
3. Leia o gabarito. Diferencie preliminar de definitivo e marque anuladas. Permita trocar o gabarito depois e recalcule tudo.
4. Para o fluxo A, renderize as páginas **com as anotações** e peça à visão a alternativa marcada em cada questão, com nível de confiança. Trate rasura, duas marcas e nenhuma marca como "conferir". Alternativa riscada para eliminação não é resposta.
5. **Conferência obrigatória**: grade com todas as respostas lidas, as duvidosas no topo, com recorte da página ao lado. Nada é corrigido antes do meu ok.
6. Calcule em código a nota geral, por área e por tema. Regra das anuladas configurável por prova (padrão: ponto para todos).
7. A IA classifica cada questão em área, tema, subtema e tipo (diagnóstico, conduta, exame, conceito, epidemiologia/SUS), usando uma **taxonomia fixa** versionada em `src/data/taxonomia.json`. Comece com as cinco grandes áreas mais Saúde Mental e Saúde Coletiva, cada uma com seus temas clássicos, e me mostre para revisão.
8. Para cada erro e cada acerto no chute, a IA escreve:
   - o que a questão testava, em uma frase;
   - por que a correta é a correta;
   - por que a que marquei está errada e o que me levaria a marcá-la;
   - a pista decisiva do enunciado;
   - a regra para levar para a prova;
   - 1 a 3 flashcards;
   - qual diretriz conferir, sem inventar link ou citação.
9. Eu marco com um toque o motivo: não sabia; sabia e esqueci; interpretei mal; fiquei entre duas; desatenção; faltou tempo; chutei.

### Segurança do conteúdo
- O gabarito oficial vai junto no pedido. Se a IA discordar dele, exiba "divergência: conferir", sem trocar a resposta.
- Toda explicação leva o selo "gerada por IA", um botão "está errada" e campo para eu editar. A versão editada prevalece.
- Sinalize temas sujeitos a mudança de diretriz (sepse, PCR, vacinas, rastreamentos, pré-natal, tuberculose), com o ano da prova. Uma resposta antiga pode ter mudado.

### Relatório final da prova
No máximo uma tela: nota contra a meta e contra a última prova; as 3 maiores perdas de pontos; quantos pontos foram por desatenção ou interpretação, e não por conteúdo; e 3 tarefas para a semana, já no plano.

## 7. Perfil Einstein e prioridade

Ao importar uma prova antiga do Einstein, mesmo sem eu tê-la resolvido, classifique as questões e some ao **Perfil Einstein**: peso de cada tema, tipo de pergunta e tamanho médio do enunciado.

Prioridade por tema, calculada em código e explicada na tela:

`prioridade = frequência no Einstein × taxa de erro × fator de tempo sem revisar`

- Taxa de erro suavizada, para que 1 erro em 1 questão não pareça 100%.
- Erros recentes pesam mais; erro por desconhecimento pesa mais que desatenção.
- Desempenho em VUNESP pesa mais que nas demais provas.
- Pesos ajustáveis em Configurações.
- Com menos de 3 provas do Einstein importadas, mostre "amostra pequena" e use a distribuição por grande área.
- Sempre diga o porquê: "Sepse: caiu 6 vezes em 4 provas e você errou 5 de 9".

Correção de outras provas também usa essa lente: em cada erro, mostre se o tema é frequente, ocasional ou raro no Einstein.

Não priorize Medicina Intensiva na 1ª fase só por ser a vaga desejada: a objetiva cobra todas as grandes áreas. Reserve esse foco para a 2ª fase.

## 8. Tempo, metas e cronograma

- Cronômetro com início, pausa e fim, e categoria (questões, revisão, teoria, simulado, correção) e área. Deve sobreviver ao bloqueio da tela: guarde o horário de início, não conte segundos. Permita lançamento manual.
- Meta por semana, não por dia. Se um plantão derrubar a terça, redistribua até um limite de 3 h por dia, sem culpa e sem "sequência perdida". Permita marcar dias de plantão.
- Divisão inicial das 14 h, editável: 50% questões e correção, 25% revisão espaçada, 25% teoria **apenas dos temas que errei**.
- Simulados, como proposta editável: janeiro a março, 1 por mês; abril a junho, a cada 2 semanas; de julho em diante, semanal, alternando bancas e com o Einstein pelo menos 1 vez por mês.
- Semana com simulado chega a cerca de 22 h (6 × 2 h + 10 h). Avise isso e ofereça manter o ritmo quinzenal se eu ficar 2 semanas abaixo da meta.
- Deixe 2 edições recentes do Einstein **reservadas e intocadas** para a reta final. Prova reservada pode entrar no perfil sem mostrar questões, e o app me avisa antes de abri-la.
- Simulado no app: relógio com a duração real, marcação de "em dúvida" e tempo médio por questão.

## 9. Flashcards

- Cards vêm dos erros (IA ou manual) e só entram no baralho depois que eu aprovo ou edito.
- Um fato por card; cartões de pergunta e resposta e de lacuna. FSRS com 4 botões. Card ligado à questão de origem.
- Limite de cards novos por dia (padrão: 15).
- Para não ter duas filas, em Configurações eu escolho onde reviso os cards de erro: **no app** (padrão) ou **no Anki**. A segunda opção exporta um arquivo importável com tags `area::tema`. Teste o formato no AnkiMobile e documente o passo a passo.

## 10. Segunda fase e currículo

- **Prática** (40% no Einstein, 50% no Sírio): estações com cronômetro, checklist e autoavaliação. Comece com 10 modelos em rascunho, entre eles PCR, via aérea, choque séptico, comunicação de más notícias e acesso venoso central, com o aviso "revisar com preceptor". Inclua análise crítica de artigo. Lembre-me de começar 1 estação por semana a partir de abril.
- **Currículo**: lista de itens (iniciação científica, publicações em periódicos indexados, pós-graduação stricto sensu, entre outros conforme o edital), com status, prazo e onde está o comprovante. Exiba agora, porque isso leva meses.

## 11. Gráficos e design

- Só gráficos que mudam uma decisão: nota por prova contra meta e corte; matriz tema × (frequência no Einstein, meu acerto); motivos dos erros ao longo do tempo; horas por semana e por categoria. Sempre com o número de questões.
- iPad primeiro (paisagem, retrato e Split View), depois iPhone. Sem rolagem horizontal. Alvos de toque de pelo menos 44 px, `safe-area-inset`, campos com fonte de 16 px ou mais (evita zoom no iOS), nada que dependa de hover.
- No iPad, correção em duas colunas: questão à esquerda, explicação à direita. No iPhone, uma coluna.
- Visual calmo e legível, com modo escuro para plantão. Sem confete nem gamificação infantil. Não use cor como único sinal de certo ou errado.

## 12. Dados e confiabilidade

- Coleções sugeridas: `pdfs`, `provas`, `questoes`, `tentativas`, `respostas`, `explicacoes`, `cards`, `revisoes`, `sessoes`, `metas`, `estacoes`, `curriculo`, `config`. Ajuste se houver motivo e me explique.
- Conflitos entre aparelhos: revisões e sessões são registros que só se acrescentam, nunca se sobrescrevem.
- Backup em JSON, com importar e exportar, e lembrete mensal. Peça armazenamento persistente ao navegador e oriente a instalar na Tela de Início, porque o Safari pode apagar dados de sites não instalados.
- Indicador discreto de "sincronizado" ou "pendente".
- Nunca apague dados sem confirmação. Migrações versionadas.

## 13. Fases

1. **Base**: projeto, deploy no GitHub Pages, PWA, login, Firestore com regras, navegação. *Pronto quando:* um dado criado no iPad aparece no iPhone, e criado offline sincroniza depois.
2. **Registro e metas**: cronômetro, sessões, registro rápido do MedCel, meta semanal, tela Hoje simples. *Pronto quando:* consigo usar por uma semana real.
3. **Correção sem IA**: importar PDF, grade de respostas, gabarito colado, nota por área, motivo do erro, caderno de erros, sincronização dos PDFs. *Pronto quando:* corrijo uma prova de 75 questões em menos de 10 min e um PDF anotado de 20 MB, enviado pelo iPad, abre íntegro no iPhone.
4. **IA**: leitura do Pencil, conferência, classificação, explicações, fila e limites. *Pronto quando:* a leitura das marcas acerta pelo menos 95% numa prova real minha e toda dúvida vai para conferência.
5. **Flashcards**: FSRS e exportação para o Anki.
6. **Perfil Einstein**: perfil, prioridade, plano automático e gráficos.
7. **Simulado, 2ª fase e currículo.**

Testes automatizados obrigatórios: cálculo de nota, anuladas, versões de caderno, prioridade, agendamento, divisão e remontagem de PDF, fuso horário (America/Sao_Paulo) e retomada da fila. Use questões **fictícias** nos testes.

## 14. Comece assim

1. Confira a documentação atual de Firebase, Gemini, GitHub Pages e PWA no iOS, e me diga se algo aqui ficou desatualizado.
2. Me faça no máximo 5 perguntas, só se a resposta mudar a Fase 1.
3. Escreva `docs/CONFIGURACAO.md`, passo a passo para leigo: criar o projeto Firebase, criar meu usuário, bloquear novos cadastros, publicar as regras, gerar a chave do Gemini, ativar o GitHub Pages e instalar no iPad.
4. Me mostre a estrutura de pastas e o plano da Fase 1. Depois do meu ok, implemente.
