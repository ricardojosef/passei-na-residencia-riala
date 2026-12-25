import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { IconeSeta } from '../componentes/icones'
import { Cartao, Tela } from '../componentes/Tela'
import { Campo, CampoNumero, Confirmar, Escolha, Progresso, Selo, Voltar } from '../componentes/ui'
import { Anel, Feito } from '../componentes/visual'
import { novoId } from '../dados/colecoes'
import { useDados } from '../dados/contexto'
import { juntarEstacoes } from '../dominio/estacoes'
import { dataBr } from '../dominio/semana'
import type { Estacao } from '../dominio/tipos'
import { relogio, useAgora } from '../local/cronometro'

const TIPOS = { clinica: 'Clínica', habilidade: 'Habilidade', artigo: 'Artigo' } as const

function Editor({ estacao, aoFechar }: { estacao: Estacao | null; aoFechar: () => void }) {
  const { gravar } = useDados()
  const [titulo, setTitulo] = useState(estacao?.titulo ?? '')
  const [tipo, setTipo] = useState<Estacao['tipo']>(estacao?.tipo ?? 'clinica')
  const [minutos, setMinutos] = useState(estacao?.minutos ?? 8)
  const [cenario, setCenario] = useState(estacao?.cenario ?? '')
  const [itens, setItens] = useState(estacao?.itens.join('\n') ?? '')
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault()
        const lista = itens.split('\n').map((x) => x.trim()).filter(Boolean)
        if (!titulo.trim() || !lista.length) return
        gravar.salvar('estacoes', {
          id: estacao?.id ?? novoId(),
          titulo: titulo.trim(),
          tipo,
          minutos,
          cenario: cenario.trim(),
          itens: lista,
          treinos: estacao?.treinos ?? [],
        })
        aoFechar()
      }}
    >
      <Campo rotulo="Título">
        <input className="campo" required value={titulo} onChange={(e) => setTitulo(e.target.value)} />
      </Campo>
      <Escolha
        rotulo="Tipo de estação"
        opcoes={(Object.entries(TIPOS) as [Estacao['tipo'], string][]).map(([valor, rotulo]) => ({ valor, rotulo }))}
        valor={tipo}
        aoMudar={setTipo}
      />
      <CampoNumero rotulo="Duração (min)" valor={minutos} min={1} max={60} aoMudar={setMinutos} />
      <Campo rotulo="Cenário">
        <textarea className="campo min-h-20 py-2" value={cenario} onChange={(e) => setCenario(e.target.value)} />
      </Campo>
      <Campo rotulo="Checklist" ajuda="Um item por linha.">
        <textarea className="campo min-h-48 py-2" required value={itens} onChange={(e) => setItens(e.target.value)} />
      </Campo>
      <div className="flex gap-2">
        <button type="button" className="botao-secundario" onClick={aoFechar}>
          Cancelar
        </button>
        <button type="submit" className="botao-primario">
          Salvar estação
        </button>
      </div>
    </form>
  )
}

export function SegundaFase() {
  const { estacoes } = useDados()
  const [criando, setCriando] = useState(false)
  return (
    <Tela titulo="2ª fase">
      <Voltar para="/mais">Mais</Voltar>
      <p className="text-base">
        A prática vale 40% no Einstein e 50% no Sírio (referência do ciclo 2026/2027). Referência do Einstein: 5 estações clínicas de 8 min e
        2 de habilidades de 4 min.
      </p>
      <p className="text-base">
        <Selo tom="alerta">Revisar com preceptor</Selo> Os modelos são rascunhos para treinar, não protocolos.
      </p>
      <ul className="lista">
        {juntarEstacoes(estacoes).map((e) => {
          const ultimo = e.treinos.at(-1)
          return (
            <li key={e.id}>
              <Link className="linha" to={`/mais/segunda-fase/${e.id}`}>
                <span>
                  <span className="block font-medium">{e.titulo}</span>
                  <span className="block text-sm texto-fraco">
                    {TIPOS[e.tipo]} · {e.minutos} min ·{' '}
                    {ultimo ? `último treino ${dataBr(ultimo.data)}: ${ultimo.feitos} de ${ultimo.total}` : 'ainda sem treino'}
                  </span>
                </span>
                <IconeSeta className="text-stone-400" />
              </Link>
            </li>
          )
        })}
      </ul>
      {criando ? (
        <Cartao titulo="Nova estação">
          <Editor estacao={null} aoFechar={() => setCriando(false)} />
        </Cartao>
      ) : (
        <button type="button" className="botao-secundario" onClick={() => setCriando(true)}>
          Criar estação
        </button>
      )}
    </Tela>
  )
}

