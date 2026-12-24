import { DefaultScheduler, Rating } from 'ts-fsrs'
import { nomeArea, nomeTema } from './taxonomia'
import { dataLocal } from './tempo'
import type { Card, Revisao } from './tipos'

export type NotaCard = Revisao['nota']
export const NOTAS: { nota: NotaCard; rotulo: string }[] = [
  { nota: 1, rotulo: 'Errei' },
  { nota: 2, rotulo: 'Difícil' },
  { nota: 3, rotulo: 'Bom' },
  { nota: 4, rotulo: 'Fácil' },
]
const GRAUS = { 1: Rating.Again, 2: Rating.Hard, 3: Rating.Good, 4: Rating.Easy } as const

const criarAgendador = () => DefaultScheduler({ version: 'FSRS-7' })
let agendador: ReturnType<typeof criarAgendador> | null = null
const obterAgendador = () => (agendador ??= criarAgendador())

type CardFsrs = ReturnType<Awaited<ReturnType<typeof criarAgendador>>['newCard']>

/** Datas viram milissegundos, para o Firestore e o backup em JSON. */
const guardar = (c: object): Record<string, unknown> =>
  Object.fromEntries(Object.entries(c).map(([k, v]) => [k, v instanceof Date ? { ms: v.getTime() } : v]))
const abrir = (c: Record<string, unknown>) =>
  Object.fromEntries(
    Object.entries(c).map(([k, v]) => [k, v && typeof v === 'object' && 'ms' in v ? new Date(Number(v.ms)) : v]),
  ) as unknown as CardFsrs

export interface Agendamento {
  fsrs: Record<string, unknown>
  venceEm: number
}

export async function agendar(card: Pick<Card, 'fsrs'>, nota: NotaCard, agora: Date): Promise<Agendamento> {
  const a = await obterAgendador()
  const atual = card.fsrs ? abrir(card.fsrs) : a.newCard({ now: agora })
  const { card: novo } = a.review({ card: atual, grade: GRAUS[nota], now: agora })
  return { fsrs: guardar(novo), venceEm: novo.dueAt.getTime() }
}

/** Quando o card volta, para cada botão. */
export async function preverIntervalos(card: Pick<Card, 'fsrs'>, agora: Date): Promise<Record<NotaCard, string>> {
  const pares = await Promise.all(
    NOTAS.map(async ({ nota }) => [nota, intervalo((await agendar(card, nota, agora)).venceEm - agora.getTime())] as const),
  )
  return Object.fromEntries(pares) as Record<NotaCard, string>
}

export function intervalo(ms: number): string {
  const min = Math.max(1, Math.round(ms / 60_000))
  if (min < 60) return `${min} min`
  const h = Math.round(min / 60)
  if (h < 24) return `${h} h`
  const d = Math.round(h / 24)
  if (d < 45) return d === 1 ? '1 dia' : `${d} dias`
  const m = Math.round(d / 30)
  return m < 12 ? `${m} ${m === 1 ? 'mês' : 'meses'}` : `${(d / 365).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} anos`
}

/** Fila de hoje: vencidos primeiro, depois novos até o limite diário. */
export function filaDeHoje(
  cards: readonly Card[],
  revisoesDeHoje: readonly Revisao[],
  novosPorDia: number,
  agora: Date,
): { vencidos: Card[]; novos: Card[] } {
  const ativos = cards.filter((c) => c.status === 'ativo')
  const hoje = dataLocal(agora)
  const novosJaVistos = new Set(revisoesDeHoje.filter((r) => r.nova && r.data === hoje).map((r) => r.cardId)).size
  return {
    vencidos: ativos
      .filter((c) => c.fsrs && (c.venceEm <= agora.getTime() || dataLocal(new Date(c.venceEm)) <= hoje))
      .sort((a, b) => a.venceEm - b.venceEm),
    novos: ativos
      .filter((c) => !c.fsrs)
      .sort((a, b) => a.criadoEm - b.criadoEm)
      .slice(0, Math.max(0, novosPorDia - novosJaVistos)),
  }
}

const LACUNA = /\{\{(.+?)\}\}/g
export const temLacuna = (texto: string) => /\{\{.+?\}\}/.test(texto)
export const esconderLacunas = (texto: string) => texto.replace(LACUNA, '[…]')
export const mostrarLacunas = (texto: string) => texto.replace(LACUNA, '$1')

const html = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\t/g, ' ').replace(/\r?\n/g, '<br>')
const etiqueta = (s: string) => s.replace(/[^\p{L}\p{N}]+/gu, '_').replace(/^_|_$/g, '')

/** Arquivo de texto do Anki. Um arquivo por tipo de nota, porque o nome do tipo muda com o idioma do Anki. */
export function exportarAnki(cards: readonly Card[], tipo: Card['tipo']): string {
  const linhas = cards
    .filter((c) => c.tipo === tipo)
    .map((c) => {
      const tag = `${etiqueta(nomeArea(c.area))}::${etiqueta(nomeTema(c.tema))}`
      const frente = tipo === 'lacuna' ? html(c.frente).replace(LACUNA, '{{c1::$1}}') : html(c.frente)
      return [frente, html(c.verso), tag].join('\t')
    })
  return ['#separator:tab', '#html:true', '#tags column:3', ...linhas].join('\n') + '\n'
}
