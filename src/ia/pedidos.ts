import { AREAS, acharArea, acharTema, TIPOS_QUESTAO, type Classificacao, type TipoQuestao } from '../dominio/taxonomia'
import type { Explicacao, Prova, Questao } from '../dominio/tipos'
import type { Esquema } from './gemini'

/** Textos dos pedidos e leitura segura das respostas. A IA nunca calcula nota. */

const objeto = (props: Record<string, Esquema>, opcionais: string[] = []): Esquema => ({
  type: 'object',
  properties: props,
  required: Object.keys(props).filter((k) => !opcionais.includes(k)),
})
const lista = (items: Esquema): Esquema => ({ type: 'array', items })
const texto: Esquema = { type: 'string' }
const inteiro: Esquema = { type: 'integer' }

type Solto = Record<string, unknown>
const itens = (r: unknown): Solto[] => {
  const l = (r as { itens?: unknown } | null)?.itens
  return Array.isArray(l) ? l.filter((x): x is Solto => !!x && typeof x === 'object') : []
}
const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '')
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : Number.NaN)

// ---------- Leitura das marcas do Pencil ----------

export interface MarcaLida {
  numero: number
  resposta: string
  conferir: boolean
  pagina: number
}

export const ESQUEMA_MARCAS = objeto({
  itens: lista(
    objeto({
      questao: inteiro,
      pagina: { type: 'integer', description: 'Posição da imagem no pedido, começando em 1' },
      marcada: { type: 'string', enum: ['A', 'B', 'C', 'D', 'E', 'nenhuma', 'varias'] },
      rasura: { type: 'boolean' },
      confianca: { type: 'number', description: 'De 0 a 1' },
    }),
  ),
})

export const pedidoMarcas = (quantas: number) =>
  `As ${quantas} imagens são páginas de uma prova de múltipla escolha respondida à mão com caneta digital.
Para cada questão cujo enunciado ou alternativas apareçam, diga qual alternativa a pessoa escolheu.
Escolha é círculo, X, sublinhado, traço ou marca de visto na letra ou na alternativa.
Alternativa RISCADA (texto cortado por uma linha) foi eliminada: não é resposta.
Se houver duas escolhas sem uma correção clara, use "varias". Sem escolha visível, use "nenhuma".
Marque rasura = true se algo foi apagado, refeito ou corrigido. Na dúvida, baixe a confiança; não adivinhe.
Não resolva a questão: só relate a marca. Se uma questão continua de uma página para outra, responda uma vez.`

export function lerMarcas(r: unknown, total: number, paginas: readonly number[]): MarcaLida[] {
  const porNumero = new Map<number, MarcaLida>()
  for (const i of itens(r)) {
    const numero = num(i.questao)
    if (!Number.isInteger(numero) || numero < 1 || numero > total) continue
    const marcada = str(i.marcada).toUpperCase()
    const resposta = /^[A-E]$/.test(marcada) ? marcada : ''
    const nova: MarcaLida = {
      numero,
      resposta,
      conferir: !resposta || i.rasura === true || !(num(i.confianca) >= 0.85),
      pagina: paginas[num(i.pagina) - 1] ?? paginas[0] ?? 1,
    }
    const antes = porNumero.get(numero)
    if (!antes) porNumero.set(numero, nova)
    else if (!antes.resposta && nova.resposta) porNumero.set(numero, nova)
    // A mesma questão lida de dois jeitos: a pessoa decide.
    else if (antes.resposta && nova.resposta && antes.resposta !== nova.resposta) antes.conferir = true
  }
  return [...porNumero.values()]
}

// ---------- Transcrição de páginas sem texto ----------

export const ESQUEMA_TRANSCRICAO = objeto({
  itens: lista(
    objeto({
      questao: inteiro,
      enunciado: texto,
      alternativas: lista(objeto({ letra: { type: 'string', enum: ['A', 'B', 'C', 'D', 'E'] }, texto })),
    }),
  ),
})

