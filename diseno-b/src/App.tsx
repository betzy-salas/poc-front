import { useState } from 'react'
import { RequestForm } from '@shared/RequestForm'
import { ResponseView, responseTone } from '@shared/ResponseView'
import { Shell } from '@shared/Shell'
import { useFlows } from '@shared/useFlows'

type Step = 'request' | 'response'

/** Diseño B: asistente de dos pasos (1 Petición → 2 Respuesta). */
export default function App() {
  const { flow, state, activeId, setActiveId, setRequest, send } = useFlows()
  const [step, setStep] = useState<Step>('request')
  const tone = responseTone(state.response, state.sending)

  const selectFlow = (id: string) => {
    setActiveId(id)
    setStep('request')
  }

  const sendAndShow = () => {
    setStep('response')
    void send()
  }

  return (
    <Shell
      activeId={activeId}
      onSelect={selectFlow}
      title={flow.name}
      subtitle="En el paso 1 armas la petición y en el paso 2 revisas la respuesta."
    >
      <div className="steps" role="tablist" aria-label="Pasos">
        <button
          role="tab"
          aria-selected={step === 'request'}
          className={`step request${step === 'request' ? ' current' : ''}`}
          onClick={() => setStep('request')}
        >
          <b>1</b> Petición
        </button>
        <span className="step-line" aria-hidden="true" />
        <button
          role="tab"
          aria-selected={step === 'response'}
          className={`step response-step tone-${tone}${step === 'response' ? ' current' : ''}`}
          onClick={() => setStep('response')}
        >
          <b>2</b> Respuesta
        </button>
      </div>

      <section className="card step-card" aria-live="polite">
        <div className="card-body">
          {step === 'request' ? (
            <RequestForm request={state.request} sending={state.sending} onChange={setRequest} onSend={sendAndShow} />
          ) : (
            <ResponseView
              response={state.response}
              sending={state.sending}
              footer={
                <div className="response-actions">
                  <button className="btn outline" onClick={() => setStep('request')}>
                    Volver a la petición
                  </button>
                </div>
              }
            />
          )}
        </div>
      </section>
    </Shell>
  )
}
