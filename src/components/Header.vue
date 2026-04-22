<script setup>
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { getOwnerInfo } from '../api/user_api'
import { messageApiMethods } from '../api/message_api'
import emitter from '../utils/eventBus.js'

const router = useRouter()
const route = useRoute()

// 计算当前激活的导航项
const activeNavItem = computed(() => {
  const path = route.path
  if (path === '/') return 'home'
  if (path === '/search') return 'search'
  if (path === '/my-itinerary') return 'itinerary'
  return ''
})

// 控制汉堡菜单显示/隐藏
const isMenuOpen = ref(false)
// 控制导航栏亚克力背景
const isScrolled = ref(false)
// 用户信息
const userInfo = ref(null)
const isLoggedIn = ref(false)
// 消息未读计数
const unreadCount = ref(0)
// 搜索关键词
const searchKeyword = ref('')

const toggleMenu = () => {
  isMenuOpen.value = !isMenuOpen.value
}

// 跳转到发布房源页面
const goToCreateHouse = () => {
  if (isLoggedIn.value) {
    if (userInfo.value && userInfo.value.is_landlord) {
      router.push('/create-house')
    } else {
      // 不是房东，跳转到个人中心并提醒实名认证
      router.push('/profile')
      // 延迟显示通知，确保页面已跳转
      setTimeout(() => {
        // 使用事件总线或其他方式通知 Profile 页面
        window.dispatchEvent(new CustomEvent('show实名认证提醒'))
      }, 500)
    }
  } else {
    router.push('/login')
  }
}
// 跳转到个人中心页面
const goToProfile = () => {
  router.push('/profile')
}
// 退出登录
const logout = () => {
  localStorage.removeItem('token')
  localStorage.removeItem('id')
  localStorage.removeItem('username')
  isLoggedIn.value = false
  userInfo.value = null
  router.push('/login')
}
// 处理搜索
const handleSearch = () => {
  if (searchKeyword.value.trim()) {
    router.push({
      path: '/search',
      query: { keyword: searchKeyword.value.trim() }
    })
  }
}
// 跳转到搜索页面
const goToSearchPage = () => {
  router.push({
    path: '/search',
    query: { useRecommended: 'true' }// 使用推荐房源
  })
}

// 获取用户信息
const fetchUserInfo = async () => {
  const token = localStorage.getItem('token')
  if (token) {
    try {
      const response = await getOwnerInfo()
      if (response && response.user) {
        userInfo.value = response.user
        isLoggedIn.value = true
        console.log('用户头url:', userInfo.value.avatar)
        if (!response.user.avatar) {
          userInfo.value.avatar = 'https://tse4-mm.cn.bing.net/th/id/OIP-C.gyE13jFhE-BXTQvfEMCaNAHaHa?w=176&h=180&c=7&r=0&o=7&dpr=1.5&pid=1.7&rm=3'
        }
        // 获取未读消息计数
        await fetchUnreadCount()
      } else {
        isLoggedIn.value = false
        userInfo.value = null
        unreadCount.value = 0
      }
    } catch (error) {
      console.error('获取用户信息失败:', error)
      isLoggedIn.value = false
      userInfo.value = null
      unreadCount.value = 0
    }
  } else {
    isLoggedIn.value = false
    userInfo.value = null
    unreadCount.value = 0
  }
}

// 滚动监听事件
const handleScroll = () => {
  // 当滚动距离超过20px时，添加亚克力背景
  isScrolled.value = window.scrollY > 20
}

// 获取未读消息计数
const fetchUnreadCount = async () => {
  try {
    const token = localStorage.getItem('token')
    if (!token) {
      unreadCount.value = 0
      return
    }
    
    // 使用HTTP请求获取未读消息数量
    const result = await messageApiMethods.getUnreadCount()
    if (result && result.total_unread_count !== undefined) {
      unreadCount.value = result.total_unread_count
    } else {
      unreadCount.value = 0
    }
  } catch (error) {
    console.error('获取未读消息计数失败:', error)
    // 如果获取失败，使用默认值0，不影响页面功能
    unreadCount.value = 0
  }
}

// 监听未读数量更新事件
const handleUpdateUnreadCount = (count) => {
  // 直接设置为总未读消息数，而不是累加
  unreadCount.value = Math.max(0, count)
}