export const PEDIDO_TRANSCRICAO = `As imagens são páginas seguidas de uma prova de residência médica.
Transcreva cada questão por completo, sem resumir, corrigir nem resolver. Descreva imagens essenciais em uma frase entre colchetes.
Ignore marcas feitas à mão, cabeçalhos e rodapés. Se a questão começa ou termina fora destas páginas, transcreva a parte visível.`

export function lerTranscricao(r: unknown, total: number): Questao[] {
  return itens(r).flatMap((i) => {
    const numero = num(i.questao)
    const enunciado = str(i.enunciado)
    if (!Number.isInteger(numero) || numero < 1 || numero > total || !enunciado) return []
    const alternativas: Record<string, string> = {}
    for (const a of Array.isArray(i.alternativas) ? (i.alternativas as Solto[]) : []) {
      if (/^[A-E]$/.test(str(a?.letra))) alternativas[str(a.letra)] = str(a.texto)
    }
    return [{ numero, enunciado, alternativas }]
  })
}

// ---------- Classificação ----------

export const ESQUEMA_CLASSIFICACAO = objeto({
  itens: lista(
    objeto({
      questao: inteiro,
      tema: { type: 'string', description: 'Um id de tema da lista' },
      subtema: texto,
      tipo: { type: 'string', enum: Object.keys(TIPOS_QUESTAO) },
    }),
  ),
})

const emTexto = (q: Questao) =>
  `Questão ${q.numero}\n${q.enunciado}\n${Object.entries(q.alternativas)
    .map(([l, t]) => `${l}) ${t}`)
    .join('\n')}`

export const pedidoClassificacao = (questoes: readonly Questao[]) =>
  `Classifique cada questão de residência médica. Use SOMENTE os ids de tema desta lista:
${AREAS.map((a) => `${a.nome}: ${a.temas.map((t) => `${t.id} (${t.nome})`).join('; ')}`).join('\n')}

Escolha o tema que a pergunta final cobra, não o que só aparece na história. Gestante em geral é Ginecologia e Obstetrícia; criança, Pediatria.
Subtema: até 4 palavras. Tipo: diagnostico, conduta, exame, conceito ou epidemiologia (inclui SUS e ética).

${questoes.map(emTexto).join('\n\n')}`

export function lerClassificacao(r: unknown): Map<number, Classificacao> {
  const saida = new Map<number, Classificacao>()
  for (const i of itens(r)) {
    const tema = acharTema(str(i.tema))
    const numero = num(i.questao)
    if (!tema || !Number.isInteger(numero)) continue
    const tipo = str(i.tipo)
    const subtema = str(i.subtema).slice(0, 60)
    saida.set(numero, {
      area: tema.area,
      tema: tema.id,
      ...(subtema ? { subtema } : {}),
      tipo: (tipo in TIPOS_QUESTAO ? tipo : 'conceito') as TipoQuestao,
      origem: 'ia',
    })
  }
  return saida
}

// ---------- Explicações ----------

export const ESQUEMA_EXPLICACOES = objeto({
  itens: lista(
    objeto({
      questao: inteiro,
      testava: { type: 'string', description: 'O que a questão testava, em uma frase' },
      porque_correta: texto,
      porque_errada: { type: 'string', description: 'Por que a marcada está errada e o que levaria a marcá-la' },
      pista: { type: 'string', description: 'A pista decisiva do enunciado' },
      regra: { type: 'string', description: 'A regra para levar para a prova' },
      diretriz: { type: 'string', description: 'Qual diretriz conferir, sem link nem citação' },
      discorda_do_gabarito: { type: 'boolean' },
      cards: lista(
        objeto({ tipo: { type: 'string', enum: ['pergunta', 'lacuna'] }, frente: texto, verso: texto }),
      ),
    }),
  ),
})

