import { onScopeDispose, ref } from 'vue'
import type { Language } from '@/types'

/** Đọc câu hỏi thành tiếng. Chỉ bật khi máy có giọng đọc đúng ngôn ngữ. */
export function useReadAloud() {
  const synth = window.speechSynthesis as SpeechSynthesis | undefined
  const voices = ref<SpeechSynthesisVoice[]>([])
  const refresh = () => (voices.value = synth?.getVoices() ?? [])
  refresh()
  synth?.addEventListener?.('voiceschanged', refresh)

  const voiceFor = (language: Language) => voices.value.find((v) => v.lang.toLowerCase().startsWith(language))

  function read(text: string, language: Language) {
    const voice = voiceFor(language)
    if (!synth || !voice) return
    synth.cancel()
    const speech = new SpeechSynthesisUtterance(text)
    speech.voice = voice
    speech.lang = voice.lang
    synth.speak(speech)
  }

  const hush = () => synth?.cancel()
  onScopeDispose(() => {
    hush()
    synth?.removeEventListener?.('voiceschanged', refresh)
  })
  return { voiceFor, read, hush }
}
