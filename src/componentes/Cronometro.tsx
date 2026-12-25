import { useState } from 'react'
import { useDados } from '../dados/contexto'
import { novoId } from '../dados/colecoes'
import { formatarMinutos } from '../dominio/semana'
import { nomeArea, nomeTema } from '../dominio/taxonomia'
import { CATEGORIAS, type Categoria } from '../dominio/tipos'
import { cronometro, decorrido, relogio, useAgora, useCronometro } from '../local/cronometro'
import { Cartao } from './Tela'
import { Confirmar } from './ui'
import { Feito, LadrilhoCategoria } from './visual'

const OPCOES = Object.entries(CATEGORIAS) as [Categoria, string][]

export function Cronometro() {
  const { gravar, hoje } = useDados()
  const estado = useCronometro()
  const agora = useAgora(estado !== null && estado.inicio !== null)
  const [aviso, setAviso] = useState('')
  const [registrado, setRegistrado] = useState('')

  function encerrar() {
    const fim = cronometro.encerrar()
    if (!fim) return
    if (fim.minutos < 1) {
      setAviso('Menos de 1 minuto: nada foi registrado.')
      return
    }
    gravar.salvar('sessoes', {
      id: novoId(),
      data: hoje,
      categoria: fim.categoria,
      ...(fim.area ? { area: fim.area } : {}),
      ...(fim.tema ? { tema: fim.tema } : {}),
      minutos: fim.minutos,
      origem: 'cronometro',
      criadoEm: Date.now(),
    })
    setRegistrado(`Registrado: ${formatarMinutos(fim.minutos)} de ${CATEGORIAS[fim.categoria].toLowerCase()}.`)
  }

  return (
    <Cartao titulo="Cronômetro" tutorial="hoje-cronometro">
      {estado ? (
        <div className="space-y-3">
          <div className="flex items-center gap-4">
            <LadrilhoCategoria categoria={estado.categoria} />
            <div>
              <p className="flex items-center gap-2 text-base texto-fraco">
                {estado.inicio !== null && <span aria-hidden="true" className="pulsa size-2.5 rounded-full bg-(--acento)" />}
                <span>
                  {CATEGORIAS[estado.categoria]}
                  {estado.tema ? ` · ${nomeTema(estado.tema)}` : estado.area ? ` · ${nomeArea(estado.area)}` : ''}
                  {estado.inicio === null && ' · pausado'}
                </span>
              </p>
              <p role="timer" className="text-5xl font-semibold tabular-nums">
                {relogio(decorrido(estado, Math.max(agora, estado.inicio ?? 0)))}
              </p>
            </div>
          </div>
          {estado.inicio !== null && decorrido(estado, agora) > 4 * 3_600_000 && (
            <p className="text-base">Está rodando há mais de 4 horas. Se esqueceu ligado, descarte e lance o tempo certo em Metas.</p>
          )}
          <div className="flex flex-wrap gap-2">
            {estado.inicio === null ? (
              <button type="button" className="botao-secundario" onClick={cronometro.continuar}>
                Continuar
              </button>
            ) : (
              <button type="button" className="botao-secundario" onClick={cronometro.pausar}>
                Pausar
              </button>
            )}
            <button type="button" className="botao-primario" onClick={encerrar}>
              Encerrar e registrar
            </button>
            <Confirmar
              rotulo="Descartar"
              classe="botao-texto"
              pergunta="Descartar este tempo sem registrar?"
              confirmar="Descartar"
              aoConfirmar={() => cronometro.encerrar()}
            />
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <p className="text-base texto-fraco">Toque no que vai fazer: o tempo começa a contar, mesmo com a tela bloqueada.</p>
          <div role="group" aria-label="Iniciar cronômetro" className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            {OPCOES.map(([categoria, rotulo]) => (
              <button
                key={categoria}
                type="button"
                className="botao-opcao flex flex-col items-center gap-1.5 px-1 py-3"
                onClick={() => {
                  setAviso('')
                  setRegistrado('')
                  cronometro.iniciar({ categoria })
                }}
              >
                <LadrilhoCategoria categoria={categoria} />
                <span className="text-sm">{rotulo}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      {registrado && !estado && (
        <div className="mt-3">
          <Feito>{registrado}</Feito>
        </div>
      )}
      {aviso && (
        <p role="status" className="mt-2 text-base">
          {aviso}
        </p>
      )}
    </Cartao>
  )
}
