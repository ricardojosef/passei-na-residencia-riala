import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { FilaIa } from '../../componentes/FilaIa'
import { PaginaPdf } from '../../componentes/PaginaPdf'
import { Cartao, Tela } from '../../componentes/Tela'
import { Campo, CampoNumero, Confirmar, Escolha, SeletorTema, Selo, Voltar } from '../../componentes/ui'
import { novoId } from '../../dados/colecoes'
import { useDados, useQuestoes } from '../../dados/contexto'
import { useServicos } from '../../dados/servicos'
import { corrigir, formatarNota } from '../../dominio/correcao'
import { contarPreenchidas, escolherGabarito, lerGabaritos, type RespostaGabarito } from '../../dominio/gabarito'
import { dataBr, formatarMinutos } from '../../dominio/semana'
import type { Prova, Tentativa } from '../../dominio/tipos'
import { pedirClassificacao, pedirMarcas, pedirTranscricao } from '../../ia/fila'
import { banco } from '../../local/banco'
import { abrirPdf } from '../../pdf/documento'
import { ProtecaoReservada, RotuloClassificacao, TextoQuestao } from './comum'
import { ORIGEM_CLASSIFICACAO } from './textos'

function Responder({ prova }: { prova: Prova }) {
  const { gravar, hoje } = useDados()
  const { guardarPdf, temChave } = useServicos()
  const navegar = useNavigate()
  const [aviso, setAviso] = useState('')

  function criar(modo: Tentativa['modo']): Tentativa {
    const t: Tentativa = {
      id: novoId(),
      provaId: prova.id,
      data: hoje,
      status: 'aberta',
      modo,
      respostas: Array.from({ length: prova.total }, () => ''),
      duvidas: [],
      conferir: [],
      motivos: {},
      resolvidas: [],
      ...(modo === 'simulado' ? { relogio: { inicio: Date.now(), acumuladoMs: 0 } } : {}),
      criadoEm: Date.now(),
    }
    gravar.salvar('tentativas', t)
    return t
  }
  const comecar = (modo: Tentativa['modo']) => void navegar(`/provas/${prova.id}/responder/${criar(modo).id}`)

  async function enviarMarcado(arquivo: File) {
    setAviso('Guardando o PDF…')
    try {
      const info = await guardarPdf(arquivo, { versao: 'anotado', provaId: prova.id })
      const doc = await abrirPdf(await arquivo.arrayBuffer())
      const paginas = doc.numPages
      void doc.loadingTask.destroy()
      gravar.mudar('provas', prova.id, { pdfId: info.id })
      const t = criar('pencil')
      if (temChave) await pedirMarcas(gravar.uid, prova.id, t.id, paginas)
      void navegar(`/provas/${prova.id}/responder/${t.id}`)
    } catch (e) {
      setAviso(e instanceof Error ? e.message : 'Não foi possível ler o PDF.')
    }
  }

  return (
    <Cartao titulo="Responder">
      <div className="flex flex-wrap gap-2">
        <button type="button" className="botao-primario" onClick={() => comecar('grade')}>
          Marcar na grade
        </button>
        <Confirmar
          rotulo="Fazer simulado"
          pergunta={`O relógio de ${formatarMinutos(prova.duracaoMin)} começa agora.${prova.reservada ? ' Esta prova está reservada para a reta final.' : ''} Começar?`}
          confirmar="Começar"
          perigo={false}
          aoConfirmar={() => {
            if (prova.reservada) sessionStorage.setItem(`riala.aberta.${prova.id}`, 'sim')
            comecar('simulado')
          }}
        />
        <label className="botao-secundario cursor-pointer">
          Enviar PDF marcado
          <input
            type="file"
            accept="application/pdf,.pdf"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0]
              e.target.value = ''
              if (f) void enviarMarcado(f)
            }}
          />
        </label>
      </div>
      {aviso && <p role="status">{aviso}</p>}
    </Cartao>
  )
}

