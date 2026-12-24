import { describe, expect, it } from 'vitest'
import { montarProva, validarPacote } from '../dados/pacote'
import { corrigir, montarRelatorio } from './correcao'
import { filtrarErros, listarErros } from './erros'
import { juntarEstacoes, ESTACOES_MODELO } from './estacoes'
import { horasPorSemana, motivosPorMes, notasPorProva } from './evolucao'
import { agendar, esconderLacunas, exportarAnki, filaDeHoje, intervalo } from './flashcards'
import { escolherGabarito, lerGabaritos, type RespostaGabarito } from './gabarito'
import { precisaDeBackup, precisaDeEstacao } from './lembretes'
import { contarPartes, cortarParte, juntarPartes, podeEnviar, sha256, TAMANHO_PARTE } from './pdfPartes'
import { montarPlano } from './plano'
import { calcularPrioridades, frequenciaDoTema, montarPerfil } from './prioridade'
import { duasSemanasAbaixo, metaDoDia, minutosEntre, proporSimulados, sessoesValidas } from './semana'
import { AREAS, classificarPorPalavras, type Classificacao } from './taxonomia'
import { PREFERENCIAS_PADRAO, type Card, type Prova, type Sessao, type Tentativa } from './tipos'

const c = (area: string, tema: string): Classificacao => ({ area, tema, tipo: 'conduta', origem: 'manual' })
const [T1, T2] = [AREAS[0]!.temas[0]!.id, AREAS[1]!.temas[0]!.id]

const prova = (p: Partial<Prova> = {}): Prova => ({
  id: 'p1',
  titulo: 'Prova fictícia',
  instituicao: 'einstein',
  ano: 2030,
  banca: 'VUNESP',
  caderno: '',
  alternativas: 4,
  total: 5,
  duracaoMin: 60,
  gabarito: ['A', 'B', 'X', 'D', 'A'],
  gabaritoStatus: 'definitivo',
  regraAnuladas: 'ponto',
  reservada: false,
  classificacao: [c('cm', T1), c('cm', T1), c('cg', T2), c('cg', T2), null],
  tamanhoMedio: 100,
  temTexto: false,
  criadoEm: 1,
  ...p,
})
const tentativa = (t: Partial<Tentativa> = {}): Tentativa => ({
  id: 't1',
  provaId: 'p1',
  data: '2027-03-10',
  status: 'corrigida',
  modo: 'grade',
  respostas: ['A', 'C', '', 'D', ''],
  duvidas: [],
  conferir: [],
  motivos: {},
  resolvidas: [],
  criadoEm: 1,
  ...t,
})
const sessao = (data: string, minutos: number, s: Partial<Sessao> = {}): Sessao => ({
  id: `${data}-${minutos}`,
  data,
  minutos,
  categoria: 'questoes',
  origem: 'manual',
  criadoEm: 1,
  ...s,
})
const card = (id: string, extra: Partial<Card> = {}): Card => ({
  id,
  tipo: 'pergunta',
  frente: 'Pergunta',
  verso: 'Resposta',
  area: 'cm',
  tema: T1,
  status: 'ativo',
  origem: 'manual',
  fsrs: null,
  venceEm: 0,
  criadoEm: 1,
  ...extra,
})

