import { useState } from 'react'
import { useDados } from '../dados/contexto'
import { novoId } from '../dados/colecoes'
import { temLacuna } from '../dominio/flashcards'
import type { Card } from '../dominio/tipos'
import { Campo, Escolha, SeletorTema } from './ui'

/** Cria ou edita um card. Salvar aprova: o card entra no baralho. */
export function EditorCard({ inicial, aoFechar }: { inicial: Partial<Card>; aoFechar: () => void }) {
  const { gravar } = useDados()
  const [tipo, setTipo] = useState<Card['tipo']>(inicial.tipo ?? 'pergunta')
  const [frente, setFrente] = useState(inicial.frente ?? '')
  const [verso, setVerso] = useState(inicial.verso ?? '')
  const [area, setArea] = useState(inicial.area ?? 'cm')
  const [tema, setTema] = useState(inicial.tema ?? null)
  const [erro, setErro] = useState('')

  function salvar() {
    if (!frente.trim() || (tipo === 'pergunta' && !verso.trim())) {
      setErro('Preencha a frente e o verso.')
      return
    }
    if (tipo === 'lacuna' && !temLacuna(frente)) {
      setErro('Ponha a parte escondida entre {{ e }}.')
      return
    }
    gravar.salvar('cards', {
      id: inicial.id ?? novoId(),
      tipo,
      frente: frente.trim(),
      verso: verso.trim(),
      area,
      tema,
      status: 'ativo',
      origem: inicial.origem ?? 'manual',
      ...(inicial.provaId ? { provaId: inicial.provaId } : {}),
      ...(inicial.questao ? { questao: inicial.questao } : {}),
      fsrs: inicial.fsrs ?? null,
      venceEm: inicial.venceEm ?? 0,
      criadoEm: inicial.criadoEm ?? Date.now(),
    })
    aoFechar()
  }

  return (
    <div className="space-y-3">
      <Escolha
        rotulo="Tipo de card"
        opcoes={[
          { valor: 'pergunta', rotulo: 'Pergunta e resposta' },
          { valor: 'lacuna', rotulo: 'Lacuna' },
        ]}
        valor={tipo}
        aoMudar={setTipo}
      />
      <Campo rotulo="Frente" ajuda={tipo === 'lacuna' ? 'Ex.: A dose é {{1 mg}} a cada 3 a 5 minutos.' : 'Um fato só por card.'}>
        <textarea className="campo min-h-20 py-2" value={frente} onChange={(e) => setFrente(e.target.value)} />
      </Campo>
      <Campo rotulo={tipo === 'lacuna' ? 'Comentário (opcional)' : 'Verso'}>
        <textarea className="campo min-h-20 py-2" value={verso} onChange={(e) => setVerso(e.target.value)} />
      </Campo>
      <SeletorTema
        area={area}
        tema={tema}
        aoMudar={(a, t) => {
          setArea(a)
          setTema(t)
        }}
      />
      {erro && <p role="alert">{erro}</p>}
      <div className="flex gap-2">
        <button type="button" className="botao-secundario" onClick={aoFechar}>
          Cancelar
        </button>
        <button type="button" className="botao-primario" onClick={salvar}>
          Salvar card
        </button>
      </div>
    </div>
  )
}
