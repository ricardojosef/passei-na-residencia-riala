import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { doc, onSnapshot, query, where, type Query } from 'firebase/firestore'
import { useSessaoAtiva } from '../auth/Sessao'
import { REFERENCIAS_PADRAO } from '../dominio/referencias'
import { sessoesValidas } from '../dominio/semana'
import { dataLocal, somarDias } from '../dominio/tempo'
import { PREFERENCIAS_PADRAO, type Preferencias, type ReferenciaProva, type SimuladoPlanejado } from '../dominio/tipos'
import { Gravador, type Colecoes, type NomeColecao } from './colecoes'
import { ContextoDados, type Dados } from './contexto'
import { aplicarTodas, semConfirmadas, VALIDADE_MS, type Gravacao } from './pendentes'

type Doc = Record<string, unknown>
type Listas = { [N in NomeColecao]?: Colecoes[N][] }
/** O que veio do banco e o que a pessoa acabou de gravar e ele ainda não devolveu. */
interface Estado {
  colecoes: Record<string, Record<string, Doc>>
  unicos: Record<string, Doc | undefined>
  gravacoes: Gravacao[]
}
const UNICOS = ['config/preferencias', 'metas/simulados', 'metas/referencias']

function comBanco(e: Estado): Estado {
  if (!e.gravacoes.length) return e
  const partes = (caminho: string) => caminho.split('/') as [string, string]
  return {
    ...e,
    gravacoes: semConfirmadas(
      e.gravacoes,
      (c) => UNICOS.includes(c) || partes(c)[0] in e.colecoes,
      (c) => (UNICOS.includes(c) ? e.unicos[c] : e.colecoes[partes(c)[0]]?.[partes(c)[1]]),
    ),
  }
}

function comGravacoes(e: Estado): { listas: Listas; unicos: Estado['unicos'] } {
  const listas: Record<string, unknown[]> = {}
  for (const [nome, docs] of Object.entries(e.colecoes)) {
    const mudadas = e.gravacoes.filter((g) => g.caminho.startsWith(`${nome}/`))
    const ids = new Set([...Object.keys(docs), ...mudadas.map((g) => g.caminho.slice(nome.length + 1))])
    listas[nome] = [...ids].flatMap((id) => {
      const d = mudadas.length ? aplicarTodas(`${nome}/${id}`, docs[id], mudadas) : docs[id]
      // Um documento pela metade (apagado num aparelho, mudado em outro) não pode derrubar a tela.
      if (!d || (nome === 'provas' && !d.gabarito) || (nome === 'tentativas' && !d.respostas)) return []
      return [{ ...d, id }]
    })
  }
  const unicos = Object.fromEntries(
    UNICOS.map((c) => [c, aplicarTodas(c, e.unicos[c] ?? (e.gravacoes.some((g) => g.caminho === c) ? {} : undefined), e.gravacoes)]),
  )
  return { listas: listas as Listas, unicos }
}
const NOMES: NomeColecao[] = ['provas', 'tentativas', 'respostas', 'sessoes', 'cards', 'revisoes', 'pdfs', 'estacoes', 'curriculo']
const DIAS_DE_SESSOES = 120

function useHoje(): string {
  const [hoje, setHoje] = useState(() => dataLocal(new Date()))
  useEffect(() => {
    const conferir = () => setHoje(dataLocal(new Date()))
    const id = setInterval(conferir, 60_000)
    document.addEventListener('visibilitychange', conferir)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', conferir)
    }
  }, [])
  return hoje
}

/** Escuta as coleções leves da conta. Textos de questões e explicações são lidos sob demanda. */
export function ProvedorDados({ children }: { children: ReactNode }) {
  const { servicos, usuario } = useSessaoAtiva()
  const [estado, setEstado] = useState<Estado>({ colecoes: {}, unicos: {}, gravacoes: [] })
  const gravar = useMemo(
    () =>
      new Gravador(
        servicos.db,
        usuario.uid,
        (g) => setEstado((e) => ({ ...e, gravacoes: [...e.gravacoes, g] })),
        (g) =>
          setTimeout(
            () => setEstado((e) => (e.gravacoes.includes(g) ? { ...e, gravacoes: e.gravacoes.filter((x) => x !== g) } : e)),
            VALIDADE_MS,
          ),
      ),
    [servicos.db, usuario.uid],
  )
  const hoje = useHoje()

  useEffect(() => {
    const falhou = (erro: { code?: string }) => {
      if (erro.code !== 'permission-denied') console.error('Falha ao ler', erro)
    }
    const ouvir = (nome: NomeColecao, q: Query) =>
      onSnapshot(
        q,
        (s) =>
          setEstado((e) =>
            comBanco({ ...e, colecoes: { ...e.colecoes, [nome]: Object.fromEntries(s.docs.map((d) => [d.id, d.data()])) } }),
          ),
        falhou,
      )
    const parar = NOMES.map((nome) => {
      const base = gravar.colecao(nome)
      if (nome === 'sessoes') return ouvir(nome, query(base, where('data', '>=', somarDias(hoje, -DIAS_DE_SESSOES))))
      if (nome === 'revisoes') return ouvir(nome, query(base, where('data', '==', hoje)))
      return ouvir(nome, base)
    })
    for (const caminho of UNICOS) {
      parar.push(
        onSnapshot(
          doc(gravar.db, `users/${gravar.uid}/${caminho}`),
          (s) => setEstado((e) => comBanco({ ...e, unicos: { ...e.unicos, [caminho]: s.data() } })),
          falhou,
        ),
      )
    }
    return () => parar.forEach((p) => p())
  }, [gravar, hoje])

  const valor = useMemo<Dados>(() => {
    const { listas, unicos } = comGravacoes(estado)
    const prefs = (unicos['config/preferencias'] ?? {}) as Partial<Preferencias>
    const simulados = (unicos['metas/simulados']?.lista ?? []) as SimuladoPlanejado[]
    const referencias = (unicos['metas/referencias']?.lista ?? REFERENCIAS_PADRAO) as ReferenciaProva[]
    const porData = <T extends { data: string; criadoEm: number }>(l: T[] = []) =>
      [...l].sort((a, b) => b.data.localeCompare(a.data) || b.criadoEm - a.criadoEm)
    return {
      gravar,
      hoje,
      carregado: NOMES.every((n) => listas[n]),
      prefs: {
        ...PREFERENCIAS_PADRAO,
        ...prefs,
        divisao: { ...PREFERENCIAS_PADRAO.divisao, ...prefs.divisao },
        pesos: { ...PREFERENCIAS_PADRAO.pesos, ...prefs.pesos },
      },
      mudarPrefs: (p) => gravar.documento('config/preferencias', p),
      provas: [...(listas.provas ?? [])].sort((a, b) => b.ano - a.ano || a.titulo.localeCompare(b.titulo)),
      tentativas: porData(listas.tentativas),
      registros: porData(listas.respostas),
      sessoes: porData(sessoesValidas(listas.sessoes ?? [])),
      cards: listas.cards ?? [],
      revisoesDeHoje: listas.revisoes ?? [],
      pdfs: [...(listas.pdfs ?? [])].sort((a, b) => b.criadoEm - a.criadoEm),
      estacoes: listas.estacoes ?? [],
      curriculo: [...(listas.curriculo ?? [])].sort((a, b) => a.criadoEm - b.criadoEm),
      simulados,
      referencias,
    }
  }, [gravar, hoje, estado])

  return <ContextoDados value={valor}>{children}</ContextoDados>
}
