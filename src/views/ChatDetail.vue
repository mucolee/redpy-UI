<script setup>
import { ref, onMounted, computed, onUnmounted, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Header from '../components/Header.vue'
import socketService from '../utils/socketService.js'
import { getOtherUserInfo } from '../api/user_api.js'
import { queryHouse } from '../api/house_api.js'

const route = useRoute()
const router = useRouter()

// 获取路由参数
const userId = computed(() => route.params.userId)
const houseId = computed(() => route.query.house_id)

// 聊天消息列表
const messages = ref([])
// 对方用户信息
const otherUser = ref({
  id: userId.value,
  name: '加载中...',
  avatar: 'https://cn.bing.com/images/search?view=detailV2&ccid=gyE13jFh&id=73C364FF64552476DDD27F4D8BDA3865A039D2CA&thid=OIP.gyE13jFhE-BXTQvfEMCaNAHaHa&mediaurl=https%3a%2f%2fc-ssl.duitang.com%2fuploads%2fitem%2f202003%2f31%2f20200331134847_cKRZZ.jpeg&cdnurl=https%3a%2f%2fts1.tc.mm.bing.net%2fth%2fid%2fR-C.832135de316113e0574d0bdf10c09a34%3frik%3dytI5oGU42otNfw%26pid%3dImgRaw%26r%3d0&exph=1600&expw=1600&q=%e5%8f%b2%e5%8a%aa%e6%af%94&FORM=IRPRST&ck=91306C4999B3488F15FE1017CA0BD870&selectedIndex=31&itb=0'
})
// 房源信息
const houseInfo = ref({
  id: houseId.value,
  title: '加载中...',
  address: '',
  rent: ''
})

// 当前用户ID
const currentUserId = ref(localStorage.getItem('id') || 1)

// 输入消息
const inputMessage = ref('')
// 通知消息
const notification = ref({
  show: false,
  message: '',
  type: 'info' // success, error, info
})

// 分页相关
const page = ref(1)
const pageSize = ref(20)
const isLoading = ref(false)
const hasMore = ref(true)
const chatContainer = ref(null)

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

// 解析时间字符串，确保正确处理UTC时间
const parseTime = (timeString) => {
  if (!timeString) return new Date()
  
  // 如果时间是UTC格式（包含Z或+00:00），直接解析
  // 如果是本地时间格式，也直接解析
  const date = new Date(timeString)
  
  // 检查是否解析成功
  if (isNaN(date.getTime())) {
    console.warn('Invalid time string:', timeString)
    return new Date()
  }
  
  return date
}

// 判断是否应该显示时间
const shouldShowTime = (message, index) => {
  if (index === 0) return true
  
  const currentTime = parseTime(message.send_time)
  const prevMessage = messages.value[index - 1]
  const prevTime = parseTime(prevMessage.send_time)
  
  // 计算时间差（分钟）
  const timeDiff = Math.abs(currentTime - prevTime) / (1000 * 60)
  
  // 超过5分钟显示时间
  return timeDiff > 5
}

// 格式化时间
const formatTime = (timeString) => {
  const date = parseTime(timeString)
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const messageDate = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  
  // 今天的消息只显示时间
  if (today.getTime() === messageDate.getTime()) {
    return date.toLocaleTimeString('zh-CN', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: false
    })
  }
  
  // 昨天的消息显示"昨天 时间"
  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)
  if (yesterday.getTime() === messageDate.getTime()) {
    return `昨天 ${date.toLocaleTimeString('zh-CN', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: false
    })}`
  }
  
  // 今年的消息显示"月-日 时间"
  if (now.getFullYear() === date.getFullYear()) {
    return `${date.getMonth() + 1}月${date.getDate()}日 ${date.toLocaleTimeString('zh-CN', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: false
    })}`
  }
  
  // 其他年份显示完整日期
  return date.toLocaleString('zh-CN', { 
    year: 'numeric', 
    month: '2-digit', 
    day: '2-digit', 
    hour: '2-digit', 
    minute: '2-digit',
    hour12: false
  })
}

