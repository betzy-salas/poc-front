import { useState } from 'react'
import { useUser } from '@shared/history'
import { RequestForm } from '@shared/RequestForm'
import { ResponseView, responseTone } from '@shared/ResponseView'
import { HISTORY_ID, Shell } from '@shared/Shell'
import { useFlows } from '@shared/useFlows'
import { HistoryView } from './HistoryView'

/** Petición y respuesta lado a lado, más el historial de peticiones enviadas. */
export default function App() {
  const [user, setUser] = useUser()
  const [showHistory, setShowHistory] = useState(false)
  const { flow, state, activeId, setActiveId, setRequest, send } = useFlows(user)
  const tone = responseTone(state.response, state.sending)

  const select = (id: string) => {
    setShowHistory(id === HISTORY_ID)
    if (id !== HISTORY_ID) setActiveId(id)
  }

  if (showHistory) {
    return (
      <Shell
        activeId={HISTORY_ID}
        onSelect={select}
        user={user}
        onUserChange={setUser}
        title="Historial"
        subtitle="Peticiones enviadas a los servicios, con su fecha, hora, usuario y resultado."
      >
        <HistoryView />
      </Shell>
    )
  }

  return (
    <Shell
      activeId={activeId}
      onSelect={select}
      user={user}
      onUserChange={setUser}
      title={flow.name}
      subtitle="Arma la petición de este flujo: método, URL, headers y body."
    >
      <div className="panels">
        <section className="card panel">
          <header className="panel-head request">
            <b>1</b> Petición
          </header>
          <div className="card-body">
            <RequestForm request={state.request} sending={state.sending} onChange={setRequest} onSend={send} />
          </div>
        </section>

        <section className="card panel" aria-live="polite">
          <header className={`panel-head response-head tone-${tone}`}>
            <b>2</b> Respuesta
          </header>
          <div className="card-body">
            <ResponseView response={state.response} sending={state.sending} />
          </div>
        </section>
      </div>
    </Shell>
  )
}