describe('nota', () => {
  it('anulada dá ponto para todos, por padrão', () => {
    const r = corrigir(prova(), tentativa().respostas)
    expect(r.resultados).toEqual(['certa', 'errada', 'anulada', 'certa', 'branco'])
    expect([r.acertos, r.total, r.percentual]).toEqual([3, 5, 60])
    expect(r.porArea.cm).toEqual({ acertos: 1, total: 2, percentual: 50 })
    expect(r.porTema[T2]).toEqual({ acertos: 2, total: 2, percentual: 100 })
  })
  it('anulada pode sair da conta', () => {
    const r = corrigir(prova({ regraAnuladas: 'excluir' }), tentativa().respostas)
    expect([r.acertos, r.total, r.percentual]).toEqual([2, 4, 50])
  })
  it('sem gabarito não há nota, e questão sem resposta oficial fica fora', () => {
    expect(corrigir(prova({ gabarito: ['', '', '', '', ''] }), ['A']).percentual).toBeNull()
    expect(corrigir(prova({ gabarito: ['A', '', '', '', ''] }), ['A', 'B'])).toMatchObject({ acertos: 1, total: 1 })
  })
  it('trocar o gabarito muda a nota na hora', () => {
    expect(corrigir(prova({ gabarito: ['A', 'C', 'X', 'D', 'A'] }), tentativa().respostas).acertos).toBe(4)
  })
  it('relatório separa conteúdo de desatenção', () => {
    const r = montarRelatorio(prova(), tentativa({ motivos: { 2: 'desatencao' } }), 40)
    expect(r).toMatchObject({ naoConteudo: 1, semMotivo: 1, anterior: 40, perdas: [{ area: 'cm', perdidos: 1, total: 2 }] })
  })
})

describe('gabarito', () => {
  const ler = (s: string) => lerGabaritos(s).map((g) => g.respostas.join(''))
  it('aceita os formatos comuns', () => {
    expect(ler('1-A 2-B 3-C 4-D')).toEqual(['ABCD'])
    expect(ler('01. A\n02. b\n03. Anulada\n04. D')).toEqual(['ABXD'])
    expect(ler('1 A 3 C\n2 B 4 *')).toEqual(['ABCX'])
  })
  it('separa as versões do caderno', () => {
    const lidos = lerGabaritos('Versão 1\n1-A 2-B 3-C\nAcesso direto Versão 2\n1-D 2-C 3-B')
    expect(lidos.map((g) => g.respostas.join(''))).toEqual(['ABC', 'DCB'])
    expect(escolherGabarito(lidos, 3)?.titulo).toContain('Versão 2')
  })
  it('deixa vazio o que faltou', () => {
    expect(ler('1-A 2-B 4-D')).toEqual(['AB' + 'D'])
    expect(lerGabaritos('1-A 2-B 4-D')[0]?.respostas).toEqual(['A', 'B', '', 'D'] satisfies RespostaGabarito[])
  })
})

describe('perfil e prioridade', () => {
  const tres = ['a', 'b', 'd'].map((id) => prova({ id }))
  const dados = { provas: tres, tentativas: [] as Tentativa[], registros: [], sessoes: [], cards: [] }
  const pesos = PREFERENCIAS_PADRAO.pesos
  const de = (d: typeof dados, tema: string) => calcularPrioridades(montarPerfil(tres), d, '2027-03-10', pesos).find((p) => p.tema === tema)!

  it('conta só provas do Einstein e avisa amostra pequena', () => {
    const perfil = montarPerfil([prova(), prova({ id: 'x', instituicao: 'sirio' })])
    expect(perfil).toMatchObject({ provas: 1, questoes: 4, amostraPequena: true })
    expect(montarPerfil(tres).amostraPequena).toBe(false)
    expect(frequenciaDoTema(montarPerfil(tres), T1)).toBe('frequente')
    expect(frequenciaDoTema(montarPerfil(tres), 'inexistente')).toBe('raro')
    expect(frequenciaDoTema(montarPerfil([]), T1)).toBe('sem-dados')
  })
  it('suaviza: 1 erro em 1 questão não vira 100%', () => {
    const umaQuestao = tres.map((p) => ({ ...p, gabarito: ['A', '', '', '', ''] as RespostaGabarito[] }))
    const p = de({ ...dados, provas: umaQuestao, tentativas: [tentativa({ provaId: 'a', respostas: ['B'] })] }, T1)
    expect(p.taxaErro).toBeLessThan(0.75)
    expect(p.motivo).toMatch(/caiu 6 vezes em 3 provas do Einstein e você errou 1 de 1/)
  })
  it('erro recente pesa mais, e desconhecimento mais que desatenção', () => {
    const com = (t: Partial<Tentativa>) => de({ ...dados, tentativas: [tentativa({ provaId: 'a', respostas: ['B', 'A', '', 'D', 'A'], ...t })] }, T1).taxaErro
    expect(com({ data: '2027-03-09' })).toBeGreaterThan(com({ data: '2026-03-09' }))
    expect(com({ motivos: { 1: 'nao-sabia', 2: 'nao-sabia' } })).toBeGreaterThan(com({ motivos: { 1: 'desatencao', 2: 'desatencao' } }))
  })
  it('tempo sem revisar aumenta a prioridade até o teto', () => {
    const com = (data: string) => de({ ...dados, tentativas: [tentativa({ provaId: 'a', data })] }, T1).fatorTempo
    expect(com('2027-03-10')).toBe(1)
    expect(com('2027-02-23')).toBeCloseTo(1.5)
    expect(com('2026-01-01')).toBe(2)
  })
})

