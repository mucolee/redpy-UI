<script setup>
import { useRoute, useRouter } from 'vue-router'
import { ref, onMounted, onUnmounted, computed } from 'vue'
import Header from '../components/Header.vue'
import HouseComplaintDialog from '../components/HouseComplaintDialog.vue'
import { queryHouse } from '../api/house_api.js'
import { createItinerary } from '../api/itinerary_api.js'
import socketService from '../utils/socketService.js'

// 通知消息,通知组件《
const notification = ref({
  show: false,
  message: '',
  type: 'info'
})
// 显示通知
const showNotification = (message, type = 'info') => {
  notification.value = {
    show: true,
    message,
    type: type // info信息蓝色,success成功绿色,error错误红色,warning警告黄色
  }
  setTimeout(() => {
    notification.value.show = false
  }, 3000)
}
//通知组件》
const route = useRoute()
const router = useRouter()

const houseId = String(route.params.id)
const house = ref(null)
const loading = ref(true)
const error = ref(null)
const showAppointmentModal = ref(false)
const showComplaintDialog = ref(false)
const appointmentDate = ref('')
const appointmentTime = ref('')
const appointmentNotes = ref('')
const isSubmitting = ref(false)

// 轮播图相关
const currentImageIndex = ref(0)
let autoPlayInterval = null

// 图片预览相关
const showImagePreview = ref(false)
const previewImageIndex = ref(0)

// 根据支付周期计算价格单位
const getPriceUnit = (paymentCycle) => {
  if (!paymentCycle) return '/月'//如果没有支付周期，默认月付
  switch (parseInt(paymentCycle)) {
    case 7:
      return '/周'
    case 14:
      return '/两周'
    case 15:
      return '/半月'
    case 30:
      return '/月'
    case 90:
      return '/季'
    case 180:
      return '/半年'
    case 365:
      return '/年'
    default:
      return `/每${paymentCycle}天`
  }
}

// 计算未来7天的日期列表
const availableDates = computed(() => {
  const dates = []
  const today = new Date()
  for (let i = 1; i <= 7; i++) {
    const date = new Date(today)
    date.setDate(today.getDate() + i)
    dates.push(date.toISOString().split('T')[0])
  }
  return dates
})

// 获取房屋详情
const fetchHouseDetails = async () => {
  try {
    loading.value = true
    error.value = null
    const response = await queryHouse(houseId)
    house.value = response
    console.log('获取到的房屋详情:', house.value)
    // 启动自动轮播
    startAutoPlay()
  } catch (err) {
    showNotification('获取房屋详情失败，请稍后重试', 'error')
    error.value = '获取房屋详情失败，请稍后重试'
    console.error('获取房屋详情失败:', err)
  } finally {
    loading.value = false
  }
}

// 生命周期钩子：组件挂载时获取数据
onMounted(() => {
  fetchHouseDetails()
})

// 组件卸载时清除定时器
onUnmounted(() => {
  stopAutoPlay()
})

// 返回上一页
const goBack = () => {
  router.back()
}

// 打开预约看房弹窗
const openAppointmentModal = () => {
  // 检查是否已登录
  const token = localStorage.getItem('token')
  if (!token) {
    showNotification('请先登录后再预约看房')
    router.push('/login')
    return
  }
  const currentUserId = localStorage.getItem('id')
  // 检查是否是房子主人
  if (currentUserId == house.value.landlord.id) {
    showNotification('这是你自己的房子，想住就住！还要约！','info')
    return
  }
  showAppointmentModal.value = true
}

// 关闭预约看房弹窗
const closeAppointmentModal = () => {
  showAppointmentModal.value = false
  appointmentDate.value = ''
  appointmentTime.value = ''
  appointmentNotes.value = ''
}

