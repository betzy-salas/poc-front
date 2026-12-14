export type HeaderRow = { id: number; key: string; value: string }

export type RequestState = {
  method: string
  url: string
  headers: HeaderRow[]
  body: string
}

export type ResponseState =
  | {
      kind: 'ok'
      status: number
      statusText: string
      timeMs: number
      sizeBytes: number
      body: string
      /** true cuando la respuesta es simulada (la URL aún es el placeholder) */
      sample: boolean
    }
  | { kind: 'error'; message: string }

export type FlowState = {
  request: RequestState
  response: ResponseState | null
  sending: boolean
}
