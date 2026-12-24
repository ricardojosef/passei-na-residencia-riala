import { resultadoDaQuestao } from './correcao'
import { acharArea, acharTema, AREAS, type TipoQuestao } from './taxonomia'
import { diasEntre } from './tempo'
import type { Card, Motivo, Pesos, Prova, RegistroQuestoes, Sessao, Tentativa } from './tipos'

export const MINIMO_PROVAS = 3

export interface PerfilEinstein {
  provas: number
  /** Questões classificadas nas provas importadas. */
  questoes: number
  porTema: Record<string, { questoes: number; provas: number }>
  porArea: Record<string, number>
  porTipo: Partial<Record<TipoQuestao, number>>
  tamanhoMedio: number
  amostraPequena: boolean
}

/** Tudo vem das provas do Einstein que a pessoa importou. Nada de estatística de fora. */
export function montarPerfil(provas: readonly Prova[]): PerfilEinstein {
  const doEinstein = provas.filter((p) => p.instituicao === 'einstein' && p.classificacao.some(Boolean))
  const porTema: PerfilEinstein['porTema'] = {}
  const porArea: Record<string, number> = {}
  const porTipo: PerfilEinstein['porTipo'] = {}
  let questoes = 0
  for (const p of doEinstein) {
    const temasDaProva = new Set<string>()
    for (const c of p.classificacao) {
      if (!c) continue
      questoes += 1
      porArea[c.area] = (porArea[c.area] ?? 0) + 1
      porTipo[c.tipo] = (porTipo[c.tipo] ?? 0) + 1
      if (!c.tema) continue
      const t = (porTema[c.tema] ??= { questoes: 0, provas: 0 })
      t.questoes += 1
      if (!temasDaProva.has(c.tema)) t.provas += 1
      temasDaProva.add(c.tema)
    }
  }
  const tamanhos = doEinstein.filter((p) => p.tamanhoMedio > 0).map((p) => p.tamanhoMedio)
  return {
    provas: doEinstein.length,
    questoes,
    porTema,
    porArea,
    porTipo,
    tamanhoMedio: tamanhos.length ? tamanhos.reduce((a, b) => a + b, 0) / tamanhos.length : 0,
    amostraPequena: doEinstein.length < MINIMO_PROVAS,
  }
}

export type Frequencia = 'frequente' | 'ocasional' | 'raro' | 'sem-dados'

/** Frequente: em média 1 questão ou mais por prova. Raro: não apareceu. */
export function frequenciaDoTema(perfil: PerfilEinstein, tema: string | null | undefined): Frequencia {
  if (!tema || perfil.provas === 0) return 'sem-dados'
  const media = (perfil.porTema[tema]?.questoes ?? 0) / perfil.provas
  if (media >= 1) return 'frequente'
  return media > 0 ? 'ocasional' : 'raro'
}

/** Desconhecimento pesa mais que desatenção. Sem motivo marcado, conta como conteúdo. */
const PESO_MOTIVO: Record<Motivo, number> = {
  'nao-sabia': 1,
  esqueci: 1,
  chutei: 0.9,
  'entre-duas': 0.8,
  interpretei: 0.6,
  tempo: 0.5,
  desatencao: 0.4,
}

interface Desempenho {
  /** Somas ponderadas (recência, banca, motivo). */
  peso: number
  erro: number
  /** Contagem simples, para explicar na tela. */
  questoes: number
  erros: number
  ultimoContato: string | null
}

export interface DadosEstudo {
  provas: readonly Prova[]
  tentativas: readonly Tentativa[]
  registros: readonly RegistroQuestoes[]
  sessoes: readonly Sessao[]
  cards: readonly Card[]
}

