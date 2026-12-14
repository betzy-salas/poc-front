import type { ReactNode } from 'react'
import { FLOWS } from './flows'

type Props = {
  activeId: string
  onSelect: (id: string) => void
  title: string
  subtitle: string
  children: ReactNode
}

export function Shell({ activeId, onSelect, title, subtitle, children }: Props) {
  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="logo" aria-hidden="true">
            <i /> <i /> <i /> <i />
          </span>
          <span className="brand-name">POC - Nuevo Core Cuentas</span>
        </div>
      </header>

      <div className="layout">
        <nav className="sidebar" aria-label="Flujos">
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
