import { createContext, use, useEffect, useState, type ReactNode } from 'react'
import { onAuthStateChanged, signInWithEmailAndPassword, signOut, type User } from 'firebase/auth'
import { obterServicos, type Servicos } from '../firebase/inicializacao'
import { observarPerfil, PERFIL_INICIAL, type Perfil } from '../dados/perfil'
import { rodarMigracoes } from '../dados/migracoes/rodar'
import type { ResultadoMigracao } from '../dados/migracoes/executor'
import { verificarPendencias } from '../dados/sincronizacao'

export type ProblemaAcesso = 'sem-permissao' | 'app-desatualizado' | null

interface SessaoAtiva {
  usuario: User
  servicos: Servicos
  perfil: Perfil
  problema: ProblemaAcesso
  sair: () => Promise<void>
}

type EstadoSessao =
  | { tipo: 'carregando' }
  | { tipo: 'fora'; entrar: (email: string, senha: string) => Promise<void> }
  | ({ tipo: 'dentro' } & SessaoAtiva)

const ContextoSessao = createContext<EstadoSessao | null>(null)

export function useSessao(): EstadoSessao {
  const valor = use(ContextoSessao)
  if (!valor) throw new Error('useSessao fora de ProvedorSessao')
  return valor
}

/** Para telas que só existem depois do login. */
export function useSessaoAtiva(): SessaoAtiva {
  const sessao = useSessao()
  if (sessao.tipo !== 'dentro') throw new Error('Tela protegida usada sem login')
  return sessao
}

export function ProvedorSessao({ children }: { children: ReactNode }) {
  const [servicos] = useState(obterServicos)
  const [usuario, setUsuario] = useState<User | null | undefined>(undefined)
  // Perfil e problema ficam marcados com o UID: ao trocar de conta, nada da anterior vaza.
  const [perfilDoUid, setPerfilDoUid] = useState<{ uid: string; perfil: Perfil } | null>(null)
  const [problemaDoUid, setProblemaDoUid] = useState<{ uid: string; problema: ProblemaAcesso } | null>(null)

  useEffect(() => onAuthStateChanged(servicos.auth, setUsuario), [servicos])

  const uid = usuario?.uid
  useEffect(() => {
    if (!uid) return
    const { db } = servicos
    const marcarProblema = (problema: ProblemaAcesso) => setProblemaDoUid({ uid, problema })
    verificarPendencias(db)

    rodarMigracoes(db, uid)
      .then((r: ResultadoMigracao) => {
        if (r.tipo === 'app-desatualizado') marcarProblema('app-desatualizado')
      })
      .catch((erro: { code?: string }) => {
        if (erro.code === 'permission-denied') marcarProblema('sem-permissao')
        else console.error('Migração adiada', erro)
      })

    return observarPerfil(
      db,
      uid,
      (perfil) =>
        setPerfilDoUid((anterior) => {
          // Uma vez confirmado, continua confirmado, mesmo se a conexão cair.
          const confirmado = perfil.confirmado || (anterior?.uid === uid && anterior.perfil.confirmado)
          return { uid, perfil: { ...perfil, confirmado } }
        }),
      (erro) => {
        if (erro.code === 'permission-denied') marcarProblema('sem-permissao')
        else console.error('Falha ao ler o perfil', erro)
      },
    )
  }, [servicos, uid])

  const perfil: Perfil =
    perfilDoUid && perfilDoUid.uid === uid ? perfilDoUid.perfil : PERFIL_INICIAL
  const problema: ProblemaAcesso = problemaDoUid && problemaDoUid.uid === uid ? problemaDoUid.problema : null

  useEffect(() => {
    document.title = `${perfil.nomeExibido} · Residência`
  }, [perfil.nomeExibido])

  let valor: EstadoSessao
  if (usuario === undefined) {
    valor = { tipo: 'carregando' }
  } else if (usuario === null) {
    valor = {
      tipo: 'fora',
      entrar: async (email, senha) => {
        await signInWithEmailAndPassword(servicos.auth, email.trim(), senha)
      },
    }
  } else {
    valor = {
      tipo: 'dentro',
      usuario,
      servicos,
      perfil,
      problema,
      sair: async () => {
        await signOut(servicos.auth)
      },
    }
  }

  return <ContextoSessao value={valor}>{children}</ContextoSessao>
}