// 发送消息
const sendMessage = async () => {
  if (!inputMessage.value.trim()) return
  
  try {
    // 发送消息
    const result = await socketService.sendChatMessage({
      to_user_id: userId.value,
      house_id: houseId.value,
      content: inputMessage.value.trim(),
      message_type: 'text'
    })
    
    if (result && result.message) {
      // 添加到消息列表
      messages.value.push({
        id: result.message.id,
        from_user_id: currentUserId.value,
        to_user_id: userId.value,
        content: result.message.content,
        message_type: result.message.message_type,
        send_time: result.message.send_time,
        read_time: null,
        withdraw_time: null
      })
      // 清空输入框
      inputMessage.value = ''
      // 滚动到底部
      scrollToBottom()
    }
  } catch (error) {
    console.error('发送消息失败:', error)
    showNotification('发送消息失败', 'error')
  }
}



// 滚动到底部
const scrollToBottom = () => {
  setTimeout(() => {
    const chatContainer = document.querySelector('.chat-messages')
    if (chatContainer) {
      chatContainer.scrollTop = chatContainer.scrollHeight
    }
  }, 100)
}

// 滚动到指定位置
const scrollToPosition = (position) => {
  setTimeout(() => {
    const chatContainer = document.querySelector('.chat-messages')
    if (chatContainer) {
      chatContainer.scrollTop = position
    }
  }, 100)
}

// 获取聊天历史
const getChatHistory = async (isLoadMore = false) => {
  if (isLoading.value || !hasMore.value) return
  try {
    isLoading.value = true
    // 记录当前滚动位置
    const chatContainer = document.querySelector('.chat-messages')
    const scrollPosition = chatContainer ? chatContainer.scrollHeight - chatContainer.scrollTop : 0
    // 使用socketService封装的方法获取聊天历史
    const result = await socketService.getChatHistory({
      to_user_id: userId.value,
      house_id: houseId.value,
      page: isLoadMore ? page.value + 1 : 1,
      pageSize: pageSize.value
    })
    if (result && result.messages) {
      if (isLoadMore) {
        // 加载更多，添加到消息列表前面（因为后端返回的是倒序，需要先反转）
        // 先反转 result.messages，使其按时间正序排列，然后添加到消息列表的前面
        const reversedMessages = result.messages.reverse()
        messages.value = [...reversedMessages, ...messages.value]
        // 恢复滚动位置
        if (chatContainer) {
          const newScrollHeight = chatContainer.scrollHeight
          scrollToPosition(newScrollHeight - scrollPosition)
        }
      } else {
        // 初始加载，反转消息数组，确保最新的消息在最下面
        messages.value = result.messages.reverse()
        // 滚动到底部
        scrollToBottom()
      }
      
      // 更新分页信息
      page.value = isLoadMore ? page.value + 1 : 1
      hasMore.value = result.messages.length === pageSize.value
    } else {
      hasMore.value = false
    }
  } catch (error) {
    console.error('获取聊天历史失败:', error)
    showNotification('获取聊天历史失败', 'error')
  } finally {
    isLoading.value = false
  }
}

// 获取对方用户信息
const fetchOtherUserInfo = async () => {
  try {
    const response = await getOtherUserInfo(userId.value)
    if (response && response.user) {
      otherUser.value = {
        id: userId.value,
        name: response.user.username || '未知用户',
        avatar: response.user.avatar || 'https://tse4-mm.cn.bing.net/th/id/OIP-C.gyE13jFhE-BXTQvfEMCaNAHaHa?w=176&h=180&c=7&r=0&o=7&dpr=1.5&pid=1.7&rm=3'
      }
    }
    console.log("获取到的用户信息:",response)
  } catch (error) {
    console.error('获取用户信息失败:', error)
    showNotification('获取用户信息失败', 'error')
  }
}

