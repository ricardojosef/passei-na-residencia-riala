import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { FilaIa } from '../../componentes/FilaIa'
import { PaginaPdf } from '../../componentes/PaginaPdf'
import { Cartao, Tela } from '../../componentes/Tela'
import { Confirmar, Progresso, Voltar } from '../../componentes/ui'
import { Anel, Feito, Tique } from '../../componentes/visual'
import { novoId, type Gravador } from '../../dados/colecoes'
import { useDados, useQuestoes } from '../../dados/contexto'
import { useServicos } from '../../dados/servicos'
import { contarPreenchidas } from '../../dominio/gabarito'
import type { Prova, Tentativa } from '../../dominio/tipos'
import { decorrido, relogio, useAgora } from '../../local/cronometro'
import { ProtecaoReservada, TextoQuestao } from './comum'

function Relogio({ prova, tentativa }: { prova: Prova; tentativa: Tentativa }) {
  const { gravar } = useDados()
  const r = tentativa.relogio ?? { inicio: null, acumuladoMs: 0 }
  const agora = useAgora(r.inicio !== null)
  const passou = decorrido(r, agora)
  const resta = prova.duracaoMin * 60_000 - passou
  const feitas = contarPreenchidas(tentativa.respostas)
  return (
    <Cartao>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Anel valor={(Math.max(0, resta) / (prova.duracaoMin * 60_000)) * 100} rotulo="Tempo restante do simulado" tamanho={64} />
        <div className="min-w-0 flex-1">
          <p className="text-sm texto-fraco">{resta >= 0 ? 'Tempo restante' : 'Tempo esgotado há'}</p>
          <p role="timer" className="text-4xl font-semibold tabular-nums">
            {relogio(Math.abs(resta))}
          </p>
          {feitas > 0 && (
            <p className="text-sm texto-fraco">
              Média de {(passou / 60_000 / feitas).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} min por questão; o ideal é
              até {(prova.duracaoMin / prova.total).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}
            </p>
          )}
        </div>
        <button
          type="button"
          className="botao-secundario"
          onClick={() =>
            gravar.mudar('tentativas', tentativa.id, {
              relogio: r.inicio === null ? { ...r, inicio: Date.now() } : { inicio: null, acumuladoMs: decorrido(r, Date.now()) },
            })
          }
        >
          {r.inicio === null ? 'Continuar' : 'Pausar'}
        </button>
      </div>
    </Cartao>
  )
}

/** Fecha a tentativa; no simulado, também registra o tempo na semana. */
function encerrar(gravar: Gravador, t: Tentativa, hoje: string) {
  const agora = Date.now()
  const ms = t.relogio ? decorrido(t.relogio, agora) : 0
  const minutos = Math.round(ms / 60_000)
  gravar.mudar('tentativas', t.id, {
    status: 'corrigida',
    ...(minutos ? { minutos } : {}),
    ...(t.relogio ? { relogio: { inicio: null, acumuladoMs: ms } } : {}),
  })
  if (minutos) {
    gravar.salvar('sessoes', { id: novoId(), data: hoje, categoria: 'simulado', minutos, origem: 'simulado', criadoEm: agora })
  }
}