// 组件挂载时添加滚动监听
onMounted(() => {
  window.addEventListener('scroll', handleScroll)
  fetchUserInfo()
  fetchUnreadCount()
  // 监听未读数量更新事件
  emitter.on('updateUnreadCount', handleUpdateUnreadCount)
  // 监听用户信息更新事件
  window.addEventListener('userInfoUpdated', fetchUserInfo)
})

// 组件卸载时移除滚动监听
onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll)
  // 移除事件监听
  emitter.off('updateUnreadCount', handleUpdateUnreadCount)
  // 移除用户信息更新事件监听
  window.removeEventListener('userInfoUpdated', fetchUserInfo)
})
</script>

<template>
  <header class="header" :class="{ 'scrolled': isScrolled }">
    <div class="header-container">
      <!-- 左侧Logo和导航 -->
      <div class="header-left">
        <div class="logo">
          <span class="logo-text">房源租赁</span>
        </div>
        
        <!-- 桌面端导航 -->
        <nav class="nav">
          <a href="/" class="nav-item" :class="{ active: activeNavItem === 'home' }">首页</a>
          <a href="/search" class="nav-item" :class="{ active: activeNavItem === 'search' }" @click.prevent="goToSearchPage">房源搜索</a>
          <a href="/my-itinerary" class="nav-item" :class="{ active: activeNavItem === 'itinerary' }">我的行程</a>
        </nav>
        <!-- 移动端汉堡菜单按钮 -->
        <button class="hamburger-btn" @click="toggleMenu">
          <span class="hamburger-icon">{{ isMenuOpen ? '✕' : '☰' }}</span>
        </button>
      </div>
      <!-- 右侧搜索和功能按钮 -->
      <div class="header-right">
        <div class="search-box">
          <input 
            type="text" 
            v-model="searchKeyword"
            placeholder="搜索房源..." 
            class="search-input"
            @keyup.enter="handleSearch"
          />
          <button class="search-btn" @click="handleSearch">
            <span class="search-icon">🔍</span>
          </button>
        </div>
        <button class="publish-btn" @click="goToCreateHouse">发布房源</button>
        <!-- 用户功能按钮（消息、个人、登录） -->
        <div class="user-functions">
          <!-- 消息中心 -->
          <div class="function-item message-item"> <!-- 消息按钮, 点击后跳转到消息页面 ,个人通知,系统通知-->
            <a href="/messages" class="message-link">
              <span class="icon">💬</span>
              <span v-if="unreadCount > 0" class="unread-badge">{{ unreadCount >= 100 ? '99+' : unreadCount }}</span>
            </a>
          </div>
          <!-- 个人中心按钮, 点击后跳转到个人中心页面 ,显示用户个人信息信息,实名认证-->
          <div class="profile-menu-container">
            <button @click="isLoggedIn ? goToProfile() : router.push('/login')" class="function-item profile-button">
              <img 
                v-if="isLoggedIn && userInfo && userInfo.avatar" 
                :src="userInfo.avatar" 
                :alt="userInfo.username"
                class="user-avatar"
              />
              <span v-else class="icon">👤</span>
            </button>
          </div>
          <!-- 登录按钮, 点击后跳转到登录页面,用户登录系统系统系统或注册-->
          <a href="/login" class="function-item">
            <span class="icon">🔑</span>
          </a>
        </div>
      </div>
      
      <!-- 移动端下拉菜单 -->
      <div class="mobile-menu" :class="{ 'menu-open': isMenuOpen }">
        <nav class="mobile-nav">
          <a href="/" class="mobile-nav-item" :class="{ active: activeNavItem === 'home' }">首页</a>
          <a href="/search" class="mobile-nav-item" :class="{ active: activeNavItem === 'search' }">房源搜索</a>
          <a href="/my-itinerary" class="mobile-nav-item" :class="{ active: activeNavItem === 'itinerary' }">我的行程</a>
          <a href="/login" class="mobile-nav-item">登录</a>
        </nav>
      </div>
    </div>
  </header>
</template>

<style scoped>
.header {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  background-color: transparent;
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: none;
  z-index: 1000;
  transition: all 0.3s ease;
  border-bottom: none;
}

/* 滚动时的亚克力天蓝色30%透明背景 */
.header.scrolled {
  background-color: rgba(1, 137, 248, 0.2); /* 天蓝色(#64b5f6) 30%透明度 */
  backdrop-filter: blur(10px);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
  border-bottom: 1px solid rgba(0, 0, 0, 0.1);
}