export function Treino() {
  const { id } = useParams()
  const { estacoes, gravar, hoje } = useDados()
  const estacao = juntarEstacoes(estacoes).find((e) => e.id === id)
  const [inicio, setInicio] = useState<number | null>(null)
  const [feitos, setFeitos] = useState<number[]>([])
  const [nota, setNota] = useState('')
  const [fase, setFase] = useState<'pronto' | 'treinando' | 'avaliando'>('pronto')
  const [editando, setEditando] = useState(false)
  const [salvo, setSalvo] = useState(false)
  const agora = useAgora(fase === 'treinando', 1000)
  if (!estacao) {
    return (
      <Tela titulo="Estação">
        <Voltar para="/mais/segunda-fase">2ª fase</Voltar>
        <p>Estação não encontrada.</p>
      </Tela>
    )
  }
  const resta = estacao.minutos * 60_000 - (inicio ? Math.max(0, agora - inicio) : 0)
  const daConta = estacoes.some((e) => e.id === estacao.id)

  return (
    <Tela titulo={estacao.titulo}>
      <Voltar para="/mais/segunda-fase">2ª fase</Voltar>
      {editando ? (
        <Cartao titulo="Editar estação">
          <Editor estacao={estacao} aoFechar={() => setEditando(false)} />
        </Cartao>
      ) : (
        <>
          <Cartao titulo="Cenário">
            <p className="text-base">{estacao.cenario}</p>
            {fase === 'pronto' && (
              <button
                type="button"
                className="botao-primario mt-3"
                onClick={() => {
                  setInicio(Date.now())
                  setFeitos([])
                  setNota('')
                  setSalvo(false)
                  setFase('treinando')
                }}
              >
                Começar ({estacao.minutos} min)
              </button>
            )}
            {fase === 'treinando' && (
              <div className="mt-3 space-y-3">
                <Anel valor={(Math.max(0, resta) / (estacao.minutos * 60_000)) * 100} rotulo="Tempo restante da estação" tamanho={160}>
                  <p role="timer" className="text-3xl font-semibold tabular-nums">
                    {resta < 0 && '−'}
                    {relogio(Math.abs(resta))}
                  </p>
                </Anel>
                {resta < 0 && <p>Tempo esgotado.</p>}
                <p className="text-base texto-fraco">Fale em voz alta, como na prova. O checklist aparece no fim.</p>
                <button type="button" className="botao-primario" onClick={() => setFase('avaliando')}>
                  Terminar e avaliar
                </button>
              </div>
            )}
          </Cartao>
          {salvo && fase === 'pronto' && <Feito>Treino salvo.</Feito>}
          {fase === 'avaliando' && (
            <Cartao titulo="Autoavaliação">
              <p className="mb-2 text-base">
                Marque o que você fez: {feitos.length} de {estacao.itens.length}
              </p>
              <Progresso valor={feitos.length} total={estacao.itens.length} rotulo="Itens feitos" />
              <ul>
                {estacao.itens.map((item, i) => (
                  <li key={i}>
                    <label className="flex min-h-11 items-center gap-3 py-1 text-base">
                      <input
                        type="checkbox"
                        checked={feitos.includes(i)}
                        onChange={(e) => setFeitos(e.target.checked ? [...feitos, i] : feitos.filter((x) => x !== i))}
                      />
                      {item}
                    </label>
                  </li>
                ))}
              </ul>
              <Campo rotulo="O que melhorar">
                <textarea className="campo min-h-20 py-2" value={nota} onChange={(e) => setNota(e.target.value)} />
              </Campo>
              <button
                type="button"
                className="botao-primario mt-3"
                onClick={() => {
                  gravar.salvar('estacoes', {
                    ...estacao,
                    treinos: [...estacao.treinos, { data: hoje, feitos: feitos.length, total: estacao.itens.length, nota: nota.trim() }].slice(-50),
                  })
                  setSalvo(true)
                  setFase('pronto')
                }}
              >
                Salvar treino
              </button>
            </Cartao>
          )}
          {estacao.treinos.length > 0 && fase === 'pronto' && (
            <Cartao titulo="Treinos">
              <ul className="space-y-2 text-base">
                {[...estacao.treinos].reverse().map((t, i) => (
                  <li key={i}>
                    {dataBr(t.data)}: {t.feitos} de {t.total}
                    {t.nota && <span className="block texto-fraco">{t.nota}</span>}
                  </li>
                ))}
              </ul>
            </Cartao>
          )}
          {fase === 'pronto' && (
            <div className="flex flex-wrap gap-2">
              <button type="button" className="botao-secundario" onClick={() => setEditando(true)}>
                Editar estação
              </button>
              {daConta && (
                <Confirmar
                  rotulo="Apagar"
                  classe="botao-texto"
                  pergunta={`Apagar suas mudanças e os ${estacao.treinos.length} treinos desta estação? Se for um modelo, ele volta ao original.`}
                  confirmar="Apagar"
                  aoConfirmar={() => gravar.apagar('estacoes', estacao.id)}
                />
              )}
            </div>
          )}
        </>
      )}
    </Tela>
  )
}