// 联系房东，跳转到聊天页面
const startChat = async () => {
  try {
    // 检查是否已登录
    const token = localStorage.getItem('token')
    if (!token) {
      showNotification('请先登录后再联系房东哦！')
      router.push('/login')
      return
    }
    // 检查是否有房东信息
    if (!house.value || !house.value.landlord) {
      showNotification('无法获取房东信息', 'error')
      return
    }
    // 获取当前用户信息
    const currentUserId = localStorage.getItem('id')
    console.log('当前用户ID:', currentUserId)
    console.log('房东ID:', house.value.landlord.id)
    console.log(currentUserId == house.value.landlord.id)
    
    // 检查当前用户是否是房子主人
    if (currentUserId == house.value.landlord.id) {
      showNotification('这是你自己的房子，和自己有什么好聊的！','info')
      return
    }
    // 连接WebSocket
    // if (!socketService.isConnected) {
    //   await socketService.connect(token)
    // }
    // 直接跳转到聊天页面，后端会根据房屋ID、租客ID和房东ID查询聊天记录
    showNotification('进入聊天空间', 'success')
    
  } catch (error) {
    console.error('获取当前用户信息失败:', error)
    showNotification('无法验证用户信息', 'error')
    return
  }
  // 跳转到聊天页面
  router.push({
    path: `/chat/${house.value.landlord.id}`,
    query: {
      house_id: houseId
    }
  })
}

// 打开投诉弹窗
const openComplaintDialog = () => {
  // 检查是否已登录
  const token = localStorage.getItem('token')
  if (!token) {
    showNotification('请先登录后再投诉')
    router.push('/login')
    return
  }
  const currentUserId = localStorage.getItem('id')
  // 检查是否是房子主人
  if (currentUserId == house.value.landlord.id) {
    showNotification('不能投诉自己的房子！','info')
    return
  }
  showComplaintDialog.value = true
}

// 提交预约看房
const submitAppointment = async () => {
  if (!appointmentDate.value || !appointmentTime.value) {
    showNotification('请选择预约日期和时间')
    return
  }

  // 验证日期是否在允许范围内
  const selectedDate = new Date(appointmentDate.value)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const maxDate = new Date(today)
  maxDate.setDate(today.getDate() + 7)

  if (selectedDate <= today || selectedDate > maxDate) {
    showNotification('请选择未来7天内的日期', 'warning')
    return
  }

  isSubmitting.value = true
  try {
    await createItinerary({
      house_id: houseId, // 直接传递字符串类型的ID，避免parseInt导致的精度丢失
      appointment_date: appointmentDate.value,
      appointment_time: appointmentTime.value,
      remark: appointmentNotes.value // 传递备注信息（后端会映射为tenant_remark）
    })
    showNotification('预约看房申请已提交！\n日期：' + appointmentDate.value + '\n时间：' + appointmentTime.value, 'success')
    closeAppointmentModal()
  } catch (err) {
    showNotification('提交预约失败：' + (err.message || '请稍后重试'), 'error')
    console.error('提交预约失败:', err)
  } finally {
    isSubmitting.value = false
  }
}

// 轮播图控制
const nextImage = () => {//下一张图片
  if (house.value && house.value.images && house.value.images.length > 0) {
    currentImageIndex.value = (currentImageIndex.value + 1) % house.value.images.length
  }
}

const prevImage = () => {//上一张图片
  if (house.value && house.value.images && house.value.images.length > 0) {
    currentImageIndex.value = (currentImageIndex.value - 1 + house.value.images.length) % house.value.images.length
  }
}

const goToImage = (index) => {//跳转到指定图片
  currentImageIndex.value = index
}

// 启动自动轮播
const startAutoPlay = () => {
  if (autoPlayInterval) clearInterval(autoPlayInterval)
  autoPlayInterval = setInterval(() => {
    nextImage()
  }, 3000) // 3秒切换一次
}

// 停止自动轮播
const stopAutoPlay = () => {
  if (autoPlayInterval) {
    clearInterval(autoPlayInterval)
    autoPlayInterval = null
  }
}

// 打开图片预览
const openImagePreview = (index) => {
  previewImageIndex.value = index
  showImagePreview.value = true
  stopAutoPlay()
}

// 关闭图片预览
const closeImagePreview = () => {
  showImagePreview.value = false
}

// 预览图片切换
const prevPreviewImage = () => {
  if (house.value && house.value.images && house.value.images.length > 0) {
    previewImageIndex.value = (previewImageIndex.value - 1 + house.value.images.length) % house.value.images.length
  }
}

