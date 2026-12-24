import { onScopeDispose, ref, type Ref } from 'vue'
import type { Language } from '@/types'

interface Recognition {
  lang: string
  continuous: boolean
  interimResults: boolean
  start(): void
  stop(): void
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onend: (() => void) | null
  onerror: ((e: { error: string }) => void) | null
}

/** Nhập bằng giọng nói qua Web Speech API (Chrome, Edge, Safari). */
export function useSpeech(text: Ref<string>, language: Language) {
  const w = window as unknown as Record<string, (new () => Recognition) | undefined>
  const Speech = w.SpeechRecognition ?? w.webkitSpeechRecognition
  const listening = ref(false)
  const speechError = ref('')
  let recognition: Recognition | null = null

  function toggle() {
    if (!Speech) return
    if (listening.value) return recognition?.stop()

    const before = text.value ? `${text.value.trimEnd()} ` : ''
    speechError.value = ''
    recognition = new Speech()
    recognition.lang = language === 'en' ? 'en-US' : 'vi-VN'
    recognition.continuous = true
    recognition.interimResults = true
    recognition.onresult = (e) => {
      text.value = before + Array.from(e.results, (r) => r[0]!.transcript.trim()).join(' ')
    }
    recognition.onend = () => (listening.value = false)
    recognition.onerror = (e) => {
      if (e.error === 'not-allowed') speechError.value = 'Trình duyệt chưa cho phép dùng mic.'
      else if (e.error !== 'no-speech' && e.error !== 'aborted') speechError.value = 'Không nhận được giọng nói, bạn gõ câu trả lời nhé.'
    }
    recognition.start()
    listening.value = true
  }

  function stop() {
    if (!recognition) return
    recognition.onresult = null
    recognition.stop()
  }
  onScopeDispose(stop)

  return { supported: Boolean(Speech), listening, speechError, toggle, stop }
}