function Gabarito({ prova }: { prova: Prova }) {
  const { gravar } = useDados()
  const [aberto, setAberto] = useState(false)
  const [texto, setTexto] = useState('')
  const lido = escolherGabarito(lerGabaritos(texto), prova.total)
  const mudar = (p: Partial<Prova>) => gravar.mudar('provas', prova.id, p)
  const opcoes = ['', ...'ABCDE'.slice(0, prova.alternativas), 'X'] as RespostaGabarito[]
  return (
    <Cartao titulo="Gabarito">
      <p className="mb-3 text-base">
        {contarPreenchidas(prova.gabarito)} de {prova.total} respostas
        {prova.gabarito.includes('X') && `, ${prova.gabarito.filter((g) => g === 'X').length} anuladas`}.
      </p>
      <div className="space-y-3">
        <Escolha
          rotulo="Situação do gabarito"
          opcoes={[
            { valor: 'preliminar', rotulo: 'Preliminar' },
            { valor: 'definitivo', rotulo: 'Definitivo' },
          ]}
          valor={prova.gabaritoStatus === 'sem' ? null : prova.gabaritoStatus}
          aoMudar={(gabaritoStatus) => mudar({ gabaritoStatus })}
        />
        <Escolha
          rotulo="Questões anuladas"
          opcoes={[
            { valor: 'ponto', rotulo: 'Anulada: ponto para todos' },
            { valor: 'excluir', rotulo: 'Anulada: sai da conta' },
          ]}
          valor={prova.regraAnuladas}
          aoMudar={(regraAnuladas) => mudar({ regraAnuladas })}
        />
        <button type="button" className="botao-texto -ml-2" onClick={() => setAberto(!aberto)}>
          {aberto ? 'Fechar edição' : 'Trocar ou corrigir o gabarito'}
        </button>
        {aberto && (
          <div className="space-y-3">
            <Campo rotulo="Cole o gabarito novo" ajuda="As notas são recalculadas na hora.">
              <textarea className="campo min-h-24 py-2" value={texto} onChange={(e) => setTexto(e.target.value)} />
            </Campo>
            {texto && (
              <button
                type="button"
                className="botao-primario"
                disabled={!lido}
                onClick={() => {
                  if (!lido) return
                  mudar({
                    gabarito: prova.gabarito.map((g, i) => lido.respostas[i] || g),
                    ...(prova.gabaritoStatus === 'sem' ? { gabaritoStatus: 'definitivo' as const } : {}),
                  })
                  setTexto('')
                }}
              >
                {lido ? `Usar as ${contarPreenchidas(lido.respostas)} respostas lidas` : 'Nenhuma resposta reconhecida'}
              </button>
            )}
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
              {prova.gabarito.map((g, i) => (
                <label key={i} className="text-sm">
                  {i + 1}
                  <select
                    className="campo px-1"
                    value={g}
                    onChange={(e) =>
                      mudar({
                        gabarito: prova.gabarito.map((x, k) => (k === i ? (e.target.value as RespostaGabarito) : x)),
                        ...(prova.gabaritoStatus === 'sem' ? { gabaritoStatus: 'definitivo' as const } : {}),
                      })
                    }
                  >
                    {opcoes.map((o) => (
                      <option key={o} value={o}>
                        {o === 'X' ? 'Anul.' : o || '—'}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
          </div>
        )}
      </div>
    </Cartao>
  )
}

function Questoes({ prova }: { prova: Prova }) {
  const { gravar } = useDados()
  const { temChave } = useServicos()
  const dados = useQuestoes(prova.id)
  const [aberta, setAberta] = useState<number | null>(null)
  const [limite, setLimite] = useState(20)
  const itens = dados?.itens ?? []
  const texto = new Map(itens.map((q) => [q.numero, q]))
  const naoConferidas = prova.classificacao.flatMap((c, i) => (c?.origem === 'manual' || c?.origem === 'ia' ? [] : [i + 1]))
  const comTexto = naoConferidas.filter((n) => texto.has(n))
  return (
    <Cartao titulo="Questões e temas">
      <p className="mb-2 text-base texto-fraco">
        {prova.classificacao.filter((c) => c?.tema).length} de {prova.total} com tema. Toque numa questão para ler ou corrigir o
        tema.
      </p>
      {temChave && comTexto.length > 0 && (
        <button
          type="button"
          className="botao-secundario mb-3"
          onClick={() => void pedirClassificacao(gravar.uid, prova.id, comTexto)}
        >
          Classificar {comTexto.length} com a IA
        </button>
      )}
      <ul className="divide-y divide-stone-200 dark:divide-stone-800">
        {prova.classificacao.slice(0, limite).map((c, i) => {
          const n = i + 1
          const q = texto.get(n)
          return (
            <li key={n} className="py-1">
              <button
                type="button"
                aria-expanded={aberta === n}
                className="flex min-h-11 w-full items-center gap-3 text-left"
                onClick={() => setAberta(aberta === n ? null : n)}
              >
                <strong className="w-8 shrink-0">{n}</strong>
                <RotuloClassificacao c={c} />
              </button>
              {aberta === n && (
                <div className="space-y-3 pb-3">
                  <SeletorTema
                    area={c?.area ?? 'cm'}
                    tema={c?.tema ?? null}
                    aoMudar={(area, tema) =>
                      gravar.mudar('provas', prova.id, {
                        classificacao: prova.classificacao.map((x, k) =>
                          k === i ? { area, tema, tipo: c?.tipo ?? 'conceito', origem: 'manual' as const } : x,
                        ),
                      })
                    }
                  />
                  {c && <p className="text-sm texto-fraco">Classificada {ORIGEM_CLASSIFICACAO[c.origem]}.</p>}
                  {q ? <TextoQuestao questao={q} /> : <p className="texto-fraco">Sem o texto desta questão. Veja no PDF.</p>}
                </div>
              )}
            </li>
          )
        })}
      </ul>
      {limite < prova.total && (
        <button type="button" className="botao-secundario mt-2" onClick={() => setLimite(limite + 40)}>
          Mostrar mais
        </button>
      )}
    </Cartao>
  )
}

/** Provas de pacote chegam sem o PDF; as figuras só existem nele. */
function AnexarPdf({ prova }: { prova: Prova }) {
  const { gravar } = useDados()
  const { guardarPdf } = useServicos()
  const [aviso, setAviso] = useState('')
  return (
    <Cartao titulo="PDF">
      <p className="mb-3 text-base texto-fraco">Sem PDF. Anexe para ver as figuras das questões e abrir em todos os seus aparelhos.</p>
      <label className="botao-secundario cursor-pointer">
        Anexar o PDF da prova
        <input
          type="file"
          accept="application/pdf,.pdf"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            if (!f) return
            setAviso('Guardando…')
            guardarPdf(f, { versao: 'original', provaId: prova.id })
              .then((info) => gravar.mudar('provas', prova.id, { pdfId: info.id }))
              .catch(() => setAviso('Não foi possível guardar o PDF.'))
          }}
        />
      </label>
      {aviso && <p role="status">{aviso}</p>}
    </Cartao>
  )
}

export function DetalheProva() {
  const { id } = useParams()
  const { provas, tentativas, pdfs, gravar, carregado } = useDados()
  const { temChave, noAparelho, obterPdf } = useServicos()
  const navegar = useNavigate()
  const prova = provas.find((p) => p.id === id)
  if (!prova) {
    return (
      <Tela titulo="Prova">
        <Voltar para="/provas">Provas</Voltar>
        <p>{carregado ? 'Prova não encontrada.' : 'Carregando…'}</p>
      </Tela>
    )
  }
  const minhas = tentativas.filter((t) => t.provaId === prova.id)
  const pdf = pdfs.find((p) => p.id === prova.pdfId)
  const pdfDisponivel = pdf && (noAparelho.has(pdf.id) || pdf.status === 'completo')

  async function transcrever() {
    if (!pdf || !prova) return
    const doc = await abrirPdf(await obterPdf(pdf))
    const paginas = doc.numPages
    void doc.loadingTask.destroy()
    await pedirTranscricao(gravar.uid, prova.id, paginas)
  }

  return (
    <Tela titulo={prova.titulo}>
      <Voltar para="/provas">Provas</Voltar>
      <p className="text-base texto-fraco">
        {prova.banca && `Banca ${prova.banca} · `}
        {prova.total} questões · {formatarMinutos(prova.duracaoMin)}
      </p>
      <FilaIa provaId={prova.id} />
      <Responder prova={prova} />
      {minhas.length > 0 && (
        <Cartao titulo="Tentativas">
          <ul className="divide-y divide-stone-200 dark:divide-stone-800">
            {minhas.map((t) => {
              const c = corrigir(prova, t.respostas)
              return (
                <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 py-1">
                  <Link
                    className="flex min-h-11 flex-1 items-center gap-2 text-base underline underline-offset-4"
                    to={`/provas/${prova.id}/${t.status === 'aberta' ? 'responder' : 'correcao'}/${t.id}`}
                  >
                    {dataBr(t.data)} ·{' '}
                    {t.status === 'aberta' ? 'continuar' : `${c.acertos} de ${c.total} (${formatarNota(c.percentual)})`}
                  </Link>
                  <Confirmar
                    rotulo="Apagar"
                    classe="botao-texto"
                    pergunta="Apagar esta tentativa, com as respostas e os motivos? Não dá para desfazer."
                    confirmar="Apagar"
                    aoConfirmar={() => gravar.apagar('tentativas', t.id)}
                  />
                </li>
              )
            })}
          </ul>
        </Cartao>
      )}
      <Gabarito prova={prova} />
      <ProtecaoReservada prova={prova}>
        {pdf && (
          <Cartao titulo="PDF">
            {pdfDisponivel ? <PaginaPdf info={pdf} /> : <p>Este PDF está só no aparelho em que foi importado, ou ainda está subindo.</p>}
            {pdfDisponivel && temChave && !prova.temTexto && (
              <button type="button" className="botao-secundario mt-3" onClick={() => void transcrever()}>
                Transcrever as questões com a IA
              </button>
            )}
          </Cartao>
        )}
        {!pdf && <AnexarPdf prova={prova} />}
        <Questoes prova={prova} />
      </ProtecaoReservada>
      <Cartao titulo="Ajustes">
        <div className="space-y-3">
          <Campo rotulo="Título">
            <input className="campo" value={prova.titulo} onChange={(e) => gravar.mudar('provas', prova.id, { titulo: e.target.value })} />
          </Campo>
          <CampoNumero
            rotulo="Duração (min)"
            valor={prova.duracaoMin}
            min={10}
            max={600}
            aoMudar={(duracaoMin) => gravar.mudar('provas', prova.id, { duracaoMin })}
          />
          <label className="flex min-h-11 items-center gap-3 text-base">
            <input
              type="checkbox"
              className="size-5"
              checked={prova.reservada}
              onChange={(e) => {
                sessionStorage.removeItem(`riala.aberta.${prova.id}`)
                gravar.mudar('provas', prova.id, { reservada: e.target.checked })
              }}
            />
            Reservada para a reta final
          </label>
          {prova.reservada && <Selo>As questões entram no Perfil Einstein sem aparecer na tela</Selo>}
          <Confirmar
            rotulo="Apagar prova"
            pergunta={`Apagar "${prova.titulo}", o texto das questões, as explicações e ${minhas.length} tentativas? Os cards e o PDF continuam. Não dá para desfazer.`}
            confirmar="Apagar tudo"
            aoConfirmar={() => {
              for (const t of minhas) gravar.apagar('tentativas', t.id)
              void banco.tarefas.where('provaId').equals(prova.id).delete()
              gravar.apagar('questoes', prova.id)
              gravar.apagar('explicacoes', prova.id)
              gravar.apagar('provas', prova.id)
              void navegar('/provas')
            }}
          />
        </div>
      </Cartao>
    </Tela>
  )
}