/* 滚动时的文字颜色变化 */
.header.scrolled .logo,
.header.scrolled .logo-text,
.header.scrolled .nav-item,
.header.scrolled .search-input,
.header.scrolled .search-btn,
.header.scrolled .function-item {
  color: #333;
  transition: all 0.3s ease;
}

/* 滚动时的搜索框样式 */
.header.scrolled .search-box {
  background-color: #f5f5f5;
  transition: all 0.3s ease;
}

/* 滚动时的搜索框hover样式 */
.header.scrolled .search-box:hover {
  background-color: #e9e9e9;
}

/* 滚动时的搜索框占位符颜色 */
.header.scrolled .search-input::placeholder {
  color: #999;
}

/* 滚动时的发布房源按钮样式 */
.header.scrolled .publish-btn {
  background-color: #64b5f6;
  color: white;
  transition: all 0.3s ease;
}

/* 滚动时的发布房源按钮hover样式 */
.header.scrolled .publish-btn:hover {
  background-color: #42a5f5;
  box-shadow: 0 2px 8px rgba(100, 181, 246, 0.3);
}

/* 消息中心样式 */
.message-item {
  position: relative;
}

.message-link {
  position: relative;
  display: flex;
  align-items: center;
  text-decoration: none;
  color: inherit;
}

.unread-badge {
  position: absolute;
  top: -4px;
  right: -8px;
  background-color: #ff4757;
  color: white;
  font-size: 12px;
  font-weight: bold;
  min-width: 18px;
  height: 18px;
  border-radius: 9px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 4px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
}

/* 滚动时的未读徽章样式 */
.header.scrolled .unread-badge {
  background-color: #ff3742;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
}

/* 滚动时的功能图标hover样式 */
.header.scrolled .function-item:hover {
  background-color: rgba(0, 0, 0, 0.05);
  color: #64b5f6;
}

/* 滚动时的导航项active样式 */
.header.scrolled .nav-item.active::after {
  background-color: #64b5f6;
  transition: all 0.3s ease;
}

/* 滚动时的导航项hover样式 */
.header.scrolled .nav-item:hover {
  color: #64b5f6;
  opacity: 1;
}

/* 滚动时的汉堡菜单按钮样式 */
.header.scrolled .hamburger-btn {
  color: #333;
  transition: all 0.3s ease;
}

/* 滚动时的汉堡菜单按钮hover样式 */
.header.scrolled .hamburger-btn:hover {
  background-color: rgba(0, 0, 0, 0.05);
  color: #64b5f6;
}

.header-container {
  width: 1440px;
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
  position: relative;
}

/* Logo样式 */
.logo {
  display: flex;
  align-items: center;
  font-size: 20px;
  font-weight: 700;
  color: white;
  margin-right: 40px;
  transition: all 0.3s ease;
}

.logo-text {
  color: white;
}

/* 桌面端导航 */
.nav {
  display: flex;
  gap: 30px;
  transition: all 0.3s ease;
}

.nav-item {
  text-decoration: none;
  color: white;
  font-size: 16px;
  font-weight: 500;
  padding: 8px 0;
  position: relative;
  transition: all 0.3s ease;
}

.nav-item:hover,
.nav-item.active {
  color: white;
  opacity: 0.8;
}

.nav-item.active::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 0;
  width: 100%;
  height: 2px;
  background-color: white;
}

/* 汉堡菜单按钮 */
.hamburger-btn {
  display: none;
  background: transparent;
  border: none;
  color: white;
  font-size: 24px;
  cursor: pointer;
  padding: 6px;
  transition: all 0.3s ease;
  border-radius: 4px;
}

.hamburger-btn:hover {
  background-color: rgba(255, 255, 255, 0.2);
  transform: scale(1.1);
}

/* 右侧功能区 */
.header-right {
  display: flex;
  align-items: center;
  gap: 20px;
  transition: all 0.3s ease;
}

/* 搜索框样式 */
.search-box {
  display: flex;
  align-items: center;
  background-color: rgba(255, 255, 255, 0.2);
  border-radius: 20px;
  padding: 6px 12px;
  width: 300px;
  transition: all 0.3s ease;
  backdrop-filter: blur(10px);
}

