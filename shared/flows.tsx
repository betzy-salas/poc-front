import type { ReactNode } from 'react'

export type Flow = { id: string; name: string; icon: ReactNode }

const svg = (children: ReactNode) => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
)

export const FLOWS: Flow[] = [
  {
    id: 'apertura',
    name: 'Apertura',
    icon: svg(
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 8v8M8 12h8" />
      </>,
    ),
  },
  {
    id: 'transferencia',
    name: 'Transferencia',
    icon: svg(<path d="M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4" />),
  },
  {
    id: 'cargo',
    name: 'Cargo',
    icon: svg(<path d="M5 4h14M12 20V9M7 13l5-5 5 5" />),
  },
  {
    id: 'abono',
    name: 'Abono',
    icon: svg(<path d="M5 20h14M12 4v11M7 11l5 5 5-5" />),
  },
  {
    id: 'saldos',
    name: 'Consulta de Saldos',
    icon: svg(
      <>
        <rect x="3" y="6" width="18" height="14" rx="2.5" />
        <path d="M3 10h18M7 6l9-3v3M16.5 15h.01" />
      </>,
    ),
  },
  {
    id: 'movimientos',
    name: 'Consulta de Movimientos',
    icon: svg(<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" />),
  },
]
