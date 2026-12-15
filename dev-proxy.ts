import type { Connect, Plugin } from 'vite'

/**
 * Proxy de desarrollo para evitar CORS.
 *
 * El navegador llama a `/__proxy?url=<URL real>` en el propio servidor de Vite (mismo
 * origen, sin CORS) y este reenvía la petición al servicio desde Node, donde CORS no aplica.
 * Solo existe con `npm run dev`; no forma parte del build.
 */
export const PROXY_PATH = '/__proxy'

/** Cabecera obligatoria: impide que otra web abierta en el navegador use el proxy. */
const GUARD_HEADER = 'x-poc-proxy'

// Cabeceras del navegador o de la conexión que no deben llegar al servicio.
const SKIP_REQUEST = /^(host|connection|content-length|accept-encoding|origin|referer|cookie|sec-.*|x-poc-proxy)$/i
// Node ya descomprime el body, y las de CORS del servicio no aplican al mismo origen.
const SKIP_RESPONSE = /^(content-encoding|content-length|transfer-encoding|connection|access-control-.*)$/i

const readBody = (req: Connect.IncomingMessage) =>
  new Promise<Uint8Array>((resolve, reject) => {
    const chunks: Uint8Array[] = []
    req.on('data', (c: Uint8Array) => chunks.push(c))
    req.on('end', () => {
      const out = new Uint8Array(chunks.reduce((n, c) => n + c.length, 0))
      let offset = 0
      for (const c of chunks) {
        out.set(c, offset)
        offset += c.length
      }
      resolve(out)
    })
    req.on('error', reject)
  })

const handler: Connect.NextHandleFunction = async (req, res, next) => {
  if (!req.url?.startsWith(PROXY_PATH)) return next()

  const fail = (status: number, message: string) => {
    res.statusCode = status
    res.setHeader('content-type', 'application/json; charset=utf-8')
    res.setHeader('x-proxy-error', '1')
    res.end(JSON.stringify({ error: message }))
  }

  if (!req.headers[GUARD_HEADER]) return fail(403, 'Petición no permitida.')

  let target: URL
  try {
    target = new URL(new URL(req.url, 'http://localhost').searchParams.get('url') ?? '')
    if (!/^https?:$/.test(target.protocol)) throw new Error()
  } catch {
    return fail(400, 'La URL no es válida. Debe empezar con http:// o https://')
  }

  const headers = new Headers()
  for (const [name, value] of Object.entries(req.headers)) {
    if (value === undefined || SKIP_REQUEST.test(name)) continue
    headers.set(name, Array.isArray(value) ? value.join(', ') : value)
  }

  try {
    const method = req.method ?? 'GET'
    const body = await readBody(req)
    const upstream = await fetch(target, {
      method,
      headers,
      body: ['GET', 'HEAD'].includes(method) || body.length === 0 ? undefined : body,
      redirect: 'manual',
    })

    res.statusCode = upstream.status
    res.statusMessage = upstream.statusText
    upstream.headers.forEach((value, name) => {
      if (!SKIP_RESPONSE.test(name)) res.setHeader(name, value)
    })
    res.end(new Uint8Array(await upstream.arrayBuffer()))
  } catch (err) {
    const cause = (err instanceof Error ? err.cause : undefined) as { code?: string; message?: string } | undefined
    const detail = cause?.code || cause?.message || (err instanceof Error ? err.message : String(err))
    fail(502, `No se pudo conectar con ${target.origin} (${detail}).`)
  }
}

export function devProxy(): Plugin {
  return {
    name: 'poc-dev-proxy',
    configureServer(server) {
      server.middlewares.use(handler)
    },
  }
}