.search-box:hover {
  background-color: rgba(255, 255, 255, 0.3);
}

.search-input {
  flex: 1;
  border: none;
  background: transparent;
  outline: none;
  font-size: 14px;
  color: white;
  padding: 8px 0;
}

.search-input::placeholder {
  color: rgba(255, 255, 255, 0.7);
}

.search-btn {
  border: none;
  background: transparent;
  cursor: pointer;
  padding: 4px;
  color: white;
  transition: all 0.3s ease;
}

.search-btn:hover {
  color: white;
  opacity: 0.8;
}

.search-icon {
  font-size: 16px;
}

/* 发布房源按钮 */
.publish-btn {
  background-color: white;
  color: #64b5f6;
  border: none;
  border-radius: 20px;
  padding: 8px 20px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
}

.publish-btn:hover {
  background-color: rgba(255, 255, 255, 0.9);
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(255, 255, 255, 0.3);
}

/* 用户功能图标 */
.user-functions {
  display: flex;
  gap: 16px;
}

.function-item {
  text-decoration: none;
  color: white;
  font-size: 20px;
  cursor: pointer;
  transition: all 0.3s ease;
  padding: 6px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
}

/* 个人中心按钮样式 */
.profile-button {
  position: relative;
  overflow: hidden;
  padding: 0;
}

/* 用户头像样式 */
.user-avatar {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 50%;
}

.function-item:hover {
  color: white;
  background-color: rgba(255, 255, 255, 0.2);
  transform: translateY(-1px);
  backdrop-filter: blur(10px);
}

/* 移动端下拉菜单 */
.mobile-menu {
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  background-color: white;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  border-radius: 0 0 8px 8px;
  padding: 16px 20px;
  opacity: 0;
  visibility: hidden;
  transform: translateY(-10px);
  transition: all 0.3s ease;
  z-index: 999;
  backdrop-filter: blur(10px);
  background-color: rgba(255, 255, 255, 0.95);
}

/* 移动端菜单打开状态 */
.mobile-menu.menu-open {
  opacity: 1;
  visibility: visible;
  transform: translateY(0);
}

/* 移动端导航样式 */
.mobile-nav {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.mobile-nav-item {
  text-decoration: none;
  color: #333;
  font-size: 16px;
  font-weight: 500;
  padding: 12px 0;
  border-bottom: 1px solid rgba(0, 0, 0, 0.1);
  transition: all 0.3s ease;
}

.mobile-nav-item:last-child {
  border-bottom: none;
}

.mobile-nav-item:hover,
.mobile-nav-item.active {
  color: #64b5f6;
  padding-left: 8px;
}

/* 大屏幕响应式设计 (1440px以下) */
@media (max-width: 1440px) {
  .header-container {
    width: 100%;
  }
}

/* 中等屏幕响应式设计 (1024px以下) */
@media (max-width: 1024px) {
  .logo {
    font-size: 18px;
    margin-right: 30px;
  }
  
  .nav {
    gap: 20px;
  }
  
  .nav-item {
    font-size: 15px;
  }
  
  .search-box {
    width: 250px;
  }
  
  .search-input {
    font-size: 13px;
  }
  
  .publish-btn {
    padding: 7px 18px;
    font-size: 13px;
  }
}

/* 平板屏幕响应式设计 (768px以下) */
@media (max-width: 768px) {
  .nav {
    display: none;
  }
  
  .hamburger-btn {
    display: block;
  }
  
  .search-box {
    width: 180px;
  }
  
  .publish-btn {
    padding: 6px 16px;
    font-size: 12px;
  }
  
  .function-item {
    font-size: 18px;
  }
  
  .header-right {
    gap: 15px;
  }
  
  .user-functions {
    gap: 12px;
  }
}

/* 移动设备响应式设计 (480px以下) */
@media (max-width: 480px) {
  .header-container {
    padding: 0 15px;
  }
  
  .logo {
    font-size: 16px;
    margin-right: 15px;
  }
  
  .search-box {
    display: none;
  }
  
  .publish-btn {
    padding: 6px 14px;
    font-size: 11px;
  }
  
  .function-item {
    font-size: 16px;
    padding: 4px;
  }
  
  .header-right {
    gap: 10px;
  }
  
  .user-functions {
    gap: 8px;
  }
}
</style>