// 获取房源信息
const fetchHouseInfo = async () => {
  try {
    const response = await queryHouse(houseId.value)
    if (response) {
      houseInfo.value = {
        id: houseId.value,
        title: response.title || '未知房源',
        address: response.address ? 
          `${response.address.province || ''} ${response.address.city || ''} ${response.address.district || ''} ${response.address.town || ''} ${response.address.street || ''} ${response.address.other || ''}`.trim() : '',
        rent: response.rent || ''
      }
    }
  } catch (error) {
    console.error('获取房源信息失败:', error)
    showNotification('获取房源信息失败', 'error')
  }
}

// 监听滚动事件
const handleScroll = (e) => {
  const chatContainer = e.target
  // 当滚动到顶部时，加载更多数据
  if (chatContainer.scrollTop <= 10 && !isLoading.value && hasMore.value) {
    getChatHistory(true)
  }
}

// 监听WebSocket事件
const setupSocketListeners = () => {
  // 接收聊天消息
  socketService.on('receive_chat_msg', (data) => {
    console.log('收到新消息:', data)
    // 检查是否是当前聊天的消息
    if (data.from_user_id == userId.value 
    && data.house_id == houseId.value) {
      // 添加到消息列表的末尾
      messages.value.push({
        id: data.id,
        from_user_id: data.from_user_id,
        to_user_id: data.to_user_id,
        content: data.content,
        message_type: data.message_type,
        send_time: data.send_time,
        // read_time: null,
        // withdraw_time: null
      })
      // 滚动到底部
      scrollToBottom()
      // 显示通知
      showNotification('收到新消息', 'info')
      // 标记消息已读
      socketService.markMessageRead({
        from_user_id: data.from_user_id,
        house_id: data.house_id
      })
    }
  })
  // 消息已读通知
  socketService.on('msg_read', (data) => {
    console.log('消息已读:', data)
    // 更新消息的已读状态
    messages.value.forEach(message => {
      if (message.to_user_id == data.from_user_id && message.house_id == data.house_id) {// 检查是否是当前聊天的消息
        message.read_time = data.read_time
      }
    })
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
    // 设置事件监听，监听是否收到消息
    setupSocketListeners()
    // 获取聊天历史
    await getChatHistory()
    // 获取对方用户信息
    await fetchOtherUserInfo()
    // 获取房源信息
    await fetchHouseInfo()
    // 添加滚动事件监听
    nextTick(() => {
      const chatContainer = document.querySelector('.chat-messages')// 获取聊天消息容器
      if (chatContainer) {// 检查是否存在聊天消息容器
        chatContainer.addEventListener('scroll', handleScroll)// 添加滚动事件监听
      }
    })
  } catch (error) {
    console.error('初始化失败:', error)
    showNotification('连接消息服务失败', 'error')
  }
})

// 组件卸载时
onUnmounted(() => {
  // 移除滚动事件监听
  const chatContainer = document.querySelector('.chat-messages')
  if (chatContainer) {
    chatContainer.removeEventListener('scroll', handleScroll)
  }
  // 断开WebSocket连接
  socketService.disconnect()
})
</script>

