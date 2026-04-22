<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import Header from '../components/Header.vue'
import { getMyItineraries, cancelItinerary, getLandlordItineraries, handleItinerary } from '../api/itinerary_api.js'

// 通知消息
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
    type
  }
  setTimeout(() => {
    notification.value.show = false
  }, 3000)
}

// 确认弹窗
const confirmDialog = ref({
  show: false,
  message: '',
  callback: null
})

// 显示确认弹窗
const showConfirmDialog = (message, callback) => {
  confirmDialog.value = {
    show: true,
    message,
    callback
  }
}

// 关闭确认弹窗
const closeConfirmDialog = () => {
  confirmDialog.value.show = false
  confirmDialog.value.callback = null
}

// 确认操作
const confirmAction = () => {
  if (confirmDialog.value.callback) {
    confirmDialog.value.callback()
  }
  closeConfirmDialog()
}

const router = useRouter()

const loading = ref(false)
const error = ref('')
const itineraries = ref([])
const activeTab = ref('all') // 'all' 显示所有相关行程
const showHandleModal = ref(false)
const currentItinerary = ref(null)
const handleRemark = ref('')
const handleStatus = ref('')
const isHandling = ref(false)
const currentUserId = ref(null)

// 获取当前用户ID
const getCurrentUserId = () => {
  const id = localStorage.getItem('id')
  currentUserId.value = id
  return id
}

// 判断用户在该行程中的角色
const getUserRole = (item) => {
  if (!currentUserId.value || !item) return 'unknown'
  // 如果当前用户是行程的创建者（租客）
  if (String(item.user_id) === String(currentUserId.value)) {
    return 'tenant'
  }
  // 如果当前用户是房源的房东
  if (item.House && String(item.House.landlord_id) === String(currentUserId.value)) {
    return 'landlord'
  }
  return 'unknown'
}

// 获取行程列表（同时获取作为租客和房东的行程）
const fetchItineraries = async () => {
  try {
    loading.value = true
    error.value = ''
    
    // 同时获取两种行程
    const [tenantResponse, landlordResponse] = await Promise.all([
      getMyItineraries(),
      getLandlordItineraries()
    ])
    
    const tenantItineraries = (tenantResponse.itineraries || []).map(item => ({
      ...item,
      userRole: 'tenant'
    }))
    
    const landlordItineraries = (landlordResponse.itineraries || []).map(item => ({
      ...item,
      userRole: 'landlord'
    }))
    
    // 合并并去重（同一个行程可能同时出现在两个列表中）
    const allItineraries = [...tenantItineraries, ...landlordItineraries]
    const uniqueItineraries = allItineraries.filter((item, index, self) => 
      index === self.findIndex(t => t.id === item.id)
    )
    
    // 按创建时间排序
    uniqueItineraries.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    
    itineraries.value = uniqueItineraries
    
    // 调试：打印行程数据
    console.log('行程数据:', itineraries.value)
    if (itineraries.value.length > 0) {
      console.log('第一个行程的房屋信息:', itineraries.value[0].House)
    }
  } catch (err) {
    error.value = '获取行程列表失败，请稍后重试'
    console.error('获取行程列表失败:', err)
  } finally {
    loading.value = false
  }
}

// 生命周期钩子
onMounted(() => {
  getCurrentUserId()
  fetchItineraries()
})

// 切换标签页
const switchTab = (tab) => {
  activeTab.value = tab
}

// 过滤后的行程列表
const filteredItineraries = computed(() => {
  if (activeTab.value === 'all') {
    return itineraries.value
  }
  if (activeTab.value === 'tenant' || activeTab.value === 'landlord') {
    return itineraries.value.filter(item => item.userRole === activeTab.value)
  }
  // 状态过滤
  return itineraries.value.filter(item => item.status === activeTab.value)
})

// 格式化日期
const formatDate = (dateStr) => {
  if (!dateStr) return '-'
  const date = new Date(dateStr)
  return date.toLocaleDateString('zh-CN', { 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  })
}

// 判断预约是否已过期
const isAppointmentExpired = (appointmentDate) => {
  if (!appointmentDate) return false
  const now = new Date()
  now.setSeconds(0, 0) // 精确到分钟
  const appointment = new Date(appointmentDate)
  appointment.setSeconds(0, 0) // 精确到分钟
  return appointment < now
}