const nextPreviewImage = () => {
  if (house.value && house.value.images && house.value.images.length > 0) {
    previewImageIndex.value = (previewImageIndex.value + 1) % house.value.images.length
  }
}
</script>

<template>
  <div class="house-detail">
    <!-- 固定透明悬浮导航栏 -->
    <Header />
    <!-- 通知组件 -->
    <div v-if="notification.show" :class="['notification', notification.type]">
      {{ notification.message }}
    </div>
    <div class="house-container">
      <!-- 背景效果 -->
      <div class="page-background"></div>
      <!-- 加载状态 -->
      <div v-if="loading" class="loading-container">
        <div class="loading-spinner"></div>
        <p>加载中...</p>
      </div>
      <!-- 错误状态 -->
      <div v-else-if="error" class="error-container">
        <p class="error-message">{{ error }}</p>
        <button @click="fetchHouseDetails" class="retry-button">重试</button>
        <button @click="goBack" class="back-button">返回</button>
      </div>
      <!-- 房屋详情 -->
      <div v-else-if="house" class="house-content">
        <!-- 顶部区域：轮播图和房东信息 -->
        <div class="top-section">
          <!-- 图片轮播 -->
          <div class="house-images" @mouseenter="stopAutoPlay" @mouseleave="startAutoPlay">
            <div class="image-slider" :style="{ transform: `translateX(-${currentImageIndex * 100}%)` }">
              <img v-for="(image, index) in house.images" :key="index" :src="image" :alt="house.title"
                class="house-image" @click="openImagePreview(index)" />
            </div>
            <!-- 轮播控制按钮 -->
            <button v-if="house.images && house.images.length > 1" @click="prevImage"
              class="carousel-btn prev-btn">&lt;</button>
            <button v-if="house.images && house.images.length > 1" @click="nextImage"
              class="carousel-btn next-btn">&gt;</button>
            <!-- 轮播指示器 -->
            <div v-if="house.images && house.images.length > 1" class="carousel-indicators">
              <span v-for="(image, index) in house.images" :key="index"
                :class="['indicator', { active: currentImageIndex === index }]" @click="goToImage(index)"></span>
            </div>
          </div>

          <!-- 房东信息卡片 -->
          <div v-if="house.landlord" class="landlord-info-card">
            <div class="landlord-avatar">
              <img
                :src="house.landlord.avatar || 'https://puui.qpic.cn/vpic_cover/o3517dx4miq/o3517dx4miq_1686143070_hz.jpg/1280'"
                :alt="house.landlord.username"
                @error="$event.target.src = 'https://puui.qpic.cn/vpic_cover/o3517dx4miq/o3517dx4miq_1686143070_hz.jpg/1280'" />
            </div>
            <div class="landlord-details">
              <span class="landlord-name">{{ house.landlord.username }}</span>
              <span class="landlord-label">房东</span>
              <span v-if="house.landlord.email" class="landlord-email">{{ house.landlord.email }}</span>
            </div>
            <button @click="startChat" class="landlord-chat-button">
              联系房东
            </button>
            <button @click="openComplaintDialog" class="landlord-complaint-button">
              投诉
            </button>
          </div>
        </div>

        <!-- 房屋信息 -->
        <div class="house-info">
          <h1 class="house-title">{{ house.title }}</h1>

          <div class="house-price">
            <span class="price-number">¥{{ house.rent }}</span>
            <span class="price-unit">{{ getPriceUnit(house.payment_cycle) }}</span>
          </div>

          <div class="house-details">
            <div class="detail-tag">
              <span class="tag-label">房屋类型</span>
              <span class="tag-value">{{ house.type || '未设置' }}</span>
            </div>

            <div class="detail-tag">
              <span class="tag-label">房屋面积</span>
              <span class="tag-value">{{ house.area || '未设置' }} 平方米</span>
            </div>

            <div class="detail-tag">
              <span class="tag-label">支付周期</span>
              <span class="tag-value">{{ house.payment_cycle || 30 }} 天</span>
            </div>

            <div class="detail-tag">
              <span class="tag-label">押金</span>
              <span class="tag-value">¥{{ house.deposit }}</span>
            </div>

            <div class="detail-tag">
              <span class="tag-label">地址</span>
              <span class="tag-value">
                {{ house.address.province }} {{ house.address.city }} {{ house.address.district }} {{ house.address.town
                }} {{ house.address.street }} {{ house.address.other }}
              </span>
            </div>
          </div>

          <div class="room-details-section">
            <h2 class="section-title">房间详情</h2>
            <div class="room-details-list">
              <div v-for="(count, roomType) in house.room_details" :key="roomType" class="room-detail-item">
                <span class="room-count">{{ count }}</span>
                <span class="room-type">{{ roomType }}</span>
              </div>
            </div>
          </div>

          <div class="facilities-section">
            <h2 class="section-title">房屋设施</h2>
            <div class="facilities-list">
              <span v-for="(facility, index) in house.facilities" :key="index" class="facility-tag">
                {{ facility }}
              </span>
            </div>
          </div>

          <div class="house-description">
            <h2 class="section-title">房屋描述</h2>
            <p class="description-text">{{ house.description || '暂无描述' }}</p>
          </div>

          <div class="action-buttons">
            <button @click="openAppointmentModal" class="appointment-button">预约看房</button>
            <button @click="goBack" class="back-button">返回首页</button>
          </div>
        </div>
      </div>

      <!-- 未找到房屋 -->
      <div v-else class="not-found-container">
        <p>房屋不存在或已被删除</p>
        <button @click="goBack" class="back-button">返回首页</button>
      </div>
    </div>

    <!-- 预约看房弹窗 -->
    <div v-if="showAppointmentModal" class="modal-overlay" @click="closeAppointmentModal">
      <div class="modal-content" @click.stop>
        <div class="modal-header">
          <h3>预约看房</h3>
          <button @click="closeAppointmentModal" class="close-button">&times;</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label>预约日期（请选择未来7天内）</label>
            <input type="date" v-model="appointmentDate" class="form-input" :min="availableDates[0]"
              :max="availableDates[availableDates.length - 1]" />
          </div>
          <div class="form-group">
            <label>预约时间</label>
            <select v-model="appointmentTime" class="form-input">
              <option value="">请选择时间</option>
              <option value="09:00-10:00">09:00-10:00</option>
              <option value="10:00-11:00">10:00-11:00</option>
              <option value="11:00-12:00">11:00-12:00</option>
              <option value="14:00-15:00">14:00-15:00</option>
              <option value="15:00-16:00">15:00-16:00</option>
              <option value="16:00-17:00">16:00-17:00</option>
              <option value="17:00-18:00">17:00-18:00</option>
            </select>
          </div>
          <div class="form-group">
            <label>备注</label>
            <textarea v-model="appointmentNotes" class="form-textarea" placeholder="请输入备注信息（可选）"></textarea>
          </div>
        </div>
        <div class="modal-footer">
          <button @click="closeAppointmentModal" class="cancel-button" :disabled="isSubmitting">取消</button>
          <button @click="submitAppointment" class="submit-button" :disabled="isSubmitting">
            {{ isSubmitting ? '提交中...' : '提交预约' }}
          </button>
        </div>
      </div>
    </div>

    <!-- 图片预览弹窗 -->
    <div v-if="showImagePreview" class="image-preview-overlay" @click="closeImagePreview">
      <div class="image-preview-content" @click.stop>
        <button @click="closeImagePreview" class="preview-close-button">&times;</button>
        <button v-if="house.images && house.images.length > 1" @click="prevPreviewImage"
          class="preview-btn prev-preview-btn">&lt;</button>
        <img :src="house.images[previewImageIndex]" :alt="house.title" class="preview-image" />
        <button v-if="house.images && house.images.length > 1" @click="nextPreviewImage"
          class="preview-btn next-preview-btn">&gt;</button>
        <div class="preview-indicator">
          {{ previewImageIndex + 1 }} / {{ house.images ? house.images.length : 0 }}
        </div>
      </div>
    </div>

    <!-- 投诉弹窗 -->
    <HouseComplaintDialog 
      :visible="showComplaintDialog" 
      :house-id=houseId
      @update:visible="showComplaintDialog = $event"
    />
  </div>
