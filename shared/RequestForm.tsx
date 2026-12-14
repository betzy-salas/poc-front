import type { RequestState } from './types'
import { newHeaderId } from './useFlows'

const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']

type Props = {
  request: RequestState
  sending: boolean
  onChange: (request: RequestState) => void
  onSend: () => void
}

export function RequestForm({ request, sending, onChange, onSend }: Props) {
  const set = (changes: Partial<RequestState>) => onChange({ ...request, ...changes })

  const setHeader = (id: number, changes: { key?: string; value?: string }) =>
    set({ headers: request.headers.map((h) => (h.id === id ? { ...h, ...changes } : h)) })

  return (
    <form
      className="request-form"
      onSubmit={(e) => {
        e.preventDefault()
        onSend()
      }}
    >
      <div className="url-row">
        <label className="field method">
          <span>Método</span>
          <select value={request.method} onChange={(e) => set({ method: e.target.value })}>
            {METHODS.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </label>
        <label className="field url">
          <span>URL</span>
          <input
            className="mono"
            type="text"
            spellCheck={false}
            value={request.url}
            onChange={(e) => set({ url: e.target.value })}
          />
        </label>
        <button type="submit" className="btn primary" disabled={sending}>
          {sending ? 'Enviando…' : 'Enviar'}
        </button>
      </div>

      <div className="section-head">
        <h3>Headers</h3>
        <button
          type="button"
          className="btn outline"
          onClick={() => set({ headers: [...request.headers, { id: newHeaderId(), key: '', value: '' }] })}
        >
          + Agregar header
        </button>
      </div>

      <div className="headers">
        {request.headers.map((h) => (
          <div className="header-row" key={h.id}>
            <input
              className="mono"
              type="text"
              aria-label="Nombre del header"
              placeholder="Nombre"
              spellCheck={false}
              value={h.key}
              onChange={(e) => setHeader(h.id, { key: e.target.value })}
            />
            <input
              className="mono"
              type="text"
              aria-label="Valor del header"
              placeholder="Valor"
              spellCheck={false}
              value={h.value}
              onChange={(e) => setHeader(h.id, { value: e.target.value })}
            />
            <button
              type="button"
              className="btn remove"
              aria-label={`Quitar header ${h.key}`}
              onClick={() => set({ headers: request.headers.filter((x) => x.id !== h.id) })}
            >
              ✕
            </button>
          </div>
        ))}
        {request.headers.length === 0 && <p className="muted">Sin headers.</p>}
      </div>

      <label className="field body-field">
        <h3>Body</h3>
        <textarea
          className="mono code"
          spellCheck={false}
          value={request.body}
          onChange={(e) => set({ body: e.target.value })}
        />
      </label>
    </form>
  )
}
