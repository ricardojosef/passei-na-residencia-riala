import { classificarPorPalavras } from '../dominio/taxonomia'
import type { Prova, Questao } from '../dominio/tipos'
import type { QuestaoLida } from '../pdf/questoes'
import { novoId, type Gravador } from './colecoes'

export type DadosProva = Omit<Prova, 'id' | 'criadoEm' | 'classificacao' | 'tamanhoMedio' | 'temTexto'>

/** Junta metadados, gabarito e questões lidas numa prova pronta para gravar. */
export function montarProva(dados: DadosProva, questoes: readonly QuestaoLida[], id: string = novoId()): { prova: Prova; itens: Questao[] } {
  const porNumero = new Map(questoes.map((q) => [q.numero, q]))
  const itens = questoes
    .filter((q) => q.numero <= dados.total)
    .map(({ numero, enunciado, alternativas }) => ({ numero, enunciado, alternativas }))
  return {
    prova: {
      ...dados,
      id,
      classificacao: Array.from({ length: dados.total }, (_, i) => {
        const q = porNumero.get(i + 1)
        return q ? classificarPorPalavras(q.enunciado, Object.values(q.alternativas), q.areaDaSecao) : null
      }),
      tamanhoMedio: itens.length ? Math.round(itens.reduce((s, q) => s + q.enunciado.length, 0) / itens.length) : 0,
      temTexto: itens.length > 0,
      criadoEm: Date.now(),
    },
    itens,
  }
}

export function gravarProva(gravar: Gravador, prova: Prova, itens: Questao[]) {
  gravar.salvar('provas', prova)
  if (itens.length) gravar.documento(`questoes/${prova.id}`, { itens }, false)
}

/** Arquivo com várias provas já lidas. Fica com a pessoa; nunca no repositório. */
export interface Pacote {
  app: 'riala-provas'
  versao: 1
  provas: { prova: Prova; itens: Questao[] }[]
}

export function validarPacote(dados: unknown): Pacote {
  const p = dados as Partial<Pacote> | null
  const ok =
    p?.app === 'riala-provas' &&
    p.versao === 1 &&
    Array.isArray(p.provas) &&
    p.provas.every((x) => x?.prova?.id && x.prova.total > 0 && Array.isArray(x.prova.gabarito) && Array.isArray(x.itens))
  if (!ok) throw new Error('Este arquivo não é um pacote de provas deste app.')
  return p as Pacote
}
