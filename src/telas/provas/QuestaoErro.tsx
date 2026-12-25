import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { PaginaPdf } from '../../componentes/PaginaPdf'
import { Cartao, Tela } from '../../componentes/Tela'
import { EditorCard } from '../../componentes/EditorCard'
import { Campo, Selo, Voltar } from '../../componentes/ui'
import { CheckAnimado } from '../../componentes/visual'
import { useDados, useExplicacoes, useQuestoes } from '../../dados/contexto'
import { usePrioridades } from '../../dados/estudo'
import { useServicos } from '../../dados/servicos'
import { corrigir } from '../../dominio/correcao'
import { frequenciaDoTema } from '../../dominio/prioridade'
import { acharTema } from '../../dominio/taxonomia'
import type { Explicacao, Prova, Tentativa } from '../../dominio/tipos'
import { pedirExplicacoes } from '../../ia/fila'
import { ProtecaoReservada, RotuloClassificacao, TextoQuestao } from './comum'
import { Motivos } from './Motivos'

const PARTES = [
  ['testava', 'O que testava'],
  ['porqueCorreta', 'Por que a correta é a correta'],
  ['porqueErrada', 'Por que a sua está errada'],
  ['pista', 'Pista decisiva'],
  ['regra', 'Regra para a prova'],
  ['diretriz', 'Diretriz para conferir'],
] as const

const VAZIA: Explicacao = {
  testava: '',
  porqueCorreta: '',
  porqueErrada: '',
  pista: '',
  regra: '',
  diretriz: '',
  divergencia: false,
  em: 0,
}

function PainelExplicacao({ prova, tentativa, n }: { prova: Prova; tentativa: Tentativa; n: number }) {
  const { gravar } = useDados()
  const { temChave, tarefas } = useServicos()
  const dados = useExplicacoes(prova.id)
  const e = dados?.itens[n]
  const [texto, setTexto] = useState<string | null>(null)
  const pedindo = tarefas.some((t) => t.tipo === 'explicar' && t.provaId === prova.id && t.numeros.includes(n) && t.status !== 'erro')
  const salvar = (m: Partial<Explicacao>) =>
    gravar.documento(`explicacoes/${prova.id}`, { itens: { [n]: { ...(e ?? { ...VAZIA, em: Date.now() }), ...m } } })
  const daIa = Boolean(e?.porqueCorreta)
  return (
    <Cartao titulo="Explicação">
      {e?.divergencia && (
        <p className="mb-3 text-base">
          <Selo tom="alerta">Divergência: conferir</Selo> A IA discorda do gabarito oficial. A resposta oficial continua valendo.
        </p>
      )}
      {e?.editada ? (
        <p className="text-base whitespace-pre-wrap">{e.editada}</p>
      ) : daIa && e ? (
        <div className="space-y-3">
          <Selo>Gerada por IA</Selo>
          {e.marcadaErrada && <Selo tom="alerta">Você marcou como errada</Selo>}
          <dl className={`space-y-3 text-base ${e.marcadaErrada ? 'opacity-60' : ''}`}>
            {PARTES.map(([c, rotulo]) =>
              e[c] ? (
                <div key={c}>
                  <dt className="font-medium">{rotulo}</dt>
                  <dd>{e[c]}</dd>
                </div>
              ) : null,
            )}
          </dl>
        </div>
      ) : (
        <p className="text-base texto-fraco">
          {pedindo ? 'Pedido na fila da IA.' : 'Ainda sem explicação. Escreva a sua, ou peça à IA.'}
        </p>
      )}
      {texto !== null ? (
        <div className="mt-3 space-y-2">
          <Campo rotulo="Sua explicação" ajuda="A sua versão prevalece sobre a da IA.">
            <textarea className="campo min-h-32 py-2" value={texto} onChange={(ev) => setTexto(ev.target.value)} />
          </Campo>
          <div className="flex gap-2">
            <button type="button" className="botao-secundario" onClick={() => setTexto(null)}>
              Cancelar
            </button>
            <button
              type="button"
              className="botao-primario"
              onClick={() => {
                salvar({ editada: texto.trim() })
                setTexto(null)
              }}
            >
              Salvar explicação
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            className="botao-secundario"
            onClick={() => setTexto(e?.editada || (e ? PARTES.map(([c]) => e[c]).filter(Boolean).join('\n\n') : ''))}
          >
            {e ? 'Editar' : 'Escrever'}
          </button>
          {daIa && !e?.editada && (
            <button type="button" className="botao-secundario" onClick={() => salvar({ marcadaErrada: !e?.marcadaErrada })}>
              {e?.marcadaErrada ? 'Desfazer "está errada"' : 'Está errada'}
            </button>
          )}
          {!daIa && temChave && prova.temTexto && !pedindo && (
            <button type="button" className="botao-secundario" onClick={() => void pedirExplicacoes(gravar.uid, prova.id, tentativa.id, [n])}>
              Pedir à IA
            </button>
          )}
        </div>
      )}
    </Cartao>
  )
}

