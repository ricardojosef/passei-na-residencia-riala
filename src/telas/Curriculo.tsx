import { useState } from 'react'
import { Cartao, Tela } from '../componentes/Tela'
import { Campo, Confirmar, Escolha, Voltar } from '../componentes/ui'
import { novoId } from '../dados/colecoes'
import { useDados } from '../dados/contexto'
import { dataBr } from '../dominio/semana'
import type { ItemCurriculo } from '../dominio/tipos'

const TIPOS = [
  'Iniciação científica',
  'Publicação em periódico indexado',
  'Pós-graduação stricto sensu',
  'Monitoria',
  'Extensão',
  'Congresso ou apresentação',
  'Curso ou certificação',
  'Idioma',
  'Outro',
]
const STATUS = [
  { valor: 'planejado', rotulo: 'Planejado' },
  { valor: 'andamento', rotulo: 'Em andamento' },
  { valor: 'concluido', rotulo: 'Concluído' },
] as const

function Editor({ item, aoFechar }: { item: ItemCurriculo | null; aoFechar: () => void }) {
  const { gravar } = useDados()
  const [i, setI] = useState<Omit<ItemCurriculo, 'id' | 'criadoEm'>>(
    item ?? { titulo: '', tipo: TIPOS[0]!, status: 'planejado', prazo: '', comprovante: '' },
  )
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault()
        if (!i.titulo.trim()) return
        gravar.salvar('curriculo', { ...i, titulo: i.titulo.trim(), id: item?.id ?? novoId(), criadoEm: item?.criadoEm ?? Date.now() })
        aoFechar()
      }}
    >
      <Campo rotulo="Título">
        <input className="campo" required value={i.titulo} onChange={(e) => setI({ ...i, titulo: e.target.value })} />
      </Campo>
      <Campo rotulo="Tipo">
        <select className="campo" value={i.tipo} onChange={(e) => setI({ ...i, tipo: e.target.value })}>
          {TIPOS.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </Campo>
      <Escolha rotulo="Situação" opcoes={STATUS} valor={i.status} aoMudar={(status) => setI({ ...i, status })} />
      <Campo rotulo="Prazo">
        <input className="campo" type="date" value={i.prazo} onChange={(e) => setI({ ...i, prazo: e.target.value })} />
      </Campo>
      <Campo rotulo="Onde está o comprovante" ajuda="Ex.: pasta Certificados no iCloud.">
        <input className="campo" value={i.comprovante} onChange={(e) => setI({ ...i, comprovante: e.target.value })} />
      </Campo>
      <div className="flex gap-2">
        <button type="button" className="botao-secundario" onClick={aoFechar}>
          Cancelar
        </button>
        <button type="submit" className="botao-primario">
          Salvar item
        </button>
      </div>
    </form>
  )
}

export function Curriculo() {
  const { curriculo, gravar, hoje } = useDados()
  const [editando, setEditando] = useState<string | null>(null)
  return (
    <Tela titulo="Currículo">
      <Voltar para="/mais">Mais</Voltar>
      <p className="text-base texto-fraco">
        Iniciação científica e publicações levam meses: comece agora. O que pontua muda com o edital, então confira o do ano da sua prova.
      </p>
      {editando === 'novo' ? (
        <Cartao titulo="Novo item">
          <Editor item={null} aoFechar={() => setEditando(null)} />
        </Cartao>
      ) : (
        <button type="button" className="botao-primario" onClick={() => setEditando('novo')}>
          Adicionar item
        </button>
      )}
      {curriculo.map((i) => (
        <Cartao key={i.id} titulo={i.titulo}>
          {editando === i.id ? (
            <Editor item={i} aoFechar={() => setEditando(null)} />
          ) : (
            <>
              <p className="text-base">
                {i.tipo} · {STATUS.find((s) => s.valor === i.status)?.rotulo}
                {i.prazo && ` · prazo ${dataBr(i.prazo)}`}
                {i.prazo && i.prazo < hoje && i.status !== 'concluido' && ' (vencido)'}
              </p>
              <p className="text-base texto-fraco">
                {i.comprovante ? `Comprovante: ${i.comprovante}` : 'Sem comprovante anotado.'}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" className="botao-secundario" onClick={() => setEditando(i.id)}>
                  Editar
                </button>
                <Confirmar
                  rotulo="Apagar"
                  classe="botao-texto"
                  pergunta={`Apagar "${i.titulo}"? Não dá para desfazer.`}
                  confirmar="Apagar"
                  aoConfirmar={() => gravar.apagar('curriculo', i.id)}
                />
              </div>
            </>
          )}
        </Cartao>
      ))}
    </Tela>
  )
}
