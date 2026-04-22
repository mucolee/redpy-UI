<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import Header from '../components/Header.vue'
import emitter from '../utils/eventBus.js'
import socketService from '../utils/socketService.js'

// 格式化时间为更友好的显示格式
const formatTime = (timeString) => {
  if (!timeString) return ''
  
  const date = new Date(timeString)
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const messageDate = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  
  // 今天的消息只显示时间
  if (today.getTime() === messageDate.getTime()) {
    return date.toLocaleTimeString('zh-CN', { 
      hour: '2-digit', 
      minute: '2-digit' 
    })
  }
  
  // 昨天的消息显示"昨天 时间"
  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)
  if (yesterday.getTime() === messageDate.getTime()) {
    return `昨天 ${date.toLocaleTimeString('zh-CN', { 
      hour: '2-digit', 
      minute: '2-digit' 
    })}`
  }
  
  // 今年的消息显示"月-日 时间"
  if (now.getFullYear() === date.getFullYear()) {
    return `${date.getMonth() + 1}-${date.getDate()} ${date.toLocaleTimeString('zh-CN', { 
      hour: '2-digit', 
      minute: '2-digit' 
    })}`
  }
  
  // 其他年份显示完整日期
  return date.toLocaleString('zh-CN', { 
    year: 'numeric', 
    month: '2-digit', 
    day: '2-digit', 
    hour: '2-digit', 
    minute: '2-digit' 
  })
}

const router = useRouter()

// 切换标签页
const activeTab = ref('chat')
// 通知消息
const notification = ref({
  show: false,
  message: '',
  type: 'info' // success, error, info
})

// 显示通知
const showNotification = (message, type = 'info') => {
  notification.value = {
    show: true,
    message,
    type
  }
  // 3秒后自动关闭（配合CSS动画）
  setTimeout(() => {
    notification.value.show = false
  }, 3000)
}

// 聊天消息列表
const chatMessages = ref([])
// 系统通知列表
const systemNotifications = ref([])
// 总未读消息数
const totalUnreadCount = ref(0)

// 切换到聊天消息标签
const switchToChat = () => {
  activeTab.value = 'chat'
  // 获取聊天会话列表
  getChatSessions()
}

// 切换到系统通知标签
const switchToSystem = () => {
  activeTab.value = 'system'
  // 获取系统通知列表
  getSystemNotifications()
}

// 计算总未读消息数
const calculateTotalUnread = () => {
  const chatUnread = chatMessages.value.reduce((sum, chat) => sum + chat.unread_count, 0)
  const notificationUnread = systemNotifications.value.filter(n => !n.is_read).length
  totalUnreadCount.value = chatUnread + notificationUnread
  // 通知Header更新未读数量
  emitter.emit('updateUnreadCount', totalUnreadCount.value)
}

// 获取聊天会话列表
const getChatSessions = async () => {
  try {
    const result = await socketService.getChatSessions({ page: 1, pageSize: 20 })
    if (result && result.sessions) {
      chatMessages.value = result.sessions.map(session => ({
        id: session.house_id,
        user_id: session.other_user_id,
        user_name: session.other_user_name,
        avatar: session.other_user_avatar||'https://tse4-mm.cn.bing.net/th/id/OIP-C.gyE13jFhE-BXTQvfEMCaNAHaHa?w=176&h=180&c=7&r=0&o=7&dpr=1.5&pid=1.7&rm=3',
        last_message: session.last_message || '无消息',
        last_time: session.last_message_time,
        unread_count: session.unread_count,
        house_id: session.house_id,
        house_title: session.house_title
      }))
      calculateTotalUnread()
      console.log('获取到的聊天会话:', result)
    }
  } catch (error) {
    console.error('获取聊天会话失败:', error)
    showNotification('获取聊天会话失败', 'error')
  }
}

// 获取系统通知列表
const getSystemNotifications = async () => {
  try {
    const result = await socketService.getSystemNotifications({ page: 1, pageSize: 20 })
    if (result && result.notifications) {
      systemNotifications.value = result.notifications.map(notice => ({
        id: notice.id,
        type: notice.type || notice.notification_type,
        title: notice.title,
        content: notice.content,
        time: notice.time || notice.push_time,
        is_read: notice.is_read,
        jump_url: notice.jump_url
      }))
      calculateTotalUnread()
    }
  } catch (error) {
    console.error('获取系统通知失败:', error)
    showNotification('获取系统通知失败', 'error')
  }
}