<template>
  <div class="chat-detail">
    <!-- 固定透明悬浮导航栏 -->
    <Header />
    
    <div class="chat-container">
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
      
      <!-- 聊天头部 -->
      <div class="chat-header">
        <div class="chat-back" @click="router.back()">
          <span class="back-icon">←</span>
        </div>
        <div class="chat-info">
          <h2 class="chat-title">{{ otherUser.name }}</h2>
          <p class="chat-subtitle">{{ houseInfo.title }}</p>
        </div>
        <div class="chat-avatar">
          <img :src="otherUser.avatar" :alt="otherUser.name" />
        </div>
      </div>
      
      <!-- 聊天消息区域 -->
      <div class="chat-messages-container">
        <div class="chat-messages" ref="chatContainer">
          <!-- 加载中提示 -->
          <div v-if="isLoading" class="loading-message">
            加载中...
          </div>
          
          <!-- 没有更多消息提示 -->
          <div v-else-if="!hasMore && messages.length > 0" class="no-more-message">
            没有更多消息了
          </div>
          
          <div 
            v-for="(message, index) in messages" 
            :key="message.id"
            class="message-wrapper"
          >
            <!-- 时间显示 -->
            <div 
              v-if="shouldShowTime(message, index)" 
              class="message-time-divider"
            >
              {{ formatTime(message.send_time) }}
            </div>
            
            <div 
              class="message-item"
              :class="{
                'sent': message.from_user_id == currentUserId,
                'received': message.from_user_id != currentUserId,
                'withdrawn': message.withdraw_time
              }"
            >
              <div class="message-content">
                <div class="message-text">{{ message.content }}</div>
                <div v-if="message.withdraw_time" class="message-withdrawn">已撤回</div>
              </div>
            </div>
          </div>
          
          <!-- 空消息提示 -->
          <div v-if="messages.length === 0 && !isLoading" class="empty-message">
            暂无聊天消息
          </div>
        </div>
      </div>
      
      <!-- 消息输入区域 -->
      <div class="chat-input-area">
        <input 
          type="text" 
          v-model="inputMessage" 
          placeholder="输入消息..."
          class="message-input"
          @keyup.enter="sendMessage"
        />
        <button class="send-button" @click="sendMessage">
          发送
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.chat-detail {
  position: relative;
  min-height: 100vh;
  padding-top: 80px; /* 为固定头部留出空间 */
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex;
  flex-direction: column;
}

.chat-container {
  position: relative;
  flex: 1;
  display: flex;
  flex-direction: column;
  z-index: 1;
  max-width: 800px;
  margin: 0 auto;
  width: 100%;
  height: 70vh; /* 屏幕高度的70% */
  max-height: 70vh;
  min-height: 500px;
}

.page-background {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(255, 255, 255, 0.05);
  backdrop-filter: blur(10px);
  z-index: 0;
}

/* 聊天头部 */
.chat-header {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  padding: 16px 20px;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(10px);
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  z-index: 10;
  border-radius: 16px 16px 0 0;
  min-height: 72px; /* 确保头部有足够的高度 */
}
/* 返回按钮 */
.chat-back {
  margin-right: 16px;
  cursor: pointer;
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  transition: all 0.3s ease;
  position: relative;
}

