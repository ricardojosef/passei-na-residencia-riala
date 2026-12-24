import { doc, getDoc } from 'firebase/firestore'
import type { Gravador } from '../dados/colecoes'
import { classificarPorPalavras } from '../dominio/taxonomia'
import type { Card, PdfInfo, Preferencias, Prova, Questao, Tentativa } from '../dominio/tipos'
import { banco, type TarefaIa } from '../local/banco'
import { abrirPdf, paginaEmJpeg } from '../pdf/documento'
import { ErroIa, pedirJson, type Esquema, type Parte } from './gemini'
import {
  ESQUEMA_CLASSIFICACAO,
  ESQUEMA_EXPLICACOES,
  ESQUEMA_MARCAS,
  ESQUEMA_TRANSCRICAO,
  lerClassificacao,
  lerExplicacoes,
  lerMarcas,
  lerTranscricao,
  pedidoClassificacao,
  pedidoExplicacoes,
  pedidoMarcas,
  PEDIDO_TRANSCRICAO,
} from './pedidos'

export const POR_EXPLICACAO = 8
const POR_CLASSIFICACAO = 25
const MAX_TENTATIVAS = 4

export function emGrupos<T>(lista: readonly T[], tamanho: number): T[][] {
  return Array.from({ length: Math.ceil(lista.length / tamanho) }, (_, i) => lista.slice(i * tamanho, (i + 1) * tamanho))
}

/** Uma prova inteira em no máximo ~10 chamadas de imagem, para caber no limite gratuito diário. */
export const paginasPorPedido = (paginas: number) => Math.min(8, Math.max(4, Math.ceil(paginas / 10)))

/** Meia-noite no fuso do Pacífico: é quando a cota diária do Gemini volta. */
export function proximaCota(agora: Date): number {
  const partes = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(agora)
  const v = (t: string) => Number(partes.find((p) => p.type === t)?.value ?? 0)
  const passados = ((v('hour') * 60 + v('minute')) * 60 + v('second')) * 1000
  // 5 minutos de folga.
  return agora.getTime() - agora.getMilliseconds() + 86_400_000 - passados + 300_000
}

const chavePausa = (modelo: string) => `riala.ia.pausa.${modelo}`
export const pausadoAte = (modelo: string) => Number(localStorage.getItem(chavePausa(modelo)) ?? 0)
export const modeloDaTarefa = (t: Pick<TarefaIa, 'tipo'>, prefs: Preferencias) =>
  t.tipo === 'classificar' ? prefs.modeloTexto : prefs.modeloVisao

type NovaTarefa = Pick<TarefaIa, 'tipo' | 'provaId' | 'numeros'> & { tentativaId?: string }

export async function enfileirar(uid: string, novas: NovaTarefa[]) {
  // Ids fixos: pedir de novo o mesmo grupo não duplica a fila.
  await banco.tarefas.bulkPut(
    novas.map((n) => ({
      ...n,
      id: [uid, n.tipo, n.tentativaId ?? n.provaId, n.numeros.join('-')].join(':'),
      uid,
      status: 'espera' as const,
      tentativas: 0,
      criadoEm: Date.now(),
    })),
  )
  window.dispatchEvent(new Event('riala-ia'))
}

export const pedirMarcas = (uid: string, provaId: string, tentativaId: string, paginas: number) =>
  enfileirar(
    uid,
    emGrupos(Array.from({ length: paginas }, (_, i) => i + 1), paginasPorPedido(paginas)).map((numeros) => ({
      tipo: 'marcas' as const,
      provaId,
      tentativaId,
      numeros,
    })),
  )
export const pedirTranscricao = (uid: string, provaId: string, paginas: number) =>
  enfileirar(
    uid,
    emGrupos(Array.from({ length: paginas }, (_, i) => i + 1), paginasPorPedido(paginas)).map((numeros) => ({
      tipo: 'transcrever' as const,
      provaId,
      numeros,
    })),
  )
export const pedirClassificacao = (uid: string, provaId: string, numeros: readonly number[]) =>
  enfileirar(uid, emGrupos(numeros, POR_CLASSIFICACAO).map((g) => ({ tipo: 'classificar' as const, provaId, numeros: g })))
export const pedirExplicacoes = (uid: string, provaId: string, tentativaId: string, numeros: readonly number[]) =>
  enfileirar(
    uid,
    emGrupos(numeros, POR_EXPLICACAO).map((g) => ({ tipo: 'explicar' as const, provaId, tentativaId, numeros: g })),
  )

export interface ContextoFila {
  gravar: Gravador
  prefs: Preferencias
  baixarPdf: (info: PdfInfo) => Promise<ArrayBuffer>
}

async function ler<T>(g: Gravador, colecao: string, id: string): Promise<T | null> {
  const s = await getDoc(doc(g.colecao(colecao), id))
  return s.exists() ? (s.data() as T) : null
}

/** Cada resposta fica em cache: repetir o mesmo pedido não gasta cota. */
async function pedirComCache(modelo: string, partes: Parte[], esquema: Esquema, chave: string): Promise<unknown> {
  const guardada = await banco.cache.get(chave)
  if (guardada) return JSON.parse(guardada.resposta)
  const r = await pedirJson(modelo, partes, esquema)
  await banco.cache.put({ chave, resposta: JSON.stringify(r), em: Date.now() })
  return r
}

