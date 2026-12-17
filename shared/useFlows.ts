import { useCallback, useState } from 'react'
import { FLOWS, type Flow } from './flows'
import { sendRequest, URL_PLACEHOLDER } from './http'
import type { FlowState, RequestState } from './types'

let nextId = 1
export const newHeaderId = () => nextId++

const initialFlowState = (): FlowState => ({
  request: {
    method: 'POST',
    url: URL_PLACEHOLDER,
    headers: [
      { id: newHeaderId(), key: 'Content-Type', value: 'application/json' },
      { id: newHeaderId(), key: 'Authorization', value: 'Bearer [TOKEN]' },
    ],
    body: '{\n\n}',
  },
  response: null,
  sending: false,
})

/**
 * Cada flujo del menú conserva su propia petición y su última respuesta.
 * `user` es quien usa la aplicación; viaja con cada envío para el historial.
 */
export function useFlows(user: string) {
  const [activeId, setActiveId] = useState(FLOWS[0].id)
  const [states, setStates] = useState<Record<string, FlowState>>(() =>
    Object.fromEntries(FLOWS.map((f) => [f.id, initialFlowState()])),
  )

  const flow: Flow = FLOWS.find((f) => f.id === activeId) ?? FLOWS[0]
  const state = states[flow.id]

  const patch = useCallback((id: string, changes: Partial<FlowState>) => {
    setStates((prev) => ({ ...prev, [id]: { ...prev[id], ...changes } }))
  }, [])

  const setRequest = (request: RequestState) => patch(flow.id, { request })

  /** Envía la petición del flujo activo; resuelve cuando la respuesta ya está en el estado. */
  const send = async () => {
    const { id, name } = flow
    patch(id, { sending: true })
    const response = await sendRequest(state.request, name, user.trim())
    patch(id, { response, sending: false })
  }

  return { flow, state, activeId, setActiveId, setRequest, send }
}