</template>

<style scoped>
.house-detail {
  min-height: 100vh;
}

.house-container {
  position: relative;
  min-height: 100vh;
  padding: 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.page-background {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  z-index: 0;
}

.loading-container,
.error-container,
.not-found-container {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 80vh;
  text-align: center;
  gap: 20px;
}

.loading-spinner {
  width: 50px;
  height: 50px;
  border: 5px solid #f3f3f3;
  border-top: 5px solid #667eea;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% {
    transform: rotate(0deg);
  }

  100% {
    transform: rotate(360deg);
  }
}

.error-message {
  color: #dc3545;
  font-size: 18px;
}

.retry-button,
.back-button {
  padding: 12px 32px;
  border: none;
  border-radius: 25px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s ease;
  font-weight: 500;
}

.retry-button {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.back-button {
  background-color: #6c757d;
  color: white;
}

.retry-button:hover,
.back-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.house-content {
  position: relative;
  z-index: 1;
  max-width: 85%;
  margin: 0 auto;
  background-color: white;
  border-radius: 16px;
  overflow: hidden;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
}

/* 顶部区域：轮播图和房东信息 */
.top-section {
  display: flex;
  gap: 20px;
  padding: 20px 20px 0 20px;
}

.house-images {
  flex: 1;
  height: 380px;
  overflow: hidden;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  position: relative;
  border-radius: 12px;
}

.image-slider {
  display: flex;
  width: 100%;
  height: 100%;
  transition: transform 0.5s ease;
}

.house-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  flex-shrink: 0;
  cursor: pointer;
  transition: transform 0.3s ease;
}