// 获取状态文本
const getStatusText = (item) => {
  if (isAppointmentExpired(item.appointment_date) && item.status === '待确认') {
    return '已过期'
  }
  const statusMap = {
    '待确认': '待确认',
    '已确认': '已确认',
    '已拒绝': '已拒绝',
    '已取消': '已取消'
  }
  return statusMap[item.status] || item.status
}

// 获取状态样式类
const getStatusClass = (item) => {
  if (isAppointmentExpired(item.appointment_date) && item.status === '待确认') {
    return 'status-expired'
  }
  const classMap = {
    '待确认': 'status-pending',
    '已确认': 'status-confirmed',
    '已拒绝': 'status-rejected',
    '已取消': 'status-cancelled'
  }
  return classMap[item.status] || ''
}

// 打开处理弹窗
const openHandleModal = (itinerary, status) => {
  currentItinerary.value = itinerary
  handleStatus.value = status
  handleRemark.value = ''
  showHandleModal.value = true
}

// 关闭处理弹窗
const closeHandleModal = () => {
  showHandleModal.value = false
  currentItinerary.value = null
  handleRemark.value = ''
  handleStatus.value = ''
}

// 确认或拒绝预约
const submitHandle = async () => {
  if (!currentItinerary.value) return
  
  isHandling.value = true
  try {
    await handleItinerary({
      itinerary_id: currentItinerary.value.id,
      status: handleStatus.value,
      remark: handleRemark.value
    })
    showNotification(handleStatus.value === '已确认' ? '已确认该预约' : '已拒绝该预约', 'success')
    closeHandleModal()
    fetchItineraries()
  } catch (err) {
    showNotification('处理失败：' + (err.message || '请稍后重试'), 'error')
    console.error('处理预约失败:', err)
  } finally {
    isHandling.value = false
  }
}

// 取消预约
const cancelAppointment = (itinerary) => {
  showConfirmDialog('确定要取消该预约吗？', async () => {
    try {
      await cancelItinerary(itinerary.id)
      showNotification('已取消该预约', 'success')
      fetchItineraries()
    } catch (err) {
      showNotification('取消失败：' + (err.message || '请稍后重试'), 'error')
      console.error('取消预约失败:', err)
    }
  })
}

// 跳转到房屋详情
const goToHouseDetail = (houseId) => {
  router.push('/house/' + houseId)
}

// 处理图片加载错误
const handleImageError = (event) => {
  event.target.src = 'https://q9.itc.cn/q_70/images03/20240303/9e3e8e8ca2f04a21b5c300e9afbd6f55.jpeg'
}
</script>

