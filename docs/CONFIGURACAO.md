# Configuração passo a passo

Guia para quem nunca configurou esses serviços. Leva cerca de 40 minutos, feito uma única vez. Tudo é gratuito e **nenhum passo pede cartão de crédito**. Se alguma tela pedir cartão, pare: você está no caminho errado.

Os nomes dos botões podem mudar um pouco com o tempo. Quando o console estiver em inglês, o nome em inglês aparece entre parênteses.

**Você vai precisar de:** uma conta Google, acesso ao repositório no GitHub, o iPad e o iPhone. Os passos 1 a 9 são mais fáceis no computador.

**Onde anotar:** guarde num bloco de notas, até o fim, três coisas: o bloco `firebaseConfig` (passo 2), o UID (passo 4) e a chave do Gemini (passo 8). A chave do Gemini é secreta: não a mande por e-mail nem cole no repositório.

---

## 1. Criar o projeto no Firebase

1. Abra <https://console.firebase.google.com> e entre com sua conta Google.
2. Toque em **Criar um projeto** (*Create a project*).
3. Nome: `riala-residencia` (ou outro). Aceite os termos e continue.
4. Quando perguntar sobre **Google Analytics**, desative. O app não usa.
5. Toque em **Criar projeto** e espere.

O projeto nasce no plano **Spark** (gratuito). **Nunca toque em "Fazer upgrade" (*Upgrade*) nem escolha o plano Blaze.** O app foi feito para caber no Spark.

## 2. Registrar o app web

1. Na página inicial do projeto, toque no ícone **`</>`** (Web).
2. Apelido: `Riala web`. **Não** marque "Firebase Hosting": o site fica no GitHub Pages.
3. Toque em **Registrar app**. Aparece um trecho de código com `const firebaseConfig = { apiKey: ..., authDomain: ..., projectId: ..., ... }`.
4. Copie só o bloco entre chaves e guarde.

Esse bloco **não é segredo**: ele vai para o código do site, que é público. Quem protege os seus dados são as regras do passo 6. (A `apiKey` do Firebase não tem nada a ver com a chave do Gemini.)

## 3. Ativar o login por e-mail e senha

1. No menu à esquerda: **Criação** (*Build*) → **Authentication** → **Vamos começar** (*Get started*).
2. Na aba **Método de login** (*Sign-in method*), escolha **E-mail/senha** (*Email/Password*).
3. Ative a primeira chave (**E-mail/senha**). Deixe **desativado** o "Link do e-mail (login sem senha)". Salve.

Não ative o login com Google: ele falha no app instalado no iPhone e no iPad.

## 4. Criar o seu usuário

São duas contas: a da **Riala** (a usuária do app) e a do **técnico** (testes e suporte).

**Conta da Riala**
1. Ainda em Authentication, abra a aba **Usuários** (*Users*) → **Adicionar usuário** (*Add user*).
2. Digite o e-mail da Riala e uma senha provisória. Toque em **Adicionar usuário**.
3. Na lista, aparece a coluna **UID do usuário** (*User UID*), algo como `a1B2c3D4e5...`. Copie e guarde como "UID da Riala".
4. Para a Riala escolher a própria senha: no app, na tela de entrada, ela digita o e-mail e toca em **Esqueci a senha**. O link chega por e-mail. Assim só ela conhece a senha.

**Conta do técnico**
5. Repita os passos 1 a 3 com o seu e-mail e uma senha sua. Guarde como "UID de suporte".

O UID é o que libera os dados nas regras. Ele não é secreto: pode ficar no repositório público. Cada conta só enxerga os próprios dados: a conta de suporte não vê os estudos da Riala, e testes feitos nela não bagunçam os dados reais.

## 5. Bloquear novos cadastros

Assim ninguém consegue criar conta no seu projeto, mesmo sabendo o endereço.

1. Authentication → aba **Configurações** (*Settings*) → **Ações do usuário** (*User actions*).
2. **Desmarque** "Ativar criação (inscrição)" (*Enable create (sign-up)*).
3. Deixe marcada a **Proteção contra enumeração de e-mails** (*Email enumeration protection*), se aparecer. Salve.
4. Na mesma aba, abra **Domínios autorizados** (*Authorized domains*) → **Adicionar domínio** e inclua:
   `ricardojosef.github.io`
   (Sem `https://` e sem o nome do repositório.)

Mesmo que alguém conseguisse criar uma conta, as regras do Firestore só aceitam o seu UID.