.house-image:hover {
  transform: scale(1.02);
}

/* 轮播控制按钮 */
.carousel-btn {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  background-color: rgba(255, 255, 255, 0.9);
  border: none;
  width: 50px;
  height: 50px;
  border-radius: 50%;
  font-size: 20px;
  color: #667eea;
  cursor: pointer;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.carousel-btn:hover {
  background-color: white;
  transform: translateY(-50%) scale(1.1);
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.2);
}

.prev-btn {
  left: 20px;
}

.next-btn {
  right: 20px;
}

/* 轮播指示器 */
.carousel-indicators {
  position: absolute;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  gap: 10px;
}

.indicator {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background-color: rgba(255, 255, 255, 0.5);
  cursor: pointer;
  transition: all 0.3s ease;
}

.indicator:hover {
  background-color: rgba(255, 255, 255, 0.8);
}

.indicator.active {
  background-color: white;
  transform: scale(1.2);
}

/* 房屋信息 */
.house-info {
  padding: 10px 40px 40px 40px;
}

/* 房东信息卡片 */
.landlord-info-card {
  width: 280px;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(10px);
  border-radius: 16px;
  padding: 24px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
  animation: slideInRight 0.6s ease-out;
}

@keyframes slideInRight {
  from {
    opacity: 0;
    transform: translateX(30px);
  }

  to {
    opacity: 1;
    transform: translateX(0);
  }
}

.landlord-avatar {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  overflow: hidden;
  border: 4px solid white;
  box-shadow: 0 4px 16px rgba(102, 126, 234, 0.3);
  transition: transform 0.3s ease;
}

.landlord-avatar:hover {
  transform: scale(1.1);
}

.landlord-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.landlord-details {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  text-align: center;
}

.landlord-name {
  font-size: 20px;
  font-weight: 700;
  color: #333;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.landlord-label {
  font-size: 13px;
  color: #667eea;
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%);
  padding: 4px 16px;
  border-radius: 20px;
  display: inline-block;
  font-weight: 600;
}

.landlord-chat-button {
  width: 100%;
  padding: 12px 20px;
  border: none;
  border-radius: 25px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  background: linear-gradient(135deg, #52c41a 0%, #389e0d 100%);
  color: white;
  box-shadow: 0 4px 15px rgba(82, 196, 26, 0.3);
  margin-top: 8px;
}

.landlord-chat-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(82, 196, 26, 0.4);
}

.landlord-complaint-button {
  width: 100%;
  padding: 12px 20px;
  border: none;
  border-radius: 25px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  background: linear-gradient(135deg, #ff6b6b 0%, #ee5a6f 100%);
  color: white;
  box-shadow: 0 4px 15px rgba(255, 107, 107, 0.3);
  margin-top: 8px;
}

.landlord-complaint-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(255, 107, 107, 0.4);
}