// 跳转到聊天详情页
const goToChatDetail = (chat) => {
  // 如果该聊天有未读消息，标记为已读
  if (chat.unread_count > 0) {
    markChatAsRead(chat)
  }
  router.push(`/chat/${chat.user_id}?house_id=${chat.house_id}`)
}

// 标记聊天消息为已读
const markChatAsRead = async (chat) => {
  if (chat.unread_count > 0) {
    try {
      // 标记为已读
      await socketService.markMessageRead({
        from_user_id: chat.user_id,
        house_id: chat.house_id
      })
      // 减去未读数量
      totalUnreadCount.value -= chat.unread_count
      chat.unread_count = 0
      // 发送事件通知Header更新未读数量
      emitter.emit('updateUnreadCount', totalUnreadCount.value)
      showNotification(`标记与 ${chat.user_name} 的聊天消息为已读`)
    } catch (error) {
      console.error('标记聊天消息已读失败:', error)
      showNotification('标记已读失败', 'error')
    }
  }
}

// 跳转到系统通知对应的页面
const goToNotificationLink = (notification) => {
  // 如果通知未读，标记为已读
  if (!notification.is_read) {
    markNotificationAsRead(notification)
  }
  if (notification.jump_url) {// 如果有跳转链接，跳转到该链接
    // 检查是否为外部链接
    const isExternal = /^https?:\/\/|^mailto:|^tel:|^ftp:/.test(notification.jump_url)
    if (isExternal) {
      // 外部链接使用 window.open 打开
      window.open(notification.jump_url, '_blank')
    } else {
      // 内部链接使用 router.push 跳转
      router.push(notification.jump_url)
    }
  }
}

// 标记系统通知为已读
const markNotificationAsRead = async (notification) => {
  if (!notification.is_read) {
    try {
      // 标记为已读
      await socketService.markSystemNotificationRead({ notification_id: notification.id })
      notification.is_read = true
      totalUnreadCount.value--
      // 发送事件通知Header更新未读数量
      emitter.emit('updateUnreadCount', totalUnreadCount.value)
      showNotification(`标记系统通知 ${notification.title} 为已读`)
    } catch (error) {
      console.error('标记系统通知已读失败:', error)
      showNotification('标记已读失败', 'error')
    }
  }
}

// 监听WebSocket事件
const setupSocketListeners = () => {
  // 接收聊天消息
  socketService.on('receive_chat_msg', (data) => {
    console.log('收到新消息:', data)
    // 刷新聊天会话列表
    if (activeTab.value === 'chat') {
      getChatSessions()
    } else {
      // 计算总未读数量
      calculateTotalUnread()
    }
    showNotification('收到新消息', 'info')
  })

  // 接收系统通知
  socketService.on('receive_sys_notice', (data) => {
    console.log('收到系统通知:', data)
    // 刷新系统通知列表
    if (activeTab.value === 'system') {
      getSystemNotifications()
    } else {
      // 计算总未读数量
      calculateTotalUnread()
    }
    showNotification('收到系统通知', 'info')
  })

  // 消息已读通知
  socketService.on('msg_read', (data) => {
    console.log('消息已读:', data)
    // 刷新聊天会话列表
    if (activeTab.value === 'chat') {
      getChatSessions()
    }
  })
}

// 组件挂载时
onMounted(async () => {
  try {
    // 获取token
    const token = localStorage.getItem('token')
    if (!token) {
      showNotification('请先登录', 'error')
      router.push('/login')
      return
    }
    // 连接WebSocket
    await socketService.connect(token)
    // 设置事件监听
    setupSocketListeners()
    // 获取初始数据
    if (activeTab.value === 'chat') {
      await getChatSessions()
    } else {
      await getSystemNotifications()
    }
  } catch (error) {
    console.error('初始化失败:', error)
    showNotification('连接消息服务失败', 'error')
  }
})

// 组件卸载时
onUnmounted(() => {
  // 断开WebSocket连接
  socketService.disconnect()
})
</script>

