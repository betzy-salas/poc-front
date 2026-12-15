import { RequestForm } from '@shared/RequestForm'
import { ResponseView, responseTone } from '@shared/ResponseView'
import { Shell } from '@shared/Shell'
import { useFlows } from '@shared/useFlows'

/** Diseño A: petición y respuesta lado a lado. */
export default function App() {
  const { flow, state, activeId, setActiveId, setRequest, send } = useFlows()
  const tone = responseTone(state.response, state.sending)

  return (
    <Shell
      activeId={activeId}
      onSelect={setActiveId}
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
