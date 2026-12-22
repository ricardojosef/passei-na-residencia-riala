# Riala · Residência

App web pessoal (PWA) de estudos para a residência, em português do Brasil, para uma única usuária. Especificação completa: [docs/ESPECIFICACAO.md](docs/ESPECIFICACAO.md). Configuração dos serviços: [docs/CONFIGURACAO.md](docs/CONFIGURACAO.md).

## Como trabalhar
- Uma fase por vez (seção 13 da especificação). Ao fim de cada fase: rodar os testes, fazer commit, explicar como testar no iPad e esperar o ok.
- Interface, textos e nomes de domínio em português. Sem presumir gênero ("aprovado/a", "bem-vindo/a").
- O nome exibido vem de Configurações (padrão "Riala"); não espalhar o nome fixo no código.
- Testes usam apenas questões fictícias.

## Restrições inegociáveis (seção 2)
1. Custo zero: GitHub Pages, Firebase Spark, Gemini gratuito. Nada que exija cartão. **Não usar Cloud Storage** (exige Blaze).
2. Site estático: sem servidor e sem segredo no código. A config web do Firebase é pública; quem protege os dados são as regras.
3. A chave do Gemini fica só no armazenamento local do aparelho. Nunca no repositório, no Firestore, em logs ou no backup.
4. PDFs e enunciados de provas nunca entram no repositório (público). `*.pdf` está no `.gitignore`.
5. Tudo, menos a IA, funciona offline e sem chave do Gemini. Sempre há caminho manual.
6. A IA nunca calcula nota. Nota, percentuais e prioridade são calculados em código, com testes.
7. Não inventar estatísticas de cobrança: números sobre "o que o Einstein cobra" vêm só de provas importadas e mostram o tamanho da amostra.
8. Não automatizar login nem raspagem do MedCel.

## Dados e confiabilidade (seção 12)
- Tudo no Firestore fica em `users/{uid}/...`; regras liberam só o UID da dona.
- Coleções: `pdfs`, `provas`, `questoes`, `tentativas`, `respostas`, `explicacoes`, `cards`, `revisoes`, `sessoes`, `metas`, `estacoes`, `curriculo`, `config`. Mudanças nessa lista precisam de justificativa.
- `revisoes` e `sessoes` são só de acréscimo: nunca sobrescrever.
- Documentos abaixo de 1 MB; usar agregados em vez de reler o histórico.
- Backup JSON (importar/exportar, lembrete mensal), sem PDFs e sem a chave do Gemini.
- Pedir armazenamento persistente; orientar a instalar na Tela de Início.
- Indicador discreto "sincronizado"/"pendente".
- Nunca apagar dados sem confirmação. Migrações versionadas.
- Fuso de referência: America/Sao_Paulo.
