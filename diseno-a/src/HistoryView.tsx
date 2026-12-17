import { useCallback, useEffect, useState } from 'react'
import {
  clearHistory,
  detailResponse,
  fetchHistory,
  fetchHistoryDetail,
  resultStatus,
  type HistoryDetail,
  type HistoryHeader,
} from '@shared/history'
import { ResponseView, responseTone } from '@shared/ResponseView'

/** aaaa-mm-dd → dd/mm/aaaa */
const formatDate = (fecha: string) => fecha.split('-').reverse().join('/')

const userLabel = (usuario: string) => usuario.trim() || 'Sin identificar'

const errorMessage = (err: unknown) => (err instanceof Error ? err.message : String(err))

function ResultBadge({ resultado }: { resultado: string }) {
  const status = resultStatus(resultado)
  const bad = status === null || status >= 400
  return (
    <span className={`badge ${bad ? 'bad' : 'good'}`} title={resultado}>
      {resultado}
    </span>
  )
}

const eyeIcon = (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
)

/** Listado de peticiones (archivo de encabezado) y, al elegir una, su detalle (archivo por UUID). */
export function HistoryView() {
  const [entries, setEntries] = useState<HistoryHeader[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const reload = useCallback(async () => {
    setLoading(true)
    try {
      setEntries(await fetchHistory())
      setError(null)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void reload()
  }, [reload])

  const clear = async () => {
    if (!window.confirm('¿Borrar todo el historial? Se eliminan los archivos guardados y no se puede deshacer.')) return
    try {
      await clearHistory()
      await reload()
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  if (selectedId) return <HistoryDetailView id={selectedId} onBack={() => setSelectedId(null)} />

  if (error) {
    return (
      <section className="card">
        <div className="card-body">
          <div className="empty error" role="alert">
            <strong>No se pudo cargar el historial</strong>
            <span>{error}</span>
            <button type="button" className="btn outline small" onClick={reload} disabled={loading}>
              Reintentar
            </button>
          </div>
        </div>
      </section>
    )
  }

  if (!entries) {
    return (
      <section className="card">
        <div className="card-body">
          <div className="empty">
            <strong>Cargando historial…</strong>
          </div>
        </div>
      </section>
    )
  }

  if (entries.length === 0) {
    return (
      <section className="card">
        <div className="card-body">
          <div className="empty">
            <strong>Aún no hay peticiones en el historial</strong>
            <span>Cada petición que envíes a un servicio desde un flujo se guarda aquí con su respuesta.</span>
            <button type="button" className="btn outline small" onClick={reload} disabled={loading}>
              Actualizar
            </button>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="card">
      <div className="card-body">
        <div className="section-head history-head">
          <p className="muted">
            {entries.length} {entries.length === 1 ? 'petición' : 'peticiones'}, de la más reciente a la más antigua.
          </p>
          <div className="history-actions">
            <button type="button" className="btn outline" onClick={reload} disabled={loading}>
              {loading ? 'Actualizando…' : 'Actualizar'}
            </button>
            <button type="button" className="btn outline" onClick={clear}>
              Borrar historial
            </button>
          </div>
        </div>

        <div className="table-wrap">
          <table className="history-table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Hora</th>
                <th>Usuario</th>
                <th>Flujo</th>
                <th>Petición</th>
                <th>Resultado</th>
                <th>
                  <span className="sr-only">Acciones</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {entries.map((e) => (
                <tr key={e.id}>
                  <td className="nowrap">{formatDate(e.fecha)}</td>
                  <td className="nowrap">{e.hora}</td>
                  <td className="nowrap">{userLabel(e.usuario)}</td>
                  <td>{e.flujo}</td>
                  <td className="url-cell mono" title={e.url}>
                    <b>{e.metodo}</b> {e.url}
                  </td>
                  <td className="result-cell">
                    <ResultBadge resultado={e.resultado} />
                  </td>
                  <td className="nowrap">
                    <button type="button" className="btn outline small" onClick={() => setSelectedId(e.id)}>
                      {eyeIcon} Ver detalle
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}

function HistoryDetailView({ id, onBack }: { id: string; onBack: () => void }) {
  const [detail, setDetail] = useState<HistoryDetail | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let current = true
    fetchHistoryDetail(id).then(
      (d) => current && setDetail(d),
      (err) => current && setError(errorMessage(err)),
    )
    return () => {
      current = false
    }
  }, [id])

  const back = (
    <button type="button" className="btn outline" onClick={onBack}>
      ← Volver al historial
    </button>
  )

  if (error || !detail) {
    return (
      <>
        <div className="detail-bar">{back}</div>
        <section className="card">
          <div className="card-body">
            {error ? (
              <div className="empty error" role="alert">
                <strong>No se pudo cargar el detalle</strong>
                <span>{error}</span>
              </div>
            ) : (
              <div className="empty">
                <strong>Cargando detalle…</strong>
              </div>
            )}
          </div>
        </section>
      </>
    )
  }

  const { peticion } = detail
  const headers = Object.entries(peticion.headers ?? {})
  const response = detailResponse(detail)
  const tone = responseTone(response, false)

  return (
    <>
      <div className="detail-bar">
        {back}
        <div className="meta detail-meta">
          <span>
            Fecha: <b>{formatDate(detail.fecha)}</b>
          </span>
          <span>
            Hora: <b>{detail.hora}</b>
          </span>
          <span>
            Usuario: <b>{userLabel(detail.usuario)}</b>
          </span>
          <span>
            Flujo: <b>{detail.flujo}</b>
          </span>
          <span className="mono" title="Identificador de la petición">
            {detail.id}
          </span>
        </div>
      </div>

      <div className="panels">
        <section className="card panel">
          <header className="panel-head request">
            <b>1</b> Petición
          </header>
          <div className="card-body">
            <div className="readonly-url">
              <span className="method-tag">{peticion.metodo}</span>
              <code className="mono">{peticion.url}</code>
            </div>

            <div className="section-head">
              <h3>Headers</h3>
            </div>
            {headers.length === 0 ? (
              <p className="muted">Sin headers.</p>
            ) : (
              <dl className="readonly-headers mono">
                {headers.map(([key, value]) => (
                  <div key={key}>
                    <dt>{key}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            )}

            <div className="body-field">
              <h3>Body</h3>
              <pre className="mono code">{peticion.body?.trim() ? peticion.body : '(sin body)'}</pre>
            </div>
          </div>
        </section>

        <section className="card panel">
          <header className={`panel-head response-head tone-${tone}`}>
            <b>2</b> Respuesta
          </header>
          <div className="card-body">
            <ResponseView response={response} sending={false} />
          </div>
        </section>
      </div>
    </>
  )
}