## 6. Criar o banco de dados (Firestore) e publicar as regras

### 6.1 Criar o banco
1. Menu: **Criação** (*Build*) → **Firestore Database** → **Criar banco de dados** (*Create database*).
2. Se perguntar a edição, escolha **Standard**.
3. ID do banco: deixe **`(default)`**. Só o banco padrão tem a cota gratuita.
4. Local: **`southamerica-east1` (São Paulo)**. Essa escolha não pode ser mudada depois.
5. Comece no **modo de produção** (*production mode*), que bloqueia tudo até as regras serem publicadas. Toque em **Criar**.

### 6.2 Publicar as regras
As regras ficam no arquivo `firestore.rules` do repositório, já com o seu UID (eu coloco quando você me passar). Dois jeitos de publicar:

**Jeito A, pelo computador (recomendado, porque publica também as configurações de índice):**
1. Instale o Node.js LTS em <https://nodejs.org> (se ainda não tiver).
2. Na pasta do projeto, rode `npm install` (só na primeira vez) e depois `npx firebase login`, e entre com a mesma conta Google.
3. Rode `npm run regras:publicar`. Deve terminar com "Deploy complete!".

**Jeito B, colando no console:**
1. Firestore Database → aba **Regras** (*Rules*).
2. Apague o conteúdo, cole o conteúdo inteiro de `firestore.rules` e toque em **Publicar** (*Publish*).

Toda vez que eu mudar `firestore.rules`, aviso no fim da fase para você publicar de novo.

### 6.3 Conferir o uso de vez em quando
Firestore Database → aba **Uso** (*Usage*). O limite gratuito é 1 GiB guardado, 50 mil leituras e 20 mil gravações por dia (zeram à meia-noite do horário do Pacífico, por volta das 4 h ou 5 h em Brasília). Se passar, o Firebase não cobra: só para de aceitar operações até o dia seguinte. O próprio app vai mostrar o uso dos PDFs em Configurações.

## 7. Ativar o GitHub Pages

1. Abra o repositório no GitHub → **Settings** → **Pages**.
2. Em **Build and deployment** → **Source**, escolha **GitHub Actions**.
3. Pronto. A cada envio para a branch `main`, o GitHub monta e publica o site sozinho. Acompanhe na aba **Actions** (um círculo verde significa publicado).
4. Endereço do app: **<https://ricardojosef.github.io/passei-na-residencia-riala/>**

O repositório precisa continuar **público** para o Pages ser gratuito. Por isso PDFs e provas nunca entram nele.

## 8. Gerar a chave do Gemini (opcional, só para a IA)

1. Abra <https://aistudio.google.com> e entre com a conta Google.
2. Toque em **Get API key** → **Create API key**. Prefira criar num **projeto novo**, separado do Firebase.
3. Copie a chave (começa com `AIza...`) e guarde no gerenciador de senhas.

**Cuidados importantes:**
- **Não ative faturamento** (*billing*) no projeto da chave. Sem faturamento, o Google não tem como cobrar: ao atingir o limite gratuito, a chamada só falha até o dia seguinte, e o app retoma depois.
- No plano gratuito, **o Google pode usar o que você envia para melhorar os produtos dele**. Envie só provas e questões. **Nunca envie dados de pacientes.**
- Limites gratuitos observados em dez/2026: cerca de 5 chamadas por minuto e 20 por dia no Gemini Flash; cerca de 15 por minuto e 500 por dia no Flash-Lite. Eles mudam. Confira em AI Studio → **Rate limits**.
- A chave é digitada no app, em **Mais → Inteligência artificial**, separadamente em cada aparelho. Ela fica só no aparelho: não sincroniza, não vai para o backup.
- Opcional, mais seguro: no Google Cloud Console do projeto da chave, em **APIs e serviços → Credenciais**, edite a chave e restrinja-a à **Generative Language API**.

## 9. Passar os dados para o projeto

São três arquivos do repositório (todos podem ser públicos):

| O quê | Onde |
|---|---|
| Bloco `firebaseConfig` (passo 2) | `src/firebase/config.ts`, dentro de `configuracaoFirebase` |
| UID da Riala e UID de suporte (passo 4) | `firestore.rules`: o da Riala no lugar de `UID_DA_RIALA`, o seu no lugar de `UID_DE_SUPORTE` |
| ID do projeto (o `projectId` do bloco) | `.firebaserc`, no lugar de `COLOQUE_AQUI_O_ID_DO_PROJETO` |

