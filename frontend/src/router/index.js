import { createRouter, createWebHistory } from 'vue-router'
import { useTradingStore } from '@/stores/trading'

// Компоненты
const Dashboard = () => import('@/components/Dashboard.vue')
const Chart = () => import('@/components/Chart.vue')
const Signals = () => import('@/components/Signals.vue')
const Statistics = () => import('@/components/Statistics.vue')
const Settings = () => import('@/components/Settings.vue')
const Auth = () => import('@/components/Auth.vue')

const routes = [
  {
    path: '/',
    name: 'Dashboard',
    component: Dashboard,
    meta: { requiresAuth: true }
  },
  {
    path: '/chart/:symbol?',
    name: 'Chart',
    component: Chart,
    meta: { requiresAuth: true },
    props: true
  },
  {
    path: '/signals',
    name: 'Signals',
    component: Signals,
    meta: { requiresAuth: true }
  },
  {
    path: '/statistics',
    name: 'Statistics',
    component: Statistics,
    meta: { requiresAuth: true }
  },
  {
    path: '/settings',
    name: 'Settings',
    component: Settings,
    meta: { requiresAuth: true }
  },
  {
    path: '/auth',
    name: 'Auth',
    component: Auth,
    meta: { requiresGuest: true }
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/'
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) {
      return savedPosition
    } else {
      return { top: 0 }
    }
  }
})

// Навигационная защита
router.beforeEach((to, from, next) => {
  const store = useTradingStore()
  
  // Если маршрут требует авторизации
  if (to.meta.requiresAuth && !store.isAuthenticated) {
    next('/auth')
  } 
  // Если маршрут только для гостей
  else if (to.meta.requiresGuest && store.isAuthenticated) {
    next('/')
  } 
  // Все остальные случаи
  else {
    next()
  }
})

export default router