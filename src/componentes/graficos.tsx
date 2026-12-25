import { useCallback, useState, type ReactNode } from 'react'

export interface Serie {
  id: string
  nome: string
  /** Cor categórica 1 a 5 (variáveis --serie-n). A cor segue a série, nunca a posição. */
  cor: 1 | 2 | 3 | 4 | 5
}

const A = 240
/** A largura do desenho acompanha a da tela: assim as letras mantêm o tamanho no iPhone. */
function useLargura() {
  const [L, setL] = useState(640)
  const medir = useCallback((el: HTMLElement | null) => {
    if (!el) return
    const o = new ResizeObserver(() => setL(Math.max(260, Math.round(el.clientWidth))))
    o.observe(el)
    return () => o.disconnect()
  }, [])
  return { L, medir }
}
const M = { esq: 44, dir: 12, topo: 14, base: 30 }

function Moldura({
  titulo,
  legenda,
  dica,
  cabecalho,
  linhas,
  L,
  medir,
  children,
}: {
  L: number
  medir: (el: HTMLElement | null) => (() => void) | undefined
  titulo: string
  legenda?: readonly Serie[]
  dica: string
  cabecalho: readonly string[]
  linhas: readonly (readonly string[])[]
  children: ReactNode
}) {
  return (
    <figure ref={medir} className="space-y-2">
      <figcaption className="text-base font-medium">{titulo}</figcaption>
      {legenda && legenda.length > 1 && (
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm texto-fraco">
          {legenda.map((s) => (
            <li key={s.id} className="flex items-center gap-1.5">
              <span aria-hidden="true" className="size-3 rounded-sm" style={{ background: `var(--serie-${s.cor})` }} />
              {s.nome}
            </li>
          ))}
        </ul>
      )}
      <svg viewBox={`0 0 ${L} ${A}`} className="h-auto w-full" role="img" aria-label={`${titulo}. Os valores estão na tabela abaixo.`}>
        {children}
      </svg>
      <p aria-live="polite" className="min-h-6 text-sm texto-fraco">
        {dica}
      </p>
      <details className="text-sm">
        <summary className="flex min-h-11 cursor-pointer items-center text-marca dark:text-teal-300">Ver em tabela</summary>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr>
                {cabecalho.map((c) => (
                  <th key={c} className="py-1 pr-3 font-medium">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {linhas.map((l, i) => (
                <tr key={i} className="border-t border-stone-200 dark:border-stone-800">
                  {l.map((c, j) => (
                    <td key={j} className="py-1 pr-3">
                      {c}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  )
}

function Eixo({ L, marcas, y, formatar }: { L: number; marcas: number[]; y: (v: number) => number; formatar: (v: number) => string }) {
  return (
    <g>
      {marcas.map((m) => (
        <g key={m}>
          <line x1={M.esq} x2={L - M.dir} y1={y(m)} y2={y(m)} className="stroke-stone-200 dark:stroke-stone-800" strokeWidth={1} />
          <text x={M.esq - 6} y={y(m) + 4} textAnchor="end" className="fill-stone-500 text-[13px] dark:fill-stone-400">
            {formatar(m)}
          </text>
        </g>
      ))}
    </g>
  )
}

interface Referencia {
  nome: string
  valor: number
}

function LinhasReferencia({ L, refs, y, formatar }: { L: number; refs: readonly Referencia[]; y: (v: number) => number; formatar: (v: number) => string }) {
  return refs.map((r) => (
    <g key={r.nome}>
      <line x1={M.esq} x2={L - M.dir} y1={y(r.valor)} y2={y(r.valor)} strokeDasharray="6 4" strokeWidth={1.5} className="stroke-stone-500 dark:stroke-stone-400" />
      <text x={L - M.dir} y={y(r.valor) - 5} textAnchor="end" className="fill-stone-600 text-[13px] dark:fill-stone-300">
        {r.nome} {formatar(r.valor)}
      </text>
    </g>
  ))
}

const passoBonito = (max: number) => [1, 2, 5, 10, 20, 25, 50, 100, 200, 500].find((p) => max / p <= 5) ?? Math.ceil(max / 5)

export function BarrasEmpilhadas({
  titulo,
  series,
  grupos,
  referencias = [],
  formatar,
}: {
  titulo: string
  series: readonly Serie[]
  grupos: readonly { rotulo: string; valores: Record<string, number>; nota?: string }[]
  referencias?: readonly Referencia[]
  formatar: (n: number) => string
}) {
  const { L, medir } = useLargura()
  const [ativo, setAtivo] = useState<number | null>(null)
  const totais = grupos.map((g) => series.reduce((s, x) => s + (g.valores[x.id] ?? 0), 0))
  const max = Math.max(1, ...totais, ...referencias.map((r) => r.valor)) * 1.08
  const passo = passoBonito(max)
  const marcas = Array.from({ length: Math.floor(max / passo) + 1 }, (_, i) => i * passo)
  const y = (v: number) => A - M.base - (v / max) * (A - M.topo - M.base)
  const faixa = (L - M.esq - M.dir) / Math.max(1, grupos.length)
  const larg = Math.min(24, faixa * 0.6)
  const g = ativo === null ? undefined : grupos[ativo]
  const dica = g
    ? `${g.rotulo}: ${series.filter((s) => g.valores[s.id]).map((s) => `${s.nome} ${formatar(g.valores[s.id] ?? 0)}`).join(', ') || 'nada registrado'}${g.nota ? ` (${g.nota})` : ''}`
    : 'Toque numa barra para ver os valores.'
  const cadaRotulo = Math.ceil(grupos.length / Math.floor((L - M.esq) / 56))
  return (
    <Moldura
      L={L}
      medir={medir}
      titulo={titulo}
      legenda={series}
      dica={dica}
      cabecalho={['Período', ...series.map((s) => s.nome), 'Total']}
      linhas={grupos.map((gr, i) => [gr.rotulo, ...series.map((s) => formatar(gr.valores[s.id] ?? 0)), formatar(totais[i] ?? 0)])}
    >
      <Eixo L={L} marcas={marcas} y={y} formatar={formatar} />
      {grupos.map((gr, i) => {
        const x = M.esq + faixa * i + (faixa - larg) / 2
        const visiveis = series.filter((s) => (gr.valores[s.id] ?? 0) > 0)
        const blocos = visiveis.map((s, k) => {
          const abaixo = visiveis.slice(0, k).reduce((t, a) => t + (gr.valores[a.id] ?? 0), 0)
          const v = gr.valores[s.id] ?? 0
          const topo = y(abaixo + v)
          const altura = Math.max(1, y(abaixo) - topo - (k > 0 ? 2 : 0))
          const r = k === visiveis.length - 1 ? Math.min(4, altura) : 0
          return (
            <path
              key={s.id}
              d={`M${x},${topo + altura} V${topo + r} Q${x},${topo} ${x + r},${topo} H${x + larg - r} Q${x + larg},${topo} ${x + larg},${topo + r} V${topo + altura} Z`}
              style={{ fill: `var(--serie-${s.cor})` }}
              opacity={ativo === null || ativo === i ? 1 : 0.45}
            />
          )
        })
        return (
          <g key={gr.rotulo}>
            {blocos}
            {i % cadaRotulo === 0 && (
              <text x={x + larg / 2} y={A - 10} textAnchor="middle" className="fill-stone-500 text-[13px] dark:fill-stone-400">
                {gr.rotulo}
              </text>
            )}
            <rect x={M.esq + faixa * i} y={0} width={faixa} height={A} fill="transparent" onPointerEnter={() => setAtivo(i)} onClick={() => setAtivo(i)} />
          </g>
        )
      })}
      <LinhasReferencia L={L} refs={referencias} y={y} formatar={formatar} />
    </Moldura>
  )
}

export function LinhaNotas({
  titulo,
  pontos,
  referencias = [],
}: {
  titulo: string
  pontos: readonly { rotulo: string; valor: number; nome: string; nota: string }[]
  referencias?: readonly Referencia[]
}) {
  const { L, medir } = useLargura()
  const [ativo, setAtivo] = useState<number | null>(null)
  const pct = (n: number) => `${n.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`
  const y = (v: number) => A - M.base - (v / 100) * (A - M.topo - M.base)
  const faixa = (L - M.esq - M.dir) / Math.max(1, pontos.length)
  const x = (i: number) => M.esq + faixa * (i + 0.5)
  const p = ativo === null ? undefined : pontos[ativo]
  const cadaRotulo = Math.ceil(pontos.length / Math.floor((L - M.esq) / 56))
  const ultimo = pontos.at(-1)
  return (
    <Moldura
      L={L}
      medir={medir}
      titulo={titulo}
      dica={p ? `${p.nome}, ${p.rotulo}: ${pct(p.valor)} (${p.nota})` : 'Toque num ponto para ver a prova.'}
      cabecalho={['Data', 'Prova', 'Nota', 'Amostra']}
      linhas={pontos.map((q) => [q.rotulo, q.nome, pct(q.valor), q.nota])}
    >
      <Eixo L={L} marcas={[0, 25, 50, 75, 100]} y={y} formatar={(v) => `${v}%`} />
      <LinhasReferencia L={L} refs={referencias} y={y} formatar={pct} />
      <polyline
        points={pontos.map((q, i) => `${x(i)},${y(q.valor)}`).join(' ')}
        fill="none"
        strokeWidth={2}
        strokeLinejoin="round"
        strokeLinecap="round"
        style={{ stroke: 'var(--serie-1)' }}
      />
      {pontos.map((q, i) => (
        <g key={i}>
          <circle cx={x(i)} cy={y(q.valor)} r={ativo === i ? 7 : 5} strokeWidth={2} className="stroke-white dark:stroke-stone-900" style={{ fill: 'var(--serie-1)' }} />
          {i % cadaRotulo === 0 && (
            <text x={x(i)} y={A - 10} textAnchor="middle" className="fill-stone-500 text-[13px] dark:fill-stone-400">
              {q.rotulo}
            </text>
          )}
          <rect x={M.esq + faixa * i} y={0} width={faixa} height={A} fill="transparent" onPointerEnter={() => setAtivo(i)} onClick={() => setAtivo(i)} />
        </g>
      ))}
      {ultimo && (
        <text x={x(pontos.length - 1)} y={y(ultimo.valor) - 13} textAnchor="middle" strokeWidth={4} paintOrder="stroke" className="fill-stone-900 stroke-white text-[14px] font-semibold dark:fill-stone-100 dark:stroke-stone-900">
          {pct(ultimo.valor)}
        </text>
      )}
    </Moldura>
  )
}