.chat-back:hover {
  background-color: rgba(0, 0, 0, 0.1);
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.back-icon {
  font-size: 24px;
  color: #333;
  line-height: 1;
  display: block;
  margin: 0;
  padding: 0;
  position: relative;
  top: 0;
  left: 0;
  transform: translate(0, 0);
}

.chat-info {
  flex: 1;
  min-width: 0;
}

.chat-title {
  margin: 0 0 4px 0;
  font-size: 18px;
  font-weight: 600;
  color: #333;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.chat-subtitle {
  margin: 0;
  font-size: 14px;
  color: #666;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.chat-avatar {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  overflow: hidden;
  margin-left: 16px;
}

.chat-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

/* 聊天消息容器 */
.chat-messages-container {
  flex: 1;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(10px);
  overflow: hidden;
  position: relative;
  display: flex;
  flex-direction: column;
}

/* 聊天消息区域 */
.chat-messages {
  flex: 1;
  padding: 20px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 16px;
  /* 确保滚动条样式美观 */
  scrollbar-width: thin;
  scrollbar-color: rgba(100, 181, 246, 0.5) rgba(0, 0, 0, 0.1);
}

/* 滚动条样式 */
.chat-messages::-webkit-scrollbar {
  width: 6px;
}

.chat-messages::-webkit-scrollbar-track {
  background: rgba(0, 0, 0, 0.05);
  border-radius: 3px;
}

.chat-messages::-webkit-scrollbar-thumb {
  background: rgba(100, 181, 246, 0.5);
  border-radius: 3px;
}

.chat-messages::-webkit-scrollbar-thumb:hover {
  background: rgba(100, 181, 246, 0.8);
}

.loading-message {
  text-align: center;
  padding: 10px;
  color: #666;
  font-size: 14px;
}

.no-more-message {
  text-align: center;
  padding: 10px;
  color: #999;
  font-size: 14px;
}

.empty-message {
  text-align: center;
  color: #999;
  padding: 60px 0;
  font-size: 16px;
}

/* 消息包装器 */
.message-wrapper {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}

/* 时间分隔线 */
.message-time-divider {
  align-self: center;
  background: rgba(0, 0, 0, 0.1);
  color: #666;
  font-size: 12px;
  padding: 4px 12px;
  border-radius: 12px;
  margin: 8px 0;
}

/* 消息项 */
.message-item {
  display: flex;
  max-width: 70%;
  position: relative;
}

.message-item.sent {
  align-self: flex-end;
  flex-direction: row-reverse;
}

.message-item.received {
  align-self: flex-start;
}

/* 消息内容 */
.message-content {
  padding: 12px 16px;
  border-radius: 16px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  position: relative;
  max-width: 100%;
}

.message-item.sent .message-content {
  background: #e3f2fd; /* 浅蓝色 */
  color: #333;
  border-bottom-right-radius: 4px;
}

.message-item.received .message-content {
  background: white;
  color: #333;
  border-bottom-left-radius: 4px;
  border: 1px solid #e0e0e0;
}

.message-text {
  margin-bottom: 8px;
  line-height: 1.4;
  word-break: break-word;
}

.message-time {
  font-size: 12px;
  opacity: 0.7;
  text-align: right;
  margin-top: 4px;
}

.message-read {
  font-size: 12px;
  opacity: 0.7;
  text-align: right;
  margin-top: 4px;
}

.message-withdrawn {
  font-size: 12px;
  font-style: italic;
  opacity: 0.7;
  text-align: center;
  margin-top: 4px;
}



/* 消息输入区域 */
.chat-input-area {
  display: flex;
  padding: 16px 20px;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(10px);
  box-shadow: 0 -2px 4px rgba(0, 0, 0, 0.1);
  z-index: 10;
  border-radius: 0 0 16px 16px;
}

.message-input {
  flex: 1;
  padding: 12px 16px;
  border: 1px solid #e0e0e0;
  border-radius: 24px;
  font-size: 16px;
  outline: none;
  transition: border-color 0.3s ease;
  margin-right: 12px;
  background: white;
}

.message-input:focus {
  border-color: #64b5f6;
  box-shadow: 0 0 0 2px rgba(100, 181, 246, 0.2);
}

.send-button {
  background: linear-gradient(135deg, #64b5f6 0%, #42a5f5 100%);
  color: white;
  border: none;
  padding: 12px 24px;
  border-radius: 24px;
  font-size: 16px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 2px 4px rgba(100, 181, 246, 0.3);
}

.send-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 8px rgba(100, 181, 246, 0.4);
}

.send-button:active {
  transform: translateY(0);
}

/* 通知组件样式 */
.notification {
  position: fixed;
  top: 20px;
  left: 50%;
  transform: translateX(-50%);
  padding: 12px 24px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  z-index: 1000;
  animation: slideDown 0.3s ease-out;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.notification.success {
  background: #4caf50;
  color: white;
}

.notification.error {
  background: #f44336;
  color: white;
}

.notification.info {
  background: #2196f3;
  color: white;
}

@keyframes slideDown {
  from {
    opacity: 0;
    transform: translateX(-50%) translateY(-20px);
  }
  to {
    opacity: 1;
    transform: translateX(-50%) translateY(0);
  }
}

/* 响应式设计 */
@media (max-width: 768px) {
  .chat-container {
    max-width: 100%;
  }
  
  .message-item {
    max-width: 85%;
  }
  
  .chat-messages {
    padding: 16px;
  }
  
  .chat-input-area {
    padding: 12px 16px;
  }
  
  .message-input {
    padding: 10px 14px;
  }
  
  .send-button {
    padding: 10px 20px;
  }
  
  .notification {
    top: 20px;
    right: 20px;
    left: 20px;
    width: auto;
  }
}
</style>
