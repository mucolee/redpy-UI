import { createRouter, createWebHistory } from 'vue-router'
import Home from '../views/Home.vue'
import Login from '../views/Login.vue'
import Register from '../views/Register.vue'
import CreateHouse from '../views/CreateHouse.vue'
import EditHouse from '../views/EditHouse.vue'
import HouseDetail from '../views/HouseDetail.vue'
import Profile from '../views/Profile.vue'
import MyItinerary from '../views/MyItinerary.vue'
import Messages from '../views/Messages.vue'
import ChatDetail from '../views/ChatDetail.vue'
import MyHouseComplaintList from '../views/MyHouseComplaintList.vue'
import SearchPage from '../views/SearchPage.vue'

// 管理员相关页面
import AdminLogin from '../views/admin/login.vue'
import AdminHome from '../views/admin/home.vue'
import AdminHouseList from '../views/admin/house-list.vue'
import AdminHouseDetail from '../views/admin/house-detail.vue'
import AdminComplaintList from '../views/admin/complaint-list.vue'
import AdminComplaintDetail from '../views/admin/complaint-detail.vue'
import AdminDashboard from '../views/admin/dashboard.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: Home
    },
    {
      path: '/login',
      name: 'login',
      component: Login
    },
    {
      path: '/register',
      name: 'register',
      component: Register
    },
    {
      path: '/create-house',
      name: 'createHouse',
     component: CreateHouse,
      meta: { requiresAuth: true }//需要登录才能访问
    },
    {
      path: '/edit-house/:id',
      name: 'editHouse',
      component: EditHouse,
      meta: { requiresAuth: true }//需要登录才能访问
    },
    {
      path: '/house/:id',
      name: 'houseDetail',
      component: HouseDetail
    },
    {
      path: '/search',
      name: 'search',
      component: SearchPage
    },
    {
      path: '/profile',
      name: 'profile',
      component: Profile,//个人中心页面，需要登录才能访问，否则跳转到登录页面
      meta: { requiresAuth: true }
    },
    {
      path: '/my-itinerary',
      name: 'myItinerary',
      component: MyItinerary,//我的行程页面，需要登录才能访问
      meta: { requiresAuth: true }
    },
    {
      path: '/user/complaint',
      name: 'myComplaints',
      component: MyHouseComplaintList,//我的投诉页面，需要登录才能访问
      meta: { requiresAuth: true }
    },
    {
      path: '/messages',
      name: 'messages',
      component: Messages,//消息中心页面，需要登录才能访问
      meta: { requiresAuth: true }
    },
    {
      path: '/chat/:userId',
      name: 'chatDetail',
      component: ChatDetail,//聊天详情页面，需要登录才能访问
      meta: { requiresAuth: true }
    },
    // 管理员路由
    {
      path: '/admin/login',
      name: 'adminLogin',
      component: AdminLogin
    },
    {
      path: '/admin',
      name: 'adminHome',
      component: AdminHome,
      meta: { requiresAdmin: true },
      children: [
        {
          path: 'dashboard',
          name: 'adminDashboard',
          component: AdminDashboard
        },
        {
          path: 'house-list',
          name: 'adminHouseList',
          component: AdminHouseList
        },
        {
          path: 'house-detail/:id',
          name: 'adminHouseDetail',
          component: AdminHouseDetail
        },
        {
          path: 'complaint-list',
          name: 'adminComplaintList',
          component: AdminComplaintList
        },
        {
          path: 'complaint-detail/:id',
          name: 'adminComplaintDetail',
          component: AdminComplaintDetail
        },
        // 默认重定向到dashboard
        {
          path: '',
          name: 'adminDefault',
          redirect: 'dashboard'
        }
      ]
    }
  ],
})

// 路由守卫：检查是否需要登录
router.beforeEach((to, from, next) => {
  // 检查路由是否需要管理员认证
  if (to.meta.requiresAdmin) {
    // 从 localStorage 获取管理员 token
    const adminToken = localStorage.getItem('adminToken')
    if (!adminToken) {
      // 未登录，跳转到管理员登录页面
      next({
        path: '/admin/login',
        query: { redirect: to.fullPath }  // 保存原目标路径，登录后可跳转回来
      })
    } else {
      // 已登录，允许访问
      next()
    }
  } 
  // 检查路由是否需要普通用户认证
  else if (to.meta.requiresAuth) {//有待优化（先简单配置）
    // 从 localStorage 获取 token
    const token = localStorage.getItem('token')
    const id = localStorage.getItem('id')
    const username = localStorage.getItem('username')
    console.log('router.beforeEach', token, id, username)
    if (!token || !id || !username) {
      // 未登录，跳转到登录页面
      next({
        path: '/login',
        query: { redirect: to.fullPath }  // 保存原目标路径，登录后可跳转回来
      })
    } else {
      // 已登录，允许访问
      next()
    }
  } else {
    // 不需要认证，直接访问
    next()
  }
})

export default router
