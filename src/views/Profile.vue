<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import Header from '../components/Header.vue'
import { getOwnerInfo, updateInfo, uploadAvatar } from '../api/user_api'
import { queryLandlordHouses, updateHouseStatus } from '../api/house_api'
import HouseComplaintDetailDialog from '../components/HouseComplaintDetailDialog.vue'
import complaintApi from '../api/complaintApi'

const router = useRouter()
const loading = ref(false)
const error = ref('')
const userInfo = ref(null)
const isEditMode = ref(false)
const formData = ref({})
// 当前激活的标签页
const activeTab = ref('info')
// 房屋列表
const houses = ref([])
const houseLoading = ref(false)
const housePage = ref(1)
const housePageSize = ref(8)
const hasMoreHouses = ref(true)
const isLoadingMore = ref(false)
const houseListRef = ref(null)

// 投诉相关数据
const complaints = ref([])
const complaintLoading = ref(false)
const complaintError = ref(null)
const pageNum = ref(1)
const pageSize = ref(10)
const total = ref(0)
const filter = ref({
  status: ''
})

// 详情弹窗
const detailDialogVisible = ref(false)
const selectedComplaintId = ref(null)

// 计算总页数
const totalPages = computed(() => {
  return Math.ceil(total.value / pageSize.value)
})

// 通知组件
const notification = ref({
  show: false,
  message: '',
  type: 'info' // info信息蓝色,success成功绿色,error错误红色,warning警告黄色
})

// 显示通知
const showNotification = (message, type = 'info') => {
  notification.value = {
    show: true,
    message: message,
    type: type
  }
  
  // 3秒后自动关闭
  setTimeout(() => {
    notification.value.show = false
  }, 3000)
}

// 获取个人信息
const fetchUserInfo = async () => {
  try {
    loading.value = true
    error.value = ''
    const response = await getOwnerInfo()
    userInfo.value = response.user
    if (!response.user.avatar) {//如果用户没有头像，则设置默认头像
      userInfo.value.avatar = 'https://cn.bing.com/images/search?view=detailV2&ccid=hUtsb7JI&id=DF27CCBD99C14195369D5FA448EFB7AE3EFC83E8&thid=OIP.hUtsb7JI40kWmu3mnrBpOQHaJ4&mediaurl=https%3a%2f%2fq9.itc.cn%2fq_70%2fimages03%2f20240303%2f9e3e8e8ca2f04a21b5c300e9afbd6f55.jpeg&cdnurl=https%3a%2f%2fts1.tc.mm.bing.net%2fth%2fid%2fR-C.854b6c6fb248e349169aede69eb06939%3frik%3d6IP8Pq6370ikXw%26pid%3dImgRaw%26r%3d0&exph=1441&expw=1080&q=%e8%bf%91%e8%a7%86%e6%88%bf%e5%ad%90&FORM=IRPRST&ck=B99CF1D791878FC77B2018530F7D1711&selectedIndex=8&itb=0&qpvt=%e8%bf%91%e8%a7%86%e6%88%bf%e5%ad%90'
      console.log(userInfo.value.avatar)
    }
    formData.value = {
      username: response.user.username,
      real_name: response.user.real_name,
      email: response.user.email,
      phone: response.user.phone,
      id_card: response.user.id_card,
      is_landlord: response.user.is_landlord
    }
  } catch (err) {
    showNotification('获取个人信息失败，请稍后重试', 'error')
    console.error('获取个人信息失败:', err)
  } finally {
    loading.value = false
  }
}

// 数据验证函数
const validateFormData = () => {
  if (!formData.value.username || formData.value.username.trim() === '') {
    showNotification('用户名不能为空', 'error')
    return false
  }
  
  if (formData.value.username.length < 2 || formData.value.username.length > 20) {
    showNotification('用户名长度应在2-20个字符之间', 'error')
    return false
  }
  
  if (!formData.value.email || formData.value.email.trim() === '') {
    showNotification('邮箱不能为空', 'error')
    return false
  }
  
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(formData.value.email)) {
    showNotification('邮箱格式不正确', 'error')
    return false
  }
  
  if (formData.value.phone && formData.value.phone.trim() !== '') {
    const phoneRegex = /^1[3-9]\d{9}$/
    if (!phoneRegex.test(formData.value.phone)) {
      showNotification('手机号格式不正确', 'error')
      return false
    }
  }
  
  // 真实名字验证
  if (formData.value.real_name && formData.value.real_name.trim() !== '') {
    // 真实名字不能有数字
    const realNameRegex = /^[^0-9]+$/
    if (!realNameRegex.test(formData.value.real_name)) {
      showNotification('真实名字不能包含数字', 'error')
      return false
    }
    // 如果填写了真实名字，身份证号码必须填
    if (!formData.value.id_card || formData.value.id_card.trim() === '') {
      showNotification('填写真实名字时必须填写身份证号码', 'error')
      return false
    }
  } else if (formData.value.id_card && formData.value.id_card.trim() !== '') {
    // 如果填写了身份证号码，真实名字必须填
    if (!formData.value.real_name || formData.value.real_name.trim() === '') {
      showNotification('填写身份证号码时必须填写真实名字', 'error')
      return false
    }
  }
  
  if (formData.value.id_card && formData.value.id_card.trim() !== '') {
    const idCardRegex = /^[1-9]\d{5}(18|19|20)\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])\d{3}[\dXx]$/
    if (!idCardRegex.test(formData.value.id_card)) {
      showNotification('身份证号格式不正确', 'error')
      return false
    }
  }
  
  return true
}

