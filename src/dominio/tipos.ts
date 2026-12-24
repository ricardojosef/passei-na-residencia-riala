import type { RespostaGabarito } from './gabarito'
import type { Classificacao } from './taxonomia'

export const INSTITUICOES = {
  einstein: 'Einstein',
  enamed: 'ENAMED',
  sussp: 'SUS-SP',
  unesp: 'UNESP',
  sirio: 'Sírio-Libanês',
  outra: 'Outra',
} as const
export type Instituicao = keyof typeof INSTITUICOES

export type RegraAnuladas = 'ponto' | 'excluir'

/** Metadados da prova. O texto das questões fica em `questoes/{provaId}`, para esta lista ser leve. */
export interface Prova {
  id: string
  titulo: string
  instituicao: Instituicao
  ano: number
  banca: string
  caderno: string
  alternativas: 4 | 5
  total: number
  duracaoMin: number
  gabarito: RespostaGabarito[]
  gabaritoStatus: 'sem' | 'preliminar' | 'definitivo'
  regraAnuladas: RegraAnuladas
  /** Guardada para a reta final: o app avisa antes de abrir as questões. */
  reservada: boolean
  /** Uma posição por questão. */
  classificacao: (Classificacao | null)[]
  /** Média de caracteres do enunciado. */
  tamanhoMedio: number
  temTexto: boolean
  pdfId?: string
  criadoEm: number
}

export interface Questao {
  numero: number
  enunciado: string
  alternativas: Record<string, string>
}

export const MOTIVOS = {
  'nao-sabia': 'Não sabia',
  esqueci: 'Sabia e esqueci',
  interpretei: 'Interpretei mal',
  'entre-duas': 'Fiquei entre duas',
  desatencao: 'Desatenção',
  tempo: 'Faltou tempo',
  chutei: 'Chutei',
} as const
export type Motivo = keyof typeof MOTIVOS

export interface Tentativa {
  id: string
  provaId: string
  /** Data de calendário (AAAA-MM-DD) em São Paulo. */
  data: string
  status: 'aberta' | 'corrigida'
  modo: 'grade' | 'pencil' | 'simulado'
  /** '' = em branco. */
  respostas: string[]
  /** Números das questões marcadas "em dúvida". */
  duvidas: number[]
  /** Questões que a IA leu com dúvida e ainda precisam de conferência. */
  conferir: number[]
  /** Página do PDF em que a IA leu cada questão, para conferir ao lado. */
  paginaDe?: Record<string, number>
  motivos: Record<string, Motivo>
  resolvidas: number[]
  minutos?: number
  /** Simulado: momento de início e tempo acumulado antes da última pausa. */
  relogio?: { inicio: number | null; acumuladoMs: number }
  criadoEm: number
}

/** Registro rápido (MedCel ou outra fonte): um lote de questões de um tema. */
export interface RegistroQuestoes {
  id: string
  data: string
  area: string
  tema: string | null
  quantidade: number
  acertos: number
  minutos: number
  origem: string
  criadoEm: number
}

export const CATEGORIAS = {
  questoes: 'Questões',
  revisao: 'Revisão',
  teoria: 'Teoria',
  simulado: 'Simulado',
  correcao: 'Correção',
} as const
export type Categoria = keyof typeof CATEGORIAS

/** Só de acréscimo: para corrigir um lançamento, grava-se outro que o anula. */
export interface Sessao {
  id: string
  data: string
  categoria: Categoria
  area?: string
  tema?: string
  minutos: number
  origem: 'cronometro' | 'manual' | 'simulado'
  criadoEm: number
  anula?: string
}

export interface Card {
  id: string
  tipo: 'pergunta' | 'lacuna'
  frente: string
  verso: string
  area: string
  tema: string | null
  status: 'rascunho' | 'ativo' | 'suspenso'
  origem: 'ia' | 'manual'
  provaId?: string
  questao?: number
  /** Estado do FSRS com datas em milissegundos; null = nunca revisado. */
  fsrs: Record<string, unknown> | null
  venceEm: number
  criadoEm: number
}

/** Só de acréscimo. */
export interface Revisao {
  id: string
  cardId: string
  nota: 1 | 2 | 3 | 4
  data: string
  nova: boolean
  em: number
}

export interface Explicacao {
  testava: string
  porqueCorreta: string
  porqueErrada: string
  pista: string
  regra: string
  diretriz: string
  divergencia: boolean
  /** Texto da pessoa; se existir, prevalece sobre o da IA. */
  editada?: string
  marcadaErrada?: boolean
  em: number
}

export interface PdfInfo {
  id: string
  nome: string
  tamanho: number
  partes: number
  sha256: string
  status: 'enviando' | 'completo' | 'so-no-aparelho' | 'removido-da-nuvem'
  versao: 'original' | 'anotado'
  provaId?: string
  criadoEm: number
}

export interface Pesos {
  /** Quanto uma questão de prova VUNESP vale em relação às demais. */
  vunesp: number
  /** Dias para um erro antigo perder metade do peso. */
  meiaVidaDias: number
  /** Quanto o tempo sem revisar aumenta a prioridade (0 = nada, 1 = até dobrar). */
  tempo: number
}

export interface Preferencias {
  metaSemanalMin: number
  limiteDiarioMin: number
  divisao: { questoes: number; revisao: number; teoria: number }
  plantoes: string[]
  metaEinstein: number
  corteEinstein: number
  novosPorDia: number
  destinoCards: 'app' | 'anki'
  pesos: Pesos
  modeloVisao: string
  modeloTexto: string
  ultimoBackup: number | null
}

export const PREFERENCIAS_PADRAO: Preferencias = {
  metaSemanalMin: 14 * 60,
  limiteDiarioMin: 180,
  divisao: { questoes: 50, revisao: 25, teoria: 25 },
  plantoes: [],
  metaEinstein: 75,
  corteEinstein: 52.7,
  novosPorDia: 15,
  destinoCards: 'app',
  pesos: { vunesp: 1.5, meiaVidaDias: 60, tempo: 1 },
  modeloVisao: 'gemini-3.8-flash',
  modeloTexto: 'gemini-3.5-flash-lite',
  ultimoBackup: null,
}

export interface Estacao {
  id: string
  titulo: string
  tipo: 'clinica' | 'habilidade' | 'artigo'
  minutos: number
  cenario: string
  itens: string[]
  treinos: { data: string; feitos: number; total: number; nota: string }[]
}

export interface ItemCurriculo {
  id: string
  titulo: string
  tipo: string
  status: 'planejado' | 'andamento' | 'concluido'
  prazo: string
  comprovante: string
  criadoEm: number
}

export interface SimuladoPlanejado {
  id: string
  data: string
  instituicao: Instituicao
  feito: boolean
}

export interface ReferenciaProva {
  instituicao: Instituicao
  questoes: string
  alternativas: string
  duracao: string
  etapas: string
  ultimaAplicacao: string
  dataProxima: string
  fonte: string
  status: 'confirmado' | 'a-confirmar'
}
