import { createPinia } from 'pinia'
import { createApp } from 'vue'
import { whenSessionExpires } from './api'
import App from './App.vue'
import { router } from './router'
import { useAuth } from './stores/auth'
import '@fontsource-variable/inter/wght.css'
import '@fontsource-variable/inter-tight/wght.css'
import './styles.css'

const app = createApp(App).use(createPinia())
whenSessionExpires(() => {
  useAuth().expire()
  const { meta, fullPath } = router.currentRoute.value
  if (meta.auth) router.push({ name: 'login', query: { tiep: fullPath } })
})
app.use(router).mount('#app')
