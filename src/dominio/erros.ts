import { corrigir } from './correcao'
import type { Classificacao } from './taxonomia'
import type { Motivo, Prova, Tentativa } from './tipos'

export interface Erro {
  prova: Prova
  tentativa: Tentativa
  numero: number
  classificacao: Classificacao | null
  motivo: Motivo | undefined
  /** Acertou no chute: entra no caderno mesmo assim. */
  chute: boolean
  resolvida: boolean
}

export function listarErros(provas: readonly Prova[], tentativas: readonly Tentativa[]): Erro[] {
  const mapa = new Map(provas.map((p) => [p.id, p]))
  return tentativas.flatMap((t) => {
    const prova = mapa.get(t.provaId)
    if (!prova || t.status !== 'corrigida') return []
    return corrigir(prova, t.respostas).resultados.flatMap((r, i) => {
      const numero = i + 1
      const motivo = t.motivos[numero]
      const chute = r === 'certa' && motivo === 'chutei'
      if (r !== 'errada' && r !== 'branco' && !chute) return []
      return [
        { prova, tentativa: t, numero, classificacao: prova.classificacao[i] ?? null, motivo, chute, resolvida: t.resolvidas.includes(numero) },
      ]
    })
  })
}

export interface FiltroErros {
  prova: string
  area: string
  tema: string | null
  motivo: Motivo | 'sem' | ''
  status: 'pendentes' | 'resolvidos' | 'todos'
}

export const filtrarErros = (erros: readonly Erro[], f: FiltroErros): Erro[] =>
  erros.filter(
    (e) =>
      (!f.prova || e.prova.id === f.prova) &&
      (!f.area || e.classificacao?.area === f.area) &&
      (!f.tema || e.classificacao?.tema === f.tema) &&
      (!f.motivo || (f.motivo === 'sem' ? !e.motivo : e.motivo === f.motivo)) &&
      (f.status === 'todos' || e.resolvida === (f.status === 'resolvidos')),
  )