<template>
  <div class="messages">
    <!-- 固定透明悬浮导航栏 -->
    <Header />
    
    <div class="messages-container">
      <!-- 背景效果 -->
      <div class="page-background"></div>
      
      <!-- 通知组件 -->
      <div 
        v-if="notification.show" 
        class="notification" 
        :class="notification.type"
      >
        <span>{{ notification.message }}</span>
      </div>
      
      <!-- 消息中心卡片 -->
      <div class="messages-card">
        <div class="messages-header">
          <h1>消息中心</h1>
        </div>
        
        <div class="messages-tabs">
          <button 
            class="tab-button" 
            :class="{ 'active': activeTab === 'chat' }"
            @click="switchToChat"
          >
            聊天消息
          </button>
          <button 
            class="tab-button" 
            :class="{ 'active': activeTab === 'system' }"
            @click="switchToSystem"
          >
            系统通知
          </button>
        </div>
        
        <div class="messages-content">
          <!-- 聊天消息标签页 -->
          <div v-if="activeTab === 'chat'" class="chat-messages">
            <div v-if="chatMessages.length === 0" class="empty-message">
              暂无聊天消息
            </div>
            <div v-else class="chat-list">
              <div 
                v-for="chat in chatMessages" 
                :key="chat.id"
                class="chat-item"
                :class="{ 'unread': chat.unread_count > 0 }"
                @click="goToChatDetail(chat)"
              >
                <div class="chat-avatar">
                  <img :src="chat.avatar" :alt="chat.user_name" />
                </div>
                <div class="chat-info">
                  <div class="chat-header">
                    <h3 class="chat-name">{{ chat.user_name }}</h3>
                    <span class="chat-time">{{ formatTime(chat.last_time) }}</span>
                  </div>
                  <div class="chat-body">
                    <p class="chat-message">{{ chat.last_message }}</p>
                    <span class="chat-house">{{ chat.house_title }}</span>
                  </div>
                </div>
                <div v-if="chat.unread_count > 0" class="chat-unread">
                  {{ chat.unread_count }}
                </div>
              </div>
            </div>
          </div>
          
          <!-- 系统通知标签页 -->
          <div v-else class="system-notifications">
            <div v-if="systemNotifications.length === 0" class="empty-message">
              暂无系统通知
            </div>
            <div v-else class="notification-list">
              <div 
                v-for="notification in systemNotifications" 
                :key="notification.id"
                class="notification-item"
                :class="{ 'unread': !notification.is_read }"
                @click="goToNotificationLink(notification)"
              >
                <div class="notification-content">
                  <h3 class="notification-title">{{ notification.title }}</h3>
                  <p class="notification-text">{{ notification.content }}</p>
                  <div class="notification-footer">
                    <span class="notification-time">{{ formatTime(notification.time) }}</span>
                    <span class="notification-type">{{ notification.type === 'order' ? '订单' : notification.type === 'house' ? '房源' : '系统' }}</span>
                  </div>
                </div>
                <div v-if="!notification.is_read" class="notification-badge"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.messages {
  position: relative;
  min-height: 100vh;
  padding-top: 80px; /* 为固定头部留出空间 */
  padding-bottom: 40px;
  padding-left: 20px;
  padding-right: 20px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex;
  align-items: flex-start;
  justify-content: center;
}

.messages-container {
  position: relative;
  width: 100%;
  max-width: 800px;
  z-index: 1;
  margin-top: 20px;
}

.page-background {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(255, 255, 255, 0.05);
  backdrop-filter: blur(10px);
  border-radius: 16px;
  z-index: 0;
}

.messages-card {
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(10px);
  border-radius: 16px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
  overflow: hidden;
  animation: slideIn 0.5s ease-out;
}

.messages-header {
  padding: 24px 30px;
  border-bottom: 1px solid #e0e0e0;
  background: rgba(255, 255, 255, 0.8);
  backdrop-filter: blur(10px);
}

.messages-header h1 {
  margin: 0;
  font-size: 24px;
  font-weight: 600;
  color: #333;
}

.messages-tabs {
  display: flex;
  margin-bottom: 30px;
  border-bottom: 1px solid #e0e0e0;
}

.tab-button {
  flex: 1;
  padding: 12px 0;
  background: transparent;
  border: none;
  font-size: 16px;
  font-weight: 500;
  color: #666;
  cursor: pointer;
  transition: all 0.3s ease;
  position: relative;
}

.tab-button:hover {
  color: #64b5f6;
}

.tab-button.active {
  color: #64b5f6;
  font-weight: 600;
}

