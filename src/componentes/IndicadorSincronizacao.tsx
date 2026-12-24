import { useStatusSincronizacao } from '../dados/sincronizacao'
import { ROTULO_STATUS } from '../dados/statusSincronizacao'

/** Discreto: símbolo + texto (nunca só cor). */
export function IndicadorSincronizacao() {
  const status = useStatusSincronizacao()
  const { curto, longo } = ROTULO_STATUS[status]
  const simbolo = status === 'sincronizado' ? '✓' : status === 'pendente' ? '↻' : '—'
  return (
    <span
      role="status"
      title={longo}
      data-status={status}
      data-tutorial="sincronizacao"
      className="inline-flex items-center gap-1.5 text-sm text-stone-500 dark:text-stone-400"
    >
      <span
        aria-hidden="true"
        className={
          status === 'pendente'
            ? 'font-semibold text-amber-700 dark:text-amber-400'
            : 'text-stone-400 dark:text-stone-500'
        }
      >
        {simbolo}
      </span>
      <span>{curto}</span>
      <span className="sr-only">. {longo}</span>
    </span>
  )
}