.landlord-email {
  font-size: 12px;
  color: #666;
  word-break: break-all;
  max-width: 100%;
}

.house-title {
  font-size: 30 px;
  font-weight: 700;
  color: #333;
  margin-bottom: 20px;
  background: black;
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.house-price {
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin-bottom: 20px;
  padding: 20px;
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.05) 0%, rgba(118, 75, 162, 0.05) 100%);
  border-radius: 12px;
  border-left: 4px solid #667eea;
}

.price-number {
  font-size: 30px;
  font-weight: 700;
  color: #ff6b6b;
}

.price-unit {
  font-size: 16px;
  color: #666;
}

.house-details {
  margin-bottom: 40px;
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.detail-tag {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.05) 0%, rgba(118, 75, 162, 0.05) 100%);
  border-radius: 20px;
  border: 1px solid rgba(102, 126, 234, 0.1);
  transition: all 0.3s ease;
  cursor: default;
}

.detail-tag:hover {
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%);
  border-color: rgba(102, 126, 234, 0.3);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.15);
}

.tag-label {
  font-weight: 600;
  color: #667eea;
  font-size: 14px;
}

.tag-value {
  color: #333;
  font-size: 14px;
  font-weight: 500;
}

/* 房间详情 */
.room-details-section {
  margin-bottom: 40px;
}

.room-details-list {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.room-detail-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-width: 80px;
  padding: 16px 20px;
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.05) 0%, rgba(118, 75, 162, 0.05) 100%);
  border: 1px solid rgba(102, 126, 234, 0.1);
  border-radius: 16px;
  transition: all 0.3s ease;
  cursor: default;
}

.room-detail-item:hover {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-color: transparent;
  transform: translateY(-4px);
  box-shadow: 0 8px 20px rgba(102, 126, 234, 0.25);
}

.room-count {
  font-size: 28px;
  font-weight: 700;
  color: #667eea;
  line-height: 1;
  margin-bottom: 6px;
}

.room-detail-item:hover .room-count {
  color: white;
}

.room-type {
  font-size: 13px;
  color: #666;
  font-weight: 500;
}

.room-detail-item:hover .room-type {
  color: rgba(255, 255, 255, 0.9);
}

/* 房屋设施 */
.facilities-section {
  margin-bottom: 40px;
}

.facilities-list {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.facility-tag {
  padding: 8px 16px;
  background: linear-gradient(135deg, rgba(118, 75, 162, 0.05) 0%, rgba(102, 126, 234, 0.05) 100%);
  border: 1px solid rgba(118, 75, 162, 0.1);
  border-radius: 20px;
  font-size: 14px;
  color: #333;
  transition: all 0.3s ease;
  cursor: default;
}

.facility-tag:hover {
  background: linear-gradient(135deg, #764ba2 0%, #667eea 100%);
  color: white;
  border-color: transparent;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(118, 75, 162, 0.2);
}

.house-description {
  margin-bottom: 40px;
  padding: 24px;
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.03) 0%, rgba(118, 75, 162, 0.03) 100%);
  border-radius: 12px;
  border-left: 4px solid #764ba2;
}

.section-title {
  font-size: 20px;
  font-weight: 700;
  color: #333;
  margin-bottom: 15px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.description-text {
  color: #666;
  line-height: 1.8;
  font-size: 15px;
}

.action-buttons {
  display: flex;
  gap: 16px;
  justify-content: center;
  margin-top: 30px;
}

.appointment-button {
  padding: 14px 40px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border: none;
  border-radius: 25px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 4px 15px rgba(102, 126, 234, 0.3);
}

.appointment-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(102, 126, 234, 0.4);
}

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  backdrop-filter: blur(5px);
}

.modal-content {
  background-color: white;
  border-radius: 16px;
  width: 90%;
  max-width: 500px;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 24px;
  border-bottom: 1px solid #f0f0f0;
}