Depois: publique as regras (passo 6.2) e envie para o GitHub. O site é republicado sozinho.

A chave do Gemini **não** entra em nenhum arquivo: ela só é digitada dentro do app.

## 10. Instalar no iPad e no iPhone

Faça isso **depois** que o primeiro deploy aparecer verde na aba Actions.

1. Abra o **Safari** (precisa ser o Safari) e entre em <https://ricardojosef.github.io/passei-na-residencia-riala/>.
2. Toque no botão **Compartilhar** (quadrado com a seta para cima).
3. Toque em **Adicionar à Tela de Início**. Deixe ligada a opção **Abrir como App Web**, se aparecer.
4. Confira o nome **Riala** e toque em **Adicionar**.
5. **Abra o app pelo ícone novo** e faça login lá dentro.

Por que isso importa:
- O app instalado tem armazenamento separado do Safari. Login, dados offline e a chave do Gemini precisam ser configurados **dentro do app instalado**, não na aba do Safari.
- O Safari pode apagar dados de sites que não foram instalados e ficaram sem uso. Instalado, o app tem mais proteção. Mesmo assim, faça o backup mensal que o app vai lembrar.
- Quando houver versão nova, o app mostra um aviso "nova versão disponível". Toque para atualizar.

Repita no iPhone.

## 11. Testar a sincronização

1. No iPad, em **Mais → Configurações**, mude o nome exibido (por exemplo, para "Riala teste").
2. No iPhone, abra o app: a saudação da tela Hoje deve mudar em poucos segundos.
3. Ligue o **modo avião** no iPad e mude o nome de novo. O indicador deve mostrar **pendente**. Feche e reabra o app, ainda em modo avião: a mudança continua lá.
4. Desligue o modo avião: o indicador volta para **sincronizado**, e o iPhone mostra o nome novo.
5. Volte o nome para "Riala".

## 12. Colocar as provas no app

As provas não ficam no repositório, que é público. Elas entram por dentro do app e ficam só na conta da dona.

**Pacote de provas (arquivo `.json`), o caminho mais rápido:**

1. Entre no app com a conta da Riala, de preferência no computador onde o arquivo está. Cada conta tem os seus próprios dados: o que entra na conta de suporte não aparece na da Riala.
2. Abra **Provas → Importar pacote** e escolha o arquivo.
3. Espere o indicador mostrar **sincronizado** antes de fechar. As provas aparecem no iPad e no iPhone.

Importar o mesmo pacote de novo não duplica nem apaga nada. O pacote traz textos e gabaritos, mas não as figuras. Para vê-las, abra a prova, toque em **Anexar o PDF da prova** e escolha o PDF.

**Uma prova em PDF:** toque em **Provas → Importar prova**, escolha o PDF, confira o que o app leu e informe o gabarito. Funciona sem IA quando o PDF tem texto selecionável.

Antes de confiar numa nota, confira no app se o gabarito está como preliminar ou definitivo. Quando sair o definitivo, corrija-o na tela da prova: as notas são recalculadas.

## 13. Conferir no iPad

1. Abra uma prova, toque em **Marcar na grade**, marque algumas questões, feche o app e volte: as respostas continuam lá.
2. Encerre e veja a correção. Marque o motivo de um erro e crie um card.
3. Em **Revisar**, faça a revisão do card.
4. Em **Mais → Inteligência artificial**, cole a chave e toque em **Testar e salvar** (opcional).
5. Com a chave salva, envie um PDF marcado com o Pencil e compare a leitura com o que foi marcado, antes de usar com uma prova inteira.
6. Exporte os cards e abra o arquivo no AnkiMobile.
7. Em **Mais → Backup**, exporte uma cópia e guarde em Arquivos.

## Problemas comuns

| Sintoma | O que fazer |
|---|---|
| "auth/unauthorized-domain" no login | Falta o domínio `ricardojosef.github.io` no passo 5.4. |
| "auth/invalid-credential" | E-mail ou senha errados. Redefina a senha em Authentication → Usuários. |
| "Missing or insufficient permissions" | Regras não publicadas, ou o UID nas regras não é o seu. Refaça o passo 6.2. |
| Página em branco ou 404 no endereço | O deploy ainda não terminou ou falhou. Veja a aba Actions no GitHub. |
| O app não atualiza | Feche o app (deslize para cima) e abra de novo; o aviso de nova versão aparece. |
| Login pedido toda vez | Você está abrindo pelo Safari, não pelo ícone da Tela de Início. |
