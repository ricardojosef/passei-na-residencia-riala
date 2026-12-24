import { doc, getDocs, writeBatch } from 'firebase/firestore'
import { TODAS_COLECOES, type Gravador } from './colecoes'
import { verificarPendencias } from './sincronizacao'

export interface Backup {
  app: 'riala'
  versao: 1
  em: string
  colecoes: Record<string, Record<string, Record<string, unknown>>>
}

const DATA = '__data'

/** Timestamps do Firestore viram texto no JSON e voltam a ser datas na importação. */
export function paraJson(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(paraJson)
  if (v && typeof v === 'object') {
    if ('toDate' in v && typeof v.toDate === 'function') return { [DATA]: (v.toDate() as Date).toISOString() }
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, paraJson(x)]))
  }
  return v
}

export function deJson(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(deJson)
  if (v && typeof v === 'object') {
    if (DATA in v) return new Date(String((v as Record<string, unknown>)[DATA]))
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deJson(x)]))
  }
  return v
}

/** Tudo da conta, sem os PDFs (só a lista deles). A chave do Gemini nunca passa por aqui: ela não está no Firestore. */
export async function exportarBackup(gravar: Gravador): Promise<Backup> {
  const colecoes: Backup['colecoes'] = {}
  for (const nome of TODAS_COLECOES) {
    const s = await getDocs(gravar.colecao(nome))
    colecoes[nome] = Object.fromEntries(s.docs.map((d) => [d.id, paraJson(d.data()) as Record<string, unknown>]))
  }
  return { app: 'riala', versao: 1, em: new Date().toISOString(), colecoes }
}

export function validarBackup(dados: unknown): Backup {
  const b = dados as Partial<Backup> | null
  if (!b || typeof b !== 'object' || b.app !== 'riala' || b.versao !== 1 || !b.colecoes || typeof b.colecoes !== 'object') {
    throw new Error('Este arquivo não é um backup deste app.')
  }
  return b as Backup
}

/** Nunca se sobrescrevem: são o histórico. */
const SO_ACRESCIMO = ['revisoes', 'sessoes']

export async function importarBackup(gravar: Gravador, backup: Backup, substituir: boolean): Promise<number> {
  const pendentes: { nome: string; id: string; dados: unknown }[] = []
  for (const nome of TODAS_COLECOES) {
    const vindos = Object.entries(backup.colecoes[nome] ?? {})
    if (vindos.length === 0) continue
    const existentes = new Set((await getDocs(gravar.colecao(nome))).docs.map((d) => d.id))
    for (const [id, dados] of vindos) {
      if (nome === 'config' && id === 'meta') continue
      if (existentes.has(id) && (!substituir || SO_ACRESCIMO.includes(nome) || nome === 'pdfs')) continue
      pendentes.push({
        nome,
        id,
        dados: nome === 'pdfs' ? { ...(dados as object), status: 'removido-da-nuvem' } : deJson(dados),
      })
    }
  }
  // Lotes pequenos: provas com texto podem ser grandes.
  for (let i = 0; i < pendentes.length; i += 40) {
    const lote = writeBatch(gravar.db)
    for (const p of pendentes.slice(i, i + 40)) lote.set(doc(gravar.colecao(p.nome), p.id), p.dados as object)
    lote.commit().catch((erro: unknown) => console.error('Falha ao importar', erro))
  }
  verificarPendencias(gravar.db)
  return pendentes.length
}

export function baixarArquivo(nome: string, conteudo: string, tipo: string) {
  const url = URL.createObjectURL(new Blob([conteudo], { type: tipo }))
  const a = document.createElement('a')
  a.href = url
  a.download = nome
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