export const pedidoExplicacoes = (prova: Prova, questoes: readonly Questao[], respostas: readonly string[]) =>
  `Você ajuda alguém que estuda para a residência médica no Brasil a entender os próprios erros.
Fale diretamente com a pessoa ("você marcou B porque..."), em português do Brasil, de forma curta e sem presumir gênero.
Prova: ${prova.titulo}, ano ${prova.ano}. O GABARITO OFICIAL é a referência: explique a partir dele.
Se você discordar do gabarito, marque discorda_do_gabarito = true e diga o motivo em porque_correta, sem trocar a resposta.
Em "diretriz", só o nome da diretriz ou do órgão a conferir. NÃO invente link, artigo, número nem citação.
Crie de 1 a 3 cards por questão, com um único fato por card. Em card "lacuna", ponha a parte escondida entre {{ }} na frente, e um comentário curto no verso.

${questoes
  .map((q) => {
    const marcada = respostas[q.numero - 1]
    const nome = acharArea(prova.classificacao[q.numero - 1]?.area)?.nome
    return `${emTexto(q)}\nGabarito oficial: ${prova.gabarito[q.numero - 1]}. A pessoa marcou: ${marcada || 'nada'}.${nome ? ` Área: ${nome}.` : ''}`
  })
  .join('\n\n')}`

export interface ExplicacaoLida {
  numero: number
  explicacao: Explicacao
  cards: { tipo: 'pergunta' | 'lacuna'; frente: string; verso: string }[]
}

export function lerExplicacoes(r: unknown, pedidas: readonly number[]): ExplicacaoLida[] {
  return itens(r).flatMap((i) => {
    const numero = num(i.questao)
    if (!pedidas.includes(numero) || !str(i.porque_correta)) return []
    const cards = (Array.isArray(i.cards) ? (i.cards as Solto[]) : []).slice(0, 3).flatMap((c) => {
      const frente = str(c?.frente)
      const verso = str(c?.verso)
      const lacuna = /\{\{.+?\}\}/.test(frente)
      if (!frente || (!lacuna && !verso)) return []
      return [{ tipo: lacuna ? ('lacuna' as const) : ('pergunta' as const), frente, verso }]
    })
    return [
      {
        numero,
        explicacao: {
          testava: str(i.testava),
          porqueCorreta: str(i.porque_correta),
          porqueErrada: str(i.porque_errada),
          pista: str(i.pista),
          regra: str(i.regra),
          // Defesa extra contra links inventados.
          diretriz: str(i.diretriz).replace(/https?:\/\/\S+/g, '').trim(),
          divergencia: i.discorda_do_gabarito === true,
          em: Date.now(),
        },
        cards,
      },
    ]
  })
}

// ---------- Captura de tela do MedCel ----------

export const ESQUEMA_CAPTURA = objeto({
  itens: lista(
    objeto({ tema: { type: 'string', description: 'Um id de tema da lista, ou vazio' }, area: texto, quantidade: inteiro, acertos: inteiro, minutos: inteiro }),
  ),
})
export const PEDIDO_CAPTURA = `A imagem é a tela de resultado de uma plataforma de questões médicas. Extraia, por tema ou área, a quantidade de questões, os acertos e os minutos (0 se não aparecer).
Em area use um destes ids: ${AREAS.map((a) => `${a.id} (${a.nome})`).join(', ')}.
Em tema use um destes ids, ou vazio se não der para saber: ${AREAS.flatMap((a) => a.temas.map((t) => t.id)).join(', ')}.
Só copie números que aparecem na tela; não estime.`

export function lerCaptura(r: unknown) {
  return itens(r).flatMap((i) => {
    const tema = acharTema(str(i.tema))
    const area = tema?.area ?? acharArea(str(i.area))?.id
    const quantidade = num(i.quantidade)
    const acertos = num(i.acertos)
    if (!area || !(quantidade > 0) || !(acertos >= 0) || acertos > quantidade) return []
    return [{ area, tema: tema?.id ?? null, quantidade, acertos, minutos: Math.max(0, num(i.minutos) || 0) }]
  })
}
