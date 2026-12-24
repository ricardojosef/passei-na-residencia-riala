import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Cartao, Tela } from '../../componentes/Tela'
import { Campo, CampoNumero, Escolha, Voltar } from '../../componentes/ui'
import { novoId } from '../../dados/colecoes'
import { useDados } from '../../dados/contexto'
import { gravarProva, montarProva } from '../../dados/pacote'
import { useServicos } from '../../dados/servicos'
import { contarPreenchidas, escolherGabarito, lerGabaritos, type GabaritoLido } from '../../dominio/gabarito'
import { formatarTamanho, podeEnviar } from '../../dominio/pdfPartes'
import { semAcento } from '../../dominio/taxonomia'
import { INSTITUICOES, type Instituicao, type Prova } from '../../dominio/tipos'
import { pedirMarcas, pedirTranscricao } from '../../ia/fila'
import { abrirPdf } from '../../pdf/documento'
import { lerPdf, type PdfLido } from '../../pdf/ler'

const PADRAO: Record<Instituicao, { banca: string; total: number; alternativas: 4 | 5; duracao: number }> = {
  einstein: { banca: 'VUNESP', total: 75, alternativas: 4, duracao: 240 },
  enamed: { banca: 'Inep', total: 100, alternativas: 4, duracao: 300 },
  sussp: { banca: 'VUNESP', total: 100, alternativas: 5, duracao: 300 },
  unesp: { banca: 'VUNESP', total: 100, alternativas: 4, duracao: 240 },
  sirio: { banca: 'VUNESP', total: 100, alternativas: 5, duracao: 300 },
  outra: { banca: '', total: 100, alternativas: 4, duracao: 240 },
}

function adivinhar(nome: string): Instituicao {
  const n = semAcento(nome)
  if (/einstein|hiae|feae/.test(n)) return 'einstein'
  if (/enamed|enare/.test(n)) return 'enamed'
  if (/sus[-_ ]?sp|sesa/.test(n)) return 'sussp'
  if (/unesp(?!.*vunesp)/.test(n.replace('vunesp', ''))) return 'unesp'
  if (/sirio|hsl/.test(n)) return 'sirio'
  return 'outra'
}

