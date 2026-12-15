import type { ResponseState } from './types'

export type ResponseTone = 'idle' | 'ok' | 'error'

/** Tono visual de la respuesta: verde para 2xx, rojo para 4xx/5xx o fallo de conexión. */
export function responseTone(response: ResponseState | null, sending: boolean): ResponseTone {
  if (sending || !response) return 'idle'
  if (response.kind === 'error' || response.status >= 400) return 'error'
  return response.status >= 200 && response.status < 300 ? 'ok' : 'idle'
}

const formatSize = (bytes: number) =>
  bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`

type Props = {
  response: ResponseState | null
  sending: boolean
}

export function ResponseView({ response, sending }: Props) {
  if (sending) {
    return (
      <div className="response">
        <div className="empty">
          <strong>Enviando petición…</strong>
        </div>
      </div>
    )
  }

  if (!response) {
    return (
      <div className="response">
        <div className="empty">
          <strong>Aún no has enviado la petición</strong>
          <span>Al presionar Enviar, aquí verás el estado, el tiempo y el body de la respuesta.</span>
        </div>
      </div>
    )
  }

  if (response.kind === 'error') {
    return (
      <div className="response">
        <div className="meta">
          <span className="badge bad">Error</span>
        </div>
        <div className="empty error" role="alert">
          <strong>La petición falló</strong>
          <span>{response.message}</span>
        </div>
      </div>
    )
  }

  const tone = responseTone(response, false)
  return (
    <div className="response">
      <div className="meta">
        <span className={`badge ${tone === 'error' ? 'bad' : 'good'}`}>
          {response.status} {response.statusText}
        </span>
        <span>
          Tiempo: <b>{response.timeMs} ms</b>
        </span>
        <span>
          Tamaño: <b>{formatSize(response.sizeBytes)}</b>
        </span>
        {response.sample && <span className="badge sample">Datos de ejemplo</span>}
      </div>
      <h3>Body</h3>
      <pre className={`mono code tone-${tone}`}>{response.body || '(sin contenido)'}</pre>
    </div>
  )
}
