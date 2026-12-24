import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PREFERENCIAS_PADRAO, type Prova } from '../dominio/tipos'
import type { Gravador } from '../dados/colecoes'
import { AREAS } from '../dominio/taxonomia'

const docs = new Map<string, Record<string, unknown>>()
vi.mock('firebase/firestore', () => ({
  doc: (colecao: string, id: string) => `${colecao}/${id}`,
  getDoc: (ref: string) => Promise.resolve({ exists: () => docs.has(ref), data: () => docs.get(ref) }),
}))
vi.mock('../pdf/documento', () => ({ abrirPdf: vi.fn(), paginaEmJpeg: vi.fn() }))
const memoria = new Map<string, string>()
vi.stubGlobal('localStorage', {
  getItem: (k: string) => memoria.get(k) ?? null,
  setItem: (k: string, v: string) => void memoria.set(k, v),
  removeItem: (k: string) => void memoria.delete(k),
})
vi.stubGlobal('window', new EventTarget())
vi.stubGlobal('navigator', { onLine: true })

const { banco } = await import('../local/banco')
const { pedirClassificacao, processarFila } = await import('./fila')

const TEMA = AREAS[0]!.temas[0]!.id
const gravar = {
  uid: 'u',
  colecao: (n: string) => n,
  mudar: (c: string, id: string, d: object) => void docs.set(`${c}/${id}`, { ...docs.get(`${c}/${id}`), ...d }),
} as unknown as Gravador
const ctx = { gravar, prefs: PREFERENCIAS_PADRAO, baixarPdf: vi.fn() }
const resposta = (status: number, corpo: unknown) => Promise.resolve(new Response(JSON.stringify(corpo), { status }))
const classificou = (questao: number) =>
  resposta(200, {
    steps: [
      { type: 'model_output', content: [{ type: 'text', text: JSON.stringify({ itens: [{ questao, tema: TEMA, subtema: '', tipo: 'exame' }] }) }] },
    ],
  })

describe('fila da IA', () => {
  beforeEach(async () => {
    docs.clear()
    memoria.clear()
    memoria.set('riala.gemini.chave', 'chave-ficticia')
    await banco.tarefas.clear()
    await banco.cache.clear()
    docs.set('provas/p', { id: 'p', total: 2, classificacao: [null, null] })
    docs.set('questoes/p', { itens: [1, 2].map((numero) => ({ numero, enunciado: 'Fictícia', alternativas: { A: 'a' } })) })
  })

  it('para na cota do dia e retoma de onde parou, sem perder o pedido', async () => {
    await pedirClassificacao('u', 'p', [1])
    vi.stubGlobal('fetch', () => resposta(429, { error: { code: 'quota_exceeded' } }))
    await processarFila(ctx, () => false)
    expect(await banco.tarefas.toArray()).toMatchObject([{ status: 'espera', numeros: [1] }])

    // Ainda pausada: nem chama a API.
    const chamadas = vi.fn(() => classificou(1))
    vi.stubGlobal('fetch', chamadas)
    await processarFila(ctx, () => false)
    expect(chamadas).not.toHaveBeenCalled()

    memoria.delete(`riala.ia.pausa.${PREFERENCIAS_PADRAO.modeloTexto}`)
    await processarFila(ctx, () => false)
    expect(chamadas).toHaveBeenCalledTimes(1)
    expect(await banco.tarefas.count()).toBe(0)
    expect((docs.get('provas/p') as unknown as Prova).classificacao[0]).toMatchObject({ tema: TEMA, origem: 'ia' })
  })

  it('retoma um pedido interrompido pelo fechamento do app', async () => {
    await pedirClassificacao('u', 'p', [2])
    await banco.tarefas.toCollection().modify({ status: 'fazendo' })
    vi.stubGlobal('fetch', () => classificou(2))
    await processarFila(ctx, () => false)
    expect(await banco.tarefas.count()).toBe(0)
  })

  it('a chave viaja só no cabeçalho e não fica no banco local', async () => {
    await pedirClassificacao('u', 'p', [1])
    const chamada = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(() => classificou(1))
    vi.stubGlobal('fetch', chamada)
    await processarFila(ctx, () => false)
    const [url, init] = chamada.mock.calls[0]!
    expect(url + String(init.body)).not.toContain('chave-ficticia')
    expect(JSON.stringify(await banco.cache.toArray())).not.toContain('chave-ficticia')
  })

  it('não troca uma classificação feita à mão', async () => {
    const manual = { area: 'cg', tema: null, tipo: 'conceito', origem: 'manual' }
    docs.set('provas/p', { id: 'p', total: 2, classificacao: [manual, null] })
    await pedirClassificacao('u', 'p', [1])
    vi.stubGlobal('fetch', () => classificou(1))
    await processarFila(ctx, () => false)
    expect((docs.get('provas/p') as unknown as Prova).classificacao[0]).toEqual(manual)
  })
})
