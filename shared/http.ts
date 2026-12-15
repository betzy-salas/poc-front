import type { RequestState, ResponseState } from './types'

export const URL_PLACEHOLDER = 'https://[HOST]/[RUTA-DEL-SERVICIO]'

/** La URL todavía tiene marcadores tipo [HOST]: no hay servicio real al que llamar. */
const isPlaceholderUrl = (url: string) => url.trim() === '' || /\[[^\]]*\]/.test(url)

const byteLength = (text: string) => new TextEncoder().encode(text).length

const prettyIfJson = (text: string) => {
  try {
    return JSON.stringify(JSON.parse(text), null, 2)
  } catch {
    return text
  }
}

async function sampleResponse(flowName: string): Promise<ResponseState> {
  const started = performance.now()
  await new Promise((resolve) => setTimeout(resolve, 120))
  const body = JSON.stringify({ flujo: flowName, mensaje: 'Respuesta de ejemplo' }, null, 2)
  return {
    kind: 'ok',
    status: 200,
    statusText: 'OK',
    timeMs: Math.round(performance.now() - started),
    sizeBytes: byteLength(body),
    body,
    sample: true,
  }
}

// Backend Quarkus (DemoResource) que valida TLS con su propio truststore.
const BACKEND_URL = 'http://localhost:8080/demo/execute'

export async function sendRequest(req: RequestState, flowName: string): Promise<ResponseState> {
  if (isPlaceholderUrl(req.url)) return sampleResponse(flowName)

  const headersObj: Record<string, string> = {}
  try {
    for (const h of req.headers) {
      if (h.key.trim()) headersObj[h.key.trim()] = h.value
    }
  } catch {
    return { kind: 'error', message: 'Hay un header con nombre o valor inválido.' }
  }

  const target = req.url.trim()
  if (!/^https?:\/\//i.test(target)) {
    return { kind: 'error', message: 'La URL debe empezar con http:// o https://' }
  }

  const hasBody = !['GET', 'HEAD'].includes(req.method) && req.body.trim() !== ''
  const started = performance.now()
  try {
    const res = await fetch(BACKEND_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        method: req.method,
        url: target,
        headers: headersObj,
        body: hasBody ? req.body : '',
      }),
    })
    const text = await res.text()
    if (!res.ok) {
      return { kind: 'error', message: `Backend HTTP ${res.status}: ${text}` }
    }
    const data = JSON.parse(text)
    return {
      kind: 'ok',
      status: data.status,
      statusText: '',
      timeMs: Math.round(data.durationMs ?? performance.now() - started),
      sizeBytes: byteLength(data.body ?? ''),
      body: prettyIfJson(data.body ?? ''),
      sample: false,
    }
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err)
    return {
      kind: 'error',
      message: `No se pudo completar la petición (${detail}). Revisa la URL, la red o la configuración CORS del servicio.`,
    }
  }
}
