import { VoicePipeline } from '@runanywhere/web'

const pipeline = new VoicePipeline()

/**
 * Record audio from the microphone for a fixed duration.
 * Returns a Float32Array of PCM samples at 16 kHz.
 */
async function recordAudio(durationMs = 10000) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
  const audioCtx = new AudioContext({ sampleRate: 16000 })
  const source = audioCtx.createMediaStreamSource(stream)
  const processor = audioCtx.createScriptProcessor(4096, 1, 1)

  const chunks = []
  processor.onaudioprocess = (e) => {
    chunks.push(new Float32Array(e.inputBuffer.getChannelData(0)))
  }
  source.connect(processor)
  processor.connect(audioCtx.destination)

  await new Promise((resolve) => setTimeout(resolve, durationMs))

  processor.disconnect()
  source.disconnect()
  stream.getTracks().forEach((t) => t.stop())
  await audioCtx.close()

  // Concatenate all chunks into one Float32Array
  const totalLength = chunks.reduce((sum, c) => sum + c.length, 0)
  const result = new Float32Array(totalLength)
  let offset = 0
  for (const chunk of chunks) {
    result.set(chunk, offset)
    offset += chunk.length
  }
  return result
}

/**
 * Play back a Float32Array of PCM audio at the given sample rate.
 */
function playAudio(audioData, sampleRate) {
  const audioCtx = new AudioContext({ sampleRate })
  const buffer = audioCtx.createBuffer(1, audioData.length, sampleRate)
  buffer.getChannelData(0).set(audioData)
  const source = audioCtx.createBufferSource()
  source.buffer = buffer
  source.connect(audioCtx.destination)
  source.start()
  source.onended = () => audioCtx.close()
}

/**
 * Run one voice turn: record mic → STT → LLM → TTS → play audio.
 */
export async function runVoiceTurn({
  onStatus,
  onTranscript,
  onReply,
  systemPrompt,
  recordDurationMs = 10000,
}) {
  onStatus?.('Recording… speak now!')
  const audioData = await recordAudio(recordDurationMs)

  onStatus?.('Processing…')
  const result = await pipeline.processTurn(audioData, {
    systemPrompt: systemPrompt ?? 'You are a helpful voice assistant.',
  }, {
    onTranscription: (text) => onTranscript?.(text),
    onResponseToken: (_token, accumulated) => onReply?.(accumulated),
    onSynthesisComplete: (audio, sampleRate) => {
      onStatus?.('Playing response…')
      playAudio(audio, sampleRate)
    },
    onError: (error, stage) => {
      console.error(`Pipeline error at ${stage}:`, error)
      onStatus?.(`Error at ${stage}: ${error.message}`)
    },
  })

  onStatus?.('Done!')
  return result
}

/**
 * Cancel any in-progress generation.
 */
export function cancelPipeline() {
  pipeline.cancel()
}
