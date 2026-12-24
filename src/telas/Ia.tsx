import { useState } from 'react'
import { FilaIa } from '../componentes/FilaIa'
import { Cartao, Tela } from '../componentes/Tela'
import { Campo, Confirmar, Voltar } from '../componentes/ui'
import { useDados } from '../dados/contexto'
import { useServicos } from '../dados/servicos'
import { lerChave, listarModelos, salvarChave } from '../ia/gemini'

export function Ia() {
  const { prefs, mudarPrefs } = useDados()
  const { temChave, tarefas } = useServicos()
  const [chave, setChave] = useState('')
  const [aviso, setAviso] = useState('')
  const [modelos, setModelos] = useState<string[]>([])
  const [testando, setTestando] = useState(false)

  async function testar(nova: string) {
    setTestando(true)
    setAviso('')
    try {
      const lista = await listarModelos(nova)
      setModelos(lista)
      if (nova !== lerChave()) salvarChave(nova)
      setChave('')
      const faltam = [prefs.modeloVisao, prefs.modeloTexto].filter((m) => !lista.includes(m))
      setAviso(
        faltam.length
          ? `A chave funciona, mas ${faltam.join(' e ')} não ${faltam.length > 1 ? 'aparecem' : 'aparece'} na lista. Escolha outro modelo abaixo.`
          : 'A chave funciona e está guardada neste aparelho.',
      )
    } catch (e) {
      setAviso(e instanceof Error ? e.message : 'Não foi possível testar.')
    } finally {
      setTestando(false)
    }
  }

  const seletor = (campo: 'modeloVisao' | 'modeloTexto', rotulo: string, ajuda: string) => (
    <Campo rotulo={rotulo} ajuda={ajuda}>
      <select className="campo" value={prefs[campo]} onChange={(e) => mudarPrefs({ [campo]: e.target.value })}>
        {[...new Set([prefs[campo], ...modelos])].map((m) => (
          <option key={m}>{m}</option>
        ))}
      </select>
    </Campo>
  )

  return (
    <Tela titulo="Inteligência artificial">
      <Voltar para="/mais">Mais</Voltar>
      <Cartao titulo="O que ela faz">
        <p className="text-base">
          Lê as marcas do Pencil no PDF, classifica as questões, explica seus erros e sugere cards. Nunca calcula nota. Sem ela, todo o
          resto do app funciona.
        </p>
      </Cartao>
      <Cartao titulo="Antes de usar">
        <ul className="list-inside list-disc space-y-1 text-base">
          <li>
            <strong>Nunca envie dados de pacientes.</strong>
          </li>
          <li>No plano gratuito, o Google pode usar o que você envia para melhorar os produtos dele.</li>
          <li>Não ative faturamento no projeto da chave: assim não há como haver cobrança.</li>
          <li>A chave fica só neste aparelho. Cadastre também no outro, se quiser usar a IA nele.</li>
        </ul>
      </Cartao>
      <Cartao titulo="Chave do Gemini" tutorial="ia-chave">
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault()
            if (chave.trim()) void testar(chave.trim())
          }}
        >
          <p className="text-base">{temChave ? '✓ Há uma chave neste aparelho.' : 'Nenhuma chave neste aparelho.'}</p>
          <Campo rotulo={temChave ? 'Trocar a chave' : 'Colar a chave'} ajuda="Crie em aistudio.google.com/apikey, com sua conta Google.">
            <input
              className="campo"
              type="password"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              value={chave}
              onChange={(e) => setChave(e.target.value)}
            />
          </Campo>
          <div className="flex flex-wrap gap-2">
            <button type="submit" className="botao-primario" disabled={!chave.trim() || testando}>
              {testando ? 'Testando…' : 'Testar e salvar'}
            </button>
            {temChave && (
              <>
                <button type="button" className="botao-secundario" disabled={testando} onClick={() => void testar(lerChave())}>
                  Testar a chave atual
                </button>
                <Confirmar
                  rotulo="Remover"
                  classe="botao-texto"
                  pergunta="Remover a chave deste aparelho? A fila da IA para."
                  confirmar="Remover"
                  aoConfirmar={() => {
                    salvarChave('')
                    setAviso('Chave removida deste aparelho.')
                  }}
                />
              </>
            )}
          </div>
          {aviso && <p role="status">{aviso}</p>}
        </form>
      </Cartao>
      <FilaIa />
      {tarefas.length === 0 && <p className="text-base texto-fraco">Nenhum pedido na fila.</p>}
      <Cartao titulo="Modelos">
        <div className="space-y-3">
          {seletor('modeloVisao', 'Leitura do PDF e explicações', 'Limite gratuito observado: cerca de 20 pedidos por dia.')}
          {seletor('modeloTexto', 'Classificação', 'Limite gratuito observado: cerca de 500 pedidos por dia.')}
          <p className="text-sm texto-fraco">Teste a chave para carregar a lista atual. Os limites mudam; confira no AI Studio.</p>
        </div>
      </Cartao>
    </Tela>
  )
}