<template>
  <div class="my-itinerary">
    <!-- 固定透明悬浮导航栏 -->
    <Header />
    
    <div class="itinerary-container">
      <!-- 背景效果 -->
      <div class="page-background"></div>
      
      <!-- 页面标题 -->
      <h1 class="page-title">我的行程</h1>
      
      <!-- 标签页切换 -->
      <div class="tab-container">
        <div class="tabs">
          <button 
            :class="['tab-button', { active: activeTab === 'all' }]"
            @click="switchTab('all')"
          >
            全部
          </button>
          <button 
            :class="['tab-button', { active: activeTab === 'tenant' }]"
            @click="switchTab('tenant')"
          >
            我的预约
          </button>
          <button 
            :class="['tab-button', { active: activeTab === 'landlord' }]"
            @click="switchTab('landlord')"
          >
            收到的预约
          </button>
          <button 
            :class="['tab-button', { active: activeTab === '待确认' }]"
            @click="switchTab('待确认')"
          >
            待确认
          </button>
          <button 
            :class="['tab-button', { active: activeTab === '已确认' }]"
            @click="switchTab('已确认')"
          >
            已确认
          </button>
          <button 
            :class="['tab-button', { active: activeTab === '已拒绝' }]"
            @click="switchTab('已拒绝')"
          >
            已拒绝
          </button>
          <button 
            :class="['tab-button', { active: activeTab === '已取消' }]"
            @click="switchTab('已取消')"
          >
            已取消
          </button>
        </div>
      </div>
      
      <!-- 加载状态 -->
      <div v-if="loading" class="loading-container">
        <div class="loading-spinner"></div>
        <p>加载中...</p>
      </div>
      
      <!-- 错误状态 -->
      <div v-else-if="error" class="error-container">
        <p class="error-message">{{ error }}</p>
        <button @click="fetchItineraries" class="retry-button">重试</button>
      </div>
      
      <!-- 行程列表 -->
      <div v-else-if="filteredItineraries.length > 0" class="itinerary-list">
        <div 
          v-for="item in filteredItineraries" 
          :key="item.id" 
          class="itinerary-card"
        >
          <!-- 角色标签 -->
          <div class="role-badge" :class="item.userRole">
            {{ item.userRole === 'tenant' ? '我发起的' : '我收到的' }}
          </div>
          
          <!-- 房屋信息 -->
          <div class="house-info" @click="goToHouseDetail(item.house_id)">
            <img 
              v-if="item.House && item.House.images && item.House.images.length > 0 && item.House.images[0]"
              :src="item.House.images[0]" 
              :alt="item.House.title"
              class="house-image"
              @error="handleImageError"
            />
            <div v-else class="house-image-placeholder">
              <span>暂无图片</span>
            </div>
            <div class="house-details">
              <h3 class="house-title">{{ item.House ? item.House.title : '房源信息' }}</h3>
              <p class="house-address" v-if="item.House && item.House.address">
                {{ item.House.address.province }}{{ item.House.address.city }}{{ item.House.address.district }}
              </p>
              <p class="house-rent" v-if="item.House && item.House.rent">
                ¥{{ item.House.rent }}/月
              </p>
            </div>
          </div>
          
          <!-- 预约信息 -->
          <div class="appointment-info">
            <div class="info-row">
              <span class="label">预约日期：</span>
              <span class="value">{{ formatDate(item.appointment_date) }}</span>
            </div>
            <div class="info-row">
              <span class="label">预约时间：</span>
              <span class="value">{{ item.appointment_time }}</span>
            </div>
            <div class="info-row">
              <span class="label">预约状态：</span>
              <span :class="['status-badge', getStatusClass(item)]">
                {{ getStatusText(item) }}
              </span>
            </div>
            <!-- 显示用户信息 -->
            <div v-if="item.User" class="info-row">
              <span class="label">用户ID：</span>
              <span class="value">{{ item.User.id }}</span>
            </div>
            <div v-if="item.User" class="info-row">
              <span class="label">用户名：</span>
              <span class="value">{{ item.User.username }}</span>
            </div>
            <div v-if="item.User" class="info-row">
              <span class="label">用户邮箱：</span>
              <span class="value">{{ item.User.email }}</span>
            </div>
            <div v-if="item.tenant_remark" class="info-row">
              <span class="label">租客备注：</span>
              <span class="value">{{ item.tenant_remark }}</span>
            </div>
            <div v-if="item.landlord_remark" class="info-row">
              <span class="label">房东备注：</span>
              <span class="value">{{ item.landlord_remark }}</span>
            </div>
          </div>
          
          <!-- 操作按钮 -->
          <div class="action-buttons">
            <!-- 租客视角：待确认或已确认且未过期时可取消 -->
            <template v-if="item.userRole === 'tenant' && (item.status === '待确认' || item.status === '已确认') && !isAppointmentExpired(item.appointment_date)">
              <button @click="cancelAppointment(item)" class="cancel-button">
                取消预约
              </button>
            </template>
            
            <!-- 房东视角：待确认且未过期时可确认或拒绝 -->
            <template v-if="item.userRole === 'landlord' && item.status === '待确认' && !isAppointmentExpired(item.appointment_date)">
              <button @click="openHandleModal(item, 'confirmed')" class="confirm-button">
                确认
              </button>
              <button @click="openHandleModal(item, 'rejected')" class="reject-button">
                拒绝
              </button>
            </template>
          </div>
        </div>
      </div>
      
      <!-- 空状态 -->
      <div v-else class="empty-container">
        <p class="empty-message">暂无行程记录</p>
        <button @click="router.push('/')" class="browse-button">浏览房源</button>
      </div>
    </div>
    
    <!-- 处理弹窗 -->
    <div v-if="showHandleModal" class="modal-overlay" @click="closeHandleModal">
      <div class="modal-content" @click.stop>
        <div class="modal-header">
          <h3>{{ handleStatus === 'confirmed' ? '确认预约' : '拒绝预约' }}</h3>
          <button @click="closeHandleModal" class="close-button">&times;</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label>备注（可选）</label>
            <textarea 
              v-model="handleRemark" 
              class="form-textarea" 
              placeholder="请输入处理备注"
            ></textarea>
          </div>
        </div>
        <div class="modal-footer">
          <button @click="closeHandleModal" class="cancel-button" :disabled="isHandling">取消</button>
          <button 
            @click="submitHandle" 
            :class="handleStatus === 'confirmed' ? 'confirm-button' : 'reject-button'"
            :disabled="isHandling"
          >
            {{ isHandling ? '处理中...' : (handleStatus === 'confirmed' ? '确认' : '拒绝') }}
          </button>
        </div>
      </div>
      
      <!-- 通知组件 -->
      <div v-if="notification.show" :class="['notification', notification.type]">
        {{ notification.message }}
      </div>
    </div>
    
    <!-- 确认弹窗 -->
    <div v-if="confirmDialog.show" class="modal-overlay" @click="closeConfirmDialog">
      <div class="modal-content" @click.stop>
        <div class="modal-header">
          <h3>确认操作</h3>
          <button @click="closeConfirmDialog" class="close-button">&times;</button>
        </div>
        <div class="modal-body">
          <p>{{ confirmDialog.message }}</p>
        </div>
        <div class="modal-footer">
          <button @click="closeConfirmDialog" class="cancel-button">取消</button>
          <button @click="confirmAction" class="confirm-button">确认</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.my-itinerary {
  min-height: 100vh;
  padding-top: 60px;
}

