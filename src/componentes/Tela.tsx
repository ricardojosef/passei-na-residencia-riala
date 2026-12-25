import type { ReactNode } from 'react'
import { IndicadorSincronizacao } from './IndicadorSincronizacao'

/** Moldura comum das telas: título e conteúdo com largura de leitura confortável. */
export function Tela({ titulo, larga = false, children }: { titulo: string; larga?: boolean; children: ReactNode }) {
  return (
    <div className={`surge mx-auto w-full px-4 pb-8 sm:px-6 ${larga ? 'max-w-6xl' : 'max-w-3xl'}`}>
      <header className="flex min-h-14 items-center justify-between gap-3 pt-4 pb-2">
        <h1 className="min-w-0 text-2xl font-semibold wrap-anywhere hyphens-auto sm:text-3xl">{titulo}</h1>
        <span className="shrink-0 lg:hidden">
          <IndicadorSincronizacao />
        </span>
      </header>
      <div className="space-y-4">{children}</div>
    </div>
  )
}

/** `tutorial`: nome pelo qual o tutorial encontra e destaca o cartão. */
export function Cartao({ titulo, tutorial, icone, children }: { titulo?: string; tutorial?: string; icone?: ReactNode; children: ReactNode }) {
  return (
    <section
      data-tutorial={tutorial}
      className="cartao scroll-mt-20"
    >
      {titulo && (
        <h2 className="mb-3 flex items-center gap-3 text-lg font-semibold">
          {icone}
          {titulo}
        </h2>
      )}
      {children}
    </section>
  )
}