describe('semana e plano', () => {
  const opcoes = { metaSemanalMin: 840, limiteDiarioMin: 180, plantoes: [] as string[] }
  it('redistribui o que faltou, com limite por dia', () => {
    // Quarta-feira, nada feito: 840 em 5 dias.
    expect(metaDoDia('2027-03-10', [], opcoes)).toMatchObject({ hoje: 168, naoCabe: 0 })
    expect(metaDoDia('2027-03-10', [], { ...opcoes, plantoes: ['2027-03-11'] })).toMatchObject({ hoje: 180, naoCabe: 120 })
    expect(metaDoDia('2027-03-10', [], { ...opcoes, plantoes: ['2027-03-10'] })).toMatchObject({ hoje: 0, plantaoHoje: true })
  })
  it('o que foi feito hoje não encolhe a meta de hoje', () => {
    expect(metaDoDia('2027-03-10', [sessao('2027-03-10', 60)], opcoes)).toMatchObject({ hoje: 168, feitoHoje: 60, feitoSemana: 60 })
  })
  it('lançamento anulado não conta, e o histórico fica', () => {
    const s = sessao('2027-03-10', 30)
    expect(minutosEntre(sessoesValidas([s, { ...s, id: 'anulacao', anula: s.id }]), '2027-03-10', '2027-03-10')).toBe(0)
  })
  it('detecta duas semanas abaixo da meta', () => {
    expect(duasSemanasAbaixo('2027-03-10', [], 840)).toBe(false)
    expect(duasSemanasAbaixo('2027-03-10', [sessao('2027-02-22', 60)], 840)).toBe(true)
    expect(duasSemanasAbaixo('2027-03-10', [sessao('2027-02-22', 60), sessao('2027-03-02', 900)], 840)).toBe(false)
  })
  it('propõe simulados no ritmo da especificação, com Einstein todo mês', () => {
    const l = proporSimulados('2027-01-01', '2027-10-31')
    const mes = (m: string) => l.filter((s) => s.data.slice(5, 7) === m)
    expect(mes('02')).toHaveLength(1)
    expect(mes('05').length).toBeGreaterThanOrEqual(2)
    expect(mes('08').length).toBeGreaterThanOrEqual(4)
    for (const m of ['01', '02', '05', '08']) expect(mes(m).some((s) => s.instituicao === 'einstein')).toBe(true)
  })
  it('monta blocos que somam o tempo disponível, com teoria só do que errou', () => {
    const base = { minutos: 120, cardsParaHoje: 12, correcaoPendente: null, divisao: PREFERENCIAS_PADRAO.divisao }
    const sem = montarPlano({ ...base, prioridades: [] })
    expect(sem.map((b) => b.categoria)).toEqual(['revisao', 'questoes'])
    const p = { tema: T1, area: 'cm', valor: 1, frequencia: 1, taxaErro: 1, fatorTempo: 1, motivo: 'você errou 5 de 9' }
    const com = montarPlano({ ...base, prioridades: [p] })
    expect(com.map((b) => b.categoria)).toEqual(['revisao', 'questoes', 'teoria'])
    expect(com.reduce((s, b) => s + b.minutos, 0)).toBe(120)
    expect(montarPlano({ ...base, minutos: 0, prioridades: [p] })).toEqual([])
  })
})

