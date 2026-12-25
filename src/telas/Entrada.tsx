import { useState, type FormEvent } from 'react'
import { sendPasswordResetEmail } from 'firebase/auth'
import { obterServicos } from '../firebase/inicializacao'
import { CheckAnimado } from '../componentes/visual'
import { NOME_PADRAO } from '../dominio/nome'

const MENSAGENS: Record<string, string> = {
  'auth/invalid-credential': 'E-mail ou senha incorretos.',
  // Sem a proteção contra enumeração de e-mails, o Firebase separa os dois casos; a mensagem é a mesma.
  'auth/wrong-password': 'E-mail ou senha incorretos.',
  'auth/user-not-found': 'E-mail ou senha incorretos.',
  'auth/invalid-email': 'Confira o e-mail.',
  'auth/missing-password': 'Digite a senha.',
  'auth/too-many-requests': 'Muitas tentativas. Espere alguns minutos e tente de novo.',
  'auth/network-request-failed': 'Sem conexão. O primeiro login precisa de internet.',
  'auth/user-disabled': 'Esta conta está desativada.',
}

function mensagemDeErro(erro: unknown): string {
  const codigo = (erro as { code?: string }).code ?? ''
  return MENSAGENS[codigo] ?? 'Não foi possível entrar. Tente de novo.'
}

/**
 * Antes do login o site é público: só o nome do app e o formulário.
 * Nada de sobrenome, faculdade ou dados de estudo aqui.
 */
export function Entrada({ entrar }: { entrar: (email: string, senha: string) => Promise<void> }) {
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)

  async function aoEnviar(e: FormEvent) {
    e.preventDefault()
    setErro(null)
    setAviso(null)
    setEnviando(true)
    try {
      await entrar(email, senha)
    } catch (falha) {
      setErro(mensagemDeErro(falha))
      setEnviando(false)
    }
  }

  async function esqueciSenha() {
    setErro(null)
    if (!email.trim()) {
      setErro('Digite o e-mail acima para receber o link.')
      return
    }
    try {
      await sendPasswordResetEmail(obterServicos().auth, email.trim())
    } catch {
      // Por segurança, a resposta é a mesma exista ou não a conta.
    }
    setAviso('Se o e-mail estiver cadastrado, o link para trocar a senha chega em alguns minutos.')
  }

  return (
    <main className="flex min-h-dvh items-center justify-center px-4 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
      <form onSubmit={(e) => void aoEnviar(e)} className="cartao surge w-full max-w-sm space-y-4 py-8" noValidate>
        {/* Uma linha do cartão-resposta, com a certa marcada. */}
        <div aria-hidden="true" className="flex items-center justify-center gap-3">
          {[0, 1, 2, 3].map((i) =>
            i === 2 ? <CheckAnimado key={i} tamanho={36} /> : <span key={i} className="size-8 rounded-full border-2 border-stone-300 dark:border-stone-700" />,
          )}
        </div>
        <h1 className="pb-2 text-center text-3xl font-semibold">{NOME_PADRAO}</h1>
        <label className="block space-y-1">
          <span className="text-base">E-mail</span>
          <input
            className="campo"
            type="email"
            inputMode="email"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </label>
        <label className="block space-y-1">
          <span className="text-base">Senha</span>
          <input
            className="campo"
            type="password"
            autoComplete="current-password"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            required
          />
        </label>
        {erro && (
          <p role="alert" className="text-base text-red-800 dark:text-red-300">
            {erro}
          </p>
        )}
        {aviso && (
          <p role="status" className="text-base text-stone-700 dark:text-stone-300">
            {aviso}
          </p>
        )}
        <button type="submit" className="botao-primario w-full" disabled={enviando}>
          {enviando ? 'Entrando…' : 'Entrar'}
        </button>
        <button type="button" className="botao-texto w-full" onClick={() => void esqueciSenha()}>
          Esqueci a senha
        </button>
      </form>
    </main>
  )
}
