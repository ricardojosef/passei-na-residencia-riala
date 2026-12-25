import { useState } from 'react'
import { Cartao, Tela } from '../componentes/Tela'
import { Campo, CampoNumero, Confirmar, Escolha, SeletorTema, Voltar } from '../componentes/ui'
import { Feito, LadrilhoCategoria, Semana } from '../componentes/visual'
import { novoId } from '../dados/colecoes'
import { useDados } from '../dados/contexto'
import { diasDaSemana } from '../dominio/jornada'
import { dataBr, formatarMinutos } from '../dominio/semana'
import { nomeArea, nomeTema } from '../dominio/taxonomia'
import { inicioDaSemana, somarDias } from '../dominio/tempo'
import { CATEGORIAS, type Categoria } from '../dominio/tipos'

const DIAS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']

function Plantoes() {
  const { hoje, prefs, mudarPrefs } = useDados()
  const segunda = inicioDaSemana(hoje)
  return (
    <Cartao titulo="Dias de plantão">
      <p className="mb-3 text-base texto-fraco">Toque nos dias sem estudo. As horas se redistribuem sozinhas nos outros dias.</p>
      {[0, 7].map((desvio) => (
        <div key={desvio} className="mb-2">
          <p className="mb-1 text-sm texto-fraco">{desvio ? 'Próxima semana' : 'Esta semana'}</p>
          <div className="grid grid-cols-7 gap-1">
            {DIAS.map((nome, i) => {
              const data = somarDias(segunda, desvio + i)
              const marcado = prefs.plantoes.includes(data)
              return (
                <button
                  key={data}
                  type="button"
                  aria-pressed={marcado}
                  aria-label={`${nome}, ${dataBr(data)}${marcado ? ', plantão' : ''}`}
                  disabled={data < hoje}
                  className={`botao-opcao px-0 text-sm disabled:opacity-40 ${marcado ? 'botao-opcao-ativo' : ''}`}
                  onClick={() =>
                    mudarPrefs({
                      // Guarda só o que ainda importa.
                      plantoes: (marcado ? prefs.plantoes.filter((d) => d !== data) : [...prefs.plantoes, data]).filter(
                        (d) => d >= segunda,
                      ),
                    })
                  }
                >
                  {nome}
                  <br />
                  {marcado ? 'plantão' : data.slice(8)}
                </button>
              )
            })}
          </div>
        </div>
      ))}
    </Cartao>
  )
}

function Lancamento() {
  const { gravar, hoje } = useDados()
  const [data, setData] = useState(hoje)
  const [categoria, setCategoria] = useState<Categoria>('questoes')
  const [minutos, setMinutos] = useState(60)
  const [area, setArea] = useState('')
  const [tema, setTema] = useState<string | null>(null)
  const [aviso, setAviso] = useState('')
  return (
    <Cartao titulo="Lançar tempo manualmente">
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault()
          if (minutos < 1 || !data || data > hoje) {
            setAviso('Confira a data e os minutos.')
            return
          }
          gravar.salvar('sessoes', {
            id: novoId(),
            data,
            categoria,
            ...(area ? { area } : {}),
            ...(tema ? { tema } : {}),
            minutos,
            origem: 'manual',
            criadoEm: Date.now(),
          })
          setAviso(`Registrado: ${formatarMinutos(minutos)}.`)
        }}
      >
        <Escolha
          rotulo="Categoria"
          opcoes={Object.entries(CATEGORIAS).map(([valor, rotulo]) => ({ valor: valor as Categoria, rotulo }))}
          valor={categoria}
          aoMudar={setCategoria}
        />
        <div className="grid grid-cols-2 gap-3">
          <Campo rotulo="Data">
            <input className="campo" type="date" max={hoje} value={data} onChange={(e) => setData(e.target.value)} />
          </Campo>
          <CampoNumero rotulo="Minutos" valor={minutos} min={0} max={900} aoMudar={setMinutos} />
        </div>
        <SeletorTema
          opcional
          area={area}
          tema={tema}
          aoMudar={(a, t) => {
            setArea(a)
            setTema(t)
          }}
        />
        <button type="submit" className="botao-primario">
          Registrar tempo
        </button>
        {aviso && (aviso.startsWith('Registrado') ? <Feito>{aviso}</Feito> : <p role="status">{aviso}</p>)}
      </form>
    </Cartao>
  )
}