describe('caderno de erros e evolução', () => {
  const provas = [prova()]
  const t = tentativa({ motivos: { 1: 'chutei', 2: 'esqueci' }, resolvidas: [5] })
  const filtro = { prova: '', area: '', tema: null, motivo: '', status: 'todos' } as const
  it('inclui erros, brancos e chutes; anulada não entra', () => {
    const erros = listarErros(provas, [t, tentativa({ id: 'aberta', status: 'aberta' })])
    expect(erros.map((e) => e.numero)).toEqual([1, 2, 5])
    expect(filtrarErros(erros, { ...filtro, status: 'pendentes' }).map((e) => e.numero)).toEqual([1, 2])
    expect(filtrarErros(erros, { ...filtro, motivo: 'sem' }).map((e) => e.numero)).toEqual([5])
    expect(filtrarErros(erros, { ...filtro, area: 'cm', motivo: 'esqueci' }).map((e) => e.numero)).toEqual([2])
  })
  it('agrega notas, motivos e horas', () => {
    expect(notasPorProva(provas, [t], 'einstein')).toEqual([{ rotulo: '10/03', valor: 60, nome: 'Prova fictícia', nota: '3 de 5 questões' }])
    expect(motivosPorMes(provas, [t])).toEqual([{ rotulo: '03/27', valores: { conteudo: 1, memoria: 1 } }])
    const semanas = horasPorSemana([sessao('2027-03-08', 90), sessao('2027-03-07', 60)], '2027-03-10')
    expect(semanas.slice(-2)).toEqual([
      { rotulo: '01/03', valores: { questoes: 1 } },
      { rotulo: '08/03', valores: { questoes: 1.5 } },
    ])
  })
})

describe('flashcards', () => {
  const agora = new Date('2027-03-10T12:00:00-03:00')
  it('agenda: fácil volta depois de bom, que volta depois de errei', async () => {
    const [errei, bom, facil] = await Promise.all([1, 3, 4].map((n) => agendar({ fsrs: null }, n as 1 | 3 | 4, agora)))
    expect(errei!.venceEm).toBeGreaterThan(agora.getTime())
    expect(bom!.venceEm).toBeGreaterThanOrEqual(errei!.venceEm)
    expect(facil!.venceEm).toBeGreaterThan(bom!.venceEm)
  })
  it('o estado sobrevive a JSON e o intervalo cresce', async () => {
    const um = await agendar({ fsrs: null }, 4, agora)
    const depois = new Date(um.venceEm)
    const dois = await agendar({ fsrs: JSON.parse(JSON.stringify(um.fsrs)) as Record<string, unknown> }, 3, depois)
    expect(dois.venceEm - depois.getTime()).toBeGreaterThan(um.venceEm - agora.getTime())
  })
  it('respeita o limite de novos, já descontando os de hoje', () => {
    const cards = [card('1'), card('2'), card('3'), card('4', { status: 'rascunho' }), card('5', { fsrs: {}, venceEm: 5 })]
    const vista = { id: 'r', cardId: '9', nota: 3 as const, data: '2027-03-10', nova: true, em: 1 }
    const f = filaDeHoje(cards, [vista], 3, agora)
    expect(f.novos.map((x) => x.id)).toEqual(['1', '2'])
    expect(f.vencidos.map((x) => x.id)).toEqual(['5'])
  })
  it('lacunas e exportação para o Anki', () => {
    expect(esconderLacunas('Dose {{X}} por dia')).toBe('Dose […] por dia')
    const l = card('l', { tipo: 'lacuna', frente: 'Dose {{X}} <b>', verso: '' })
    const texto = exportarAnki([card('1'), l], 'lacuna')
    expect(texto).toContain('#separator:tab\n#html:true\n#tags column:3\n')
    expect(texto).toContain('Dose {{c1::X}} &lt;b&gt;\t\t')
    expect(texto).toMatch(/\t[^\t\s]+::[^\t\s]+\n$/)
    expect(texto).not.toContain('Pergunta')
  })
  it('escreve intervalos legíveis', () => {
    expect([60_000, 7_200_000, 86_400_000, 90 * 86_400_000].map(intervalo)).toEqual(['1 min', '2 h', '1 dia', '3 meses'])
  })
})

