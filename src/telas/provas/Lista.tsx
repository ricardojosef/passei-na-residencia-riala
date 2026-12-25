import { useState } from 'react'
import { Link } from 'react-router'
import { FilaIa } from '../../componentes/FilaIa'
import { IconeProvas, IconeSeta } from '../../componentes/icones'
import { Cartao, Tela } from '../../componentes/Tela'
import { Selo } from '../../componentes/ui'
import { Anel, BarraRotulada, MapaDaProva, Vazio } from '../../componentes/visual'
import { useDados } from '../../dados/contexto'
import { gravarProva, validarPacote } from '../../dados/pacote'
import { corrigir, formatarNota } from '../../dominio/correcao'
import { contarPreenchidas } from '../../dominio/gabarito'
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

  const corrigidas = provas.filter((p) => tentativas.some((t) => t.provaId === p.id && t.status === 'corrigida')).length
  return (
    <Tela titulo="Provas" larga>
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
          <Vazio icone={IconeProvas}>
            {carregado ? 'Nenhuma prova ainda. Importe um PDF, ou um pacote de provas já lido, para começar.' : 'Carregando…'}
          </Vazio>
        </Cartao>
      ) : (
        <>
          <BarraRotulada
            rotulo="Provas corrigidas"
            detalhe={`${corrigidas} de ${provas.length}`}
            valor={(corrigidas / provas.length) * 100}
          />
          <ul className="grid items-start gap-3 lg:grid-cols-2">
            {provas.map((p) => {
              const feitas = tentativas.filter((t) => t.provaId === p.id)
              const ultima = feitas.find((t) => t.status === 'corrigida')
              const correcao = ultima && corrigir(p, ultima.respostas)
              const aberta = ultima ? undefined : feitas[0]
              const andamento = aberta ? (contarPreenchidas(aberta.respostas) / p.total) * 100 : 0
              return (
                <li key={p.id} className="flex">
                  <Link
                    to={`/provas/${p.id}`}
                    className="cartao flex w-full items-start gap-4 transition-transform duration-150 active:scale-99"
                  >
                    <Anel
                      valor={correcao?.percentual ?? andamento}
                      rotulo={correcao ? `Nota em ${p.titulo}` : `Respondido em ${p.titulo}`}
                      tamanho={64}
                    >
                      <span className="numero text-sm font-semibold">
                        {correcao ? (
                          formatarNota(correcao.percentual === null ? null : Math.round(correcao.percentual))
                        ) : (
                          <IconeProvas width={22} height={22} className="text-(--acento)" />
                        )}
                      </span>
                    </Anel>
                    <span className="min-w-0 flex-1">
                      <span className="block font-(family-name:--font-titulo) text-lg font-semibold">{p.titulo}</span>
                      <span className="block text-sm texto-fraco">
                        {INSTITUICOES[p.instituicao]} · {p.total} questões
                        {p.gabaritoStatus === 'sem' && ' · sem gabarito'}
                        {p.gabaritoStatus === 'preliminar' && ' · gabarito preliminar'}
                      </span>
                      <span className="flex flex-wrap gap-2 empty:hidden">
                        {p.reservada && <Selo>Reservada</Selo>}
                        {aberta && <Selo>Em andamento</Selo>}
                      </span>
                      {correcao && (
                        <span className="mt-3 block">
                          <MapaDaProva resultados={correcao.resultados} />
                        </span>
                      )}
                    </span>
                    <IconeSeta className="mt-1 shrink-0 text-stone-400" />
                  </Link>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </Tela>
  )
}
