import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { useSessaoAtiva } from '../auth/Sessao'
import { salvarTutorialVisto } from '../dados/perfil'
import { estaInstalado } from '../local/aparelho'
import { ContextoTutorial } from './contexto'
import { deveAbrirSozinho, passosPara, VERSAO_TUTORIAL, type Passo } from './passos'
import { posicionarBalao, type Retangulo } from './posicao'

const FOLGA = 6

/** A navegação existe duas vezes no HTML (lateral e inferior): vale a que está visível. */
function acharAlvo(nome: string): HTMLElement | undefined {
  return [...document.querySelectorAll<HTMLElement>(`[data-tutorial="${nome}"]`)].find(
    (el) => el.getClientRects().length > 0,
  )
}

interface Medidas {
  alvo: Retangulo | null
  balao: { x: number; y: number }
}

/** Acompanha o alvo a cada quadro: a tela pode trocar, rolar ou girar com o tutorial aberto. */
function useMedidas(alvo: string | undefined, refBalao: React.RefObject<HTMLElement | null>): Medidas | null {
  const [medidas, setMedidas] = useState<Medidas | null>(null)
  useEffect(() => {
    let quadro = 0
    let rolou = false
    let anterior = ''
    const medir = () => {
      quadro = requestAnimationFrame(medir)
      const balao = refBalao.current
      if (!balao) return
      const el = alvo ? acharAlvo(alvo) : undefined
      if (el && !rolou) {
        rolou = true
        el.scrollIntoView({ block: 'start' })
      }
      const r = el?.getBoundingClientRect()
      const retangulo = r
        ? { x: r.x - FOLGA, y: r.y - FOLGA, largura: r.width + 2 * FOLGA, altura: r.height + 2 * FOLGA }
        : null
      const novas: Medidas = {
        alvo: retangulo,
        balao: posicionarBalao(
          retangulo,
          { largura: balao.offsetWidth, altura: balao.offsetHeight },
          { largura: document.documentElement.clientWidth, altura: window.innerHeight },
        ),
      }
      const chave = JSON.stringify(novas)
      if (chave === anterior) return
      anterior = chave
      setMedidas(novas)
    }
    quadro = requestAnimationFrame(medir)
    return () => cancelAnimationFrame(quadro)
  }, [alvo, refBalao])
  return medidas
}

interface PropsPasseio {
  passos: Passo[]
  indice: number
  irPara: (indice: number) => void
  fechar: () => void
}

function Passeio({ passos, indice, irPara, fechar }: PropsPasseio) {
  const refDialogo = useRef<HTMLDialogElement>(null)
  const refBalao = useRef<HTMLDivElement>(null)
  const refAvancar = useRef<HTMLButtonElement>(null)
  const passo = passos[indice]
  const medidas = useMedidas(passo?.alvo, refBalao)

  // <dialog> modal: prende o foco e bloqueia toques no app enquanto o passeio está aberto.
  useEffect(() => {
    const dialogo = refDialogo.current
    if (dialogo && !dialogo.open) dialogo.showModal()
    refAvancar.current?.focus({ preventScroll: true })
    return () => dialogo?.close()
  }, [])

  if (!passo) return null
  const ultimo = indice === passos.length - 1
  const alvo = medidas?.alvo

  return (
    <dialog
      ref={refDialogo}
      aria-labelledby="tutorial-titulo"
      onCancel={(e) => {
        e.preventDefault()
        fechar()
      }}
      className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none overflow-hidden bg-transparent p-0 backdrop:bg-transparent"
    >
      {alvo ? (
        <div
          aria-hidden="true"
          data-testid="tutorial-destaque"
          className="absolute rounded-2xl shadow-[0_0_0_200vmax_rgb(0_0_0/0.6)] ring-3 ring-teal-300"
          style={{ left: alvo.x, top: alvo.y, width: alvo.largura, height: alvo.altura }}
        />
      ) : (
        <div aria-hidden="true" className="absolute inset-0 bg-black/60" />
      )}
      <div
        ref={refBalao}
        data-testid="tutorial-balao"
        className="absolute max-h-[calc(100%-2rem)] w-[min(24rem,calc(100%-2rem))] overflow-y-auto rounded-2xl bg-white p-4 text-stone-900 shadow-lg dark:bg-stone-900 dark:text-stone-100"
        style={medidas ? { left: medidas.balao.x, top: medidas.balao.y } : { visibility: 'hidden' }}
      >
        <div aria-live="polite">
          <p className="text-sm text-stone-600 dark:text-stone-400">
            {indice + 1} de {passos.length}
          </p>
          <h2 id="tutorial-titulo" className="mt-1 text-lg font-semibold">
            {passo.titulo}
          </h2>
          <p className="mt-1 text-base">{passo.texto}</p>
          {passo.fase !== undefined && (
            <p className="mt-2 text-base text-stone-600 dark:text-stone-400">
              Ainda em construção: chega na Fase {passo.fase}.
            </p>
          )}
        </div>
        <div className="mt-3 flex items-center gap-2">
          {!ultimo && (
            <button type="button" className="botao-texto -ml-2 mr-auto" onClick={fechar}>
              Pular
            </button>
          )}
          {indice > 0 && (
            <button
              type="button"
              className={`botao-secundario ${ultimo ? 'mr-auto' : ''}`}
              onClick={() => irPara(indice - 1)}
            >
              Voltar
            </button>
          )}
          <button
            key="avancar"
            ref={refAvancar}
            type="button"
            className="botao-primario"
            onClick={() => (ultimo ? fechar() : irPara(indice + 1))}
          >
            {ultimo ? 'Concluir' : indice === 0 ? 'Começar' : 'Próximo'}
          </button>
        </div>
      </div>
    </dialog>
  )
}

export function ProvedorTutorial({ children }: { children: ReactNode }) {
  const { perfil, problema, servicos, usuario } = useSessaoAtiva()
  const navegar = useNavigate()
  const [passos] = useState(() => passosPara({ instalado: estaInstalado() }))
  const [escolhido, setEscolhido] = useState<number | null>(null)
  const [dispensado, setDispensado] = useState(false)

  const sozinho = !dispensado && !problema && deveAbrirSozinho(perfil)
  const indice = escolhido ?? (sozinho ? 0 : null)

  function irPara(novo: number) {
    const passo = passos[novo]
    if (!passo) return
    setEscolhido(novo)
    void navegar(passo.caminho)
  }

  function fechar() {
    setEscolhido(null)
    setDispensado(true)
    if (perfil.tutorialVisto < VERSAO_TUTORIAL) salvarTutorialVisto(servicos.db, usuario.uid, VERSAO_TUTORIAL)
    void navegar('/hoje')
  }

  return (
    <ContextoTutorial value={() => irPara(0)}>
      {children}
      {indice !== null && <Passeio passos={passos} indice={indice} irPara={irPara} fechar={fechar} />}
    </ContextoTutorial>
  )
}
