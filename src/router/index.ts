import {
  createRouter,
  createWebHistory,
} from 'vue-router'

import TourismView from '../views/TourismView.vue'
import CommunityView from '../views/CommunityView.vue'

const router = createRouter({
  history: createWebHistory(),

  routes: [
    {
      path: '/',
      redirect: '/tourism',
    },
    {
      path: '/tourism',
      name: 'tourism',
      component: TourismView,
    },
    {
      path: '/community',
      name: 'community',
      component: CommunityView,
    },
  ],
})

export default router