import { useState } from 'react'
import { Cartao, Tela } from '../componentes/Tela'
import { Voltar } from '../componentes/ui'
import { baixarArquivo, exportarBackup, importarBackup, validarBackup, type Backup as DadosBackup } from '../dados/backup'
import { useDados } from '../dados/contexto'
import { dataBr } from '../dominio/semana'
import { dataLocal } from '../dominio/tempo'

export function Backup() {
  const { gravar, prefs, mudarPrefs, hoje } = useDados()
  const [aviso, setAviso] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [lido, setLido] = useState<DadosBackup | null>(null)

  async function fazer(acao: () => Promise<string>) {
    setOcupado(true)
    setAviso('')
    try {
      setAviso(await acao())
    } catch (e) {
      setAviso(e instanceof Error ? e.message : 'Algo deu errado.')
    } finally {
      setOcupado(false)
    }
  }

  const importar = (substituir: boolean) =>
    fazer(async () => {
      if (!lido) return ''
      const n = await importarBackup(gravar, lido, substituir)
      setLido(null)
      return n ? `${n} itens importados.` : 'Nada a importar: tudo já estava aqui.'
    })

  return (
    <Tela titulo="Backup">
      <Voltar para="/mais">Mais</Voltar>
      <Cartao titulo="Exportar">
        <p className="mb-3 text-base texto-fraco">
          Um arquivo com provas, respostas, cards, sessões e configurações. <strong>Não inclui os PDFs nem a chave do Gemini.</strong>{' '}
          Guarde num lugar privado: ele contém o texto das provas.
        </p>
        <p className="mb-3 text-base">
          Último backup: {prefs.ultimoBackup ? dataBr(dataLocal(new Date(prefs.ultimoBackup))) : 'nenhum ainda'}.
        </p>
        <button
          type="button"
          className="botao-primario"
          disabled={ocupado}
          onClick={() =>
            void fazer(async () => {
              const b = await exportarBackup(gravar)
              baixarArquivo(`riala-backup-${hoje}.json`, JSON.stringify(b), 'application/json')
              mudarPrefs({ ultimoBackup: Date.now() })
              return 'Backup gerado.'
            })
          }
        >
          Exportar backup
        </button>
      </Cartao>
      <Cartao titulo="Importar">
        {lido ? (
          <div className="space-y-3">
            <p className="text-base">
              Backup de {dataBr(dataLocal(new Date(lido.em)))}, com{' '}
              {Object.values(lido.colecoes).reduce((s, c) => s + Object.keys(c).length, 0)} itens. O histórico de revisões e de
              tempo nunca é sobrescrito.
            </p>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="botao-primario" disabled={ocupado} onClick={() => void importar(false)}>
                Acrescentar só o que falta
              </button>
              <button type="button" className="botao-perigo" disabled={ocupado} onClick={() => void importar(true)}>
                Substituir os que já existem
              </button>
              <button type="button" className="botao-secundario" onClick={() => setLido(null)}>
                Cancelar
              </button>
            </div>
          </div>
        ) : (
          <label className="botao-secundario cursor-pointer">
            Escolher arquivo de backup
            <input
              type="file"
              accept="application/json,.json"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0]
                e.target.value = ''
                if (f) {
                  void fazer(async () => {
                    let dados: unknown
                    try {
                      dados = JSON.parse(await f.text())
                    } catch {
                      throw new Error('Não consegui ler este arquivo.')
                    }
                    setLido(validarBackup(dados))
                    return ''
                  })
                }
              }}
            />
          </label>
        )}
      </Cartao>
      {aviso && (
        <p role="status" className="text-base">
          {aviso}
        </p>
      )}
    </Tela>
  )
}