async function paginas(ctx: ContextoFila, prova: Prova, numeros: readonly number[]): Promise<Parte[]> {
  if (!prova.pdfId) throw new ErroIa('resposta', 'Esta prova não tem PDF.')
  const info = await ler<PdfInfo>(ctx.gravar, 'pdfs', prova.pdfId)
  if (!info) throw new ErroIa('resposta', 'O PDF desta prova não foi encontrado.')
  const pdf = await abrirPdf(await ctx.baixarPdf(info))
  try {
    const partes: Parte[] = []
    for (const n of numeros) {
      if (n <= pdf.numPages) partes.push({ type: 'image', data: await paginaEmJpeg(pdf, n), mime_type: 'image/jpeg' })
    }
    return partes
  } finally {
    await pdf.loadingTask.destroy()
  }
}

async function executar(t: TarefaIa, ctx: ContextoFila): Promise<void> {
  const { gravar, prefs } = ctx
  const prova = await ler<Prova>(gravar, 'provas', t.provaId)
  if (!prova) return
  const modelo = modeloDaTarefa(t, prefs)
  const chave = `${t.id}|${modelo}`

  if (t.tipo === 'marcas') {
    const imagens = await paginas(ctx, prova, t.numeros)
    const r = await pedirComCache(modelo, [{ type: 'text', text: pedidoMarcas(imagens.length) }, ...imagens], ESQUEMA_MARCAS, chave)
    const tentativa = t.tentativaId ? await ler<Tentativa>(gravar, 'tentativas', t.tentativaId) : null
    if (!tentativa || tentativa.status === 'corrigida') return
    const respostas = Array.from({ length: prova.total }, (_, i) => tentativa.respostas[i] ?? '')
    const conferir = new Set(tentativa.conferir)
    const paginaDe: Record<string, number> = {}
    for (const m of lerMarcas(r, prova.total, t.numeros)) {
      paginaDe[m.numero] = m.pagina
      const antes = respostas[m.numero - 1]
      if (m.resposta && antes && antes !== m.resposta) conferir.add(m.numero)
      else if (m.resposta) respostas[m.numero - 1] = m.resposta
      if (m.conferir && !antes) conferir.add(m.numero)
    }
    // Na última parte, o que ficou sem marca nenhuma também vai para conferência.
    const faltam = await banco.tarefas
      .where('uid')
      .equals(gravar.uid)
      .and((x) => x.tipo === 'marcas' && x.tentativaId === tentativa.id && x.id !== t.id)
      .count()
    if (faltam === 0) respostas.forEach((r, i) => !r && conferir.add(i + 1))
    gravar.mudar('tentativas', tentativa.id, { respostas, conferir: [...conferir].sort((a, b) => a - b), paginaDe })
    return
  }

  if (t.tipo === 'transcrever') {
    const imagens = await paginas(ctx, prova, t.numeros)
    const r = await pedirComCache(modelo, [{ type: 'text', text: PEDIDO_TRANSCRICAO }, ...imagens], ESQUEMA_TRANSCRICAO, chave)
    const lidas = lerTranscricao(r, prova.total)
    if (!lidas.length) return
    const atuais = (await ler<{ itens: Questao[] }>(gravar, 'questoes', prova.id))?.itens ?? []
    const mapa = new Map(atuais.map((q) => [q.numero, q]))
    for (const q of lidas) {
      const antes = mapa.get(q.numero)
      // Questão partida entre dois pedidos: junta as partes.
      mapa.set(
        q.numero,
        antes && Object.keys(antes.alternativas).length < 4 && !antes.enunciado.includes(q.enunciado)
          ? { ...q, enunciado: `${antes.enunciado} ${q.enunciado}`, alternativas: { ...antes.alternativas, ...q.alternativas } }
          : antes && Object.keys(antes.alternativas).length >= Object.keys(q.alternativas).length
            ? antes
            : q,
      )
    }
    const itens = [...mapa.values()].sort((a, b) => a.numero - b.numero)
    gravar.documento(`questoes/${prova.id}`, { itens }, false)
    const classificacao = Array.from({ length: prova.total }, (_, i) => {
      const q = mapa.get(i + 1)
      return prova.classificacao[i] ?? (q ? classificarPorPalavras(q.enunciado, Object.values(q.alternativas)) : null)
    })
    gravar.mudar('provas', prova.id, {
      temTexto: true,
      classificacao,
      tamanhoMedio: Math.round(itens.reduce((s, q) => s + q.enunciado.length, 0) / itens.length),
    })
    return
  }

  const texto = (await ler<{ itens: Questao[] }>(gravar, 'questoes', prova.id))?.itens ?? []
  const questoes = texto.filter((q) => t.numeros.includes(q.numero))
  if (!questoes.length) throw new ErroIa('resposta', 'Estas questões não têm o texto do enunciado.')

  if (t.tipo === 'classificar') {
    const r = await pedirComCache(modelo, [{ type: 'text', text: pedidoClassificacao(questoes) }], ESQUEMA_CLASSIFICACAO, chave)
    const lidas = lerClassificacao(r)
    if (!lidas.size) throw new ErroIa('resposta', 'A IA não classificou estas questões.')
    // Relê a prova: outro grupo pode ter gravado enquanto este esperava.
    const atual = (await ler<Prova>(gravar, 'provas', prova.id)) ?? prova
    gravar.mudar('provas', prova.id, {
      classificacao: atual.classificacao.map((c, i) => (c?.origem === 'manual' ? c : (lidas.get(i + 1) ?? c))),
    })
    return
  }

  const tentativa = t.tentativaId ? await ler<Tentativa>(gravar, 'tentativas', t.tentativaId) : null
  if (!tentativa) return
  const r = await pedirComCache(
    modelo,
    [{ type: 'text', text: pedidoExplicacoes(prova, questoes, tentativa.respostas) }],
    ESQUEMA_EXPLICACOES,
    chave,
  )
  const lidas = lerExplicacoes(r, t.numeros)
  if (!lidas.length) throw new ErroIa('resposta', 'A IA não explicou estas questões.')
  gravar.documento(`explicacoes/${prova.id}`, {
    itens: Object.fromEntries(lidas.map((l) => [String(l.numero), l.explicacao])),
  })
  for (const l of lidas) {
    const c = prova.classificacao[l.numero - 1]
    for (const [i, card] of l.cards.entries()) {
      const id = `ia-${prova.id}-${l.numero}-${i}`
      // Não passa por cima de um card já aprovado ou editado.
      if (await ler<Card>(gravar, 'cards', id)) continue
      gravar.salvar('cards', {
        ...card,
        id,
        area: c?.area ?? 'cm',
        tema: c?.tema ?? null,
        status: 'rascunho',
        origem: 'ia',
        provaId: prova.id,
        questao: l.numero,
        fsrs: null,
        venceEm: 0,
        criadoEm: Date.now(),
      })
    }
  }
}

