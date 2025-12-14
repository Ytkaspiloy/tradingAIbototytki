import axios from 'axios'

// Базовый URL API
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

// Создаем экземпляр axios
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000, // 30 секунд
  headers: {
    'Content-Type': 'application/json'
  }
})

// Интерцептор запросов
api.interceptors.request.use(
  (config) => {
    // Добавляем токен авторизации если есть
    const token = localStorage.getItem('trading_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    
    // Добавляем заголовки для Telegram Mini App
    if (window.Telegram?.WebApp) {
      const tg = window.Telegram.WebApp
      config.headers['Telegram-Init-Data'] = tg.initData
    }
    
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Интерцептор ответов
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config
    
    // Если ошибка 401 (Unauthorized)
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true
      
      // Попробуем обновить токен
      try {
        const refreshToken = localStorage.getItem('trading_refresh_token')
        if (refreshToken) {
          const response = await api.post('/api/auth/refresh', { refresh_token: refreshToken })
          
          const { token, refresh_token } = response.data
          localStorage.setItem('trading_token', token)
          localStorage.setItem('trading_refresh_token', refresh_token)
          
          // Повторяем оригинальный запрос
          originalRequest.headers.Authorization = `Bearer ${token}`
          return api(originalRequest)
        }
      } catch (refreshError) {
        // Если не удалось обновить токен, выходим
        localStorage.removeItem('trading_token')
        localStorage.removeItem('trading_refresh_token')
        window.location.href = '/auth'
        return Promise.reject(refreshError)
      }
    }
    
    // Обработка других ошибок
    if (error.response) {
      console.error('API Error:', {
        status: error.response.status,
        data: error.response.data,
        url: originalRequest.url
      })
    }
    
    return Promise.reject(error)
  }
)

// API методы
export const marketAPI = {
  // Получить данные рынка
  getMarketData: (symbol, timeframe, limit = 100) =>
    api.get(`/api/market/data/${symbol}`, {
      params: { timeframe, limit }
    }),
  
  // Анализировать рынок
  analyzeMarket: (symbol, timeframe) =>
    api.post('/api/market/analyze', { symbol, timeframe }),
  
  // Получить список инструментов
  getInstruments: () => api.get('/api/market/instruments'),
  
  // Получить исторические данные
  getHistory: (symbol, timeframe, from, to) =>
    api.get(`/api/market/history/${symbol}`, {
      params: { timeframe, from, to }
    })
}

export const tradingAPI = {
  // Сигналы
  getSignals: (params) => api.get('/api/signals', { params }),
  getSignal: (id) => api.get(`/api/signals/${id}`),
  createSignal: (data) => api.post('/api/signals', data),
  
  // Сделки
  getTrades: (params) => api.get('/api/trades', { params }),
  getTrade: (id) => api.get(`/api/trades/${id}`),
  placeTrade: (data) => api.post('/api/trades', data),
  closeTrade: (id) => api.post(`/api/trades/${id}/close`),
  cancelTrade: (id) => api.delete(`/api/trades/${id}`),
  
  // Управление ботом
  startBot: () => api.post('/api/bot/start'),
  stopBot: () => api.post('/api/bot/stop'),
  botStatus: () => api.get('/api/bot/status'),
  
  // Статистика
  getStatistics: (period) => api.get('/api/statistics', { params: { period } })
}

export const userAPI = {
  // Профиль
  getProfile: () => api.get('/api/user/profile'),
  updateProfile: (data) => api.put('/api/user/profile', data),
  
  // Настройки
  getSettings: () => api.get('/api/user/settings'),
  updateSettings: (data) => api.put('/api/user/settings', data),
  
  // Уведомления
  getNotifications: () => api.get('/api/user/notifications'),
  markNotificationAsRead: (id) => api.put(`/api/user/notifications/${id}/read`)
}

export const authAPI = {
  // Аутентификация через Telegram
  telegramAuth: (data) => api.post('/api/auth/telegram', data),
  
  // Обновление токена
  refreshToken: (refreshToken) => api.post('/api/auth/refresh', { refresh_token: refreshToken }),
  
  // Выход
  logout: () => api.post('/api/auth/logout')
}

export default api