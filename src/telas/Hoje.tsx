import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { useSessaoAtiva } from '../auth/Sessao'
import { Cartao, EmBreve, Tela } from '../componentes/Tela'
import { saudacaoPorHorario } from '../dominio/saudacao'
import { estaInstalado } from '../local/aparelho'

function useAgora(intervaloMs = 60_000): Date {
  const [agora, setAgora] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setAgora(new Date()), intervaloMs)
    return () => clearInterval(id)
  }, [intervaloMs])
  return agora
}

export function Hoje() {
  const { perfil } = useSessaoAtiva()
  const agora = useAgora()
  const [instalado] = useState(estaInstalado)

  return (
    <Tela titulo="Hoje">
      <p data-testid="saudacao" className="text-xl">
        {saudacaoPorHorario(agora)}, {perfil.nomeExibido}.
      </p>

      {!instalado && (
        <Cartao titulo="Instale na Tela de Início" tutorial="hoje-instalar">
          <p className="text-base text-stone-700 dark:text-stone-300">
            No Safari, toque em Compartilhar e depois em <strong>Adicionar à Tela de Início</strong>. Instalado, o app
            abre em tela cheia, funciona offline e seus dados ficam mais protegidos contra a limpeza automática do Safari.
            Depois, faça login pelo ícone.{' '}
            <Link className="underline" to="/mais/configuracoes">
              Mais detalhes
            </Link>
          </p>
        </Cartao>
      )}

      <Cartao titulo="Próximas 2 horas" tutorial="hoje-plano">
        <EmBreve fase={2}>O plano em blocos, o cronômetro e as horas da semana chegam aqui.</EmBreve>
      </Cartao>
      <Cartao titulo="Cards de hoje">
        <EmBreve fase={5}>Os cards vencidos aparecem aqui.</EmBreve>
      </Cartao>
    </Tela>
  )
}
