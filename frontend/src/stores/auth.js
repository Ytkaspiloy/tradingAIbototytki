import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useTradingStore } from './trading'

export const useAuthStore = defineStore('auth', () => {
  const tradingStore = useTradingStore()
  
  const initData = ref(null)
  const telegramUser = ref(null)
  const isLoading = ref(false)
  
  const initTelegram = () => {
    if (window.Telegram?.WebApp) {
      const tg = window.Telegram.WebApp
      
      // Инициализация
      tg.ready()
      tg.expand()
      
      // Получаем данные пользователя
      initData.value = tg.initData || tg.initDataUnsafe
      telegramUser.value = tg.initDataUnsafe?.user
      
      // Настройка темы
      tg.setBackgroundColor('#667eea')
      tg.setHeaderColor('#764ba2')
      
      // Если пользователь авторизован в Telegram, пробуем автоматическую аутентификацию
      if (telegramUser.value && !tradingStore.isAuthenticated) {
        handleTelegramAuth()
      }
      
      return { tg, user: telegramUser.value }
    }
    
    return null
  }
  
  const handleTelegramAuth = async () => {
    if (!telegramUser.value) return
    
    isLoading.value = true
    try {
      const result = await tradingStore.authenticate({
        telegram_id: telegramUser.value.id.toString(),
        username: telegramUser.value.username,
        first_name: telegramUser.value.first_name,
        last_name: telegramUser.value.last_name,
        photo_url: telegramUser.value.photo_url,
        language_code: telegramUser.value.language_code,
        initData: initData.value
      })
      
      return result
    } finally {
      isLoading.value = false
    }
  }
  
  const requestPhoneNumber = () => {
    if (window.Telegram?.WebApp) {
      const tg = window.Telegram.WebApp
      tg.requestContact()
    }
  }
  
  const requestLocation = () => {
    if (window.Telegram?.WebApp) {
      const tg = window.Telegram.WebApp
      tg.requestLocation()
    }
  }
  
  return {
    initData,
    telegramUser,
    isLoading,
    initTelegram,
    handleTelegramAuth,
    requestPhoneNumber,
    requestLocation
  }
})