.itinerary-container {
  position: relative;
  min-height: calc(100vh - 60px);
  padding: 40px 20px;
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

.page-title {
  position: relative;
  z-index: 1;
  font-size: 32px;
  font-weight: 700;
  color: white;
  text-align: center;
  margin-bottom: 30px;
}

.tab-container {
  position: relative;
  z-index: 1;
  max-width: 1200px;
  margin: 0 auto 30px;
}

.tabs {
  display: flex;
  gap: 10px;
  justify-content: center;
  flex-wrap: wrap;
  max-width: 1000px;
  margin: 0 auto;
}

.tab-button {
  padding: 12px 24px;
  background: rgba(255, 255, 255, 0.2);
  border: none;
  border-radius: 25px;
  color: white;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
}

.tab-button:hover {
  background: rgba(255, 255, 255, 0.3);
}

.tab-button.active {
  background: white;
  color: #667eea;
}

.loading-container,
.error-container,
.empty-container {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 400px;
  gap: 20px;
}

.loading-spinner {
  width: 50px;
  height: 50px;
  border: 3px solid rgba(255, 255, 255, 0.3);
  border-radius: 50%;
  border-top: 3px solid white;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.error-message,
.empty-message {
  color: white;
  font-size: 16px;
}

.retry-button,
.browse-button {
  padding: 12px 24px;
  background: white;
  border: none;
  border-radius: 25px;
  color: #667eea;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
}

.retry-button:hover,
.browse-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
}

.itinerary-list {
  position: relative;
  z-index: 1;
  max-width: 1200px;
  margin: 0 auto;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
  gap: 20px;
}

.itinerary-card {
  background: white;
  border-radius: 16px;
  overflow: hidden;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
  transition: all 0.3s ease;
  position: relative;
}

.itinerary-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.15);
}

.role-badge {
  position: absolute;
  top: 10px;
  right: 10px;
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 600;
  z-index: 2;
}

