import { RunAnywhere, SDKEnvironment, ModelManager,
         ModelCategory, LLMFramework } from '@runanywhere/web'
import { LlamaCPP } from '@runanywhere/web-llamacpp'
import { ONNX } from '@runanywhere/web-onnx'

export async function initVoicePipeline(onProgress) {

  // 1. Initialize the SDK
  await RunAnywhere.initialize({
    environment: SDKEnvironment.Development,
    debug: true  // shows logs in browser console — helpful for you
  })

  // 2. Register both backends
  await LlamaCPP.register()  // handles the LLM
  await ONNX.register()      // handles STT, TTS, VAD

  // 3. Register all 4 models
  RunAnywhere.registerModels([

    // VAD — detects when you start/stop speaking
    {
      id: 'silero-vad-v5',
      name: 'Silero VAD v5',
      url: 'https://huggingface.co/runanywhere/silero-vad-v5/resolve/main/silero_vad.onnx',
      files: ['silero_vad.onnx'],
      framework: LLMFramework.ONNX,
      modality: ModelCategory.Audio,
      memoryRequirement: 5_000_000,
    },

    // STT — speech to text (Whisper)
    {
      id: 'sherpa-onnx-whisper-tiny.en',
      name: 'Whisper Tiny English',
      url: 'https://huggingface.co/runanywhere/sherpa-onnx-whisper-tiny.en/resolve/main/sherpa-onnx-whisper-tiny.en.tar.gz',
      framework: LLMFramework.ONNX,
      modality: ModelCategory.SpeechRecognition,
      memoryRequirement: 105_000_000,
      artifactType: 'archive',
    },

    // LLM — the AI brain
    {
      id: 'lfm2-350m-q4_k_m',
      name: 'LFM2 350M',
      repo: 'LiquidAI/LFM2-350M-GGUF',
      files: ['LFM2-350M-Q4_K_M.gguf'],
      framework: LLMFramework.LlamaCpp,
      modality: ModelCategory.Language,
      memoryRequirement: 250_000_000,
    },

    // TTS — text to speech (Piper)
    {
      id: 'vits-piper-en_US-lessac-medium',
      name: 'Piper TTS',
      url: 'https://huggingface.co/runanywhere/vits-piper-en_US-lessac-medium/resolve/main/vits-piper-en_US-lessac-medium.tar.gz',
      framework: LLMFramework.ONNX,
      modality: ModelCategory.SpeechSynthesis,
      memoryRequirement: 65_000_000,
      artifactType: 'archive',
    },
  ])

  // 4. Download and load each model
  // coexist: true = keep all 4 in RAM at the same time (required!)
  const modelIds = [
    'silero-vad-v5',
    'sherpa-onnx-whisper-tiny.en',
    'lfm2-350m-q4_k_m',
    'vits-piper-en_US-lessac-medium',
  ]

  for (const id of modelIds) {
    onProgress?.(`Downloading: ${id}`)
    await ModelManager.downloadModel(id)
    onProgress?.(`Loading: ${id}`)
    await ModelManager.loadModel(id, { coexist: true })
    onProgress?.(`Ready: ${id}`)
  }

  onProgress?.('All models ready!')
  return true
}
