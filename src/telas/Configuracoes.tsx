import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { useSessaoAtiva } from '../auth/Sessao'
import { Cartao, Tela } from '../componentes/Tela'
import { CampoNumero, Escolha } from '../componentes/ui'
import { Tique } from '../componentes/visual'
import { useDados } from '../dados/contexto'
import { salvarNomeExibido } from '../dados/perfil'
import { VERSAO_ESQUEMA } from '../dados/migracoes/rodar'
import { NOME_TAMANHO_MAXIMO, validarNomeExibido } from '../dominio/nome'
import { estaInstalado, lerTema, salvarTema, useArmazenamentoPersistente, type Tema } from '../local/aparelho'

function NomeExibido() {
  const { servicos, usuario, perfil } = useSessaoAtiva()
  // Enquanto a pessoa não edita, o campo acompanha o nome sincronizado (que pode chegar depois).
  const [editado, setEditado] = useState<string | null>(null)
  const texto = editado ?? perfil.nomeExibido
  const [mensagem, setMensagem] = useState<{ tipo: 'ok' | 'erro'; texto: string } | null>(null)

  function aoSalvar(e: FormEvent) {
    e.preventDefault()
    const r = validarNomeExibido(texto)
    if (!r.ok) {
      setMensagem({ tipo: 'erro', texto: r.erro })
      return
    }
    salvarNomeExibido(servicos.db, usuario.uid, r.nome)
    setEditado(null)
    setMensagem({ tipo: 'ok', texto: 'Salvo.' })
  }

  return (
    <Cartao titulo="Nome exibido" tutorial="config-nome">
      <form onSubmit={aoSalvar} className="space-y-3">
        <p className="text-base text-stone-600 dark:text-stone-400">
          Usado na saudação, nos relatórios e no título da aba. O nome do ícone na Tela de Início só muda numa nova
          publicação do app.
        </p>
        <div className="flex gap-2">
          <input
            aria-label="Nome exibido"
            className="campo min-w-0 flex-1"
            value={texto}
            maxLength={NOME_TAMANHO_MAXIMO + 10}
            onChange={(e) => {
              setEditado(e.target.value)
              setMensagem(null)
            }}
          />
          <button type="submit" className="botao-primario">
            Salvar
          </button>
        </div>
        {mensagem && (
          <p
            role={mensagem.tipo === 'erro' ? 'alert' : 'status'}
            className={mensagem.tipo === 'erro' ? 'text-base text-red-800 dark:text-red-300' : 'text-base'}
          >
            {mensagem.texto}
          </p>
        )}
      </form>
    </Cartao>
  )
}

const OPCOES_TEMA: { valor: Tema; rotulo: string }[] = [
  { valor: 'sistema', rotulo: 'Automático' },
  { valor: 'claro', rotulo: 'Claro' },
  { valor: 'escuro', rotulo: 'Escuro' },
]

function Aparencia() {
  const [tema, setTema] = useState<Tema>(lerTema)
  return (
    <Cartao titulo="Aparência neste aparelho" tutorial="config-tema">
      <div role="radiogroup" aria-label="Tema" className="grid grid-cols-3 gap-2">
        {OPCOES_TEMA.map(({ valor, rotulo }) => (
          <button
            key={valor}
            type="button"
            role="radio"
            aria-checked={tema === valor}
            className={tema === valor ? 'botao-opcao botao-opcao-ativo' : 'botao-opcao'}
            onClick={() => {
              salvarTema(valor)
              setTema(valor)
            }}
          >
            {tema === valor && <Tique className="mr-1.5" />}
            {rotulo}
          </button>
        ))}
      </div>
    </Cartao>
  )
}

function Flashcards() {
  const { prefs, mudarPrefs } = useDados()
  return (
    <Cartao titulo="Flashcards">
      <div className="space-y-3">
        <Escolha
          rotulo="Onde revisar os cards"
          opcoes={[
            { valor: 'app', rotulo: 'Revisar aqui' },
            { valor: 'anki', rotulo: 'Revisar no Anki' },
          ]}
          valor={prefs.destinoCards}
          aoMudar={(destinoCards) => mudarPrefs({ destinoCards })}
        />
        <p className="text-base texto-fraco">Escolha um só, para não ter duas filas. A exportação para o Anki fica em Revisar → Todos os cards.</p>
        <CampoNumero rotulo="Cards novos por dia" valor={prefs.novosPorDia} max={200} aoMudar={(n) => mudarPrefs({ novosPorDia: Math.round(n) })} />
      </div>
    </Cartao>
  )
}

