<template>
  <div class="admin-container">
    <!-- 侧边栏 -->
    <aside class="sidebar">
      <div class="sidebar-header">
        <h2>后台管理</h2>
      </div>
      <nav class="sidebar-nav">
        <ul>
          <li>
            <a href="#" @click.prevent="navigateTo('/admin/dashboard')" :class="{ active: currentPath.includes('/admin/dashboard') }">
              <div class="icon">📊</div>
              <span>平台数据</span>
            </a>
          </li>
          <li>
            <a href="#" @click.prevent="navigateTo('/admin/house-list')" :class="{ active: currentPath.includes('/admin/house-list') }">
              <div class="icon">🏠</div>
              <span>房屋审核</span>
            </a>
          </li>
          <li>
            <a href="#" @click.prevent="navigateTo('/admin/complaint-list')" :class="{ active: currentPath.includes('/admin/complaint-list') }">
              <div class="icon">⚠️</div>
              <span>投诉处理</span>
            </a>
          </li>
          <li class="logout">
            <a href="#" @click.prevent="handleLogout">
              <div class="icon">🚪</div>
              <span>退出登录</span>
            </a>
          </li>
        </ul>
      </nav>
    </aside>

    <!-- 主内容区 -->
    <main class="main-content">
      <!-- 顶部导航 -->
      <header class="top-nav">
        <div class="user-info">
          <span>欢迎，管理员</span>
        </div>
      </header>

      <!-- 内容区域 -->
      <div class="content">
        <router-view v-slot="{ Component }">
          <transition name="fade" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRouter, useRoute } from 'vue-router';

const router = useRouter();
const route = useRoute();
const currentPath = computed(() => route.path);

// 导航到指定页面
const navigateTo = (path) => {
  router.push(path);
};

// 退出登录
const handleLogout = () => {
  localStorage.removeItem('adminToken');
  router.push('/admin/login');
};

// 检查登录状态
onMounted(() => {
  const token = localStorage.getItem('adminToken');
  if (!token) {
    router.push('/admin/login');
  }
});
</script>

<style scoped>
.admin-container {
  display: flex;
  height: 100vh;
  overflow: hidden;
}

/* 侧边栏 */
.sidebar {
  width: 250px;
  background: #2c3e50;
  color: white;
  display: flex;
  flex-direction: column;
}

.sidebar-header {
  padding: 20px;
  border-bottom: 1px solid #34495e;
}

.sidebar-header h2 {
  margin: 0;
  font-size: 18px;
  font-weight: 500;
}

.sidebar-nav {
  flex: 1;
  padding: 20px 0;
}

.sidebar-nav ul {
  list-style: none;
  padding: 0;
  margin: 0;
}

.sidebar-nav li {
  margin: 0;
}

.sidebar-nav a {
  display: flex;
  align-items: center;
  padding: 12px 20px;
  color: white;
  text-decoration: none;
  transition: background 0.3s;
}

.sidebar-nav a:hover {
  background: #34495e;
}

.sidebar-nav a.active {
  background: #3498db;
}

.sidebar-nav .icon {
  margin-right: 12px;
  font-size: 18px;
}

.sidebar-nav .logout {
  margin-top: auto;
  margin-bottom: 20px;
}

/* 主内容区 */
.main-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  background: #f5f7fa;
  overflow: hidden;
}

/* 顶部导航 */
.top-nav {
  background: white;
  padding: 0 20px;
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.user-info {
  font-size: 14px;
  color: #555;
}

/* 内容区域 */
.content {
  flex: 1;
  padding: 20px;
  overflow-x: auto;
  overflow-y: auto;
  background: white;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

/* 过渡动画 */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>