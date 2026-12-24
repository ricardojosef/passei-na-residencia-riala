import { useState } from 'react'
import { Link } from 'react-router'
import { EditorCard } from '../componentes/EditorCard'
import { Cartao, Tela } from '../componentes/Tela'
import { Confirmar, Escolha, Voltar } from '../componentes/ui'
import { baixarArquivo } from '../dados/backup'
import { useDados } from '../dados/contexto'
import { exportarAnki, mostrarLacunas } from '../dominio/flashcards'
import { nomeArea, nomeTema, semAcento } from '../dominio/taxonomia'
import type { Card } from '../dominio/tipos'
import { provaDoCard } from './cardsLinks'

function Item({ card }: { card: Card }) {
  const { gravar, tentativas } = useDados()
  const [editando, setEditando] = useState(false)
  const origem = provaDoCard(card, tentativas)
  if (editando) return <EditorCard inicial={card} aoFechar={() => setEditando(false)} />
  return (
    <>
      <p className="text-sm texto-fraco">
        {nomeArea(card.area)}
        {card.tema && ` · ${nomeTema(card.tema)}`}
        {card.origem === 'ia' && ' · gerado por IA'}
      </p>
      <p className="text-base font-medium whitespace-pre-wrap">{card.frente}</p>
      {card.verso && <p className="text-base whitespace-pre-wrap">{card.verso}</p>}
      <div className="flex flex-wrap gap-2 pt-1">
        {card.status !== 'ativo' && (
          <button type="button" className="botao-primario" onClick={() => gravar.mudar('cards', card.id, { status: 'ativo' })}>
            {card.status === 'rascunho' ? 'Aprovar' : 'Voltar ao baralho'}
          </button>
        )}
        <button type="button" className="botao-secundario" onClick={() => setEditando(true)}>
          Editar
        </button>
        {card.status === 'ativo' && (
          <button type="button" className="botao-texto" onClick={() => gravar.mudar('cards', card.id, { status: 'suspenso' })}>
            Suspender
          </button>
        )}
        <Confirmar
          rotulo={card.status === 'rascunho' ? 'Descartar' : 'Apagar'}
          classe="botao-texto"
          pergunta={`Apagar o card "${mostrarLacunas(card.frente).slice(0, 80)}"? Não dá para desfazer.`}
          confirmar="Apagar"
          aoConfirmar={() => gravar.apagar('cards', card.id)}
        />
        {origem && (
          <Link className="botao-texto" to={origem}>
            Ver questão
          </Link>
        )}
      </div>
    </>
  )
}

function Anki() {
  const { cards, hoje } = useDados()
  const ativos = cards.filter((c) => c.status === 'ativo')
  const contar = (tipo: Card['tipo']) => ativos.filter((c) => c.tipo === tipo).length
  const baixar = (tipo: Card['tipo'], nome: string) =>
    baixarArquivo(`riala-anki-${nome}-${hoje}.txt`, exportarAnki(ativos, tipo), 'text/plain;charset=utf-8')
  return (
    <Cartao titulo="Levar para o Anki">
      <p className="mb-3 text-base texto-fraco">Dois arquivos, porque o Anki usa um tipo de nota para cada formato.</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="botao-secundario" disabled={!contar('pergunta')} onClick={() => baixar('pergunta', 'perguntas')}>
          Perguntas ({contar('pergunta')})
        </button>
        <button type="button" className="botao-secundario" disabled={!contar('lacuna')} onClick={() => baixar('lacuna', 'lacunas')}>
          Lacunas ({contar('lacuna')})
        </button>
      </div>
      <details className="mt-3 text-base">
        <summary className="flex min-h-11 cursor-pointer items-center text-marca dark:text-teal-300">Como importar</summary>
        <ol className="list-inside list-decimal space-y-1">
          <li>Baixe o arquivo e, em Arquivos, compartilhe com o AnkiMobile. No computador, use Arquivo → Importar.</li>
          <li>Perguntas: tipo de nota “Básico”. Lacunas: tipo “Omissão de palavras” (Cloze).</li>
          <li>Campo 1 na frente ou no texto, campo 2 no verso ou no extra, campo 3 em etiquetas.</li>
          <li>As etiquetas saem como área::tema. Importar de novo atualiza as notas com a mesma frente.</li>
        </ol>
      </details>
    </Cartao>
  )
}

export function Cards() {
  const { cards } = useDados()
  const temRascunho = cards.some((c) => c.status === 'rascunho')
  const [escolhido, setEscolhido] = useState<Card['status'] | null>(null)
  const status = escolhido ?? (temRascunho ? 'rascunho' : 'ativo')
  const [busca, setBusca] = useState('')
  const [criando, setCriando] = useState(false)
  const [limite, setLimite] = useState(30)
  const termo = semAcento(busca.trim())
  const lista = cards
    .filter((c) => c.status === status && (!termo || semAcento(`${c.frente} ${c.verso} ${nomeTema(c.tema)}`).includes(termo)))
    .sort((a, b) => b.criadoEm - a.criadoEm)
  const contar = (s: Card['status']) => cards.filter((c) => c.status === s).length
  return (
    <Tela titulo="Cards">
      <Voltar para="/revisar">Revisar</Voltar>
      {criando ? (
        <Cartao titulo="Novo card">
          <EditorCard inicial={{}} aoFechar={() => setCriando(false)} />
        </Cartao>
      ) : (
        <button type="button" className="botao-primario" onClick={() => setCriando(true)}>
          Criar card
        </button>
      )}
      <Escolha
        rotulo="Situação dos cards"
        opcoes={[
          { valor: 'rascunho', rotulo: `Rascunhos (${contar('rascunho')})` },
          { valor: 'ativo', rotulo: `No baralho (${contar('ativo')})` },
          { valor: 'suspenso', rotulo: `Suspensos (${contar('suspenso')})` },
        ]}
        valor={status}
        aoMudar={setEscolhido}
      />
      <input
        aria-label="Buscar nos cards"
        placeholder="Buscar"
        type="search"
        className="campo"
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
      />
      {lista.length === 0 ? (
        <p className="text-base texto-fraco">Nenhum card aqui.</p>
      ) : (
        <ul className="space-y-3">
          {lista.slice(0, limite).map((c) => (
            <li key={c.id} className="space-y-2 rounded-2xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
              <Item card={c} />
            </li>
          ))}
        </ul>
      )}
      {lista.length > limite && (
        <button type="button" className="botao-secundario" onClick={() => setLimite(limite + 30)}>
          Mostrar mais
        </button>
      )}
      <Anki />
    </Tela>
  )
}