// 保存修改
const saveChanges = async () => {
  try {
    loading.value = true
    error.value = ''
    
    if (!validateFormData()) {
      loading.value = false
      return
    }
    // 如果用户填写了真实姓名和身份证号码，自动设置为房东
    // 如果用户删除了实名认证信息，自动取消房东身份
    if (formData.value.real_name && formData.value.real_name.trim() !== '' &&
        formData.value.id_card && formData.value.id_card.trim() !== '') {
      formData.value.is_landlord = true
    } else {
      formData.value.is_landlord = false
    }
    const response = await updateInfo(formData.value)
    userInfo.value = response.user
    if (!response.user.avatar) {//如果用户没有头像，则设置默认头像
      userInfo.value.avatar = 'https://tse4-mm.cn.bing.net/th/id/OIP-C.gyE13jFhE-BXTQvfEMCaNAHaHa?w=176&h=180&c=7&r=0&o=7&dpr=1.5&pid=1.7&rm=3'
    }
    isEditMode.value = false
    
    // 刷新用户信息，确保显示最新数据
    await fetchUserInfo()
    showNotification('保存成功', 'success')
    
    // 触发用户信息更新事件，通知 Header 组件更新
    window.dispatchEvent(new CustomEvent('userInfoUpdated'))
  } catch (err) {
    showNotification('保存失败，请稍后重试', 'error')
    console.error('保存失败:', err)
  } finally {
    loading.value = false
  }
}

// 上传头像
const handleAvatarUpload = async (event) => {
  const file = event.target.files[0]
  if (!file) return
  
  try {
    loading.value = true
    error.value = ''
    const formData = new FormData()
    formData.append('avatar', file) // 使用'avatar'字段名，匹配后端要求
    const response = await uploadAvatar(formData)
    userInfo.value.avatar = response.url
    showNotification('头像上传成功', 'success')
  } catch (err) {
    showNotification('上传头像失败，请稍后重试', 'error')
    console.error('上传头像失败:', err)
  } finally {
    loading.value = false
  }
}

// 退出登录
const logout = () => {
  localStorage.removeItem('token')
  localStorage.removeItem('id')
  localStorage.removeItem('username')
  router.push('/login')
}

// 获取我的房屋列表
const fetchMyHouses = async (isLoadMore = false) => {
  if (!userInfo.value || !userInfo.value.is_landlord) {
    houses.value = []
    return
  }

  try {
    if (isLoadMore) {
      isLoadingMore.value = true
    } else {
      houseLoading.value = true
      housePage.value = 1
      houses.value = []
      hasMoreHouses.value = true
    }
    
    // 调用后端接口查询当前用户的房屋列表
    const response = await queryLandlordHouses(userInfo.value.id, {
      pageNum: isLoadMore ? housePage.value + 1 : 1,
      pageSize: housePageSize.value
    })
    
    if (isLoadMore) {
      // 加载更多，添加到现有列表
      houses.value = [...houses.value, ...response.list]
      housePage.value++
      // 如果返回的数据小于每页大小，说明已经没有更多数据
      hasMoreHouses.value = response.list.length === housePageSize.value
    } else {
      // 初始加载
      houses.value = response.list
      housePage.value = 1
      hasMoreHouses.value = response.list.length === housePageSize.value
    }
  } catch (err) {
    showNotification('获取房屋列表失败，请稍后重试', 'error')
    console.error('获取房屋列表失败:', err)
  } finally {
    houseLoading.value = false
    isLoadingMore.value = false
  }
}

// 处理房屋状态变更（下架/上架）
const handleHouseStatusChange = async (house) => {
  try {
    // 调用后端接口来更新房屋状态
    const newStatus = house.status === '可用' ? '已下架' : '可用'
    console.log("要更新的状态:", newStatus);
    await updateHouseStatus({
      house_id: house.id,
      status: newStatus
    })
    
    // 更新本地状态
    house.status = newStatus
    showNotification(newStatus === '可用' ? '房屋已重新上架' : '房屋已下架', 'success')
  } catch (err) {
    showNotification('状态变更失败，请稍后重试', 'error')
    console.error('房屋状态变更失败:', err)
  }
}

