import { useState } from 'react'
import { Link } from 'react-router'
import { FilaIa } from '../../componentes/FilaIa'
import { IconeSeta } from '../../componentes/icones'
import { Cartao, Tela } from '../../componentes/Tela'
import { Selo } from '../../componentes/ui'
import { useDados } from '../../dados/contexto'
import { gravarProva, validarPacote } from '../../dados/pacote'
import { corrigir, formatarNota } from '../../dominio/correcao'
import { INSTITUICOES } from '../../dominio/tipos'

export function Provas() {
  const { provas, tentativas, gravar, carregado } = useDados()
  const [aviso, setAviso] = useState('')

  async function importarPacote(arquivo: File) {
    try {
      const pacote = validarPacote(JSON.parse(await arquivo.text()))
      const existentes = new Set(provas.map((p) => p.id))
      const novas = pacote.provas.filter((p) => !existentes.has(p.prova.id))
      for (const { prova, itens } of novas) gravarProva(gravar, { ...prova, criadoEm: Date.now() }, itens)
      setAviso(
        `${novas.length} ${novas.length === 1 ? 'prova importada' : 'provas importadas'}.${
          novas.length < pacote.provas.length ? ' As outras já estavam aqui.' : ''
        }`,
      )
    } catch (e) {
      setAviso(e instanceof SyntaxError ? 'Não consegui ler este arquivo.' : e instanceof Error ? e.message : 'Falha ao importar.')
    }
  }

  return (
    <Tela titulo="Provas">
      <div data-tutorial="provas-acoes" className="flex scroll-mt-20 flex-wrap gap-2">
        <Link className="botao-primario" to="/provas/nova">
          Importar prova
        </Link>
        <Link className="botao-secundario" to="/provas/registro">
          Registrar questões
        </Link>
        <label className="botao-secundario cursor-pointer">
          Importar pacote
          <input
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0]
              e.target.value = ''
              if (f) void importarPacote(f)
            }}
          />
        </label>
      </div>
      {aviso && (
        <p role="status" className="text-base">
          {aviso}
        </p>
      )}
      <FilaIa />
      {provas.length === 0 ? (
        <Cartao>
          <p className="text-base texto-fraco">
            {carregado
              ? 'Nenhuma prova ainda. Importe um PDF, ou um pacote de provas já lido, para começar.'
              : 'Carregando…'}
          </p>
        </Cartao>
      ) : (
        <ul className="lista">
          {provas.map((p) => {
            const feitas = tentativas.filter((t) => t.provaId === p.id)
            const ultima = feitas.find((t) => t.status === 'corrigida')
            const nota = ultima ? corrigir(p, ultima.respostas).percentual : null
            return (
              <li key={p.id}>
                <Link to={`/provas/${p.id}`} className="linha">
                  <span className="min-w-0">
                    <span className="block font-medium">{p.titulo}</span>
                    <span className="block text-sm texto-fraco">
                      {INSTITUICOES[p.instituicao]} · {p.total} questões
                      {p.gabaritoStatus === 'sem' && ' · sem gabarito'}
                      {p.gabaritoStatus === 'preliminar' && ' · gabarito preliminar'}
                    </span>
                    {p.reservada && <Selo>Reservada</Selo>}
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    {ultima ? <strong>{formatarNota(nota)}</strong> : feitas.length ? <Selo>Em andamento</Selo> : null}
                    <IconeSeta className="text-stone-400" />
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </Tela>
  )
}
