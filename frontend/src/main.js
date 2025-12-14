import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import './style.css'

// Импортируем утилиты Telegram
import { initTelegram, setTheme } from './utils/telegram'

// Создаем приложение
const app = createApp(App)
const pinia = createPinia()

// Используем плагины
app.use(pinia)
app.use(router)

// Инициализация Telegram Web App
const tg = initTelegram()

// Устанавливаем тему
setTheme()

// Глобальные свойства
app.config.globalProperties.$tg = tg

// Mount приложения
app.mount('#app')

// Экспортируем для доступа из консоли разработчика
if (import.meta.env.DEV) {
  window.tgApp = app
  window.tgPinia = pinia
  window.tgRouter = router
  window.tg = tg
}