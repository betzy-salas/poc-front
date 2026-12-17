import { parseHeaders, prettyIfJson } from './http'
import type { RequestState } from './types'

const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']

type Props = {
  request: RequestState
  sending: boolean
  onChange: (request: RequestState) => void
  onSend: () => void
}

export function RequestForm({ request, sending, onChange, onSend }: Props) {
  const set = (changes: Partial<RequestState>) => onChange({ ...request, ...changes })

  const headers = parseHeaders(request.headers)

  /** Ordena el JSON del campo con sangría. Si el texto no es JSON válido, lo deja como está. */
  const format = (field: 'headers' | 'body') => {
    const pretty = prettyIfJson(request[field])
    if (pretty !== request[field]) set({ [field]: pretty })
  }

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

      <div className="field">
        <div className="section-head">
          <h3 id="headers-title">Headers</h3>
          <button type="button" className="btn outline small" onClick={() => format('headers')}>
            Formatear
          </button>
        </div>
        <textarea
          className="mono code headers-code"
          spellCheck={false}
          aria-labelledby="headers-title"
          aria-invalid={!headers.ok}
          aria-describedby="headers-hint"
          placeholder={'{\n  "Content-Type": "application/json"\n}'}
          value={request.headers}
          onChange={(e) => set({ headers: e.target.value })}
          onBlur={() => format('headers')}
        />
        <span id="headers-hint" className={`hint${headers.ok ? '' : ' bad'}`}>
          {headers.ok ? 'Objeto JSON con el nombre de cada header y su valor.' : headers.message}
        </span>
      </div>

      <div className="field">
        <div className="section-head">
          <h3 id="body-title">Body</h3>
          <button type="button" className="btn outline small" onClick={() => format('body')}>
            Formatear
          </button>
        </div>
        <textarea
          className="mono code"
          spellCheck={false}
          aria-labelledby="body-title"
          value={request.body}
          onChange={(e) => set({ body: e.target.value })}
          onBlur={() => format('body')}
        />
      </div>
    </form>
  )
}