// 监听滚动事件，实现无限滚动
const handleHouseListScroll = () => {
  if (!houseListRef.value) return
  
  const { scrollTop, clientHeight, scrollHeight } = houseListRef.value
  
  // 当滚动到底部附近（距离底部100px）时加载更多
  if (scrollHeight - scrollTop - clientHeight < 100 && !isLoadingMore.value && hasMoreHouses.value) {
    fetchMyHouses(true)
  }
}

// 切换标签页时的处理
const switchTab = (tab) => {
  activeTab.value = tab
  if (tab === 'house') {
    fetchMyHouses()
  } else if (tab === 'complaint') {
    fetchComplaints()
  }
}

// 格式化时间
const formatTime = (timeString) => {
  if (!timeString) return ''
  const date = new Date(timeString)
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

// 获取投诉类型文本
const getComplaintTypeText = (type) => {
  const typeMap = {
    'FALSE_RENT': '虚假招租',
    'IMAGE_FAKE': '图片造假',
    'INFO_MISMATCH': '信息不符',
    'OTHER': '其他'
  }
  return typeMap[type] || type
}

// 获取状态样式类
const getStatusClass = (status) => {
  const statusMap = {
    '待处理': 'status-pending',
    '已处理': 'status-processed',
    '已驳回': 'status-rejected'
  }
  return statusMap[status] || ''
}

// 获取投诉列表
const fetchComplaints = async () => {
  try {
    complaintLoading.value = true
    complaintError.value = null
    const response = await complaintApi.getMyComplaints({
      pageNum: pageNum.value,
      pageSize: pageSize.value,
      status: filter.value.status
    })
    console.log('获取投诉列表响应:', response)
    complaints.value = response.list
    total.value = response.total
  } catch (err) {
    console.error('获取投诉列表失败:', err)
    complaintError.value = '获取投诉列表失败，请稍后重试'
    showNotification('获取投诉列表失败', 'error')
  } finally {
    complaintLoading.value = false
  }
}

// 处理筛选条件变化
const handleFilterChange = () => {
  pageNum.value = 1
  fetchComplaints()
}

// 处理分页变化
const handlePageChange = (newPage) => {
  if (newPage >= 1 && newPage <= totalPages.value) {
    pageNum.value = newPage
    fetchComplaints()
  }
}

// 处理查看详情
const handleViewDetail = (complaint) => {
  selectedComplaintId.value = String(complaint.id)
  detailDialogVisible.value = true
}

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

onMounted(() => {
  fetchUserInfo()
  
  // 监听来自 Header 的实名认证提醒
  window.addEventListener('show实名认证提醒', () => {
    showNotification('请先进行实名认证，完成后即可成为房东发布房源', 'warning')
    isEditMode.value = true
  })
  
  // 监听路由参数，如果是从发布房屋页面跳转过来的，也显示提醒
  const fromCreateHouse = sessionStorage.getItem('fromCreateHouse')
  if (fromCreateHouse) {
    sessionStorage.removeItem('fromCreateHouse')
    showNotification('请先进行实名认证，完成后即可成为房东发布房源', 'warning')
    isEditMode.value = true
  }
})
</script>

<template>
  <div class="profile">
    <!-- 固定透明悬浮导航栏 -->
    <Header />
    
    <!-- 通知组件 -->
    <div 
      v-if="notification.show" 
      class="notification" 
      :class="notification.type"
    >
      <span>{{ notification.message }}</span>
    </div>
    
    <div class="profile-container">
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
        <button @click="fetchUserInfo" class="retry-button">重试</button>
      </div>
      
      <!-- 个人信息 -->
      <div v-else-if="userInfo" class="profile-content">
        <h1 class="profile-title">个人中心</h1>
        
        <!-- 标签页导航 -->
        <div class="tab-nav">
          <button 
            class="tab-button" 
            :class="{ active: activeTab === 'info' }"
            @click="switchTab('info')"
          >
            个人信息
          </button>
          <button 
            class="tab-button" 
            :class="{ active: activeTab === 'complaint' }"
            @click="switchTab('complaint')"
          >
            我的投诉
          </button>
          <button 
            class="tab-button" 
            :class="{ active: activeTab === 'house' }"
            @click="switchTab('house')"
          >
            我的房屋
          </button>
        </div>
        
        <!-- 标签页内容 -->
        <div class="tab-content">
          <!-- 个人信息标签页 -->
          <div v-if="activeTab === 'info'" class="tab-pane">
            <!-- 头像和基本信息 -->
            <div class="profile-header">
              <div class="avatar-section">
                <div class="avatar-container">
                  <!-- 头像，无头像则显示默认头像 -->
                  <img
                    :src="userInfo?.avatar || 'https://tse4-mm.cn.bing.net/th/id/OIP-C.gyE13jFhE-BXTQvfEMCaNAHaHa?w=176&h=180&c=7&r=0&o=7&dpr=1.5&pid=1.7&rm=3'" 
                    :alt="userInfo?.username || '用户头像'"
                    :title="userInfo?.username || '用户头像'"
                    class="avatar"
                  />
                  <input 
                    type="file" 
                    id="avatar-upload" 
                    @change="handleAvatarUpload"
                    class="avatar-upload"
                    accept="image/*"
                  />
                  <label for="avatar-upload" class="avatar-upload-label">
                    更换头像
                  </label>
                </div>
              </div>
              
              <div class="basic-info">
                <h2 class="username">{{ userInfo.username }}</h2>
                <p class="user-email">{{ userInfo.email }}</p>
                <div class="user-role">
                  <span :class="['role-tag', userInfo.is_landlord ? 'landlord' : 'tenant']">
                    {{ userInfo.is_landlord ? '房东' : '租客' }}
                  </span>
                </div>
              </div>
            </div>
            
            <!-- 详细信息 -->
            <div class="profile-details">
              <h3 class="section-title">个人信息</h3>
              
              <div class="form-group" v-if="!isEditMode">
                <div class="form-row">
                  <div class="form-label">用户名</div>
                  <div class="form-value">{{ userInfo.username }}</div>
                </div>
                <div class="form-row">
                  <div class="form-label">真实姓名</div>
                  <div class="form-value">{{ userInfo.real_name || '未设置' }}</div>
                </div>
                <div class="form-row">
                  <div class="form-label">身份证号</div>
                  <div class="form-value">{{ userInfo.id_card || '未设置' }}</div>
                </div>
                <div class="form-row">
                  <div class="form-label">邮箱</div>
                  <div class="form-value">{{ userInfo.email }}</div>
                </div>
                <div class="form-row">
                  <div class="form-label">手机号</div>
                  <div class="form-value">{{ userInfo.phone || '未设置' }}</div>
                </div>
                <div class="form-row">
                  <div class="form-label">注册时间</div>
                  <div class="form-value">{{ new Date(userInfo.createdAt).toLocaleString() }}</div>
                </div>
                
                <div class="action-buttons">
                  <button @click="isEditMode = true" class="edit-button">编辑信息</button>
                  <button @click="logout" class="logout-button">退出登录</button>
                </div>
              </div>
              
              <!-- 编辑模式 -->
              <div class="edit-form" v-else>
                <div class="form-row">
                  <div class="form-label">用户名</div>
                  <input 
                    type="text" 
                    v-model="formData.username" 
                    class="form-input"
                    placeholder="请输入用户名"
                  />
                </div>
                <div class="form-row">
                  <div class="form-label">真实姓名</div>
                  <input 
                    type="text" 
                    v-model="formData.real_name" 
                    class="form-input"
                    placeholder="请输入真实姓名"
                  />
                </div>
                <div class="form-row">
                  <div class="form-label">身份证号</div>
                  <input 
                    type="text" 
                    v-model="formData.id_card" 
                    class="form-input"
                    placeholder="请输入身份证号"
                  />
                </div>
                <div class="form-row">
                  <div class="form-label">邮箱</div>
                  <input 
                    type="email" 
                    v-model="formData.email" 
                    class="form-input"
                    placeholder="请输入邮箱"
                  />
                </div>
                <div class="form-row">
                  <div class="form-label">手机号</div>
                  <input 
                    type="tel" 
                    v-model="formData.phone" 
                    class="form-input"
                    placeholder="请输入手机号"
                  />
                </div>
                
                <div class="action-buttons">
                  <button @click="saveChanges" class="save-button" :disabled="loading">
                    {{ loading ? '保存中...' : '保存' }}
                  </button>
                  <button @click="isEditMode = false" class="cancel-button">取消</button>
                </div>
              </div>
            </div>
          </div>
          
          <!-- 我的投诉标签页 -->
          <div v-if="activeTab === 'complaint'" class="tab-pane">
            <div class="complaint-section">
              <!-- 筛选 -->
              <div class="complaint-filter">
                <div class="filter-section">
                  <label class="filter-label">投诉状态：</label>
                  <select v-model="filter.status" class="filter-select" @change="handleFilterChange">
                    <option value="">全部</option>
                    <option value="待处理">待处理</option>
                    <option value="已处理">已处理</option>
                    <option value="已驳回">已驳回</option>
                  </select>
                </div>
              </div>
              
              <!-- 投诉列表 -->
              <div class="complaint-content">
                <div v-if="complaintLoading" class="loading-state">
                  <div class="loading-spinner"></div>
                  <p>加载中...</p>
                </div>
                <div v-else-if="complaintError" class="error-state">
                  <p>{{ complaintError }}</p>
                  <button @click="fetchComplaints" class="retry-btn">重试</button>
                </div>
                <div v-else-if="complaints.length === 0" class="empty-state">
                  <p>暂无投诉记录</p>
                </div>
                <div v-else class="complaints-list">
                  <div 
                    v-for="complaint in complaints" 
                    :key="complaint.id"
                    class="complaint-item"
                  >
                    <div class="complaint-info">
                      <div class="complaint-header">
                        <h3 class="complaint-house-title">
                          {{ complaint.House ? complaint.House.title : '房屋已下架' }}
                          <span v-if="!complaint.House" class="removed-tag">已下架</span>
                        </h3>
                        <span class="complaint-status" :class="getStatusClass(complaint.complaint_status)">
                          {{ complaint.complaint_status }}
                        </span>
                      </div>
                      <div class="complaint-meta">
                        <span class="complaint-type">{{ getComplaintTypeText(complaint.complaint_type) }}</span>
                        <span class="complaint-time">{{ formatTime(complaint.create_time) }}</span>
                      </div>
                      <div class="complaint-content-text">
                        {{ complaint.complaint_content.length > 50 ? complaint.complaint_content.substring(0, 50) + '...' : complaint.complaint_content }}
                      </div>
                    </div>
                    <div class="complaint-actions">
                      <button 
                        class="detail-btn"
                        @click="handleViewDetail(complaint)"
                      >
                        查看详情
                      </button>
                    </div>
                  </div>
                </div>
              </div>
              
              <!-- 分页 -->
              <div v-if="!complaintLoading && !complaintError && complaints.length > 0" class="pagination">
                <button 
                  class="page-btn"
                  :disabled="pageNum === 1"
                  @click="handlePageChange(pageNum - 1)"
                >
                  上一页
                </button>
                <span class="page-info">
                  第 {{ pageNum }} 页 / 共 {{ totalPages }} 页
                </span>
                <button 
                  class="page-btn"
                  :disabled="pageNum === totalPages"
                  @click="handlePageChange(pageNum + 1)"
                >
                  下一页
                </button>
              </div>
            </div>
          </div>
          
          <!-- 我的房屋标签页 -->
          <div v-if="activeTab === 'house'" class="tab-pane">
            <div class="house-section">
              <div class="section-header">
                <h3 class="section-title">我的房屋</h3>
                <button v-if="userInfo.is_landlord" @click="router.push('/create-house')" class="create-house-button">
                  发布新房屋
                </button>
              </div>
              
              <div class="house-content">
                <div v-if="!userInfo.is_landlord" class="empty-message">
                  <p>您还不是房东，无法发布房屋</p>
                  <p class="empty-hint">请先完成实名认证，成为房东后即可发布房屋</p>
                </div>
                
                <div v-else-if="houseLoading" class="loading-container">
                  <div class="loading-spinner"></div>
                  <p>加载中...</p>
                </div>
                
                <div v-else-if="houses.length === 0" class="empty-message">
                  <p>您还没有发布过房屋</p>
                  <p class="empty-hint">点击"发布新房屋"按钮开始发布您的第一个房屋</p>
                </div>
                
                <div v-else class="house-list" ref="houseListRef" @scroll="handleHouseListScroll">
                  <div v-for="house in houses" :key="house.id" class="house-item">
                    <div class="house-image">
                      <img :src="house.images && house.images.length > 0 ? house.images[0] : 'https://cn.bing.com/images/search?view=detailV2&ccid=hUtsb7JI&id=DF27CCBD99C14195369D5FA448EFB7AE3EFC83E8&thid=OIP.hUtsb7JI40kWmu3mnrBpOQHaJ4&mediaurl=https%3a%2f%2fq9.itc.cn%2fq_70%2fimages03%2f20240303%2f9e3e8e8ca2f04a21b5c300e9afbd6f55.jpeg&cdnurl=https%3a%2f%2fts1.tc.mm.bing.net%2fth%2fid%2fR-C.854b6c6fb248e349169aede69eb06939%3frik%3d6IP8Pq6370ikXw%26pid%3dImgRaw%26r%3d0&exph=1441&expw=1080&q=%e8%bf%91%e8%a7%86%e6%88%bf%e5%ad%90&FORM=IRPRST&ck=B99CF1D791878FC77B2018530F7D1711&selectedIndex=9&itb=0&qpvt=%e8%bf%91%e8%a7%86%e6%88%bf%e5%ad%90'" :alt="house.title" />
                    </div>
                    <div class="house-info">
                      <h4 class="house-title">{{ house.title }}</h4>
                      <p class="house-price">{{ house.rent }}元{{ getPriceUnit(house.payment_cycle) }}</p>
                      <div class="house-meta">
                        <span class="house-status" :class="house.status === '可用' ? 'status-available' : 'status-unavailable'">{{ house.status }}</span>
                      </div>
                    </div>
                    <div class="house-actions">
                      <button @click="router.push(`/house/${house.id}`)" class="action-button view-button">
                        查看
                      </button>
                      <button @click="router.push(`/edit-house/${house.id}`)" class="action-button edit-button">
                        编辑
                      </button>
                      <button 
                        @click="handleHouseStatusChange(house)" 
                        class="action-button" 
                        :class="house.status === '可用' ? '下架-button' : 'UP-button'"
                      >
                        {{ house.status === '可用' ? '下架' : '再上架' }}
                      </button>
                    </div>
                  </div>
                  <!-- 加载更多提示 -->
                  <div v-if="isLoadingMore" class="loading-more">
                    <div class="loading-spinner"></div>
                    <p>加载中...</p>
                  </div>
                  <!-- 已到底部提示 -->
                  <div v-else-if="!hasMoreHouses && houses.length > 0" class="end-message">
                    <p>已经到底部了</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    
    <!-- 投诉详情弹窗 -->
    <HouseComplaintDetailDialog 
      v-model:visible="detailDialogVisible"
      :complaintId="selectedComplaintId"
    />
  </div>
</template>

<style scoped>
/* 通知组件 */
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

.profile-container {
  position: relative;
  min-height: 100vh;
  padding: 80px 20px 40px;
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

.profile-content {
  position: relative;
  z-index: 1;
  width: 100%;
  max-width: 800px;
  background: white;
  border-radius: 20px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.1);
  padding: 40px;
}

.profile-title {
  font-size: 32px;
  font-weight: 700;
  color: #333;
  margin-bottom: 30px;
  text-align: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.profile-header {
  display: flex;
  align-items: center;
  gap: 30px;
  margin-bottom: 40px;
  padding-bottom: 30px;
  border-bottom: 2px solid rgba(102, 126, 234, 0.1);
}

.avatar-section {
  flex-shrink: 0;
}

.avatar-container {
  position: relative;
  width: 120px;
  height: 120px;
  border-radius: 50%;
  overflow: hidden;
  border: 4px solid #667eea;
  box-shadow: 0 4px 16px rgba(102, 126, 234, 0.3);
}

.avatar {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.avatar-upload {
  display: none;
}

.avatar-upload-label {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  background: rgba(0, 0, 0, 0.7);
  color: white;
  text-align: center;
  padding: 8px;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.avatar-upload-label:hover {
  background: rgba(102, 126, 234, 0.9);
}

.basic-info {
  flex: 1;
}

.username {
  font-size: 24px;
  font-weight: 700;
  color: #333;
  margin-bottom: 8px;
}

.user-email {
  font-size: 16px;
  color: #666;
  margin-bottom: 12px;
}

.user-role {
  display: inline-block;
}

.role-tag {
  padding: 4px 16px;
  border-radius: 20px;
  font-size: 14px;
  font-weight: 600;
}

.role-tag.landlord {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.role-tag.tenant {
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
  color: white;
}

.profile-details {
  margin-top: 20px;
}

.section-title {
  font-size: 20px;
  font-weight: 700;
  color: #333;
  margin-bottom: 20px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.form-row {
  display: flex;
  align-items: center;
  gap: 30px;
  padding: 12px 0;
  border-bottom: 1px solid #f0f0f0;
}

.form-row:last-child {
  border-bottom: none;
}

.form-label {
  width: 120px;
  font-weight: 600;
  color: #666;
  font-size: 15px;
}

.form-value {
  flex: 1;
  color: #333;
  font-size: 15px;
  line-height: 1.5;
}

.edit-form {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.form-input {
  flex: 1;
  padding: 12px 16px;
  border: 2px solid #e0e0e0;
  border-radius: 8px;
  font-size: 14px;
  transition: all 0.3s ease;
}

.form-input:focus {
  outline: none;
  border-color: #667eea;
  box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
}

.action-buttons {
  display: flex;
  gap: 16px;
  margin-top: 30px;
  justify-content: flex-end;
}

.edit-button, .save-button, .cancel-button, .logout-button, .retry-button {
  padding: 12px 24px;
  border: none;
  border-radius: 25px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
}

.edit-button {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.save-button {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.cancel-button {
  background: #f0f0f0;
  color: #666;
}

.logout-button {
  background: #ff6b6b;
  color: white;
}

.retry-button {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.edit-button:hover, .save-button:hover, .retry-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
}

.cancel-button:hover {
  background: #e0e0e0;
  transform: translateY(-1px);
}

.logout-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(255, 107, 107, 0.3);
}

.complaint-button {
  background: linear-gradient(135deg, #4ecdc4 0%, #45b7d1 100%);
  color: white;
  padding: 12px 24px;
  border: none;
  border-radius: 25px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
}

.complaint-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(78, 205, 196, 0.3);
}

.loading-container, .error-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 60vh;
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

.error-message {
  color: white;
  font-size: 16px;
  text-align: center;
  background: rgba(255, 107, 107, 0.2);
  padding: 16px 24px;
  border-radius: 8px;
  border-left: 4px solid #ff6b6b;
}

/* 标签页导航样式 */
.tab-nav {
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

/* 标签页内容 */
.tab-content {
  min-height: 600px;
}

.tab-pane {
  animation: slideIn 0.5s ease-out;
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

/* 投诉和房屋部分通用样式 */
.complaint-section, .house-section {
  padding: 0;
}

/* 投诉筛选 */
.complaint-filter {
  padding: 20px 0;
  border-bottom: 1px solid #e0e0e0;
  margin-bottom: 20px;
}

.complaint-filter .filter-section {
  display: flex;
  align-items: center;
  gap: 10px;
}

.complaint-filter .filter-label {
  font-size: 14px;
  font-weight: 500;
  color: #333;
}

.complaint-filter .filter-select {
  padding: 6px 12px;
  border: 1px solid #d9d9d9;
  border-radius: 4px;
  font-size: 14px;
  transition: all 0.3s;
}

.complaint-filter .filter-select:hover {
  border-color: #64b5f6;
}

.complaint-filter .filter-select:focus {
  outline: none;
  border-color: #64b5f6;
  box-shadow: 0 0 0 2px rgba(100, 181, 246, 0.2);
}

/* 投诉内容区域 */
.complaint-content {
  min-height: 400px;
}

/* 投诉列表 */
.complaints-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.complaint-item {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: 20px;
  background-color: rgba(255, 255, 255, 0.8);
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
  transition: all 0.3s ease;
}

.complaint-item:hover {
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
  transform: translateY(-2px);
  background-color: white;
}

.complaint-info {
  flex: 1;
  min-width: 0;
}

.complaint-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 12px;
}

.complaint-house-title {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #333;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 500px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.complaint-status {
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 500;
}

.status-pending {
  background-color: rgba(255, 193, 7, 0.1);
  color: #ffc107;
}

.status-processed {
  background-color: rgba(40, 167, 69, 0.1);
  color: #28a745;
}

.status-rejected {
  background-color: rgba(220, 53, 69, 0.1);
  color: #dc3545;
}

.complaint-meta {
  display: flex;
  gap: 20px;
  margin-bottom: 8px;
  font-size: 14px;
  color: #666;
}

.complaint-type {
  background-color: #e0f2ff;
  color: #0088b8;
  padding: 2px 8px;
  border-radius: 12px;
  font-size: 12px;
}

.complaint-time {
  font-size: 12px;
  color: #999;
}

.complaint-content-text {
  font-size: 14px;
  color: #666;
  line-height: 1.4;
  margin: 8px 0 0 0;
}

.complaint-actions {
  display: flex;
  gap: 10px;
  margin-left: 20px;
}

.detail-btn {
  padding: 6px 16px;
  border: 1px solid #64b5f6;
  border-radius: 4px;
  background-color: white;
  color: #64b5f6;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s;
}

.detail-btn:hover {
  background-color: #64b5f6;
  color: white;
}

/* 分页 */
.pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 20px;
  padding: 20px 0;
  margin-top: 20px;
  border-top: 1px solid #e0e0e0;
}

.page-btn {
  padding: 6px 16px;
  border: 1px solid #d9d9d9;
  border-radius: 4px;
  background-color: white;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s;
}

.page-btn:hover:not(:disabled) {
  border-color: #64b5f6;
  color: #64b5f6;
}

.page-btn:disabled {
  background-color: #f5f5f5;
  color: #999;
  cursor: not-allowed;
}

.page-info {
  font-size: 14px;
  color: #666;
}

/* 加载、错误、空状态 */
.loading-state, .error-state, .empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  background-color: #f8f9fa;
  border-radius: 8px;
  text-align: center;
}

.loading-state p, .error-state p, .empty-state p {
  margin: 0;
  color: #666;
  font-size: 16px;
}

.retry-btn {
  margin-top: 16px;
  padding: 8px 24px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border: none;
  border-radius: 20px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.retry-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
}

.removed-tag {
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 500;
  background-color: rgba(220, 53, 69, 0.1);
  color: #dc3545;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

/* 房屋列表样式 */
.house-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
  max-height: 600px;
  overflow-y: auto;
  padding-right: 10px;
  /* 滚动条样式 */
  &::-webkit-scrollbar {
    width: 6px;
  }
  
  &::-webkit-scrollbar-track {
    background: #f1f1f1;
    border-radius: 3px;
  }
  
  &::-webkit-scrollbar-thumb {
    background: #c1c1c1;
    border-radius: 3px;
  }
  
  &::-webkit-scrollbar-thumb:hover {
    background: #a8a8a8;
  }
}

.house-item {
  display: flex;
  align-items: center;
  padding: 16px;
  background-color: rgba(255, 255, 255, 0.8);
  border-radius: 12px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
  transition: all 0.3s ease;
}

.house-item:hover {
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
  transform: translateY(-2px);
  background-color: white;
}

.house-image {
  width: 100px;
  height: 100px;
  border-radius: 8px;
  overflow: hidden;
  margin-right: 16px;
  flex-shrink: 0;
}

.house-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.house-info {
  flex: 1;
  min-width: 0;
}

.house-title {
  margin: 0 0 8px 0;
  font-size: 16px;
  font-weight: 600;
  color: #333;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.house-price {
  margin: 0 0 12px 0;
  font-size: 18px;
  font-weight: 700;
  color: #ff4757;
}

.house-meta {
  display: flex;
  gap: 12px;
  align-items: center;
}

.house-status {
  padding: 2px 8px;
  border-radius: 10px;
  font-size: 12px;
  font-weight: 600;
}

.status-available {
  background-color: rgba(76, 175, 80, 0.1);
  color: #4caf50;
}

.status-unavailable {
  background-color: rgba(244, 67, 54, 0.1);
  color: #f44336;
}

.house-views {
  font-size: 12px;
  color: #999;
}

.house-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-left: 16px;
  flex-shrink: 0;
  min-width: 80px;
}

.action-button {
  padding: 8px 16px;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  min-width: 80px;
  text-align: center;
}

.view-button {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.edit-button {
  background: #f0f0f0;
  color: #666;
}

.下架-button {
  background: #ff6b6b;
  color: white;
}

.UP-button {
  background: #4caf50;
  color: white;
}

.view-button:hover {
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(102, 126, 234, 0.3);
}

.edit-button:hover {
  background: #e0e0e0;
  transform: translateY(-1px);
}

.下架-button:hover {
  background: #ee5a52;
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(255, 107, 107, 0.3);
}

.UP-button:hover {
  background: #43a047;
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(76, 175, 80, 0.3);
}

/* 空状态和加载状态 */
.empty-message {
  text-align: center;
  color: #999;
  padding: 60px 0;
  font-size: 16px;
}

/* 加载更多和已到底部提示 */
.loading-more, .end-message {
  text-align: center;
  padding: 20px 0;
  color: #999;
  font-size: 14px;
}

.loading-more {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}

.loading-more .loading-spinner {
  width: 30px;
  height: 30px;
  border: 2px solid rgba(102, 126, 234, 0.3);
  border-top: 2px solid #667eea;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

.end-message {
  border-top: 1px solid #e0e0e0;
  margin-top: 20px;
}

.empty-hint {
  margin-top: 8px;
  font-size: 14px;
  color: #ccc;
}

.create-house-button {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 10px 20px;
  border: none;
  border-radius: 25px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
}

.create-house-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
}

/* 响应式设计 */
@media (max-width: 768px) {
  .profile-content {
    padding: 20px;
  }
  
  .profile-header {
    flex-direction: column;
    text-align: center;
    gap: 20px;
  }
  
  .form-row {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }
  
  .form-label {
    width: 100%;
  }
  
  .action-buttons {
    flex-direction: column;
  }
  
  .edit-button, .save-button, .cancel-button, .logout-button {
    width: 100%;
  }
  
  .house-item {
    flex-direction: column;
    align-items: flex-start;
    text-align: left;
  }
  
  .house-image {
    width: 100%;
    height: 200px;
    margin-right: 0;
    margin-bottom: 16px;
  }
  
  .house-actions {
    flex-direction: row;
    margin-left: 0;
    margin-top: 16px;
    width: 100%;
    justify-content: space-between;
  }
  
  .action-button {
    flex: 1;
    margin: 0 4px;
  }
  
  .section-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }
  
  .create-house-button {
    width: 100%;
    text-align: center;
  }
  
  /* 投诉列表响应式 */
  .complaint-item {
    flex-direction: column;
    gap: 12px;
  }
  
  .complaint-actions {
    margin-left: 0;
    justify-content: flex-end;
    width: 100%;
  }
  
  .complaint-house-title {
    max-width: 100%;
    white-space: normal;
  }
  
  .complaint-header {
    flex-direction: column;
    gap: 8px;
  }
  
  .pagination {
    flex-wrap: wrap;
    gap: 10px;
  }
}
</style>