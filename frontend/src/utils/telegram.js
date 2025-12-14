// Утилиты для работы с Telegram Web App

// Получить экземпляр Telegram Web App
export const getTelegram = () => {
  return window.Telegram?.WebApp
}

// Инициализация Telegram Web App
export const initTelegram = () => {
  const tg = getTelegram()
  
  if (!tg) {
    console.warn('Telegram Web App not available')
    return null
  }
  
  // Инициализация
  tg.ready()
  tg.expand()
  
  // Настройка цветовой схемы
  const isDark = tg.colorScheme === 'dark'
  tg.setBackgroundColor(isDark ? '#18222d' : '#ffffff')
  tg.setHeaderColor(isDark ? '#1e293b' : '#f8fafc')
  
  // Включаем кнопку "назад" если нужно
  tg.BackButton.isVisible = false
  
  return tg
}

// Получить данные пользователя Telegram
export const getTelegramUser = () => {
  const tg = getTelegram()
  return tg?.initDataUnsafe?.user || null
}

// Получить параметры запуска
export const getLaunchParams = () => {
  const tg = getTelegram()
  return tg?.initData || ''
}

// Отправить данные на сервер Telegram
export const sendData = (data) => {
  const tg = getTelegram()
  if (tg && data) {
    tg.sendData(JSON.stringify(data))
  }
}

// Закрыть приложение
export const closeApp = () => {
  const tg = getTelegram()
  if (tg) {
    tg.close()
  }
}

// Показать алерт
export const showAlert = (message) => {
  const tg = getTelegram()
  if (tg) {
    tg.showAlert(message)
  } else {
    alert(message)
  }
}

// Показать подтверждение
export const showConfirm = (message) => {
  const tg = getTelegram()
  if (tg) {
    return new Promise((resolve) => {
      tg.showConfirm(message, (confirmed) => {
        resolve(confirmed)
      })
    })
  } else {
    return Promise.resolve(confirm(message))
  }
}

// Открыть ссылку
export const openLink = (url) => {
  const tg = getTelegram()
  if (tg) {
    tg.openLink(url)
  } else {
    window.open(url, '_blank')
  }
}

// Включить/выключить кнопку "назад"
export const setBackButton = (visible, callback = null) => {
  const tg = getTelegram()
  if (tg) {
    tg.BackButton.isVisible = visible
    
    if (visible && callback) {
      tg.BackButton.onClick(callback)
    } else if (!visible) {
      tg.BackButton.offClick()
    }
  }
}

// Включить/выключить кнопку "меню"
export const setMainButton = (params) => {
  const tg = getTelegram()
  if (tg) {
    const { text, color, textColor, isActive, isVisible, onClick } = params
    
    if (text) tg.MainButton.text = text
    if (color) tg.MainButton.color = color
    if (textColor) tg.MainButton.textColor = textColor
    if (isActive !== undefined) tg.MainButton.isActive = isActive
    if (isVisible !== undefined) tg.MainButton.isVisible = isVisible
    
    if (onClick) {
      tg.MainButton.onClick(onClick)
    }
  }
}

// Проверить, запущено ли приложение в Telegram
export const isInTelegram = () => {
  return !!window.Telegram?.WebApp
}

// Получить тему (светлая/темная)
export const getTheme = () => {
  const tg = getTelegram()
  return tg?.colorScheme || 'light'
}

// Установить тему приложения
export const setTheme = () => {
  const theme = getTheme()
  document.documentElement.setAttribute('data-theme', theme)
  return theme
}

// Получить язык пользователя
export const getUserLanguage = () => {
  const tg = getTelegram()
  const user = getTelegramUser()
  return user?.language_code || tg?.initDataUnsafe?.user?.language_code || 'en'
}

// Проверить поддержку функций
export const isSupported = (feature) => {
  const tg = getTelegram()
  if (!tg) return false
  
  switch (feature) {
    case 'backButton':
      return !!tg.BackButton
    case 'mainButton':
      return !!tg.MainButton
    case 'theme':
      return !!tg.colorScheme
    case 'haptic':
      return !!tg.HapticFeedback
    default:
      return false
  }
}

// Виброотклик
export const hapticFeedback = (type = 'light') => {
  const tg = getTelegram()
  if (tg?.HapticFeedback) {
    switch (type) {
      case 'light':
        tg.HapticFeedback.impactOccurred('light')
        break
      case 'medium':
        tg.HapticFeedback.impactOccurred('medium')
        break
      case 'heavy':
        tg.HapticFeedback.impactOccurred('heavy')
        break
      case 'success':
        tg.HapticFeedback.notificationOccurred('success')
        break
      case 'error':
        tg.HapticFeedback.notificationOccurred('error')
        break
      case 'warning':
        tg.HapticFeedback.notificationOccurred('warning')
        break
    }
  }
}