function PesosPrioridade() {
  const { prefs, mudarPrefs } = useDados()
  const { pesos } = prefs
  return (
    <Cartao titulo="Pesos da prioridade">
      <p className="mb-3 text-base texto-fraco">Mudam a ordem dos temas no plano da tela Hoje. Na dúvida, deixe como está.</p>
      <div className="grid gap-3 sm:grid-cols-3">
        <CampoNumero
          rotulo="Provas VUNESP"
          ajuda="Quantas vezes pesam mais que as outras (padrão 1,5)."
          valor={pesos.vunesp}
          min={0.5}
          max={5}
          passo={0.1}
          aoMudar={(vunesp) => mudarPrefs({ pesos: { ...pesos, vunesp } })}
        />
        <CampoNumero
          rotulo="Meia-vida do erro (dias)"
          ajuda="Depois disso, um erro pesa metade (padrão 60)."
          valor={pesos.meiaVidaDias}
          min={7}
          max={365}
          aoMudar={(meiaVidaDias) => mudarPrefs({ pesos: { ...pesos, meiaVidaDias } })}
        />
        <CampoNumero
          rotulo="Tempo sem revisar"
          ajuda="0 ignora; 1 pode até dobrar a prioridade (padrão 1)."
          valor={pesos.tempo}
          max={3}
          passo={0.1}
          aoMudar={(tempo) => mudarPrefs({ pesos: { ...pesos, tempo } })}
        />
      </div>
    </Cartao>
  )
}

function Aparelho() {
  const armazenamento = useArmazenamentoPersistente()
  const [instalado] = useState(estaInstalado)
  return (
    <Cartao titulo="Este aparelho">
      <dl className="space-y-2 text-base">
        <div>
          <dt className="font-medium">Instalado na Tela de Início</dt>
          <dd className="text-stone-600 dark:text-stone-400">
            {instalado
              ? 'Sim.'
              : 'Não. No Safari: Compartilhar → Adicionar à Tela de Início, e depois faça login pelo ícone. O app instalado tem armazenamento separado do Safari.'}
          </dd>
        </div>
        <div>
          <dt className="font-medium">Proteção dos dados locais</dt>
          <dd className="text-stone-600 dark:text-stone-400">
            {armazenamento === null && 'Conferindo…'}
            {armazenamento === 'persistente' && 'Ativa: o navegador não apaga os dados deste app por falta de uso.'}
            {armazenamento === 'pode-ser-apagado' &&
              'Não concedida. O Safari pode apagar dados se faltar espaço. Instale na Tela de Início e mantenha o backup em dia.'}
            {armazenamento === 'indisponivel' && 'Este navegador não informa. Mantenha o backup em dia.'}
          </dd>
        </div>
      </dl>
    </Cartao>
  )
}

function Conta() {
  const { usuario, sair } = useSessaoAtiva()
  const [confirmando, setConfirmando] = useState(false)
  return (
    <Cartao titulo="Conta">
      <p className="text-base break-all text-stone-600 dark:text-stone-400">{usuario.email}</p>
      <p className="mt-1 text-sm text-stone-500">
        Versão {__VERSAO_APP__} · dados v{VERSAO_ESQUEMA}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {confirmando ? (
          <>
            <p className="w-full text-base">
              Sair deste aparelho? Seus dados continuam na nuvem. Alterações ainda pendentes podem se perder.
            </p>
            <button type="button" className="botao-secundario" onClick={() => setConfirmando(false)}>
              Cancelar
            </button>
            <button type="button" className="botao-perigo" onClick={() => void sair()}>
              Sair
            </button>
          </>
        ) : (
          <button type="button" className="botao-secundario" onClick={() => setConfirmando(true)}>
            Sair da conta
          </button>
        )}
      </div>
    </Cartao>
  )
}

export function Configuracoes() {
  return (
    <Tela titulo="Configurações">
      <Link to="/mais" className="botao-texto -ml-2 inline-flex">
        ‹ Mais
      </Link>
      <NomeExibido />
      <Aparencia />
      <Flashcards />
      <PesosPrioridade />
      <Aparelho />
      <Conta />
    </Tela>
  )
}
