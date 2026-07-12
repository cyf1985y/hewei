import { createRouter, createWebHistory } from 'vue-router'
import { useAuth } from './composables/useAuth'
import OrderView from './views/OrderView.vue'
import LoginView from './views/LoginView.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'order', component: OrderView },
    { path: '/login', name: 'login', component: LoginView },
  ],
})

router.beforeEach(async (to) => {
  const { checked, checkSession, authed } = useAuth()
  if (!checked.value) await checkSession()
  if (to.name !== 'login' && !authed.value) return { name: 'login' }
  if (to.name === 'login' && authed.value) return { name: 'order' }
})

export default router
