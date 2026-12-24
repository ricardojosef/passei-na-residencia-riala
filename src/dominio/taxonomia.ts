import dados from '../data/taxonomia.json'

export interface Tema {
  id: string
  nome: string
  chaves: string[]
  mudaDiretriz?: boolean
}

export interface Area {
  id: string
  nome: string
  temas: Tema[]
}

export const AREAS: readonly Area[] = dados.areas
export const VERSAO_TAXONOMIA = dados.versao

const temas = new Map(AREAS.flatMap((a) => a.temas.map((t) => [t.id, { ...t, area: a.id }] as const)))
const areas = new Map(AREAS.map((a) => [a.id, a]))

export const acharTema = (id: string | undefined | null) => (id ? temas.get(id) : undefined)
export const acharArea = (id: string | undefined | null) => (id ? areas.get(id) : undefined)
export const nomeTema = (id: string | undefined | null) => acharTema(id)?.nome ?? 'Sem tema'
export const nomeArea = (id: string | undefined | null) => acharArea(id)?.nome ?? 'Sem área'

export const TIPOS_QUESTAO = {
  diagnostico: 'Diagnóstico',
  conduta: 'Conduta',
  exame: 'Exame',
  conceito: 'Conceito',
  epidemiologia: 'Epidemiologia/SUS',
} as const
export type TipoQuestao = keyof typeof TIPOS_QUESTAO

export interface Classificacao {
  area: string
  tema: string | null
  subtema?: string
  tipo: TipoQuestao
  /** Quem classificou: palavras-chave (código), IA ou a própria pessoa. A manual sempre prevalece. */
  origem: 'palavras' | 'ia' | 'manual'
}

export const semAcento = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

const escapar = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
/** Chaves curtas (siglas) precisam ser palavra inteira; as demais valem como começo de palavra. */
const padroes = AREAS.flatMap((a) =>
  a.temas.map((t) => ({
    area: a.id,
    tema: t.id,
    chaves: t.chaves.map((c) => ({
      regex: new RegExp(`(?<![a-z0-9])${escapar(c)}${c.length <= 5 ? '(?![a-z0-9])' : ''}`, 'g'),
      peso: c.includes(' ') || c.length >= 10 ? 3 : 2,
    })),
  })),
)

const CRIANCA =
  /(?<![a-z])(recem-nascid|lactente|pre-escolar|escolar|crianca|menin[oa]|neonat|pediatr|puericultura)|(?<![0-9])([0-9]|1[0-4]) anos|[0-9]+ (meses de (idade|vida)|dias de vida)/
const GESTACAO = /(?<![a-z])(gestante|gestacao|gravid|puerper|primigesta|multigesta|secundigesta|trabalho de parto|g[1-9] ?p[0-9])/

function descobrirTipo(area: string, texto: string): TipoQuestao {
  if (area === 'sc') return 'epidemiologia'
  const fim = texto.slice(-260)
  if (/(conduta|tratamento|terapeutic|manejo|prescri|abordagem|proximo passo|deve ser (feit|realizad|iniciad)|indicad[oa])/.test(fim)) return 'conduta'
  if (/(exame|teste|investigacao|propedeutica|solicita)/.test(fim)) return 'exame'
  if (/(diagnostic|hipotese|quadro (clinico )?(e|sugere)|agente etiologic|causa)/.test(fim)) return 'diagnostico'
  return 'conceito'
}

/**
 * Classificação sem IA, por palavras-chave. É um ponto de partida para conferir,
 * não uma verdade: a interface sempre mostra a origem.
 */
export function classificarPorPalavras(
  enunciado: string,
  alternativas: readonly string[] = [],
  areaDaSecao?: string,
): Classificacao | null {
  const texto = semAcento(enunciado).replace(/\s+/g, ' ')
  const opcoes = semAcento(alternativas.join(' ')).replace(/\s+/g, ' ')
  const fim = texto.slice(-200)
  const crianca = CRIANCA.test(texto)
  const gestacao = GESTACAO.test(texto)

  let melhor: { area: string; tema: string; pontos: number } | null = null
  for (const p of padroes) {
    let pontos = 0
    for (const { regex, peso } of p.chaves) {
      const noTexto = texto.match(regex)?.length ?? 0
      const noFim = fim.match(regex)?.length ?? 0
      const nasOpcoes = opcoes.match(regex)?.length ?? 0
      if (noTexto) pontos += peso * (1 + Math.min(noTexto - 1, 2) * 0.4)
      if (noFim) pontos += peso * 0.5
      if (nasOpcoes) pontos += peso * 0.4 * Math.min(nasOpcoes, 3)
    }
    if (pontos === 0) continue
    if (areaDaSecao) pontos *= p.area === areaDaSecao ? 3 : 0.3
    else {
      if (crianca && !gestacao) pontos *= p.area === 'ped' ? 2 : 0.8
      if (gestacao) pontos *= p.area === 'go' ? 2 : 0.8
      if (!crianca && p.area === 'ped') pontos *= 0.4
    }
    if (!melhor || pontos > melhor.pontos) melhor = { area: p.area, tema: p.tema, pontos }
  }
  if (!melhor || melhor.pontos < 2) {
    return areaDaSecao ? { area: areaDaSecao, tema: null, tipo: descobrirTipo(areaDaSecao, texto), origem: 'palavras' } : null
  }
  return { area: melhor.area, tema: melhor.tema, tipo: descobrirTipo(melhor.area, texto), origem: 'palavras' }
}
