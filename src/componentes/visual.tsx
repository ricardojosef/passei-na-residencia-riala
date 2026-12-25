import type { ComponentType, CSSProperties, ReactNode, SVGProps } from 'react'
import type { Resultado } from '../dominio/correcao'
import type { DiaDaSemana } from '../dominio/jornada'
import { formatarMinutos } from '../dominio/semana'
import type { Categoria } from '../dominio/tipos'
import {
  IconeBebe,
  IconeBisturi,
  IconeCasa,
  IconeCorrecao,
  IconeEstetoscopio,
  IconeGestacao,
  IconeLua,
  IconeMente,
  IconePessoas,
  IconeQuestoes,
  IconeRelogio,
  IconeRevisar,
  IconeTeoria,
} from './icones'

/*
 * A bolinha do cartão-resposta é o motivo visual do app: cheia é feito ou certo, vazada é o que falta
 * ou errou. A forma sempre muda junto com a cor. Todo movimento para com "reduzir movimento".
 */

type Icone = ComponentType<SVGProps<SVGSVGElement>>

/** Tique que se desenha ao aparecer. Decorativo: quem usa escreve o texto ao lado. */
export function Tique({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={`inline-block size-4 shrink-0 align-[-0.15em] ${className}`}>
      <path d="M3 8.5l3.3 3.3L13 4.8" pathLength={1} className="risco" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** Bolinha que se preenche e ganha o tique. */
export function CheckAnimado({ tamanho = 24 }: { tamanho?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={tamanho} height={tamanho} aria-hidden="true" className="shrink-0">
      <circle cx="12" cy="12" r="11" className="tinta fill-(--acento)" />
      <path d="M7 12.5l3.5 3.5L17 8.8" pathLength={1} className="risco risco-depois" fill="none" stroke="var(--sobre-acento)" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** Confirmação de algo que acabou de ser feito. */
export function Feito({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="surge flex items-center gap-2 text-base font-medium">
      <CheckAnimado />
      <span>{children}</span>
    </p>
  )
}

/** Anel de progresso. `marca` põe um risco na posição da meta. */
export function Anel({
  valor,
  rotulo,
  tamanho = 96,
  espessura = 10,
  marca,
  children,
}: {
  /** 0 a 100. */
  valor: number
  rotulo: string
  tamanho?: number
  espessura?: number
  marca?: number
  children?: ReactNode
}) {
  const v = Math.max(0, Math.min(100, valor))
  const r = 50 - espessura / 2
  const angulo = ((marca ?? 0) / 100) * 360
  return (
    <div
      role="progressbar"
      aria-label={rotulo}
      aria-valuenow={Math.round(v)}
      aria-valuemin={0}
      aria-valuemax={100}
      className="relative grid shrink-0 place-items-center"
      style={{ width: tamanho, height: tamanho }}
    >
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full -rotate-90" aria-hidden="true">
        <circle cx="50" cy="50" r={r} fill="none" strokeWidth={espessura} className="stroke-(--trilho)" />
        {v > 0 && (
          <circle
            cx="50"
            cy="50"
            r={r}
            fill="none"
            strokeWidth={espessura}
            strokeLinecap="round"
            pathLength={100}
            strokeDasharray="100 100"
            strokeDashoffset={100 - v}
            className="anel stroke-(--acento)"
          />
        )}
        {marca !== undefined && (
          <line x1={100 - espessura - 3} x2="100" y1="50" y2="50" strokeWidth={3} transform={`rotate(${angulo} 50 50)`} className="stroke-(--meta)" />
        )}
      </svg>
      <div className="relative text-center">{children}</div>
    </div>
  )
}

/** Barra com rótulo, valor e amostra. `marca` mostra a meta. */
export function BarraRotulada({
  icone: Icone,
  rotulo,
  detalhe,
  valor,
  marca,
}: {
  icone?: Icone | undefined
  rotulo: string
  detalhe: string
  valor: number
  marca?: number | undefined
}) {
  const v = Math.max(0, Math.min(100, valor))
  return (
    <div className="flex items-center gap-3">
      {Icone && <Ladrilho icone={Icone} />}
      <div className="min-w-0 flex-1">
        <p className="flex items-baseline justify-between gap-3 text-base">
          <span className="min-w-0">{rotulo}</span>
          <span className="shrink-0 text-sm tabular-nums texto-fraco">{detalhe}</span>
        </p>
        <div className="relative mt-1 h-2.5 rounded-full bg-(--trilho)" aria-hidden="true">
          <div className="barra h-full rounded-full bg-(--acento)" style={{ width: `${v}%` }} />
          {marca !== undefined && <span className="absolute -inset-y-1 w-0.5 rounded bg-(--meta)" style={{ left: `${marca}%` }} />}
        </div>
      </div>
    </div>
  )
}

const CATEGORIA: Record<Categoria, { icone: Icone; cor: 1 | 2 | 3 | 4 | 5 }> = {
  questoes: { icone: IconeQuestoes, cor: 1 },
  revisao: { icone: IconeRevisar, cor: 2 },
  teoria: { icone: IconeTeoria, cor: 3 },
  simulado: { icone: IconeRelogio, cor: 4 },
  correcao: { icone: IconeCorrecao, cor: 5 },
}

const AREA: Record<string, Icone> = {
  cm: IconeEstetoscopio,
  cg: IconeBisturi,
  ped: IconeBebe,
  go: IconeGestacao,
  mfc: IconeCasa,
  sm: IconeMente,
  sc: IconePessoas,
}
export const iconeDaArea = (area: string | null | undefined): Icone => AREA[area ?? ''] ?? IconeQuestoes

/** Ícone num quadradinho de cor suave. `cor` segue as séries dos gráficos. */
export function Ladrilho({ icone: Icone, cor }: { icone: Icone; cor?: 1 | 2 | 3 | 4 | 5 }) {
  return (
    <span aria-hidden="true" className="ladrilho" style={cor ? ({ '--tom': `var(--serie-${cor})` } as CSSProperties) : undefined}>
      <Icone width={22} height={22} />
    </span>
  )
}
export const LadrilhoCategoria = ({ categoria }: { categoria: Categoria }) => <Ladrilho {...CATEGORIA[categoria]} />

/** A semana em sete bolinhas, que enchem conforme o tempo registrado. */
export function Semana({ dias }: { dias: readonly DiaDaSemana[] }) {
  return (
    <ol className="grid grid-cols-7 gap-1" aria-label="Dias da semana">
      {dias.map((d) => (
        <li key={d.data} className="flex flex-col items-center gap-1 text-sm">
          <span
            aria-hidden="true"
            className={`relative grid aspect-square w-full max-w-10 place-items-center overflow-hidden rounded-full border-2 ${
              d.quando === 'hoje' ? 'border-(--acento)' : 'border-(--trilho)'
            }`}
          >
            <span className="enche absolute inset-x-0 bottom-0 bg-(--acento)" style={{ height: `${d.cheio * 100}%` }} />
            {d.cheio >= 1 ? (
              <Tique className="relative text-(--sobre-acento)" />
            ) : d.plantao ? (
              <IconeLua className="relative" width={18} height={18} />
            ) : null}
          </span>
          <span className={d.quando === 'hoje' ? 'font-semibold' : 'texto-fraco'} aria-current={d.quando === 'hoje' ? 'date' : undefined}>
            <span aria-hidden="true">{d.nome}</span>
            <span className="sr-only">
              {d.nome}: {d.plantao ? 'plantão, ' : ''}
              {formatarMinutos(d.minutos)}
            </span>
          </span>
        </li>
      ))}
    </ol>
  )
}

/** Mapa da prova: uma bolinha por questão. Certa é cheia, errada é vazada, em branco é um ponto. */
export function MapaDaProva({ resultados, legenda = false }: { resultados: readonly Resultado[]; legenda?: boolean }) {
  const conta = (r: Resultado) => resultados.filter((x) => x === r).length
  const outras = conta('anulada') + conta('sem-gabarito')
  const resumo = [
    `${conta('certa')} certas`,
    `${conta('errada')} erradas`,
    ...(conta('branco') ? [`${conta('branco')} em branco`] : []),
    ...(outras ? [`${outras} fora da conta`] : []),
  ]
  return (
    <div>
      <div role="img" aria-label={`Mapa da prova: ${resumo.join(', ')}`} className="mapa">
        {resultados.map((r, i) => (
          <span key={i} data-r={r} style={{ '--i': i } as CSSProperties} />
        ))}
      </div>
      {legenda && (
        <ul aria-hidden="true" className="mapa-legenda mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm texto-fraco">
          {(['certa', 'errada', 'branco'] as const).map((r) => (
            <li key={r} className="flex items-center gap-1.5">
              <span className="mapa inline-block!">
                <span data-r={r} className="block" />
              </span>
              {{ certa: 'certa', errada: 'errada', branco: 'em branco' }[r]}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/** Tela sem conteúdo ainda: diz o que vai aparecer ali e como começar. */
export function Vazio({ icone: Icone, children, acao }: { icone: Icone; children: ReactNode; acao?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 px-2 py-6 text-center">
      <span aria-hidden="true" className="grid size-16 place-items-center rounded-full bg-(--trilho) text-(--acento)">
        <Icone width={30} height={30} />
      </span>
      <p className="max-w-sm text-base texto-fraco">{children}</p>
      {acao}
    </div>
  )
}