.role-badge.tenant {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.role-badge.landlord {
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
  color: white;
}

.house-info {
  display: flex;
  gap: 15px;
  padding: 20px;
  border-bottom: 1px solid #f0f0f0;
  cursor: pointer;
  transition: background-color 0.3s ease;
}

.house-info:hover {
  background-color: #f8f9fa;
}

.house-image {
  width: 100px;
  height: 75px;
  object-fit: cover;
  border-radius: 8px;
}

.house-image-placeholder {
  width: 100px;
  height: 75px;
  background: #f0f0f0;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #999;
  font-size: 12px;
}

.house-details {
  flex: 1;
}

.house-title {
  font-size: 16px;
  font-weight: 600;
  color: #333;
  margin-bottom: 4px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  text-overflow: ellipsis;
  line-height: 1.4;
  max-height: 2.8em;
}

.house-address {
  font-size: 13px;
  color: #666;
  margin-bottom: 4px;
}

.house-rent {
  font-size: 14px;
  color: #f5576c;
  font-weight: 600;
}

.appointment-info {
  padding: 15px 20px;
  border-bottom: 1px solid #f0f0f0;
}

.info-row {
  display: flex;
  margin-bottom: 8px;
}

.info-row:last-child {
  margin-bottom: 0;
}

.label {
  color: #666;
  font-size: 13px;
  width: 80px;
}

.value {
  color: #333;
  font-size: 13px;
  flex: 1;
}

.status-badge {
  padding: 2px 8px;
  border-radius: 10px;
  font-size: 12px;
  font-weight: 500;
}

.status-pending {
  background: #fff3cd;
  color: #856404;
}

.status-confirmed {
  background: #d4edda;
  color: #155724;
}

.status-rejected {
  background: #f8d7da;
  color: #721c24;
}

.status-cancelled {
  background: #e2e3e5;
  color: #383d41;
}

.status-expired {
  background: #e2e3e5;
  color: #383d41;
  text-decoration: line-through;
}

.action-buttons {
  padding: 15px 20px;
  display: flex;
  gap: 10px;
}

.cancel-button,
.confirm-button,
.reject-button {
  flex: 1;
  padding: 8px 16px;
  border: none;
  border-radius: 20px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
}

.cancel-button {
  background: #e2e3e5;
  color: #383d41;
}

.confirm-button {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.reject-button {
  background: #f8d7da;
  color: #721c24;
}

.cancel-button:hover {
  background: #d6d8db;
}

.confirm-button:hover {
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(102, 126, 234, 0.3);
}

.reject-button:hover {
  background: #f5c6cb;
}

/* 弹窗样式 */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal-content {
  background: white;
  border-radius: 16px;
  width: 90%;
  max-width: 400px;
  overflow: hidden;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px;
  border-bottom: 1px solid #f0f0f0;
}

.modal-header h3 {
  font-size: 18px;
  font-weight: 600;
  color: #333;
}

.close-button {
  background: none;
  border: none;
  font-size: 24px;
  color: #999;
  cursor: pointer;
}

.modal-body {
  padding: 20px;
}

.form-group label {
  display: block;
  margin-bottom: 8px;
  font-size: 14px;
  color: #333;
}

.form-textarea {
  width: 100%;
  min-height: 100px;
  padding: 12px;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  font-size: 14px;
  resize: vertical;
}

.form-textarea:focus {
  outline: none;
  border-color: #667eea;
}

.modal-footer {
  display: flex;
  gap: 10px;
  padding: 20px;
  border-top: 1px solid #f0f0f0;
}

.modal-footer button {
  flex: 1;
}

@media (max-width: 768px) {
  .itinerary-list {
    grid-template-columns: 1fr;
  }
  
  .tabs {
    flex-wrap: wrap;
  }
  
  .tab-button {
    padding: 10px 16px;
    font-size: 13px;
  }
}

/* 通知组件样式 */
.notification {
  position: fixed;
  top: 80px;
  right: 20px;
  padding: 16px 24px;
  border-radius: 8px;
  color: white;
  font-weight: 500;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  z-index: 1000;
  animation: slideIn 0.3s ease-out;
}

@keyframes slideIn {
  from {
    transform: translateX(100%);
    opacity: 0;
  }
  to {
    transform: translateX(0);
    opacity: 1;
  }
}

.notification.info {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.notification.success {
  background: linear-gradient(135deg, #66BB6A 0%, #43A047 100%);
}

.notification.error {
  background: linear-gradient(135deg, #EF5350 0%, #D32F2F 100%);
}

.notification.warning {
  background: linear-gradient(135deg, #FFA726 0%, #F57C00 100%);
}
</style>