export function QuestaoErro() {
  const { id, tentativaId, numero } = useParams()
  const { provas, tentativas, pdfs, cards, gravar, carregado } = useDados()
  const { perfil } = usePrioridades()
  const prova = provas.find((p) => p.id === id)
  const t = tentativas.find((x) => x.id === tentativaId)
  const dados = useQuestoes(prova?.temTexto ? prova.id : null)
  const n = Number(numero)
  const [novoCard, setNovoCard] = useState(false)
  if (!prova || !t || !(n >= 1 && n <= prova.total)) {
    return (
      <Tela titulo="Questão">
        <Voltar para="/provas">Provas</Voltar>
        <p>{carregado ? 'Questão não encontrada.' : 'Carregando…'}</p>
      </Tela>
    )
  }
  const { resultados } = corrigir(prova, t.respostas)
  const r = resultados[n - 1]
  const erradas = resultados.flatMap((x, i) => (x === 'errada' || x === 'branco' ? [i + 1] : []))
  const anterior = erradas.filter((x) => x < n).at(-1)
  const proxima = erradas.find((x) => x > n)
  const q = dados?.itens.find((x) => x.numero === n)
  const c = prova.classificacao[n - 1]
  const pdf = pdfs.find((p) => p.id === prova.pdfId)
  const daQuestao = cards.filter((x) => x.provaId === prova.id && x.questao === n)
  const resolvida = t.resolvidas.includes(n)
  return (
    <Tela titulo={`Questão ${n}`} larga>
      <Voltar para={`/provas/${prova.id}/correcao/${t.id}`}>{prova.titulo}</Voltar>
      <ProtecaoReservada prova={prova}>
        <p>
          <RotuloClassificacao c={c} frequencia={frequenciaDoTema(perfil, c?.tema)} />
        </p>
        {acharTema(c?.tema)?.mudaDiretriz && (
          <p className="text-base">
            <Selo tom="alerta">Tema que muda</Selo> A prova é de {prova.ano}. Confira se a diretriz mudou desde então.
          </p>
        )}
        <div className="grid items-start gap-4 lg:grid-cols-2">
          <Cartao>
            {r === 'anulada' && <p className="mb-2">Questão anulada.</p>}
            {q ? (
              <TextoQuestao questao={q} gabarito={prova.gabarito[n - 1] ?? ''} marcada={t.respostas[n - 1]} />
            ) : (
              <div className="space-y-3">
                <p className="text-base">
                  Você marcou {t.respostas[n - 1] || 'nada'}. Gabarito: {prova.gabarito[n - 1] || 'não informado'}.
                </p>
                {pdf ? <PaginaPdf info={pdf} pagina={t.paginaDe?.[n] ?? 1} /> : <p className="texto-fraco">Sem o texto nem o PDF desta questão.</p>}
              </div>
            )}
          </Cartao>
          <div className="space-y-4">
            {(r === 'errada' || r === 'branco' || r === 'certa') && (
              <Cartao titulo="Motivo">
                <Motivos
                  acertou={r === 'certa'}
                  valor={t.motivos[n]}
                  aoMudar={(m) => gravar.mudar('tentativas', t.id, { motivos: { [n]: m } as Tentativa['motivos'] })}
                />
                <button
                  type="button"
                  aria-pressed={resolvida}
                  className={`botao-opcao mt-4 flex w-full items-center gap-3 px-3 py-2 text-left ${resolvida ? 'botao-opcao-ativo' : ''}`}
                  onClick={() =>
                    gravar.mudar('tentativas', t.id, { resolvidas: resolvida ? t.resolvidas.filter((x) => x !== n) : [...t.resolvidas, n] })
                  }
                >
                  {resolvida ? <CheckAnimado /> : <span aria-hidden="true" className="size-6 shrink-0 rounded-full border-2 border-stone-300 dark:border-stone-600" />}
                  {resolvida ? 'Resolvida no caderno' : 'Marcar como resolvida'}
                </button>
              </Cartao>
            )}
            <PainelExplicacao key={n} prova={prova} tentativa={t} n={n} />
            <Cartao titulo="Cards desta questão">
              {daQuestao.length > 0 && (
                <ul className="mb-3 list-inside list-disc text-base">
                  {daQuestao.map((x) => (
                    <li key={x.id}>
                      {x.frente} {x.status === 'rascunho' && <Selo>rascunho</Selo>}
                    </li>
                  ))}
                </ul>
              )}
              {novoCard ? (
                <EditorCard
                  key={n}
                  inicial={{ area: c?.area ?? 'cm', tema: c?.tema ?? null, provaId: prova.id, questao: n }}
                  aoFechar={() => setNovoCard(false)}
                />
              ) : (
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="botao-secundario" onClick={() => setNovoCard(true)}>
                    Criar card
                  </button>
                  {daQuestao.some((x) => x.status === 'rascunho') && (
                    <Link className="botao-texto" to="/revisar/cards">
                      Aprovar rascunhos
                    </Link>
                  )}
                </div>
              )}
            </Cartao>
          </div>
        </div>
        <div className="flex justify-between gap-2">
          {anterior ? (
            <Link className="botao-secundario" to={`/provas/${prova.id}/questao/${t.id}/${anterior}`}>
              ‹ Erro anterior
            </Link>
          ) : (
            <span />
          )}
          {proxima && (
            <Link className="botao-secundario" to={`/provas/${prova.id}/questao/${t.id}/${proxima}`}>
              Próximo erro ›
            </Link>
          )}
        </div>
      </ProtecaoReservada>
    </Tela>
  )
}
