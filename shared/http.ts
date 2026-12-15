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

export async function sendRequest(req: RequestState, flowName: string): Promise<ResponseState> {
  if (isPlaceholderUrl(req.url)) return sampleResponse(flowName)

  const headers = new Headers()
  try {
    for (const h of req.headers) {
      if (h.key.trim()) headers.append(h.key.trim(), h.value)
    }
  } catch {
    return { kind: 'error', message: 'Hay un header con nombre o valor inválido.' }
  }

  const target = req.url.trim()
  if (!/^https?:\/\//i.test(target)) {
    return { kind: 'error', message: 'La URL debe empezar con http:// o https://' }
  }

  // En desarrollo la llamada pasa por el proxy de Vite (ver dev-proxy.mts) para evitar CORS.
  const viaProxy = import.meta.env.DEV
  if (viaProxy) headers.set('x-poc-proxy', '1')
  const endpoint = viaProxy ? `/__proxy?url=${encodeURIComponent(target)}` : target

  const hasBody = !['GET', 'HEAD'].includes(req.method) && req.body.trim() !== ''
  const started = performance.now()
  try {
    const res = await fetch(endpoint, {
      method: req.method,
      headers,
      body: hasBody ? req.body : undefined,
    })
    const text = await res.text()
    if (res.headers.has('x-proxy-error')) {
      let message = text
      try {
        message = JSON.parse(text).error
      } catch {
        /* se muestra el texto tal cual */
      }
      return { kind: 'error', message }
    }
    return {
      kind: 'ok',
      status: res.status,
      statusText: res.statusText,
      timeMs: Math.round(performance.now() - started),
      sizeBytes: byteLength(text),
      body: prettyIfJson(text),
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