function Historico() {
  const { sessoes, gravar } = useDados()
  if (!sessoes.length) return null
  return (
    <Cartao titulo="Últimos lançamentos">
      <ul className="divide-y divide-stone-200 dark:divide-stone-800">
        {sessoes.slice(0, 15).map((s) => (
          <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
            <LadrilhoCategoria categoria={s.categoria} />
            <span className="min-w-0 flex-1 text-base">
              {dataBr(s.data)} · {formatarMinutos(s.minutos)} · {CATEGORIAS[s.categoria]}
              {s.tema ? ` · ${nomeTema(s.tema)}` : s.area ? ` · ${nomeArea(s.area)}` : ''}
            </span>
            <Confirmar
              rotulo="Anular"
              classe="botao-texto"
              pergunta="Anular este lançamento? Ele deixa de contar, mas o histórico guarda o registro."
              confirmar="Anular"
              aoConfirmar={() => gravar.salvar('sessoes', { ...s, id: novoId(), anula: s.id, criadoEm: Date.now() })}
            />
          </li>
        ))}
      </ul>
    </Cartao>
  )
}

export function Metas() {
  const { prefs, mudarPrefs, sessoes, hoje } = useDados()
  const { questoes, revisao, teoria } = prefs.divisao
  const soma = questoes + revisao + teoria
  return (
    <Tela titulo="Metas">
      <Voltar para="/mais">Mais</Voltar>
      <Cartao titulo="Meta da semana">
        <div className="mb-5">
          <Semana dias={diasDaSemana(hoje, sessoes, prefs)} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <CampoNumero
            rotulo="Horas por semana"
            valor={prefs.metaSemanalMin / 60}
            min={1}
            max={60}
            passo={0.5}
            aoMudar={(h) => mudarPrefs({ metaSemanalMin: Math.round(h * 60) })}
          />
          <CampoNumero
            rotulo="Limite por dia (horas)"
            valor={prefs.limiteDiarioMin / 60}
            min={0.5}
            max={12}
            passo={0.5}
            aoMudar={(h) => mudarPrefs({ limiteDiarioMin: Math.round(h * 60) })}
          />
        </div>
      </Cartao>
      <Plantoes />
      <Lancamento />
      <Historico />
      <Cartao titulo="Divisão do tempo (%)">
        <div className="grid grid-cols-3 gap-3">
          <CampoNumero rotulo="Questões" valor={questoes} max={100} aoMudar={(n) => mudarPrefs({ divisao: { ...prefs.divisao, questoes: n } })} />
          <CampoNumero rotulo="Revisão" valor={revisao} max={100} aoMudar={(n) => mudarPrefs({ divisao: { ...prefs.divisao, revisao: n } })} />
          <CampoNumero rotulo="Teoria" valor={teoria} max={100} aoMudar={(n) => mudarPrefs({ divisao: { ...prefs.divisao, teoria: n } })} />
        </div>
        {soma !== 100 && <p className="mt-2 text-base texto-fraco">Soma {soma}%. O plano usa a proporção entre os três.</p>}
        <p className="mt-2 text-base texto-fraco">A teoria entra apenas para temas em que você errou.</p>
      </Cartao>
      <Cartao titulo="Nota no Einstein">
        <div className="grid grid-cols-2 gap-3">
          <CampoNumero rotulo="Meta (%)" valor={prefs.metaEinstein} max={100} aoMudar={(n) => mudarPrefs({ metaEinstein: n })} />
          <CampoNumero rotulo="Corte de referência (%)" valor={prefs.corteEinstein} max={100} passo={0.1} aoMudar={(n) => mudarPrefs({ corteEinstein: n })} />
        </div>
        <p className="mt-2 text-base texto-fraco">
          Passar do corte só leva à 2ª fase, com poucas vagas em disputa. Por isso a meta é bem mais alta.
        </p>
      </Cartao>
    </Tela>
  )
}