.modal-header h3 {
  margin: 0;
  font-size: 20px;
  font-weight: 700;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.close-button {
  background: none;
  border: none;
  font-size: 28px;
  color: #999;
  cursor: pointer;
  transition: color 0.3s ease;
  padding: 0;
  width: 30px;
  height: 30px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.close-button:hover {
  color: #666;
}

.modal-body {
  padding: 24px;
}

.form-group {
  margin-bottom: 20px;
}

.form-group label {
  display: block;
  margin-bottom: 8px;
  font-weight: 600;
  color: #333;
  font-size: 14px;
}

.form-input,
.form-textarea {
  width: 100%;
  padding: 12px 16px;
  border: 2px solid #e0e0e0;
  border-radius: 8px;
  font-size: 14px;
  transition: all 0.3s ease;
  box-sizing: border-box;
}

.form-input:focus,
.form-textarea:focus {
  outline: none;
  border-color: #667eea;
  box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
}

.form-textarea {
  min-height: 100px;
  resize: vertical;
}

.modal-footer {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  padding: 20px 24px;
  border-top: 1px solid #f0f0f0;
}

.cancel-button,
.submit-button {
  padding: 12px 28px;
  border: none;
  border-radius: 25px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
}

.cancel-button {
  background-color: #f0f0f0;
  color: #666;
}

.cancel-button:hover {
  background-color: #e0e0e0;
  transform: translateY(-1px);
}

.submit-button {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  box-shadow: 0 4px 15px rgba(102, 126, 234, 0.3);
}

.submit-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(102, 126, 234, 0.4);
}

/* 图片预览 */
.image-preview-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.9);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
  animation: fadeIn 0.3s ease;
}

@keyframes fadeIn {
  from {
    opacity: 0;
  }

  to {
    opacity: 1;
  }
}

.image-preview-content {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
}

.preview-image {
  max-width: 90%;
  max-height: 85vh;
  object-fit: contain;
  border-radius: 8px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.3);
}

.preview-close-button {
  position: absolute;
  top: 20px;
  right: 20px;
  background: rgba(255, 255, 255, 0.9);
  border: none;
  width: 50px;
  height: 50px;
  border-radius: 50%;
  font-size: 28px;
  color: #333;
  cursor: pointer;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2001;
}

.preview-close-button:hover {
  background: white;
  transform: rotate(90deg);
  color: #667eea;
}

.preview-btn {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  background: rgba(255, 255, 255, 0.9);
  border: none;
  width: 60px;
  height: 60px;
  border-radius: 50%;
  font-size: 24px;
  color: #667eea;
  cursor: pointer;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2001;
}

.preview-btn:hover {
  background: white;
  transform: translateY(-50%) scale(1.1);
}

.prev-preview-btn {
  left: 20px;
}

.next-preview-btn {
  right: 20px;
}

.preview-indicator {
  position: absolute;
  bottom: 30px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(255, 255, 255, 0.9);
  padding: 8px 20px;
  border-radius: 20px;
  font-size: 14px;
  color: #333;
  font-weight: 600;
}

@media (max-width: 768px) {
  .top-section {
    flex-direction: column;
  }

  .house-images {
    height: 250px;
  }

  .landlord-info-card {
    width: 100%;
    flex-direction: row;
  }

  .house-info {
    padding: 20px;
  }

  .house-title {
    font-size: 24px;
  }

  .price-number {
    font-size: 28px;
  }

  .action-buttons {
    flex-direction: column;
  }

  .appointment-button,
  .back-button {
    width: 100%;
  }

  .preview-btn {
    width: 45px;
    height: 45px;
    font-size: 18px;
  }

  .prev-preview-btn {
    left: 10px;
  }

  .next-preview-btn {
    right: 10px;
  }

  .preview-close-button {
    width: 40px;
    height: 40px;
    font-size: 22px;
    top: 10px;
    right: 10px;
  }

  .preview-indicator {
    font-size: 12px;
    padding: 6px 15px;
  }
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
  z-index: 2000;
  animation: slideDown 0.3s ease-out;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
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

.notification.info {
  background: #2196f3;
  color: white;
}

.notification.success {
  background: #4caf50;
  color: white;
}

.notification.error {
  background: #f44336;
  color: white;
}

.notification.warning {
  background: #ff9800;
  color: white;
}
</style>