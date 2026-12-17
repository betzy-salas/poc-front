import type { RequestState, ResponseState } from './types'

export const URL_PLACEHOLDER = 'https://[HOST]/[RUTA-DEL-SERVICIO]'

/** La URL todavía tiene marcadores tipo [HOST]: falta reemplazarlos por los datos reales. */
const isPlaceholderUrl = (url: string) => /\[[^\]]*\]/.test(url)

export const byteLength = (text: string) => new TextEncoder().encode(text).length

/**
 * Reacomoda un JSON válido con sangría de dos espacios, sin tocar ningún valor: solo cambia
 * los espacios y saltos de línea entre elementos. No pasa por JSON.parse + JSON.stringify
 * porque eso altera los números largos (cuentas) y los decimales (1.50 pasaría a 1.5).
 */
function reindentJson(text: string): string {
  let out = ''
  let depth = 0
  let inString = false
  let escaped = false
  const newline = () => '\n' + '  '.repeat(depth)

  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (inString) {
      out += c
      if (escaped) escaped = false
      else if (c === '\\') escaped = true
      else if (c === '"') inString = false
      continue
    }
    if (c === '"') {
      inString = true
      out += c
    } else if (/\s/.test(c)) {
      continue
    } else if (c === '{' || c === '[') {
      let j = i + 1
      while (j < text.length && /\s/.test(text[j])) j++
      if (text[j] === '}' || text[j] === ']') {
        out += c + text[j]
        i = j
      } else {
        depth++
        out += c + newline()
      }
    } else if (c === '}' || c === ']') {
      depth--
      out += newline() + c
    } else if (c === ',') {
      out += c + newline()
    } else if (c === ':') {
      out += ': '
    } else {
      out += c
    }
  }
  return out
}

/** Quita lo que suele colarse al copiar y pegar: bordes de tabla, espacios especiales y comillas tipográficas. */
const cleanPastedJson = (text: string) =>
  text
    .replace(/[\u2500-\u257F]/g, '')
    .replace(/[\u00A0\u2007\u202F]/g, ' ')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/[\u201C\u201D]/g, '"')

const isJson = (text: string) => {
  try {
    JSON.parse(text)
    return true
  } catch {
    return false
  }
}

/** Da formato al texto si es JSON (también si solo lo es tras limpiar lo pegado); si no, lo deja igual. */
export const prettyIfJson = (text: string) => {
  if (isJson(text)) return reindentJson(text)
  const cleaned = cleanPastedJson(text)
  return isJson(cleaned) ? reindentJson(cleaned) : text
}

export type ParsedHeaders = { ok: true; headers: Record<string, string> } | { ok: false; message: string }

/**
 * Interpreta el campo «Headers», que se escribe como un objeto JSON:
 * `{ "Content-Type": "application/json", "request-id": "123" }`. Vacío equivale a sin headers.
 */
export function parseHeaders(text: string): ParsedHeaders {
  if (text.trim() === '') return { ok: true, headers: {} }

  let data: unknown
  try {
    data = JSON.parse(text)
  } catch (err) {
    // Al copiar desde una terminal o un documento suelen colarse bordes de tabla (│ ─),
    // espacios especiales o comillas tipográficas. Se reintenta sin ellos.
    try {
      data = JSON.parse(cleanPastedJson(text))
    } catch {
      const detail = err instanceof Error ? err.message : String(err)
      return { ok: false, message: `Los headers no son un JSON válido (${detail}).` }
    }
  }
  if (data === null || typeof data !== 'object' || Array.isArray(data)) {
    return { ok: false, message: 'Los headers deben ser un objeto JSON: { "Nombre": "valor" }.' }
  }

  const headers: Record<string, string> = {}
  for (const [name, value] of Object.entries(data)) {
    if (name.trim() === '') return { ok: false, message: 'Hay un header sin nombre.' }
    if (!['string', 'number', 'boolean'].includes(typeof value)) {
      return { ok: false, message: `El valor del header «${name}» debe ser un texto.` }
    }
    headers[name.trim()] = String(value)
  }
  return { ok: true, headers }
}

/** Backend Quarkus: reenvía las peticiones (DemoResource) y guarda el historial (HistoryResource). */
export const BACKEND_BASE = 'http://localhost:8080/demo'

// DemoResource valida TLS con su propio truststore.
const BACKEND_URL = `${BACKEND_BASE}/execute`

/** `user` es quien ejecuta la petición; el backend lo registra en el historial junto al flujo. */
export async function sendRequest(req: RequestState, flowName: string, user: string): Promise<ResponseState> {
  const parsed = parseHeaders(req.headers)
  if (!parsed.ok) return { kind: 'error', message: parsed.message }
  const headersObj = parsed.headers

  if (req.url.trim() === '') return { kind: 'error', message: 'Falta la URL del servicio.' }

  if (isPlaceholderUrl(req.url)) {
    return { kind: 'error', message: 'Reemplaza los marcadores entre corchetes, como [HOST], por la URL real del servicio.' }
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
        flow: flowName,
        user,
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
    }
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err)
    return {
      kind: 'error',
      message: `No se pudo completar la petición (${detail}). Revisa la URL, la red o la configuración CORS del servicio.`,
    }
  }
}
