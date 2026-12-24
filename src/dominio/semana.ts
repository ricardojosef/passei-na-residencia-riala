import type { Instituicao, Sessao, SimuladoPlanejado } from './tipos'
import { diasEntre, inicioDaSemana, somarDias } from './tempo'

/** Tira os lançamentos anulados (sessões são só de acréscimo). */
export function sessoesValidas(sessoes: readonly Sessao[]): Sessao[] {
  const anuladas = new Set(sessoes.flatMap((s) => (s.anula ? [s.anula] : [])))
  return sessoes.filter((s) => !s.anula && !anuladas.has(s.id))
}

export const minutosEntre = (sessoes: readonly Sessao[], de: string, ate: string) =>
  sessoes.filter((s) => s.data >= de && s.data <= ate).reduce((t, s) => t + s.minutos, 0)

export interface MetaDoDia {
  /** Minutos sugeridos para hoje (já descontando nada do que foi feito hoje). */
  hoje: number
  feitoHoje: number
  feitoSemana: number
  /** Minutos que não cabem nos dias livres, respeitando o limite diário. */
  naoCabe: number
  plantaoHoje: boolean
}

/** Meta por semana: o que faltou se redistribui nos dias livres até domingo, sem passar do limite por dia. */
export function metaDoDia(
  hoje: string,
  sessoes: readonly Sessao[],
  opcoes: { metaSemanalMin: number; limiteDiarioMin: number; plantoes: readonly string[] },
): MetaDoDia {
  const segunda = inicioDaSemana(hoje)
  const domingo = somarDias(segunda, 6)
  const feitoSemana = minutosEntre(sessoes, segunda, domingo)
  const feitoHoje = minutosEntre(sessoes, hoje, hoje)
  const falta = Math.max(0, opcoes.metaSemanalMin - (feitoSemana - feitoHoje))
  const livres = Array.from({ length: diasEntre(hoje, domingo) + 1 }, (_, i) => somarDias(hoje, i)).filter(
    (d) => !opcoes.plantoes.includes(d),
  )
  const plantaoHoje = opcoes.plantoes.includes(hoje)
  const porDia = livres.length ? Math.min(opcoes.limiteDiarioMin, Math.ceil(falta / livres.length)) : 0
  return {
    hoje: plantaoHoje ? 0 : porDia,
    feitoHoje,
    feitoSemana,
    naoCabe: Math.max(0, falta - livres.length * opcoes.limiteDiarioMin),
    plantaoHoje,
  }
}

/** As duas últimas semanas completas ficaram abaixo da meta? (Só vale se houve estudo registrado antes.) */
export function duasSemanasAbaixo(hoje: string, sessoes: readonly Sessao[], metaSemanalMin: number): boolean {
  const segunda = inicioDaSemana(hoje)
  if (!sessoes.some((s) => s.data < somarDias(segunda, -7))) return false
  return [1, 2].every((n) => {
    const ini = somarDias(segunda, -7 * n)
    return minutosEntre(sessoes, ini, somarDias(ini, 6)) < metaSemanalMin
  })
}

export type Ritmo = 'proposta' | 'quinzenal'

/**
 * Proposta de simulados aos domingos: janeiro a março, 1 por mês; abril a junho, a cada
 * 2 semanas; de julho em diante, semanal. O Einstein entra pelo menos 1 vez por mês.
 */
export function proporSimulados(de: string, ate: string, ritmo: Ritmo = 'proposta'): Omit<SimuladoPlanejado, 'id'>[] {
  const rodizio: Instituicao[] = ['sirio', 'sussp', 'enamed', 'unesp']
  const saida: Omit<SimuladoPlanejado, 'id'>[] = []
  const mesesComEinstein = new Set<string>()
  let ultimo: string | null = null
  let vez = 0
  for (let dia = somarDias(inicioDaSemana(de), 6); dia <= ate; dia = somarDias(dia, 7)) {
    if (dia < de) continue
    const mes = Number(dia.slice(5, 7))
    const passo = mes <= 3 ? 28 : mes <= 6 || ritmo === 'quinzenal' ? 14 : 7
    if (ultimo && diasEntre(ultimo, dia) < passo) continue
    const chave = dia.slice(0, 7)
    const instituicao = mesesComEinstein.has(chave) ? rodizio[vez++ % rodizio.length]! : 'einstein'
    mesesComEinstein.add(chave)
    saida.push({ data: dia, instituicao, feito: false })
    ultimo = dia
  }
  return saida
}

export function formatarMinutos(min: number): string {
  const total = Math.round(min)
  const h = Math.floor(total / 60)
  const m = total % 60
  if (h === 0) return `${m} min`
  return m === 0 ? `${h} h` : `${h} h ${String(m).padStart(2, '0')}`
}

export const dataCurta = (data: string) => `${data.slice(8, 10)}/${data.slice(5, 7)}`
export const dataBr = (data: string) => (data ? `${data.slice(8, 10)}/${data.slice(5, 7)}/${data.slice(0, 4)}` : '')
