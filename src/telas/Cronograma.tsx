import { useState } from 'react'
import { Cartao, Tela } from '../componentes/Tela'
import { Campo, Confirmar, Selo, Voltar } from '../componentes/ui'
import { novoId } from '../dados/colecoes'
import { useDados } from '../dados/contexto'
import { CORTES_REFERENCIA } from '../dominio/referencias'
import { dataBr, duasSemanasAbaixo, proporSimulados, type Ritmo } from '../dominio/semana'
import { inicioDaSemana, somarDias } from '../dominio/tempo'
import { INSTITUICOES, type Instituicao, type ReferenciaProva, type SimuladoPlanejado } from '../dominio/tipos'

function Simulados() {
  const { hoje, simulados, sessoes, prefs, gravar } = useDados()
  const [data, setData] = useState('')
  const [instituicao, setInstituicao] = useState<Instituicao>('einstein')
  const salvar = (lista: SimuladoPlanejado[]) =>
    gravar.documento('metas/simulados', { lista: [...lista].sort((a, b) => a.data.localeCompare(b.data)) })
  const propor = (ritmo: Ritmo) => {
    const anoDaProva = Number(hoje.slice(0, 4)) + (Number(hoje.slice(5, 7)) === 12 ? 1 : 0)
    const novos = proporSimulados(hoje, `${anoDaProva}-10-31`, ritmo).map((s) => ({ ...s, id: novoId() }))
    salvar([...simulados.filter((s) => s.feito || s.data < hoje), ...novos])
  }
  const abaixo = duasSemanasAbaixo(hoje, sessoes, prefs.metaSemanalMin)
  const segunda = inicioDaSemana(hoje)
  const nestaSemana = simulados.some((s) => !s.feito && s.data >= segunda && s.data <= somarDias(segunda, 6))

  return (
    <Cartao titulo="Simulados">
      {nestaSemana && (
        <p className="mb-3 text-base">
          Esta semana tem simulado: com 2 h nos outros dias e cerca de 10 h entre prova e correção, ela chega a umas 22 h.
        </p>
      )}
      {abaixo && (
        <div className="mb-3 space-y-2 rounded-xl border border-stone-300 p-3 dark:border-stone-700">
          <p className="text-base">As duas últimas semanas ficaram abaixo da meta. Quer manter os simulados a cada 2 semanas?</p>
          <Confirmar
            rotulo="Usar ritmo quinzenal"
            pergunta="Trocar os próximos simulados pelo ritmo quinzenal?"
            confirmar="Trocar"
            perigo={false}
            aoConfirmar={() => propor('quinzenal')}
          />
        </div>
      )}
      {simulados.length === 0 ? (
        <div className="space-y-3">
          <p className="text-base texto-fraco">
            Proposta: 1 por mês até março, a cada 2 semanas até junho e semanal de julho em diante, com o Einstein pelo menos
            1 vez por mês. Dá para editar tudo depois.
          </p>
          <button type="button" className="botao-primario" onClick={() => propor('proposta')}>
            Criar a proposta
          </button>
        </div>
      ) : (
        <ul className="divide-y divide-stone-200 dark:divide-stone-800">
          {simulados.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-1">
              <label className="flex min-h-11 items-center gap-3 text-base">
                <input
                  type="checkbox"
                  className="size-5"
                  checked={s.feito}
                  onChange={(e) => salvar(simulados.map((x) => (x.id === s.id ? { ...x, feito: e.target.checked } : x)))}
                />
                {dataBr(s.data)} · {INSTITUICOES[s.instituicao]}
              </label>
              <button
                type="button"
                className="botao-texto"
                aria-label={`Remover simulado de ${dataBr(s.data)}`}
                onClick={() => salvar(simulados.filter((x) => x.id !== s.id))}
              >
                Remover
              </button>
            </li>
          ))}
        </ul>
      )}
      <form
        className="mt-3 grid grid-cols-2 items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault()
          if (data) salvar([...simulados, { id: novoId(), data, instituicao, feito: false }])
          setData('')
        }}
      >
        <Campo rotulo="Data">
          <input className="campo" type="date" value={data} onChange={(e) => setData(e.target.value)} />
        </Campo>
        <Campo rotulo="Prova">
          <select className="campo" value={instituicao} onChange={(e) => setInstituicao(e.target.value as Instituicao)}>
            {Object.entries(INSTITUICOES).map(([v, r]) => (
              <option key={v} value={v}>
                {r}
              </option>
            ))}
          </select>
        </Campo>
        <button type="submit" className="botao-secundario col-span-2" disabled={!data}>
          Acrescentar simulado
        </button>
      </form>
      {simulados.length > 0 && (
        <div className="mt-3">
          <Confirmar
            rotulo="Refazer a proposta"
            classe="botao-texto -ml-2"
            pergunta="Isso substitui os simulados futuros que ainda não foram feitos."
            confirmar="Refazer"
            aoConfirmar={() => propor('proposta')}
          />
        </div>
      )}
    </Cartao>
  )
}

