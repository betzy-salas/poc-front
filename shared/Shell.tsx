import type { ReactNode } from 'react'
import { FLOWS } from './flows'

/** Identificador de la opción «Historial» del menú (no es un flujo). */
export const HISTORY_ID = 'historial'

type Props = {
  activeId: string
  onSelect: (id: string) => void
  user: string
  onUserChange: (user: string) => void
  title: string
  subtitle: string
  children: ReactNode
}

const historyIcon = (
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
    <path d="M3 12a9 9 0 1 0 3-6.7M3 4v5h5" />
    <path d="M12 7v5l3 2" />
  </svg>
)

export function Shell({ activeId, onSelect, user, onUserChange, title, subtitle, children }: Props) {
  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="logo" aria-hidden="true">
            <i /> <i /> <i /> <i />
          </span>
          <span className="brand-name">POC - Nuevo Core Cuentas</span>
        </div>
        <label className="user-field">
          <span>Usuario</span>
          <input
            type="text"
            placeholder="Tu nombre"
            autoComplete="off"
            spellCheck={false}
            value={user}
            onChange={(e) => onUserChange(e.target.value)}
          />
        </label>
      </header>

      <div className="layout">
        <nav className="sidebar" aria-label="Menú">
          <div className="sidebar-title">FLUJOS</div>
          {FLOWS.map((f) => (
            <button
              key={f.id}
              className={`nav-item${f.id === activeId ? ' active' : ''}`}
              aria-current={f.id === activeId ? 'page' : undefined}
              onClick={() => onSelect(f.id)}
            >
              {f.icon}
              <span>{f.name}</span>
            </button>
          ))}

          <div className="sidebar-title">REGISTRO</div>
          <button
            className={`nav-item${activeId === HISTORY_ID ? ' active' : ''}`}
            aria-current={activeId === HISTORY_ID ? 'page' : undefined}
            onClick={() => onSelect(HISTORY_ID)}
          >
            {historyIcon}
            <span>Historial</span>
          </button>
        </nav>

        <main className="content">
          <h1>{title}</h1>
          <p className="subtitle">{subtitle}</p>
          {children}
        </main>
      </div>
    </div>
  )
}