describe('PDF em partes', () => {
  it('divide e remonta sem perder um byte', async () => {
    const bytes = Uint8Array.from({ length: TAMANHO_PARTE * 2 + 123 }, (_, i) => (i * 31) % 251)
    const n = contarPartes(bytes.length)
    expect(n).toBe(3)
    const partes = Array.from({ length: n }, (_, i) => cortarParte(bytes, i))
    expect(partes.every((p) => p.length <= 900 * 1024)).toBe(true)
    expect(await sha256(juntarPartes(partes))).toBe(await sha256(bytes))
  })
  it('limites de arquivo e de nuvem', () => {
    const MB = 1024 * 1024
    expect(podeEnviar(26 * MB, 0)).toBe('grande')
    expect(podeEnviar(20 * MB, 690 * MB)).toBe('cheio')
    expect(podeEnviar(20 * MB, 550 * MB)).toBe('aviso')
    expect(podeEnviar(20 * MB, 0)).toBe('ok')
  })
})

describe('taxonomia, pacote e estações', () => {
  it('ids únicos e classificação por palavras', () => {
    const ids = AREAS.flatMap((a) => a.temas.map((t) => t.id))
    expect(new Set(ids).size).toBe(ids.length)
    expect(classificarPorPalavras('Texto sem nenhuma pista.')).toBeNull()
    expect(classificarPorPalavras('Homem com sepse e choque séptico de foco pulmonar. Qual a conduta?')).toMatchObject({ origem: 'palavras', tipo: 'conduta' })
  })
  it('monta e valida pacotes', () => {
    const questoes = [{ numero: 1, enunciado: 'Enunciado fictício', alternativas: { A: 'um', B: 'dois' } }]
    const m = montarProva(prova(), questoes, 'fixo')
    expect(m.prova).toMatchObject({ id: 'fixo', temTexto: true, tamanhoMedio: 18 })
    expect(m.prova.classificacao).toHaveLength(5)
    expect(validarPacote({ app: 'riala-provas', versao: 1, provas: [m] }).provas).toHaveLength(1)
    expect(() => validarPacote({ app: 'outro' })).toThrow()
  })
  it('a estação editada prevalece sobre o modelo', () => {
    expect(ESTACOES_MODELO).toHaveLength(10)
    const minha = { ...ESTACOES_MODELO[0]!, titulo: 'Minha versão' }
    const l = juntarEstacoes([minha, { ...minha, id: 'nova' }])
    expect(l).toHaveLength(11)
    expect(l[0]?.titulo).toBe('Minha versão')
  })
  it('lembretes', () => {
    const agora = Date.parse('2027-05-05T12:00:00Z')
    expect(precisaDeBackup(null, 0, agora)).toBe(false)
    expect(precisaDeBackup(null, 3, agora)).toBe(true)
    expect(precisaDeBackup(agora - 5 * 86_400_000, 3, agora)).toBe(false)
    expect(precisaDeEstacao('2027-03-31', [])).toBe(false)
    expect(precisaDeEstacao('2027-05-05', [])).toBe(true)
    expect(precisaDeEstacao('2027-05-05', [{ treinos: [{ data: '2027-05-03', feitos: 1, total: 2, nota: '' }] }])).toBe(false)
  })
})
