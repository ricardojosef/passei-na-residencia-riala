import { Tique } from '../../componentes/visual'
import { MOTIVOS, type Motivo } from '../../dominio/tipos'

/** Um toque para marcar o motivo. Em acerto, só importa se foi chute. */
export function Motivos({ valor, acertou, aoMudar }: { valor: Motivo | undefined; acertou: boolean; aoMudar: (m: Motivo) => void }) {
  const opcoes = (Object.entries(MOTIVOS) as [Motivo, string][]).filter(([m]) => !acertou || m === 'chutei')
  return (
    <div role="group" aria-label="Motivo" className="flex flex-wrap gap-2">
      {opcoes.map(([m, rotulo]) => (
        <button
          key={m}
          type="button"
          aria-pressed={valor === m}
          className={`botao-opcao px-3 ${valor === m ? 'botao-opcao-ativo' : ''}`}
          onClick={() => aoMudar(m)}
        >
          {valor === m && <Tique className="mr-1.5" />}
          {acertou ? 'Acertei no chute' : rotulo}
        </button>
      ))}
    </div>
  )
}
