import { useState, useRef } from 'react'
import { initVoicePipeline } from './modelLoader'
import { runVoiceTurn, cancelPipeline } from './voicePipeline'

function App() {
  const [status, setStatus] = useState('idle')
  const [transcript, setTranscript] = useState('')
  const [reply, setReply] = useState('')
  const [modelsReady, setModelsReady] = useState(false)

  async function handleLoadModels() {
    setStatus('loading models...')
    await initVoicePipeline((msg) => setStatus(msg))
    setModelsReady(true)
    setStatus('Models loaded — ready to talk!')
  }

  async function handleTalk() {
    setTranscript('')
    setReply('')
    try {
      await runVoiceTurn({
        systemPrompt: 'You are a helpful assistant. Keep answers brief.',
        recordDurationMs: 5000,
        onStatus: (msg) => setStatus(msg),
        onTranscript: (t) => setTranscript(t),
        onReply: (accumulated) => setReply(accumulated),
      })
    } catch (err) {
      setStatus(`Error: ${err.message}`)
      console.error(err)
    }
  }

  function handleCancel() {
    cancelPipeline()
    setStatus('Cancelled')
  }

  return (
    <div>
      <p>Status: {status}</p>

      {!modelsReady ? (
        <button onClick={handleLoadModels}>Load Models</button>
      ) : (
        <>
          <button onClick={handleTalk}>🎤 Talk (5 sec)</button>
          <button onClick={handleCancel}>Cancel</button>
        </>
      )}

      <p>You said: {transcript}</p>
      <p>AI reply: {reply}</p>
    </div>
  )
}
export default App