let rodando = false
const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** Limites gratuitos por minuto observados: ~5 no Flash e ~15 no Flash-Lite. */
const intervaloEntre = (modelo: string) => (modelo.includes('lite') ? 4_500 : 13_000)

/** Processa a fila deste aparelho até acabar, cair a conexão ou esgotar a cota. */
export async function processarFila(ctx: ContextoFila, deveParar: () => boolean): Promise<void> {
  if (rodando) return
  rodando = true
  try {
    const uid = ctx.gravar.uid
    // Interrompidas por um fechamento do app voltam para a espera.
    await banco.tarefas.where('uid').equals(uid).and((t) => t.status === 'fazendo').modify({ status: 'espera' })
    while (!deveParar() && navigator.onLine) {
      const espera = (await banco.tarefas.where('uid').equals(uid).and((t) => t.status === 'espera').sortBy('criadoEm')).filter(
        (t) => pausadoAte(modeloDaTarefa(t, ctx.prefs)) <= Date.now(),
      )
      const t = espera[0]
      if (!t) break
      const modelo = modeloDaTarefa(t, ctx.prefs)
      await banco.tarefas.update(t.id, { status: 'fazendo' })
      try {
        await executar(t, ctx)
        await banco.tarefas.delete(t.id)
        if (espera.length > 1) await esperar(intervaloEntre(modelo))
      } catch (erro) {
        const e = erro instanceof ErroIa ? erro : new ErroIa('resposta', erro instanceof Error ? erro.message : 'Erro inesperado')
        if (e.tipo === 'cota-dia') {
          localStorage.setItem(chavePausa(modelo), String(proximaCota(new Date())))
          await banco.tarefas.update(t.id, { status: 'espera', erro: e.message })
        } else if (e.tipo === 'chave') {
          await banco.tarefas.update(t.id, { status: 'espera', erro: e.message })
          break
        } else {
          // Resposta ruim não pode ficar no cache, senão a nova tentativa repete o erro.
          if (e.tipo === 'resposta') await banco.cache.delete(`${t.id}|${modelo}`)
          const tentativas = t.tentativas + 1
          // Vários "muitas chamadas" seguidos, na prática, são a cota do dia.
          if (e.tipo === 'cota-minuto' && tentativas >= MAX_TENTATIVAS) {
            localStorage.setItem(chavePausa(modelo), String(proximaCota(new Date())))
            await banco.tarefas.update(t.id, { status: 'espera', tentativas: 0, erro: e.message })
            continue
          }
          const desiste = e.tipo === 'resposta' && tentativas >= 2
          await banco.tarefas.update(t.id, { status: desiste ? 'erro' : 'espera', tentativas, erro: e.message })
          if (e.tipo === 'rede' && tentativas >= MAX_TENTATIVAS) break
          if (!desiste) await esperar(Math.min(60_000, 8_000 * 2 ** (tentativas - 1)))
        }
      }
    }
    // Cache velho não serve mais.
    await banco.cache.where('em').below(Date.now() - 30 * 86_400_000).delete()
  } finally {
    rodando = false
  }
}