.tab-button.active::after {
  content: '';
  position: absolute;
  bottom: -1px;
  left: 0;
  right: 0;
  height: 2px;
  background-color: #64b5f6;
  animation: tabSlide 0.3s ease;
}

@keyframes tabSlide {
  from {
    width: 0;
    left: 50%;
  }
  to {
    width: 100%;
    left: 0;
  }
}

.messages-content {
  min-height: 600px;
  padding: 0 30px 30px;
}

.empty-message {
  text-align: center;
  color: #999;
  padding: 60px 0;
  font-size: 16px;
}

/* 聊天消息样式 */
.chat-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.chat-item {
  display: flex;
  align-items: center;
  padding: 16px;
  background-color: rgba(255, 255, 255, 0.8);
  border-radius: 12px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
  cursor: pointer;
  transition: all 0.3s ease;
}

.chat-item:hover {
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
  transform: translateY(-2px);
  background-color: white;
}

.chat-item.unread {
  background-color: rgba(100, 181, 246, 0.1);
  border-left: 3px solid #64b5f6;
}

.chat-avatar {
  width: 50px;
  height: 50px;
  border-radius: 50%;
  overflow: hidden;
  margin-right: 16px;
}

.chat-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.chat-info {
  flex: 1;
  min-width: 0;
}

.chat-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 4px;
}

.chat-name {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #333;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.chat-time {
  font-size: 12px;
  color: #999;
  white-space: nowrap;
}

.chat-body {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.chat-message {
  margin: 0;
  font-size: 14px;
  color: #666;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.chat-house {
  font-size: 12px;
  color: #999;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.chat-unread {
  background-color: #ff4757;
  color: white;
  font-size: 12px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 10px;
  min-width: 20px;
  text-align: center;
}

/* 系统通知样式 */
.notification-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.notification-item {
  position: relative;
  padding: 16px;
  background-color: rgba(255, 255, 255, 0.8);
  border-radius: 12px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
  cursor: pointer;
  transition: all 0.3s ease;
}

.notification-item:hover {
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
  transform: translateY(-2px);
  background-color: white;
}

.notification-item.unread {
  background-color: rgba(100, 181, 246, 0.1);
  border-left: 3px solid #64b5f6;
}

.notification-badge {
  position: absolute;
  top: 16px;
  right: 16px;
  width: 8px;
  height: 8px;
  background-color: #ff4757;
  border-radius: 50%;
}

.notification-content {
  min-width: 0;
}

.notification-title {
  margin: 0 0 8px 0;
  font-size: 16px;
  font-weight: 600;
  color: #333;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.notification-text {
  margin: 0 0 12px 0;
  font-size: 14px;
  color: #666;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.notification-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.notification-time {
  font-size: 12px;
  color: #999;
  white-space: nowrap;
}

.notification-type {
  font-size: 12px;
  color: #64b5f6;
  background-color: rgba(100, 181, 246, 0.1);
  padding: 2px 8px;
  border-radius: 10px;
  white-space: nowrap;
}

/* 通知组件样式 */
.notification {
  position: fixed;
  top: 100px;
  right: 30px;
  padding: 16px 24px;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  z-index: 1000;
  animation: slideInRight 0.3s ease-out, fadeOut 0.3s ease-in 2.7s;
  opacity: 0;
  animation-fill-mode: forwards;
}

.notification.success {
  background-color: #52c41a;
  color: white;
}

.notification.error {
  background-color: #ff4757;
  color: white;
}

.notification.info {
  background-color: #1890ff;
  color: white;
}

@keyframes slideInRight {
  from {
    transform: translateX(100%);
    opacity: 0;
  }
  to {
    transform: translateX(0);
    opacity: 1;
  }
}

@keyframes fadeOut {
  from {
    opacity: 1;
  }
  to {
    opacity: 0;
  }
}

@keyframes slideIn {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* 响应式设计 */
@media (max-width: 768px) {
  .messages {
    padding-left: 10px;
    padding-right: 10px;
  }
  
  .messages-container {
    max-width: 100%;
  }
  
  .messages-header {
    padding: 20px 20px;
  }
  
  .messages-content {
    padding: 0 20px 20px;
  }
  
  .notification {
    top: 90px;
    right: 20px;
    left: 20px;
    width: auto;
  }
}
</style>
