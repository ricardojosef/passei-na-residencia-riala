/**
 * Datas e horas sempre no fuso de São Paulo, independentemente do fuso do aparelho.
 * Datas de calendário circulam como texto "AAAA-MM-DD" para não sofrer com fuso.
 */
export const FUSO = 'America/Sao_Paulo'

interface PartesData {
  ano: number
  mes: number
  dia: number
  hora: number
  minuto: number
}

const formatador = new Intl.DateTimeFormat('en-US', {
  timeZone: FUSO,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

export function partesEmSaoPaulo(instante: Date): PartesData {
  const valores: Record<string, number> = {}
  for (const parte of formatador.formatToParts(instante)) {
    if (parte.type !== 'literal') valores[parte.type] = Number(parte.value)
  }
  return {
    ano: valores.year ?? 0,
    mes: valores.month ?? 0,
    dia: valores.day ?? 0,
    hora: valores.hour ?? 0,
    minuto: valores.minute ?? 0,
  }
}

function doisDigitos(n: number): string {
  return String(n).padStart(2, '0')
}

/** Data de calendário em São Paulo, no formato AAAA-MM-DD. */
export function dataLocal(instante: Date): string {
  const p = partesEmSaoPaulo(instante)
  return `${p.ano}-${doisDigitos(p.mes)}-${doisDigitos(p.dia)}`
}

function paraDiaUtc(data: string): Date {
  const [ano, mes, dia] = data.split('-').map(Number)
  if (!ano || !mes || !dia) throw new Error(`Data inválida: ${data}`)
  return new Date(Date.UTC(ano, mes - 1, dia))
}

function deDiaUtc(d: Date): string {
  return `${d.getUTCFullYear()}-${doisDigitos(d.getUTCMonth() + 1)}-${doisDigitos(d.getUTCDate())}`
}

/** Soma dias a uma data de calendário (pode ser negativo). */
export function somarDias(data: string, dias: number): string {
  const d = paraDiaUtc(data)
  d.setUTCDate(d.getUTCDate() + dias)
  return deDiaUtc(d)
}

/** Dias de calendário de `de` até `ate` (positivo se `ate` for depois). */
export function diasEntre(de: string, ate: string): number {
  return Math.round((paraDiaUtc(ate).getTime() - paraDiaUtc(de).getTime()) / 86_400_000)
}

/** Segunda-feira da semana da data (a semana de estudo vai de segunda a domingo). */
export function inicioDaSemana(data: string): string {
  const diaDaSemana = paraDiaUtc(data).getUTCDay() // 0 = domingo
  const voltar = (diaDaSemana + 6) % 7
  return somarDias(data, -voltar)
}
