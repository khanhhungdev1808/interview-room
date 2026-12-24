import { onScopeDispose, ref, type Ref } from 'vue'
import type { Language } from '@/types'
import { use } from './claude'

const dictation = use('dictation')

/** Bản thay thế cho composables/useSpeech: artifact cấm Web Speech, phải dùng dictation của Claude. */
export function useSpeech(text: Ref<string>, _language: Language) {
  const supported = ref(false)
  const listening = ref(false)
  const speechError = ref('')
  let before = ''
  let alive = true

  dictation.then((d) => {
    if (!d || !alive) return
    supported.value = true
    d.onPartial(({ text: heard }) => alive && listening.value && (text.value = before + heard))
    d.onFinal(({ text: heard }) => {
      if (!alive) return
      text.value = before + heard
      before = `${text.value.trimEnd()} `
    })
    d.onState(({ state }) => (listening.value = state === 'listening'))
  })

  function toggle() {
    dictation.then((d) => {
      if (listening.value) return void d?.stop().catch(() => {})
      before = text.value ? `${text.value.trimEnd()} ` : ''
      speechError.value = ''
      d?.start().catch(() => (speechError.value = 'Không mở được mic, bạn gõ câu trả lời nhé.'))
    })
  }
  const stop = () => void (listening.value && dictation.then((d) => d?.stop().catch(() => {})))
  onScopeDispose(() => {
    stop()
    alive = false
  })
  return { supported, listening, speechError, toggle, stop }
}