function Referencia({ r, aoMudar }: { r: ReferenciaProva; aoMudar: (r: ReferenciaProva) => void }) {
  const [editando, setEditando] = useState(false)
  const campos = [
    ['questoes', 'Questões'],
    ['alternativas', 'Alternativas'],
    ['duracao', 'Duração'],
    ['etapas', 'Etapas'],
    ['fonte', 'Fonte'],
  ] as const
  return (
    <Cartao titulo={INSTITUICOES[r.instituicao]}>
      <p className="mb-2">
        <Selo tom={r.status === 'confirmado' ? 'neutro' : 'alerta'}>{r.status === 'confirmado' ? 'Confirmado' : 'A confirmar no edital'}</Selo>
      </p>
      {editando ? (
        <div className="space-y-3">
          {campos.map(([c, rotulo]) => (
            <Campo key={c} rotulo={rotulo}>
              <input className="campo" value={r[c]} onChange={(e) => aoMudar({ ...r, [c]: e.target.value })} />
            </Campo>
          ))}
          <Campo rotulo="Última aplicação">
            <input className="campo" type="date" value={r.ultimaAplicacao} onChange={(e) => aoMudar({ ...r, ultimaAplicacao: e.target.value })} />
          </Campo>
          <label className="flex min-h-11 items-center gap-3 text-base">
            <input
              type="checkbox"
              className="size-5"
              checked={r.status === 'confirmado'}
              onChange={(e) => aoMudar({ ...r, status: e.target.checked ? 'confirmado' : 'a-confirmar' })}
            />
            Conferi no edital
          </label>
        </div>
      ) : (
        <p className="text-base texto-fraco">
          {r.questoes} questões · {r.alternativas} alternativas · duração {r.duracao}. {r.etapas}.
          {r.ultimaAplicacao && ` Última aplicação: ${dataBr(r.ultimaAplicacao)}.`} Fonte: {r.fonte}.
        </p>
      )}
      <div className="mt-3 grid grid-cols-2 items-end gap-3">
        <Campo rotulo="Data da próxima prova">
          <input className="campo" type="date" value={r.dataProxima} onChange={(e) => aoMudar({ ...r, dataProxima: e.target.value })} />
        </Campo>
        <button type="button" className="botao-secundario" onClick={() => setEditando(!editando)}>
          {editando ? 'Pronto' : 'Editar dados'}
        </button>
      </div>
    </Cartao>
  )
}

export function Cronograma() {
  const { referencias, gravar } = useDados()
  return (
    <Tela titulo="Cronograma">
      <Voltar para="/mais">Mais</Voltar>
      <Simulados />
      <p className="text-base texto-fraco">
        Referência do ciclo 2026/2027: confira no edital novo. {CORTES_REFERENCIA}
      </p>
      {referencias.map((r) => (
        <Referencia
          key={r.instituicao}
          r={r}
          aoMudar={(novo) =>
            gravar.documento('metas/referencias', {
              lista: referencias.map((x) => (x.instituicao === novo.instituicao ? novo : x)),
            })
          }
        />
      ))}
    </Tela>
  )
}
