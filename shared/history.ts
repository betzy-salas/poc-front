import { useCallback, useState } from 'react'
import { BACKEND_BASE, byteLength, prettyIfJson } from './http'
import type { ResponseState } from './types'

/** Una línea del archivo de encabezado del backend (`historial/encabezado.jsonl`). */
export type HistoryHeader = {
  id: string
  /** aaaa-mm-dd */
  fecha: string
  /** hh:mm:ss */
  hora: string
  flujo: string
  usuario: string
  /** Código HTTP («200») o «Error: motivo» si la petición no se pudo completar. */
  resultado: string
  metodo: string
  url: string
}

/** Archivo de detalle de una petición (`historial/detalle/<id>.json`). */
export type HistoryDetail = Omit<HistoryHeader, 'metodo' | 'url'> & {
  peticion: { metodo: string; url: string; headers: Record<string, string>; body: string }
  respuesta: { status: number; duracionMs: number; body: string | null } | null
  error: string | null
}

const HISTORY_URL = `${BACKEND_BASE}/history`

async function call(url: string, init?: RequestInit): Promise<Response> {
  let res: Response
  try {
    res = await fetch(url, init)
  } catch {
    throw new Error('No se pudo conectar con el backend. Confirma que esté corriendo en el puerto 8080.')
  }
  if (!res.ok) throw new Error(`El backend respondió HTTP ${res.status}.`)
  return res
}

/** Listado, de la más reciente a la más antigua. */
export const fetchHistory = async (): Promise<HistoryHeader[]> => (await call(HISTORY_URL)).json()

export const fetchHistoryDetail = async (id: string): Promise<HistoryDetail> =>
  (await call(`${HISTORY_URL}/${encodeURIComponent(id)}`)).json()

export const clearHistory = async (): Promise<void> => {
  await call(HISTORY_URL, { method: 'DELETE' })
}

/** Código HTTP del resultado, o null si la petición no llegó a tener respuesta. */
export const resultStatus = (resultado: string): number | null =>
  /^\d+$/.test(resultado) ? Number(resultado) : null

/** Convierte el detalle guardado al mismo formato que usa el panel «Respuesta». */
export function detailResponse(detail: HistoryDetail): ResponseState {
  if (!detail.respuesta) {
    return { kind: 'error', message: detail.error ?? detail.resultado }
  }
  const body = detail.respuesta.body ?? ''
  return {
    kind: 'ok',
    status: detail.respuesta.status,
    statusText: '',
    timeMs: detail.respuesta.duracionMs,
    sizeBytes: byteLength(body),
    body: prettyIfJson(body),
    sample: false,
  }
}

const USER_KEY = 'poc-core-cuentas.usuario'

/** Nombre de quien usa la aplicación; se recuerda en este navegador. */
export function useUser() {
  const [user, setUserState] = useState(() => {
    try {
      return localStorage.getItem(USER_KEY) ?? ''
    } catch {
      return ''
    }
  })

  const setUser = useCallback((value: string) => {
    setUserState(value)
    try {
      localStorage.setItem(USER_KEY, value)
    } catch {
      /* sin almacenamiento: el nombre dura mientras la página esté abierta */
    }
  }, [])

  return [user, setUser] as const
}