export function Importar() {
  const { gravar, hoje, pdfs } = useDados()
  const { guardarPdf, armazenamento, temChave } = useServicos()
  const navegar = useNavigate()
  const [arquivo, setArquivo] = useState<File | null>(null)
  const [marcado, setMarcado] = useState<'limpo' | 'marcado'>('limpo')
  const [lido, setLido] = useState<PdfLido | null>(null)
  const [andamento, setAndamento] = useState('')
  const [erro, setErro] = useState('')
  const [instituicao, setInstituicao] = useState<Instituicao>('einstein')
  const [ano, setAno] = useState(Number(hoje.slice(0, 4)))
  const [banca, setBanca] = useState('VUNESP')
  const [caderno, setCaderno] = useState('')
  const [total, setTotal] = useState(75)
  const [alternativas, setAlternativas] = useState<'4' | '5'>('4')
  const [duracao, setDuracao] = useState(240)
  const [gabaritos, setGabaritos] = useState<GabaritoLido[]>([])
  const [escolhido, setEscolhido] = useState(0)
  const [textoGabarito, setTextoGabarito] = useState('')
  const [status, setStatus] = useState<Prova['gabaritoStatus']>('definitivo')
  const [reservada, setReservada] = useState(false)
  const [salvando, setSalvando] = useState(false)

  function usarInstituicao(i: Instituicao) {
    setInstituicao(i)
    const p = PADRAO[i]
    setBanca(p.banca)
    setAlternativas(String(p.alternativas) as '4' | '5')
    setDuracao(p.duracao)
    if (!lido?.questoes.length) setTotal(p.total)
  }

  function usarGabaritos(g: GabaritoLido[], quantas: number) {
    const melhor = escolherGabarito(g, quantas)
    setGabaritos(g)
    setEscolhido(melhor ? g.indexOf(melhor) : 0)
  }

  async function lerArquivo(f: File) {
    const doc = await abrirPdf(await f.arrayBuffer())
    try {
      return await lerPdf(doc, (n, t) => setAndamento(`Lendo página ${n} de ${t}…`))
    } finally {
      setAndamento('')
      void doc.loadingTask.destroy()
    }
  }

  async function escolherProva(f: File) {
    setErro('')
    setArquivo(f)
    setLido(null)
    const inst = adivinhar(f.name)
    usarInstituicao(inst)
    const anoNoNome = /(?<!\d)20\d\d(?!\d)/.exec(f.name)?.[0]
    if (anoNoNome) setAno(Number(anoNoNome))
    try {
      const r = await lerArquivo(f)
      setLido(r.embaralhado ? { ...r, questoes: [] } : r)
      if (r.questoes.length >= 5) {
        setTotal(r.questoes.at(-1)?.numero ?? r.questoes.length)
        setAlternativas(r.questoes.filter((q) => 'E' in q.alternativas).length > r.questoes.length / 2 ? '5' : '4')
      }
      if (r.gabaritos.length) usarGabaritos(r.gabaritos, r.questoes.length)
    } catch {
      setErro('Não consegui ler este PDF. Dá para registrar a prova só com o gabarito.')
    }
  }

  async function escolherGabaritoPdf(f: File) {
    setErro('')
    try {
      const r = await lerArquivo(f)
      if (r.gabaritos.length) usarGabaritos(r.gabaritos, total)
      else setErro('Não achei um gabarito neste PDF. Cole o texto dele abaixo.')
    } catch {
      setErro('Não consegui ler este PDF. Cole o texto do gabarito abaixo.')
    }
  }

  const gabarito = gabaritos[escolhido]?.respostas ?? []
  const preenchidas = contarPreenchidas(gabarito.slice(0, total))
  const espaco = arquivo ? podeEnviar(arquivo.size, armazenamento.uso(pdfs)) : 'ok'

  async function salvar() {
    if (total < 1) {
      setErro('Informe o número de questões.')
      return
    }
    setSalvando(true)
    try {
      const id = novoId()
      const pdf = arquivo
        ? await guardarPdf(arquivo, { versao: marcado === 'marcado' ? 'anotado' : 'original', provaId: id })
        : null
      const { prova, itens } = montarProva(
        {
          titulo: `${INSTITUICOES[instituicao]} ${ano}${caderno.trim() ? ` · ${caderno.trim()}` : ''}`,
          instituicao,
          ano,
          banca: banca.trim(),
          caderno: caderno.trim(),
          alternativas: Number(alternativas) as 4 | 5,
          total,
          duracaoMin: duracao,
          gabarito: Array.from({ length: total }, (_, i) => gabarito[i] ?? ''),
          gabaritoStatus: preenchidas ? (status === 'sem' ? 'definitivo' : status) : 'sem',
          regraAnuladas: 'ponto',
          reservada,
          ...(pdf ? { pdfId: pdf.id } : {}),
        },
        lido?.questoes ?? [],
        id,
      )
      gravarProva(gravar, prova, itens)
      if (pdf && marcado === 'marcado') {
        const tentativaId = novoId()
        gravar.salvar('tentativas', {
          id: tentativaId,
          provaId: id,
          data: hoje,
          status: 'aberta',
          modo: 'pencil',
          respostas: Array.from({ length: total }, () => ''),
          duvidas: [],
          conferir: [],
          motivos: {},
          resolvidas: [],
          criadoEm: Date.now(),
        })
        if (temChave && lido) await pedirMarcas(gravar.uid, id, tentativaId, lido.paginas)
        if (temChave && lido && !lido.questoes.length) await pedirTranscricao(gravar.uid, id, lido.paginas)
        void navegar(`/provas/${id}/responder/${tentativaId}`)
      } else void navegar(`/provas/${id}`)
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível salvar.')
      setSalvando(false)
    }
  }

  return (
    <Tela titulo="Importar prova">
      <Voltar para="/provas">Provas</Voltar>
      <Cartao titulo="1. Arquivo da prova">
        <div className="space-y-3">
          <Escolha
            rotulo="Tipo de PDF"
            opcoes={[
              { valor: 'limpo', rotulo: 'PDF limpo' },
              { valor: 'marcado', rotulo: 'Já respondi no PDF, com o Pencil' },
            ]}
            valor={marcado}
            aoMudar={setMarcado}
          />
          <label className="botao-secundario cursor-pointer">
            {arquivo ? 'Trocar o PDF' : 'Escolher PDF'}
            <input
              type="file"
              accept="application/pdf,.pdf"
              className="sr-only"
              data-testid="arquivo-prova"
              onChange={(e) => {
                const f = e.target.files?.[0]
                e.target.value = ''
                if (f) void escolherProva(f)
              }}
            />
          </label>
          {arquivo && (
            <p className="text-base break-words texto-fraco">
              {arquivo.name} · {formatarTamanho(arquivo.size)}
            </p>
          )}
          {andamento && <p role="status">{andamento}</p>}
          {lido && (
            <p role="status" className="text-base">
              {lido.questoes.length
                ? `${lido.questoes.length} questões lidas em ${lido.paginas} páginas.`
                : lido.embaralhado
                  ? 'O texto deste PDF sai embaralhado. A prova funciona com o gabarito e a grade; a IA pode transcrever as questões depois.'
                  : 'Não achei texto de questões (parece digitalizado). A prova funciona com o gabarito e a grade; a IA pode transcrever depois.'}
            </p>
          )}
          {espaco === 'aviso' && <p>Atenção: a nuvem passou de 80% do espaço para PDFs.</p>}
          {espaco === 'cheio' && <p>Sem espaço na nuvem: este PDF fica só neste aparelho. Libere espaço em Mais → PDFs.</p>}
          {espaco === 'grande' && (
            <p>
              Passa de 25 MB: fica só neste aparelho. Para sincronizar, exporte do app de anotações uma cópia em qualidade menor,
              conferindo se as marcas continuam legíveis.
            </p>
          )}
          {marcado === 'marcado' && !temChave && (
            <p className="text-base texto-fraco">
              Sem a chave do Gemini, você passa as respostas para a grade à mão, com o PDF ao lado.
            </p>
          )}
          <p className="text-sm texto-fraco">Sem PDF também funciona: preencha os dados e o gabarito.</p>
        </div>
      </Cartao>

      <Cartao titulo="2. Dados da prova">
        <div className="grid gap-3 sm:grid-cols-2">
          <Campo rotulo="Instituição">
            <select className="campo" value={instituicao} onChange={(e) => usarInstituicao(e.target.value as Instituicao)}>
              {Object.entries(INSTITUICOES).map(([v, r]) => (
                <option key={v} value={v}>
                  {r}
                </option>
              ))}
            </select>
          </Campo>
          <CampoNumero rotulo="Ano" valor={ano} min={2000} max={2100} aoMudar={setAno} />
          <Campo rotulo="Banca">
            <input className="campo" value={banca} onChange={(e) => setBanca(e.target.value)} />
          </Campo>
          <Campo rotulo="Versão ou tipo do caderno" ajuda="A VUNESP pode ter mais de um, com gabaritos diferentes.">
            <input className="campo" value={caderno} placeholder="Ex.: Versão 1" onChange={(e) => setCaderno(e.target.value)} />
          </Campo>
          <CampoNumero rotulo="Número de questões" valor={total} min={1} max={200} aoMudar={(n) => setTotal(Math.round(n))} />
          <CampoNumero rotulo="Duração (min)" valor={duracao} min={10} max={600} aoMudar={setDuracao} />
        </div>
        <div className="mt-3 space-y-3">
          <Escolha
            rotulo="Alternativas"
            opcoes={[
              { valor: '4', rotulo: 'A a D' },
              { valor: '5', rotulo: 'A a E' },
            ]}
            valor={alternativas}
            aoMudar={setAlternativas}
          />
          <label className="flex min-h-11 items-center gap-3 text-base">
            <input type="checkbox" className="size-5" checked={reservada} onChange={(e) => setReservada(e.target.checked)} />
            Reservar para a reta final (o app avisa antes de mostrar as questões)
          </label>
        </div>
      </Cartao>

      <Cartao titulo="3. Gabarito">
        <div className="space-y-3">
          <label className="botao-secundario cursor-pointer">
            Escolher PDF do gabarito
            <input
              type="file"
              accept="application/pdf,.pdf"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0]
                e.target.value = ''
                if (f) void escolherGabaritoPdf(f)
              }}
            />
          </label>
          <Campo rotulo="Ou cole o texto" ajuda='Aceita "1-A 2-B", uma por linha, e "anulada".'>
            <textarea
              className="campo min-h-24 py-2"
              value={textoGabarito}
              onChange={(e) => {
                setTextoGabarito(e.target.value)
                usarGabaritos(lerGabaritos(e.target.value), total)
              }}
            />
          </Campo>
          {gabaritos.length > 1 && (
            <Campo rotulo="Este arquivo tem mais de um gabarito. Qual é o seu?">
              <select className="campo" value={escolhido} onChange={(e) => setEscolhido(Number(e.target.value))}>
                {gabaritos.map((g, i) => (
                  <option key={i} value={i}>
                    {g.respostas.length} questões · {g.titulo.slice(0, 120) || `Gabarito ${i + 1}`}
                  </option>
                ))}
              </select>
            </Campo>
          )}
          {gabarito.length > 0 && (
            <p role="status" className="text-base">
              {preenchidas} de {total} respostas lidas
              {gabarito.filter((g) => g === 'X').length > 0 && `, ${gabarito.filter((g) => g === 'X').length} anuladas`}.
              {preenchidas < total && ' O que faltar dá para completar depois.'}
            </p>
          )}
          <Escolha
            rotulo="Situação do gabarito"
            opcoes={[
              { valor: 'definitivo', rotulo: 'Definitivo' },
              { valor: 'preliminar', rotulo: 'Preliminar' },
            ]}
            valor={status === 'sem' ? 'definitivo' : status}
            aoMudar={setStatus}
          />
        </div>
      </Cartao>
      {erro && (
        <p role="alert" className="text-base text-red-800 dark:text-red-300">
          {erro}
        </p>
      )}
      <button type="button" className="botao-primario w-full" disabled={salvando || Boolean(andamento)} onClick={() => void salvar()}>
        {salvando ? 'Salvando…' : 'Salvar prova'}
      </button>
    </Tela>
  )
}