export function desempenhoPorTema(dados: DadosEstudo, hoje: string, pesos: Pesos): Record<string, Desempenho> {
  const saida: Record<string, Desempenho> = {}
  const pegar = (tema: string) =>
    (saida[tema] ??= { peso: 0, erro: 0, questoes: 0, erros: 0, ultimoContato: null })
  const tocar = (tema: string, data: string) => {
    const d = pegar(tema)
    if (!d.ultimoContato || data > d.ultimoContato) d.ultimoContato = data
    return d
  }
  const recencia = (data: string) => 0.5 ** (Math.max(0, diasEntre(data, hoje)) / Math.max(1, pesos.meiaVidaDias))
  const provas = new Map(dados.provas.map((p) => [p.id, p]))

  for (const t of dados.tentativas) {
    const prova = provas.get(t.provaId)
    if (!prova || t.status !== 'corrigida') continue
    const banca = prova.banca.toUpperCase().includes('VUNESP') ? pesos.vunesp : 1
    for (let i = 0; i < prova.total; i++) {
      const tema = prova.classificacao[i]?.tema
      if (!tema) continue
      const r = resultadoDaQuestao(prova.gabarito[i], t.respostas[i])
      if (r === 'anulada' || r === 'sem-gabarito') continue
      const motivo = t.motivos[i + 1]
      const d = tocar(tema, t.data)
      const peso = recencia(t.data) * banca
      d.peso += peso
      d.questoes += 1
      if (r === 'certa') {
        // Acertar no chute não é saber.
        if (motivo === 'chutei') d.erro += peso * 0.5
      } else {
        d.erro += peso * (motivo ? PESO_MOTIVO[motivo] : 1)
        d.erros += 1
      }
    }
  }
  for (const r of dados.registros) {
    if (!r.tema || r.quantidade <= 0) continue
    const d = tocar(r.tema, r.data)
    const peso = recencia(r.data)
    d.peso += peso * r.quantidade
    d.erro += peso * (r.quantidade - r.acertos)
    d.questoes += r.quantidade
    d.erros += r.quantidade - r.acertos
  }
  for (const s of dados.sessoes) if (s.tema) tocar(s.tema, s.data)
  return saida
}

/** Força da suavização: equivale a já ter visto 4 questões com o erro médio geral. */
const SUAVIZACAO = 4
const ERRO_PADRAO = 0.4

export interface PrioridadeTema {
  tema: string
  area: string
  valor: number
  frequencia: number
  taxaErro: number
  fatorTempo: number
  motivo: string
}

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`

/** prioridade = frequência no Einstein × taxa de erro suavizada × fator de tempo sem revisar */
export function calcularPrioridades(
  perfil: PerfilEinstein,
  dados: DadosEstudo,
  hoje: string,
  pesos: Pesos,
): PrioridadeTema[] {
  const desempenho = desempenhoPorTema(dados, hoje, pesos)
  const todos = Object.values(desempenho)
  const pesoTotal = todos.reduce((s, d) => s + d.peso, 0)
  const erroGeral = pesoTotal > 0
    ? (todos.reduce((s, d) => s + d.erro, 0) + ERRO_PADRAO * SUAVIZACAO) / (pesoTotal + SUAVIZACAO)
    : ERRO_PADRAO

  const saida: PrioridadeTema[] = []
  for (const area of AREAS) {
    for (const { id: tema, nome } of area.temas) {
      const d = desempenho[tema]
      const noEinstein = perfil.porTema[tema]
      if (!d?.questoes && !noEinstein) continue
      const frequencia =
        perfil.questoes === 0
          ? 1 / AREAS.reduce((s, a) => s + a.temas.length, 0)
          : perfil.amostraPequena
            ? (perfil.porArea[area.id] ?? 0) / perfil.questoes / area.temas.length
            : (noEinstein?.questoes ?? 0) / perfil.questoes
      const taxaErro = ((d?.erro ?? 0) + erroGeral * SUAVIZACAO) / ((d?.peso ?? 0) + SUAVIZACAO)
      const dias = d?.ultimoContato ? Math.max(0, diasEntre(d.ultimoContato, hoje)) : 30
      const fatorTempo = 1 + pesos.tempo * Math.min(1, dias / 30)
      const caiu = perfil.provas
        ? noEinstein
          ? `caiu ${plural(noEinstein.questoes, 'vez', 'vezes')} em ${plural(perfil.provas, 'prova', 'provas')} do Einstein`
          : `não caiu em ${plural(perfil.provas, 'prova', 'provas')} do Einstein`
        : 'sem provas do Einstein importadas'
      const errou = d?.questoes
        ? d.erros
          ? `você errou ${d.erros} de ${d.questoes}`
          : `você acertou ${d.questoes === 1 ? 'a única questão respondida' : `todas as ${d.questoes}`}`
        : 'você ainda não respondeu questões deste tema'
      const tempo = d?.ultimoContato && dias >= 14 ? `; ${dias} dias sem ver` : ''
      saida.push({
        tema,
        area: area.id,
        valor: frequencia * taxaErro * fatorTempo,
        frequencia,
        taxaErro,
        fatorTempo,
        motivo: `${nome}: ${caiu} e ${errou}${tempo}.`,
      })
    }
  }
  return saida.sort((a, b) => b.valor - a.valor || a.tema.localeCompare(b.tema))
}

export const rotuloTema = (id: string) => `${acharTema(id)?.nome ?? id} · ${acharArea(acharTema(id)?.area)?.nome ?? ''}`
