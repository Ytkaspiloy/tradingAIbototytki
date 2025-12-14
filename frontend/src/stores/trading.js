import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import axios from 'axios'
import { io } from 'socket.io-client'

export const useTradingStore = defineStore('trading', () => {
  // State
  const user = ref(null)
  const isAuthenticated = ref(false)
  const token = ref(localStorage.getItem('trading_token') || null)
  const signals = ref([])
  const trades = ref([])
  const marketData = ref({})
  const botRunning = ref(false)
  const socket = ref(null)
  const balance = ref(0)
  const loading = ref(false)
  
  // Getters
  const activeSignalsCount = computed(() => {
    return signals.value.filter(s => s.status === 'active').length
  })
  
  const recentSignals = computed(() => {
    return signals.value.slice(0, 5)
  })
  
  const dailyProfit = computed(() => {
    const today = new Date().toISOString().split('T')[0]
    return trades.value
      .filter(t => t.closed_at && t.closed_at.startsWith(today))
      .reduce((sum, t) => sum + (t.profit_loss || 0), 0)
  })
  
  const totalProfit = computed(() => {
    return trades.value
      .filter(t => t.status === 'closed')
      .reduce((sum, t) => sum + (t.profit_loss || 0), 0)
  })
  
  const winRate = computed(() => {
    const closedTrades = trades.value.filter(t => t.status === 'closed')
    if (closedTrades.length === 0) return 0
    
    const profitableTrades = closedTrades.filter(t => (t.profit_loss || 0) > 0)
    return (profitableTrades.length / closedTrades.length * 100).toFixed(1)
  })
  
  // Actions
  const initialize = async () => {
    if (token.value) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token.value}`
      isAuthenticated.value = true
      await loadUserData()
      await loadSignals()
      await loadTrades()
      await checkBotStatus()
      connectWebSocket()
    }
  }
  
  const authenticate = async (telegramData) => {
    try {
      loading.value = true
      const response = await axios.post('/api/auth/telegram', telegramData)
      
      token.value = response.data.token
      user.value = response.data.user
      isAuthenticated.value = true
      
      localStorage.setItem('trading_token', token.value)
      axios.defaults.headers.common['Authorization'] = `Bearer ${token.value}`
      
      await Promise.all([
        loadUserData(),
        loadSignals(),
        loadTrades(),
        checkBotStatus()
      ])
      
      connectWebSocket()
      return { success: true, data: response.data }
    } catch (error) {
      console.error('Authentication error:', error)
      return { 
        success: false, 
        error: error.response?.data?.error || 'Authentication failed' 
      }
    } finally {
      loading.value = false
    }
  }
  
  const logout = () => {
    user.value = null
    isAuthenticated.value = false
    token.value = null
    signals.value = []
    trades.value = []
    balance.value = 0
    botRunning.value = false
    
    localStorage.removeItem('trading_token')
    delete axios.defaults.headers.common['Authorization']
    
    if (socket.value) {
      socket.value.disconnect()
      socket.value = null
    }
  }
  
  const loadUserData = async () => {
    try {
      const response = await axios.get('/api/user/profile')
      user.value = response.data.user
      balance.value = response.data.balance || 0
    } catch (error) {
      console.error('Error loading user data:', error)
      throw error
    }
  }
  
  const loadSignals = async () => {
    try {
      const response = await axios.get('/api/signals')
      signals.value = response.data.signals
    } catch (error) {
      console.error('Error loading signals:', error)
      throw error
    }
  }
  
  const loadTrades = async () => {
    try {
      const response = await axios.get('/api/trades')
      trades.value = response.data.trades
    } catch (error) {
      console.error('Error loading trades:', error)
      throw error
    }
  }
  
  const analyzeMarket = async (symbol, timeframe) => {
    try {
      const response = await axios.post('/api/market/analyze', {
        symbol,
        timeframe
      })
      return response.data
    } catch (error) {
      console.error('Error analyzing market:', error)
      throw error
    }
  }
  
  const startBot = async () => {
    try {
      const response = await axios.post('/api/bot/start')
      botRunning.value = true
      return response.data
    } catch (error) {
      console.error('Error starting bot:', error)
      throw error
    }
  }
  
  const stopBot = async () => {
    try {
      const response = await axios.post('/api/bot/stop')
      botRunning.value = false
      return response.data
    } catch (error) {
      console.error('Error stopping bot:', error)
      throw error
    }
  }
  
  const checkBotStatus = async () => {
    try {
      const response = await axios.get('/api/bot/status')
      botRunning.value = response.data.running
    } catch (error) {
      console.error('Error checking bot status:', error)
      throw error
    }
  }
  
  const fetchMarketData = async (symbol, timeframe = 'M5', limit = 100) => {
    try {
      // Здесь будет реальный запрос к API
      // Пока используем заглушку с реальными данными
      const prices = Array.from({ length: limit }, (_, i) => {
        const base = 100 + Math.random() * 10
        const noise = Math.sin(i / 10) * 2 + Math.random() * 0.5
        return base + noise
      })
      
      const labels = Array.from({ length: limit }, (_, i) => {
        const date = new Date()
        date.setMinutes(date.getMinutes() - (limit - i))
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      })
      
      return {
        labels,
        prices,
        symbol,
        timeframe
      }
    } catch (error) {
      console.error('Error fetching market data:', error)
      throw error
    }
  }
  
  const placeTrade = async (symbol, type, amount, stopLoss, takeProfit) => {
    try {
      const response = await axios.post('/api/trades/place', {
        symbol,
        type,
        amount,
        stop_loss: stopLoss,
        take_profit: takeProfit
      })
      
      // Добавляем сделку в список
      trades.value.unshift(response.data.trade)
      
      return response.data
    } catch (error) {
      console.error('Error placing trade:', error)
      throw error
    }
  }
  
  const closeTrade = async (tradeId) => {
    try {
      const response = await axios.post(`/api/trades/${tradeId}/close`)
      
      // Обновляем сделку в списке
      const index = trades.value.findIndex(t => t.id === tradeId)
      if (index !== -1) {
        trades.value[index] = response.data.trade
      }
      
      return response.data
    } catch (error) {
      console.error('Error closing trade:', error)
      throw error
    }
  }
  
  const connectWebSocket = () => {
    if (!token.value || socket.value) return
    
    socket.value = io({
      auth: {
        token: token.value
      },
      transports: ['websocket', 'polling']
    })
    
    socket.value.on('connect', () => {
      console.log('WebSocket connected')
    })
    
    socket.value.on('disconnect', (reason) => {
      console.log('WebSocket disconnected:', reason)
    })
    
    socket.value.on('new_signal', (data) => {
      console.log('New signal received:', data)
      signals.value.unshift(data.signal)
      
      // Ограничиваем количество
      if (signals.value.length > 50) {
        signals.value = signals.value.slice(0, 50)
      }
    })
    
    socket.value.on('trade_update', (data) => {
      console.log('Trade update received:', data)
      
      const index = trades.value.findIndex(t => t.id === data.trade.id)
      if (index !== -1) {
        trades.value[index] = data.trade
      } else {
        trades.value.unshift(data.trade)
      }
    })
    
    socket.value.on('price_update', (data) => {
      // Обновляем рыночные данные
      if (!marketData.value[data.symbol]) {
        marketData.value[data.symbol] = {}
      }
      marketData.value[data.symbol][data.timeframe] = data.price
    })
    
    socket.value.on('bot_status', (data) => {
      botRunning.value = data.running
    })
    
    socket.value.on('error', (error) => {
      console.error('WebSocket error:', error)
    })
  }
  
  const disconnectWebSocket = () => {
    if (socket.value) {
      socket.value.disconnect()
      socket.value = null
    }
  }
  
  // Инициализация при создании store
  if (token.value) {
    initialize()
  }
  
  return {
    // State
    user,
    isAuthenticated,
    signals,
    trades,
    marketData,
    botRunning,
    balance,
    loading,
    
    // Getters
    activeSignalsCount,
    recentSignals,
    dailyProfit,
    totalProfit,
    winRate,
    
    // Actions
    initialize,
    authenticate,
    logout,
    loadSignals,
    loadTrades,
    analyzeMarket,
    startBot,
    stopBot,
    checkBotStatus,
    fetchMarketData,
    placeTrade,
    closeTrade,
    disconnectWebSocket
  }
})