export type RequestState = {
  method: string
  url: string
  /** Headers como texto JSON: un objeto con el nombre de cada header y su valor. */
  headers: string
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
    }
  | { kind: 'error'; message: string }

export type FlowState = {
  request: RequestState
  response: ResponseState | null
  sending: boolean
}
