import { useState, type ReactNode } from 'react'
import { Cartao } from '../../componentes/Tela'
import { Confirmar } from '../../componentes/ui'
import { CheckAnimado } from '../../componentes/visual'
import { acharArea, acharTema } from '../../dominio/taxonomia'
import type { Classificacao } from '../../dominio/taxonomia'
import type { Prova, Questao } from '../../dominio/tipos'
import { TEXTO_FREQUENCIA } from './textos'
import type { Frequencia } from '../../dominio/prioridade'

const chave = (id: string) => `riala.aberta.${id}`

/** Prova reservada: avisa antes de mostrar questões. A liberação vale até fechar o app. */
export function ProtecaoReservada({ prova, children }: { prova: Prova; children: ReactNode }) {
  const [liberada, setLiberada] = useState(() => sessionStorage.getItem(chave(prova.id)) === 'sim')
  if (!prova.reservada || liberada) return children
  return (
    <Cartao titulo="Prova reservada">
      <p className="mb-3 text-base">
        Você guardou esta prova para a reta final. Ver as questões agora tira o valor dela como simulado.
      </p>
      <Confirmar
        rotulo="Abrir mesmo assim"
        pergunta="Mostrar as questões desta prova reservada?"
        confirmar="Mostrar"
        aoConfirmar={() => {
          sessionStorage.setItem(chave(prova.id), 'sim')
          setLiberada(true)
        }}
      />
    </Cartao>
  )
}

/** Com `aoMarcar`, tocar na alternativa responde a questão. */
export function TextoQuestao({
  questao,
  gabarito,
  marcada,
  aoMarcar,
}: {
  questao: Questao
  gabarito?: string | undefined
  marcada?: string | undefined
  aoMarcar?: (letra: string) => void
}) {
  return (
    <div className="surge space-y-4">
      <p className="text-[1.0625rem] leading-relaxed whitespace-pre-wrap">{questao.enunciado}</p>
      <ul className="space-y-2">
        {Object.entries(questao.alternativas).map(([letra, texto]) => {
          const certa = gabarito === letra
          const sua = marcada === letra
          if (aoMarcar) {
            return (
              <li key={letra}>
                <button
                  type="button"
                  aria-pressed={sua}
                  className={`flex min-h-12 w-full items-start gap-3 rounded-2xl border-2 p-3 text-left text-base transition-colors duration-150 ${sua ? 'border-(--acento) bg-(--acento)/8' : 'border-stone-200 dark:border-stone-700'}`}
                  onClick={() => aoMarcar(letra)}
                >
                  {sua ? (
                    <CheckAnimado />
                  ) : (
                    <span aria-hidden="true" className="size-6 shrink-0 rounded-full border-2 border-stone-300 dark:border-stone-600" />
                  )}
                  <span>
                    <strong>{letra}</strong> {texto}
                  </span>
                </button>
              </li>
            )
          }
          return (
            <li
              key={letra}
              className={`rounded-2xl border p-3 text-base ${
                certa
                  ? 'border-2 border-(--acento) bg-(--acento)/8'
                  : sua
                    ? 'border-2 border-dashed border-red-700 dark:border-red-300'
                    : 'border-stone-200 dark:border-stone-800'
              }`}
            >
              <strong>{letra}</strong> {texto}
              {(certa || sua) && gabarito !== undefined && (
                <span className="mt-1 block text-sm font-semibold">
                  {certa ? '✓ Gabarito' : ''}
                  {certa && sua ? ' · ' : ''}
                  {sua ? (certa ? 'sua resposta' : '✗ Sua resposta') : ''}
                </span>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export function RotuloClassificacao({ c, frequencia }: { c: Classificacao | null | undefined; frequencia?: Frequencia }) {
  if (!c) return <span className="text-sm texto-fraco">Sem classificação</span>
  return (
    <span className="text-sm texto-fraco">
      {acharArea(c.area)?.nome}
      {c.tema && ` · ${acharTema(c.tema)?.nome}`}
      {c.subtema && ` · ${c.subtema}`}
      {frequencia && frequencia !== 'sem-dados' && ` · ${TEXTO_FREQUENCIA[frequencia]}`}
    </span>
  )
}
