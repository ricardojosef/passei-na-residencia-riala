import type { ReactNode } from 'react'
import { IndicadorSincronizacao } from './IndicadorSincronizacao'

/** Moldura comum das telas: título e conteúdo com largura de leitura confortável. */
export function Tela({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-8 sm:px-6">
      <header className="flex min-h-14 items-center justify-between gap-3 pt-4 pb-2">
        <h1 className="text-2xl font-semibold tracking-tight">{titulo}</h1>
        <span className="lg:hidden">
          <IndicadorSincronizacao />
        </span>
      </header>
      <div className="space-y-4">{children}</div>
    </div>
  )
}

/** `tutorial`: nome pelo qual o tutorial encontra e destaca o cartão. */
export function Cartao({ titulo, tutorial, children }: { titulo?: string; tutorial?: string; children: ReactNode }) {
  return (
    <section
      data-tutorial={tutorial}
      className="scroll-mt-20 rounded-2xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900"
    >
      {titulo && <h2 className="mb-2 text-lg font-semibold">{titulo}</h2>}
      {children}
    </section>
  )
}

/** Marca, sem drama, o que chega numa fase futura. */
export function EmBreve({ fase, children }: { fase: number; children: ReactNode }) {
  return (
    <p className="text-base text-stone-600 dark:text-stone-400">
      {children} <span className="whitespace-nowrap text-stone-500">(Fase {fase})</span>
    </p>
  )
}
