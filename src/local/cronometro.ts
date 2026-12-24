import { useEffect, useState, useSyncExternalStore } from 'react'
import type { Categoria } from '../dominio/tipos'

/**
 * Guarda o horário de início, não conta segundos: sobrevive a tela bloqueada,
 * app fechado e reinício do aparelho.
 */
export interface EstadoCronometro {
  /** null = pausado. */
  inicio: number | null
  acumuladoMs: number
  categoria: Categoria
  area?: string
  tema?: string
}

const CHAVE = 'riala.cronometro'
const ouvintes = new Set<() => void>()
let cache: { bruto: string | null; valor: EstadoCronometro | null } = { bruto: null, valor: null }

function ler(): EstadoCronometro | null {
  const bruto = localStorage.getItem(CHAVE)
  if (bruto !== cache.bruto) {
    let valor: EstadoCronometro | null
    try {
      valor = bruto ? (JSON.parse(bruto) as EstadoCronometro) : null
    } catch {
      valor = null
    }
    cache = { bruto, valor }
  }
  return cache.valor
}

function guardar(e: EstadoCronometro | null) {
  if (e) localStorage.setItem(CHAVE, JSON.stringify(e))
  else localStorage.removeItem(CHAVE)
  for (const o of ouvintes) o()
}

export const decorrido = (e: Pick<EstadoCronometro, 'inicio' | 'acumuladoMs'>, agora: number) =>
  e.acumuladoMs + (e.inicio === null ? 0 : Math.max(0, agora - e.inicio))

export const cronometro = {
  iniciar: (dados: Pick<EstadoCronometro, 'categoria' | 'area' | 'tema'>) =>
    guardar({ ...dados, inicio: Date.now(), acumuladoMs: 0 }),
  pausar() {
    const e = ler()
    if (e) guardar({ ...e, acumuladoMs: decorrido(e, Date.now()), inicio: null })
  },
  continuar() {
    const e = ler()
    if (e && e.inicio === null) guardar({ ...e, inicio: Date.now() })
  },
  /** Encerra e devolve os minutos (arredondados). */
  encerrar(): (EstadoCronometro & { minutos: number }) | null {
    const e = ler()
    guardar(null)
    return e && { ...e, minutos: Math.round(decorrido(e, Date.now()) / 60_000) }
  },
}

export function useCronometro(): EstadoCronometro | null {
  return useSyncExternalStore((o) => {
    ouvintes.add(o)
    return () => ouvintes.delete(o)
  }, ler)
}

/** Relógio que redesenha a tela a cada segundo enquanto `ativo`. */
export function useAgora(ativo: boolean, intervaloMs = 1000): number {
  const [agora, setAgora] = useState(() => Date.now())
  useEffect(() => {
    if (!ativo) return
    const id = setInterval(() => setAgora(Date.now()), intervaloMs)
    return () => clearInterval(id)
  }, [ativo, intervaloMs])
  return agora
}

export function relogio(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000))
  const dois = (n: number) => String(n).padStart(2, '0')
  const h = Math.floor(s / 3600)
  return `${h ? `${h}:` : ''}${dois(Math.floor(s / 60) % 60)}:${dois(s % 60)}`
}
