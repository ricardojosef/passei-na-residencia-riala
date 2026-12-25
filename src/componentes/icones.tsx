import type { SVGProps } from 'react'

type Props = SVGProps<SVGSVGElement>

function Base({ children, ...props }: Props) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      width={24}
      height={24}
      {...props}
    >
      {children}
    </svg>
  )
}

export const IconeHoje = (p: Props) => (
  <Base {...p}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </Base>
)

export const IconeProvas = (p: Props) => (
  <Base {...p}>
    <path d="M7 3h7l5 5v13H7z" />
    <path d="M14 3v5h5M10 13h6M10 17h4" />
  </Base>
)

export const IconeErros = (p: Props) => (
  <Base {...p}>
    <path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z" />
    <path d="M5 17a3 3 0 0 1 3-3h11M10 7l4 4M14 7l-4 4" />
  </Base>
)

export const IconeRevisar = (p: Props) => (
  <Base {...p}>
    <rect x="3" y="7" width="14" height="12" rx="2" />
    <path d="M7 4h12a2 2 0 0 1 2 2v10" />
  </Base>
)

export const IconeEvolucao = (p: Props) => (
  <Base {...p}>
    <path d="M4 20V4M4 20h16" />
    <path d="M8 15l4-4 3 3 5-6" />
  </Base>
)

export const IconeMais = (p: Props) => (
  <Base {...p}>
    <circle cx="5" cy="12" r="1.2" />
    <circle cx="12" cy="12" r="1.2" />
    <circle cx="19" cy="12" r="1.2" />
  </Base>
)

export const IconeSeta = (p: Props) => (
  <Base {...p}>
    <path d="M9 6l6 6-6 6" />
  </Base>
)

export const IconeQuestoes = (p: Props) => (
  <Base {...p}>
    <circle cx="5.5" cy="6" r="2" fill="currentColor" />
    <circle cx="5.5" cy="12" r="2" />
    <circle cx="5.5" cy="18" r="2" fill="currentColor" />
    <path d="M11 6h9M11 12h9M11 18h6" />
  </Base>
)

export const IconeTeoria = (p: Props) => (
  <Base {...p}>
    <path d="M12 6.5C10 5 7 4.5 3.5 4.8v13c3.5-.3 6.5.2 8.5 1.7 2-1.5 5-2 8.5-1.7v-13C17 4.5 14 5 12 6.5zM12 6.5v13" />
  </Base>
)

export const IconeRelogio = (p: Props) => (
  <Base {...p}>
    <circle cx="12" cy="13.5" r="7.5" />
    <path d="M12 9.5v4l2.5 2M9.5 2.5h5M18 6l1.5 1.5" />
  </Base>
)

export const IconeCorrecao = (p: Props) => (
  <Base {...p}>
    <path d="M4 20l1-4L15.5 5.5a2 2 0 0 1 3 3L8 19zM13.5 7.5l3 3M13 20h7" />
  </Base>
)

export const IconeEstetoscopio = (p: Props) => (
  <Base {...p}>
    <path d="M6 3H4.5v5a4.5 4.5 0 0 0 9 0V3H12M9 12.5V15a5 5 0 0 0 10 0v-2" />
    <circle cx="19" cy="11" r="2" />
  </Base>
)

export const IconeBisturi = (p: Props) => (
  <Base {...p}>
    <path d="M3.5 20.5L14 10l3 3c-3 4-8 6-13.5 7.5zM14 10l5-5.5a2 2 0 0 1 2 2L17 13" />
  </Base>
)

export const IconeBebe = (p: Props) => (
  <Base {...p}>
    <circle cx="12" cy="13" r="7.5" />
    <path d="M9.5 12v.5M14.5 12v.5M9.5 16c1.5 1.2 3.5 1.2 5 0M12 5.5c-1.5-1-1-3 .5-3s1.8 1.5.5 2" />
  </Base>
)

export const IconeGestacao = (p: Props) => (
  <Base {...p}>
    <circle cx="11" cy="4.5" r="2" />
    <path d="M9 21v-5c-1.5-1.5-1.5-6 1-7.5 3-.5 6 2 6 5 0 2-1.5 3.2-3 3.2V21" />
    <circle cx="12.5" cy="13" r="1" />
  </Base>
)

export const IconeCasa = (p: Props) => (
  <Base {...p}>
    <path d="M4 11l8-7 8 7v9H4z" />
    <path d="M12 17c-2-1.3-3-2.4-3-3.6a1.6 1.6 0 0 1 3-.7 1.6 1.6 0 0 1 3 .7c0 1.2-1 2.3-3 3.6z" />
  </Base>
)

export const IconeMente = (p: Props) => (
  <Base {...p}>
    <path d="M9 21v-3H7a2 2 0 0 1-2-2v-2.5L3.5 12 5 9.5A7 7 0 0 1 19 10c0 2.5-1.5 4-2.5 5.5V21" />
    <path d="M9.5 10c0-3 5-3 5 0 0 2-2.5 2-2.5 4" />
  </Base>
)

export const IconePessoas = (p: Props) => (
  <Base {...p}>
    <circle cx="9" cy="8" r="3" />
    <path d="M3 20c0-4 2.5-6.5 6-6.5s6 2.5 6 6.5M15.5 5.3a3 3 0 0 1 0 5.4M17 14c2.5.7 4 2.8 4 6" />
  </Base>
)

export const IconeLua = (p: Props) => (
  <Base {...p}>
    <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
  </Base>
)

export const IconeCalendario = (p: Props) => (
  <Base {...p}>
    <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
    <path d="M3.5 10h17M8 3v4M16 3v4" />
  </Base>
)

export const IconeAlvo = (p: Props) => (
  <Base {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <circle cx="12" cy="12" r="4.5" />
    <circle cx="12" cy="12" r="1" fill="currentColor" />
  </Base>
)

export const IconeCurriculo = (p: Props) => (
  <Base {...p}>
    <circle cx="12" cy="9" r="5.5" />
    <path d="M8.5 13.5L7 21l5-2.5L17 21l-1.5-7.5" />
  </Base>
)

export const IconeBrilho = (p: Props) => (
  <Base {...p}>
    <path d="M11 4l1.8 5.2L18 11l-5.2 1.8L11 18l-1.8-5.2L4 11l5.2-1.8zM18.5 15.5v5M16 18h5" />
  </Base>
)

export const IconePasta = (p: Props) => (
  <Base {...p}>
    <path d="M3.5 6.5a2 2 0 0 1 2-2h4l2 2.5h7a2 2 0 0 1 2 2v8.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" />
  </Base>
)

export const IconeGuardar = (p: Props) => (
  <Base {...p}>
    <path d="M12 4v10M8 10.5l4 4 4-4M4.5 16v2.5a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V16" />
  </Base>
)

export const IconeAjustes = (p: Props) => (
  <Base {...p}>
    <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
    <circle cx="15" cy="7" r="2" />
    <circle cx="9" cy="17" r="2" />
  </Base>
)

export const IconeAjuda = (p: Props) => (
  <Base {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .7-1 1.7M12 16.5v.1" />
  </Base>
)
