/**
 * Cliente do Gemini, direto do navegador (API de Interações).
 * Não enviar o cabeçalho Api-Revision: a API o recusa em chamadas vindas do navegador (CORS).
 */
const BASE = 'https://generativelanguage.googleapis.com/v1beta'
const CHAVE_LOCAL = 'riala.gemini.chave'

/** A chave fica só neste aparelho. Nunca vai para Firestore, backup ou logs. */
export const lerChave = () => localStorage.getItem(CHAVE_LOCAL) ?? ''
export function salvarChave(chave: string) {
  if (chave.trim()) localStorage.setItem(CHAVE_LOCAL, chave.trim())
  else localStorage.removeItem(CHAVE_LOCAL)
  window.dispatchEvent(new Event('riala-chave'))
}

export type TipoErroIa = 'chave' | 'cota-minuto' | 'cota-dia' | 'rede' | 'resposta'
export class ErroIa extends Error {
  readonly tipo: TipoErroIa
  constructor(tipo: TipoErroIa, mensagem: string) {
    super(mensagem)
    this.tipo = tipo
  }
}

export type Parte = { type: 'text'; text: string } | { type: 'image'; data: string; mime_type: string }
export type Esquema = Record<string, unknown>

/** O corpo do erro muda conforme a API: texto ("quota_exceeded") ou objeto do Google RPC. */
export function interpretarErro(status: number, corpo: unknown): ErroIa {
  const texto = JSON.stringify(corpo ?? '')
  if (status === 401 || status === 403 || /API_KEY_INVALID|API key not valid/i.test(texto)) {
    return new ErroIa('chave', 'A chave não foi aceita. Confira em Mais → Inteligência artificial.')
  }
  if (status === 429) {
    return /quota_exceeded|PerDay|per day|daily/i.test(texto)
      ? new ErroIa('cota-dia', 'O limite gratuito de hoje acabou.')
      : new ErroIa('cota-minuto', 'Muitas chamadas em pouco tempo.')
  }
  if (status >= 500) return new ErroIa('rede', 'O serviço do Gemini está fora do ar no momento.')
  const mensagem = /"message":"((?:[^"\\]|\\.)*)"/.exec(texto)?.[1]
  return new ErroIa('resposta', mensagem?.slice(0, 200) ?? `O Gemini recusou o pedido (${status}).`)
}

async function chamar(caminho: string, init: RequestInit, chave: string): Promise<unknown> {
  let r: Response
  try {
    r = await fetch(`${BASE}/${caminho}`, { ...init, headers: { ...init.headers, 'x-goog-api-key': chave } })
  } catch {
    throw new ErroIa('rede', 'Sem conexão com o Gemini.')
  }
  const corpo: unknown = await r.json().catch(() => null)
  if (!r.ok) throw interpretarErro(r.status, corpo)
  return corpo
}

type Conteudo = { type?: string; text?: string }

/** Junta o texto da resposta final, ignorando o raciocínio. */
export function textoDaResposta(corpo: unknown): string {
  const c = corpo as {
    steps?: { type?: string; content?: Conteudo[] }[]
    outputs?: Conteudo[]
    status?: string
  } | null
  const partes = [
    ...(c?.steps ?? []).filter((s) => s.type === 'model_output').flatMap((s) => s.content ?? []),
    ...(c?.outputs ?? []),
  ]
  return partes.filter((p) => p.type === 'text').map((p) => p.text ?? '').join('')
}

export async function pedirJson(modelo: string, partes: Parte[], esquema: Esquema, chave = lerChave()): Promise<unknown> {
  if (!chave) throw new ErroIa('chave', 'Cadastre a chave do Gemini em Mais → Inteligência artificial.')
  const corpo = await chamar(
    'interactions',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: modelo,
        input: partes,
        // Sem guardar a conversa no servidor.
        store: false,
        response_format: { type: 'text', mime_type: 'application/json', schema: esquema },
      }),
    },
    chave,
  )
  const texto = textoDaResposta(corpo)
  try {
    return JSON.parse(texto.replace(/^```(?:json)?\s*|\s*```$/g, ''))
  } catch {
    throw new ErroIa('resposta', 'A IA respondeu fora do formato esperado.')
  }
}

/** Serve também para testar a chave: não gasta cota de geração. */
export async function listarModelos(chave = lerChave()): Promise<string[]> {
  const corpo = (await chamar('models?pageSize=200', { method: 'GET' }, chave)) as { models?: { name?: string }[] }
  return (corpo.models ?? [])
    .map((m) => (m.name ?? '').replace(/^models\//, ''))
    .filter((n) => /^gemini-.*flash/.test(n) && !/image|tts|live|audio|embedding|translate/.test(n))
    .sort()
    .reverse()
}
