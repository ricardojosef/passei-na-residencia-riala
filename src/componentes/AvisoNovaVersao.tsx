import { useRegisterSW } from 'virtual:pwa-register/react'

const UMA_HORA = 60 * 60 * 1000

/** Avisa quando há versão nova publicada. Atualiza só quando a pessoa tocar. */
export function AvisoNovaVersao() {
  const {
    needRefresh: [temVersaoNova, setTemVersaoNova],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registro) {
      if (!registro) return
      const conferir = () => void registro.update().catch(() => undefined)
      // No iOS o app instalado raramente recarrega: confere ao voltar para ele e a cada hora.
      setInterval(conferir, UMA_HORA)
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') conferir()
      })
    },
  })

  if (!temVersaoNova) return null

  return (
    <div
      role="alert"
      className="fixed inset-x-3 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-50 mx-auto flex max-w-md items-center gap-3 rounded-2xl bg-stone-900 p-3 pl-4 text-stone-50 shadow-lg lg:bottom-6 dark:bg-stone-100 dark:text-stone-900"
    >
      <p className="flex-1 text-base">Nova versão disponível.</p>
      <button type="button" className="botao-secundario-invertido" onClick={() => setTemVersaoNova(false)}>
        Depois
      </button>
      <button type="button" className="botao-primario" onClick={() => void updateServiceWorker(true)}>
        Atualizar
      </button>
    </div>
  )
}
