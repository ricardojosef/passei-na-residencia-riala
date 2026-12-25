import { useId, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { acharArea, AREAS } from '../dominio/taxonomia'
import { Tique } from './visual'

export function Voltar({ para, children }: { para: string; children: ReactNode }) {
  return (
    <Link to={para} className="botao-texto -ml-2 inline-flex">
      ‹ {children}
    </Link>
  )
}

export function Campo({ rotulo, ajuda, children }: { rotulo: string; ajuda?: string; children: ReactNode }) {
  return (
    <label className="block min-w-0 space-y-1">
      <span className="text-base">{rotulo}</span>
      {children}
      {ajuda && <span className="block text-sm texto-fraco">{ajuda}</span>}
    </label>
  )
}

export function Escolha<T extends string>({
  rotulo,
  opcoes,
  valor,
  aoMudar,
}: {
  rotulo: string
  opcoes: readonly { valor: T; rotulo: string }[]
  valor: T | null
  aoMudar: (v: T) => void
}) {
  return (
    <div role="radiogroup" aria-label={rotulo} className="flex flex-wrap gap-2">
      {opcoes.map((o) => (
        <button
          key={o.valor}
          type="button"
          role="radio"
          aria-checked={valor === o.valor}
          className={`botao-opcao px-3 ${valor === o.valor ? 'botao-opcao-ativo' : ''}`}
          onClick={() => aoMudar(o.valor)}
        >
          {valor === o.valor && <Tique className="mr-1.5" />}
          {o.rotulo}
        </button>
      ))}
    </div>
  )
}

/** Área e tema da taxonomia. Trocar a área limpa o tema. */
export function SeletorTema({
  area,
  tema,
  aoMudar,
  opcional = false,
}: {
  area: string
  tema: string | null
  aoMudar: (area: string, tema: string | null) => void
  opcional?: boolean
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Campo rotulo="Área">
        <select className="campo" value={area} onChange={(e) => aoMudar(e.target.value, null)}>
          {opcional && <option value="">Qualquer área</option>}
          {AREAS.map((a) => (
            <option key={a.id} value={a.id}>
              {a.nome}
            </option>
          ))}
        </select>
      </Campo>
      <Campo rotulo="Tema">
        <select className="campo" value={tema ?? ''} disabled={!area} onChange={(e) => aoMudar(area, e.target.value || null)}>
          <option value="">{opcional ? 'Qualquer tema' : 'Sem tema definido'}</option>
          {acharArea(area)?.temas.map((t) => (
            <option key={t.id} value={t.id}>
              {t.nome}
            </option>
          ))}
        </select>
      </Campo>
    </div>
  )
}

/** Botão que pede confirmação no lugar, sem janela. */
export function Confirmar({
  rotulo,
  pergunta,
  confirmar,
  aoConfirmar,
  classe = 'botao-secundario',
  perigo = true,
}: {
  rotulo: string
  pergunta: string
  confirmar: string
  aoConfirmar: () => void
  classe?: string
  perigo?: boolean
}) {
  const [aberto, setAberto] = useState(false)
  if (!aberto) {
    return (
      <button type="button" className={classe} onClick={() => setAberto(true)}>
        {rotulo}
      </button>
    )
  }
  return (
    <div role="group" aria-label={pergunta} className="surge w-full space-y-2 rounded-2xl border border-stone-300 p-3 dark:border-stone-700">
      <p className="text-base">{pergunta}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="botao-secundario" onClick={() => setAberto(false)}>
          Cancelar
        </button>
        <button
          type="button"
          className={perigo ? 'botao-perigo' : 'botao-primario'}
          onClick={() => {
            setAberto(false)
            aoConfirmar()
          }}
        >
          {confirmar}
        </button>
      </div>
    </div>
  )
}

export function Progresso({ valor, total, rotulo }: { valor: number; total: number; rotulo: string }) {
  const pct = total > 0 ? Math.min(100, (valor / total) * 100) : 0
  return (
    <div
      role="progressbar"
      aria-label={rotulo}
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
      className="h-2.5 overflow-hidden rounded-full bg-(--trilho)"
    >
      <div className="barra h-full rounded-full bg-(--acento)" style={{ width: `${pct}%` }} />
    </div>
  )
}

export function Selo({ children, tom = 'neutro' }: { children: ReactNode; tom?: 'neutro' | 'alerta' }) {
  return (
    <span
      className={`inline-block rounded-full border px-2 py-0.5 text-sm ${
        tom === 'alerta'
          ? 'border-amber-400 bg-amber-50 text-amber-950 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100'
          : 'border-stone-300 texto-fraco dark:border-stone-700'
      }`}
    >
      {children}
    </span>
  )
}

export function Numero({ rotulo, valor, nota }: { rotulo: string; valor: string; nota?: string }) {
  return (
    <div className="min-w-0">
      <p className="text-sm texto-fraco">{rotulo}</p>
      <p className="numero text-2xl font-semibold">{valor}</p>
      {nota && <p className="text-sm texto-fraco">{nota}</p>}
    </div>
  )
}

/** Campo numérico que aceita ficar vazio enquanto a pessoa digita. */
export function CampoNumero({
  rotulo,
  ajuda,
  valor,
  min = 0,
  max = 9999,
  passo = 1,
  aoMudar,
}: {
  rotulo: string
  ajuda?: string
  valor: number
  min?: number
  max?: number
  passo?: number
  aoMudar: (n: number) => void
}) {
  const [texto, setTexto] = useState<string | null>(null)
  const id = useId()
  return (
    <Campo rotulo={rotulo} {...(ajuda ? { ajuda } : {})}>
      <input
        id={id}
        className="campo"
        type="number"
        inputMode="decimal"
        min={min}
        max={max}
        step={passo}
        value={texto ?? String(valor)}
        onChange={(e) => {
          setTexto(e.target.value)
          const n = Number(e.target.value)
          if (e.target.value !== '' && Number.isFinite(n)) aoMudar(Math.min(max, Math.max(min, n)))
        }}
        onBlur={() => setTexto(null)}
      />
    </Campo>
  )
}
