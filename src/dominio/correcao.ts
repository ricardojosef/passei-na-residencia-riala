import type { RespostaGabarito } from './gabarito'
import type { Motivo, Prova, RegraAnuladas, Tentativa } from './tipos'

export type Resultado = 'certa' | 'errada' | 'branco' | 'anulada' | 'sem-gabarito'

export function resultadoDaQuestao(gabarito: RespostaGabarito | undefined, resposta: string | undefined): Resultado {
  if (!gabarito) return 'sem-gabarito'
  if (gabarito === 'X') return 'anulada'
  if (!resposta) return 'branco'
  return resposta === gabarito ? 'certa' : 'errada'
}

export interface Placar {
  acertos: number
  /** Questões que contam na nota. */
  total: number
  /** null quando nada conta (sem gabarito, por exemplo). */
  percentual: number | null
}

export interface Correcao extends Placar {
  resultados: Resultado[]
  anuladas: number
  brancos: number
  porArea: Record<string, Placar>
  porTema: Record<string, Placar>
}

const percentual = (acertos: number, total: number) => (total > 0 ? (acertos / total) * 100 : null)

/** Nota sempre calculada aqui, em código. A IA nunca participa. */
export function corrigir(
  prova: Pick<Prova, 'gabarito' | 'regraAnuladas' | 'total' | 'classificacao'>,
  respostas: readonly string[],
): Correcao {
  const resultados = Array.from({ length: prova.total }, (_, i) =>
    resultadoDaQuestao(prova.gabarito[i], respostas[i]),
  )
  const areas: Record<string, { acertos: number; total: number }> = {}
  const temas: Record<string, { acertos: number; total: number }> = {}
  let acertos = 0
  let total = 0
  resultados.forEach((r, i) => {
    const { conta, ponto } = valor(r, prova.regraAnuladas)
    if (!conta) return
    total += 1
    acertos += ponto
    const c = prova.classificacao[i]
    for (const [mapa, chave] of [
      [areas, c?.area],
      [temas, c?.tema],
    ] as const) {
      if (!chave) continue
      const p = (mapa[chave] ??= { acertos: 0, total: 0 })
      p.total += 1
      p.acertos += ponto
    }
  })
  const fechar = (m: typeof areas) =>
    Object.fromEntries(Object.entries(m).map(([k, p]) => [k, { ...p, percentual: percentual(p.acertos, p.total) }]))
  return {
    acertos,
    total,
    percentual: percentual(acertos, total),
    resultados,
    anuladas: resultados.filter((r) => r === 'anulada').length,
    brancos: resultados.filter((r) => r === 'branco').length,
    porArea: fechar(areas),
    porTema: fechar(temas),
  }
}

function valor(r: Resultado, regra: RegraAnuladas): { conta: boolean; ponto: 0 | 1 } {
  if (r === 'sem-gabarito') return { conta: false, ponto: 0 }
  if (r === 'anulada') return regra === 'ponto' ? { conta: true, ponto: 1 } : { conta: false, ponto: 0 }
  return { conta: true, ponto: r === 'certa' ? 1 : 0 }
}

const NAO_CONTEUDO: readonly Motivo[] = ['desatencao', 'interpretei', 'tempo']

export interface Relatorio {
  correcao: Correcao
  /** Áreas que mais tiraram pontos, da maior perda para a menor. */
  perdas: { area: string; perdidos: number; total: number }[]
  /** Erros por desatenção, interpretação ou tempo, e não por falta de conteúdo. */
  naoConteudo: number
  semMotivo: number
  anterior: number | null
}

export function montarRelatorio(prova: Prova, tentativa: Tentativa, notaAnterior: number | null): Relatorio {
  const correcao = corrigir(prova, tentativa.respostas)
  const erradas = correcao.resultados.flatMap((r, i) => (r === 'errada' || r === 'branco' ? [i + 1] : []))
  return {
    correcao,
    perdas: Object.entries(correcao.porArea)
      .map(([area, p]) => ({ area, perdidos: p.total - p.acertos, total: p.total }))
      .filter((p) => p.perdidos > 0)
      .sort((a, b) => b.perdidos - a.perdidos || a.total - b.total)
      .slice(0, 3),
    naoConteudo: erradas.filter((n) => NAO_CONTEUDO.includes(tentativa.motivos[n] as Motivo)).length,
    semMotivo: erradas.filter((n) => !tentativa.motivos[n]).length,
    anterior: notaAnterior,
  }
}

export const formatarNota = (n: number | null) =>
  n === null ? '—' : `${n.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`