export function Responder() {
  const { id, tentativaId } = useParams()
  const { provas, tentativas, pdfs, gravar, carregado, hoje } = useDados()
  const { noAparelho, tarefas, temChave } = useServicos()
  const navegar = useNavigate()
  const [comTexto, setComTexto] = useState(true)
  const [atual, setAtual] = useState(1)
  const prova = provas.find((p) => p.id === id)
  const tentativa = tentativas.find((t) => t.id === tentativaId)
  const dados = useQuestoes(prova?.temTexto ? prova.id : null)

  if (!prova || !tentativa) {
    return (
      <Tela titulo="Responder">
        <Voltar para="/provas">Provas</Voltar>
        <p>{carregado ? 'Tentativa não encontrada.' : 'Carregando…'}</p>
      </Tela>
    )
  }
  const letras = [...'ABCDE'.slice(0, prova.alternativas)]
  const feitas = contarPreenchidas(tentativa.respostas)
  const pdf = pdfs.find((p) => p.id === prova.pdfId)
  const verPdf = pdf && (noAparelho.has(pdf.id) || pdf.status === 'completo')
  const lendo = tarefas.some((t) => t.tentativaId === tentativa.id && t.tipo === 'marcas' && t.status !== 'erro')
  const mudar = (m: Partial<Tentativa>) => gravar.mudar('tentativas', tentativa.id, m)
  const q = dados?.itens.find((x) => x.numero === atual)
  const mostrarTexto = comTexto && prova.temTexto && tentativa.modo !== 'pencil'

  function marcar(n: number, letra: string) {
    const respostas = Array.from({ length: prova!.total }, (_, i) => tentativa!.respostas[i] ?? '')
    respostas[n - 1] = respostas[n - 1] === letra ? '' : letra
    mudar({ respostas, conferir: tentativa!.conferir.filter((x) => x !== n) })
  }
  const duvida = (n: number) =>
    mudar({ duvidas: tentativa.duvidas.includes(n) ? tentativa.duvidas.filter((x) => x !== n) : [...tentativa.duvidas, n] })

  function concluir() {
    encerrar(gravar, tentativa!, hoje)
    void navegar(`/provas/${prova!.id}/correcao/${tentativa!.id}`)
  }

  const botoes = (n: number) => (
    <div role="radiogroup" aria-label={`Questão ${n}`} className="flex flex-1 gap-1">
      {letras.map((l) => {
        const sim = tentativa.respostas[n - 1] === l
        return (
          <button
            key={l}
            type="button"
            role="radio"
            aria-checked={sim}
            aria-label={`Questão ${n}, ${l}`}
            className="group grid min-h-11 min-w-0 flex-1 place-items-center"
            onClick={() => marcar(n, l)}
          >
            <span
              className={`relative grid size-10 place-items-center overflow-hidden rounded-full border-2 text-base transition-transform duration-150 group-active:scale-90 ${
                sim ? 'border-(--acento) font-semibold text-(--sobre-acento)' : 'border-stone-300 dark:border-stone-600'
              }`}
            >
              {sim && <span aria-hidden="true" className="tinta absolute -inset-0.5 rounded-full bg-(--acento)" />}
              <span className="relative">{l}</span>
            </span>
          </button>
        )
      })}
    </div>
  )

  const linha = (n: number, comPagina: boolean) => (
    <li key={n} className="flex items-center gap-2 py-1">
      <button
        type="button"
        className={`min-h-11 w-10 shrink-0 rounded-lg text-left text-base ${atual === n ? 'font-semibold underline underline-offset-4' : ''}`}
        aria-label={`Ir para a questão ${n}`}
        onClick={() => setAtual(n)}
      >
        {n}
      </button>
      {botoes(n)}
      {comPagina ? null : (
        <button
          type="button"
          aria-pressed={tentativa.duvidas.includes(n)}
          aria-label={`Questão ${n} em dúvida`}
          className={`botao-opcao w-11 rounded-full px-0 ${tentativa.duvidas.includes(n) ? 'botao-opcao-ativo' : ''}`}
          onClick={() => duvida(n)}
        >
          ?
        </button>
      )}
    </li>
  )

  const todas = Array.from({ length: prova.total }, (_, i) => i + 1)
  const resto = todas.filter((n) => !tentativa.conferir.includes(n))

  return (
    <Tela titulo={prova.titulo} larga>
      <Voltar para={`/provas/${prova.id}`}>Prova</Voltar>
      <ProtecaoReservada prova={prova}>
        {tentativa.modo === 'simulado' && <Relogio prova={prova} tentativa={tentativa} />}
        <FilaIa provaId={prova.id} />
        <div>
          <p className="mb-2 text-base">
            {feitas} de {prova.total} respondidas
            {tentativa.duvidas.length > 0 && ` · ${tentativa.duvidas.length} em dúvida`}
          </p>
          <Progresso valor={feitas} total={prova.total} rotulo="Questões respondidas" />
          {feitas === prova.total && (
            <div className="mt-3">
              <Feito>Tudo respondido. Quando quiser, é só corrigir.</Feito>
            </div>
          )}
        </div>
        {tentativa.modo === 'pencil' && !lendo && feitas === 0 && !temChave && (
          <p className="text-base texto-fraco">Passe suas respostas para a grade, com o PDF ao lado.</p>
        )}
        {prova.temTexto && tentativa.modo !== 'pencil' && (
          <button type="button" className="botao-texto -ml-2" onClick={() => setComTexto(!comTexto)}>
            {comTexto ? 'Mostrar só a grade' : 'Mostrar as questões'}
          </button>
        )}
        <div className={mostrarTexto || (tentativa.modo === 'pencil' && verPdf) ? 'grid items-start gap-4 lg:grid-cols-2' : ''}>
          {mostrarTexto && (
            <Cartao titulo={`Questão ${atual}`}>
              {q ? (
                <TextoQuestao key={atual} questao={q} marcada={tentativa.respostas[atual - 1]} aoMarcar={(l) => marcar(atual, l)} />
              ) : (
                <>
                  <p className="texto-fraco">{dados === undefined ? 'Carregando…' : 'Sem o texto desta questão. Veja no PDF.'}</p>
                  <div className="mt-4 flex gap-2">{botoes(atual)}</div>
                </>
              )}
              {verPdf && (
                <details className="mt-3">
                  <summary className="flex min-h-11 cursor-pointer items-center text-marca dark:text-teal-300">A questão tem figura? Veja no PDF</summary>
                  <PaginaPdf info={pdf} />
                </details>
              )}
              <div className="mt-3 flex flex-wrap justify-between gap-2">
                <button type="button" className="botao-secundario px-3.5" disabled={atual === 1} onClick={() => setAtual(atual - 1)}>
                  Anterior
                </button>
                <button
                  type="button"
                  aria-pressed={tentativa.duvidas.includes(atual)}
                  className={`botao-opcao px-3 ${tentativa.duvidas.includes(atual) ? 'botao-opcao-ativo' : ''}`}
                  onClick={() => duvida(atual)}
                >
                  {tentativa.duvidas.includes(atual) && <Tique className="mr-1.5" />}
                  Em dúvida
                </button>
                <button type="button" className="botao-secundario px-3.5" disabled={atual === prova.total} onClick={() => setAtual(atual + 1)}>
                  Próxima
                </button>
              </div>
            </Cartao>
          )}
          {tentativa.modo === 'pencil' && verPdf && (
            <div className="lg:sticky lg:top-4">
              <Cartao titulo="Seu PDF">
                <PaginaPdf info={pdf} pagina={tentativa.paginaDe?.[atual] ?? 1} />
              </Cartao>
            </div>
          )}
          <div className="space-y-4">
            {tentativa.conferir.length > 0 && (
              <Cartao titulo={`Conferir (${tentativa.conferir.length})`}>
                <p className="mb-2 text-base texto-fraco">
                  A IA teve dúvida nestas: rasura, duas marcas ou nenhuma. Toque no número para ver a página e confirme a letra.
                </p>
                <ul>
                  {tentativa.conferir.map((n) => (
                    <li key={n} className="border-t border-stone-200 py-1 first:border-0 dark:border-stone-800">
                      <ul>{linha(n, true)}</ul>
                      <button
                        type="button"
                        className="botao-texto"
                        onClick={() => mudar({ conferir: tentativa.conferir.filter((x) => x !== n) })}
                      >
                        {tentativa.respostas[n - 1] ? `Está certo: ${tentativa.respostas[n - 1]}` : 'Ficou em branco mesmo'}
                      </button>
                    </li>
                  ))}
                </ul>
              </Cartao>
            )}
            <Cartao titulo="Grade de respostas">
              <ol className={mostrarTexto || tentativa.modo === 'pencil' ? '' : 'gap-x-8 sm:columns-2'}>{resto.map((n) => linha(n, false))}</ol>
            </Cartao>
          </div>
        </div>
        {lendo ? (
          <p className="text-base">A IA ainda está lendo suas marcas. Dá para corrigir quando ela terminar.</p>
        ) : tentativa.conferir.length > 0 ? (
          <p className="text-base">Confira as questões em dúvida antes de corrigir.</p>
        ) : prova.gabaritoStatus === 'sem' ? (
          <p className="text-base">Falta o gabarito. Volte à prova para colar.</p>
        ) : (
          <Confirmar
            rotulo="Corrigir"
            classe="botao-primario w-full"
            perigo={false}
            pergunta={
              (feitas < prova.total ? `${prova.total - feitas} ficaram em branco e contam como erro. ` : '') +
              (tentativa.modo === 'pencil' ? 'Você conferiu as respostas da grade? ' : '') +
              (tentativa.modo === 'simulado' ? 'O relógio para e o tempo entra na sua semana. ' : '') +
              'Corrigir agora?'
            }
            confirmar="Corrigir"
            aoConfirmar={concluir}
          />
        )}
      </ProtecaoReservada>
    </Tela>
  )
}
