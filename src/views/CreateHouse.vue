<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import Header from '../components/Header.vue'
import { publishHouse } from '../api/house_api'

const router = useRouter()

// 表单数据
const formData = reactive({
  title: '',
  description: '',
  address: {
    province: '',
    city: '',
    district: '',
    town: '',
    street: '',
    other: ''
  },
  rent: '',
  payment_cycle: 30,
  deposit: '',
  room_details: {
    bedrooms: 1,
    livingRooms: 0,
    bathrooms: 0,
    other: ''
  },
  area: '',
  type: '公寓',
  customType: '',
  facilities: [],
  customFacility: '',
  customRoomName: '',
  customRoomCount: 0
})

// 自定义房屋类型列表
const customHouseTypes = ref([])

// 自定义设施列表
const customFacilities = ref([])

// 自定义房间列表
const customRooms = ref([])

// 上传的图片文件
const imageFiles = ref([])
const imagePreviewUrls = ref([])

// 通知消息
const notification = ref({
  show: false,
  message: '',
  type: 'info'
})

// 设施选项
const facilityOptions = [
  '空调', '热水器', '洗衣机', '冰箱', '电视', '宽带',
  '床', '衣柜', '沙发', '餐桌', '燃气灶', '油烟机',
  '电梯', '停车位', '阳台', '独立卫生间'
]

// 房屋类型选项
const houseTypes = ['公寓', '普通住宅', '别墅', '四合院', '商住两用', '其他']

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

// 处理图片选择
const handleImageChange = (event) => {
  const files = Array.from(event.target.files)
  if (files.length + imageFiles.value.length > 5) {
    showNotification('最多只能上传5张图片', 'error')
    return
  }
  
  files.forEach(file => {
    if (file.size > 5 * 1024 * 1024) {
      showNotification('单张图片不能超过5MB', 'error')
      return
    }
    imageFiles.value.push(file)
    const url = URL.createObjectURL(file)
    imagePreviewUrls.value.push(url)
  })
}

// 删除图片
const removeImage = (index) => {
  imageFiles.value.splice(index, 1)
  URL.revokeObjectURL(imagePreviewUrls.value[index])
  imagePreviewUrls.value.splice(index, 1)
}

// 切换设施选择
const toggleFacility = (facility) => {
  const index = formData.facilities.indexOf(facility)
  if (index > -1) {
    formData.facilities.splice(index, 1)
  } else {
    formData.facilities.push(facility)
  }
}

// 添加自定义设施
const addCustomFacility = () => {
  if (formData.customFacility.trim() && !customFacilities.value.includes(formData.customFacility.trim())) {
    customFacilities.value.push(formData.customFacility.trim())
    formData.customFacility = ''
  }
}

// 应用自定义类型
const applyCustomType = () => {
  if (formData.customType.trim() && !customHouseTypes.value.includes(formData.customType.trim())) {
    customHouseTypes.value.push(formData.customType.trim())
    formData.type = formData.customType.trim()
    formData.customType = ''
  }
}

// 添加自定义房间
const addCustomRoom = () => {
  if (formData.customRoomName.trim() && formData.customRoomCount > 0) {
    const existingIndex = customRooms.value.findIndex(r => r.name === formData.customRoomName.trim())
    if (existingIndex > -1) {
      customRooms.value[existingIndex].count = formData.customRoomCount
    } else {
      customRooms.value.push({
        name: formData.customRoomName.trim(),
        count: formData.customRoomCount
      })
    }
    formData.customRoomName = ''
    formData.customRoomCount = 0
  }
}

// 删除自定义房间
const removeCustomRoom = (index) => {
  customRooms.value.splice(index, 1)
}

// 验证表单
const validateForm = () => {
  if (!formData.title.trim()) {
    showNotification('请输入房屋标题', 'error')
    return false
  }
  if (!formData.address.province || !formData.address.city) {
    showNotification('请输入完整的地址信息', 'error')
    return false
  }
  if (!formData.rent || formData.rent <= 0) {
    showNotification('请输入正确的租金', 'error')
    return false
  }
  if (!formData.deposit || formData.deposit < 0) {
    showNotification('请输入正确的押金', 'error')
    return false
  }
  if (imageFiles.value.length === 0) {
    showNotification('请至少上传一张房屋图片', 'error')
    return false
  }
  return true
}

// 提交表单
const handleSubmit = async () => {
  if (!validateForm()) return

  try {
    // 构建房间详情对象，使用中文键名，包含自定义房间
    const roomDetails = buildRoomDetails()

    // 构建房屋信息对象
    const houseInfo = {
      title: formData.title,
      description: formData.description,
      address: formData.address,
      rent: parseFloat(formData.rent),
      deposit: parseFloat(formData.deposit),
      area: formData.area ? parseFloat(formData.area) : null,
      payment_cycle: parseInt(formData.payment_cycle),
      room_details: roomDetails,
      type: formData.type,
      facilities: formData.facilities,
    }
    const response = await publishHouse(houseInfo, imageFiles.value)
    showNotification('房屋发布成功', 'success')
    // 发布成功后跳转到主页
    setTimeout(() => {
      router.push('/')
    }, 100)
  } catch (error) {
    console.error('发布房屋失败:', error)
    showNotification(error.message || '发布失败，请重试', 'error')
  }
}

/**
 * 构建房间详情对象
 * 使用中文键名，包含标准房间和自定义房间
 * @returns {Object} 房间详情对象，如：{ "卧室": 1, "客厅": 1, "卫生间": 1, "书房": 1 }
 */
const buildRoomDetails = () => {
  const roomDetails = {}
  
  // 添加标准房间（只添加数量大于0的）
  if (formData.room_details.bedrooms > 0) {
    roomDetails['卧室'] = formData.room_details.bedrooms
  }
  if (formData.room_details.livingRooms > 0) {
    roomDetails['客厅'] = formData.room_details.livingRooms
  }
  if (formData.room_details.bathrooms > 0) {
    roomDetails['卫生间'] = formData.room_details.bathrooms
  }
  
  // 添加自定义房间
  customRooms.value.forEach(room => {
    if (room.count > 0) {
      roomDetails[room.name] = room.count
    }
  })
  
  // 确保至少有一个房间，如果没有则默认添加1个卧室
  if (Object.keys(roomDetails).length === 0) {
    roomDetails['卧室'] = 1
  }
  
  return roomDetails
}

// 返回主页
const goBack = () => {
  router.push('/')
}
</script>

<template>
  <div class="create-house">
    <!-- 固定透明悬浮导航栏 -->
    <Header />
    
    <div class="create-house-container">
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
      
      <!-- 创建房屋卡片 -->
      <div class="create-house-card">
        <div class="page-header">
          <button class="back-btn" @click="goBack">← 返回</button>
          <h2 class="page-title">发布房源</h2>
          <p class="page-subtitle">填写房屋信息，快速发布房源</p>
        </div>
        <!-- 表单 -->
        <form class="house-form" @submit.prevent="handleSubmit">
          <!-- 基本信息 -->
          <div class="form-section">
            <h3 class="section-title">基本信息</h3>
            <!-- 房屋标题 -->
            <div class="form-group">
              <label class="form-label">房屋标题 <span class="required">*</span></label>
              <input 
                type="text" 
                class="form-input" 
                v-model="formData.title"
                placeholder="请输入吸引人的标题，如：近地铁口精装修两室一厅"
              />
            </div>
            <!-- 房屋描述 -->
            <div class="form-group">
              <label class="form-label">房屋描述</label>
              <textarea 
                class="form-textarea" 
                v-model="formData.description"
                placeholder="描述房屋的特点、周边配套、交通情况等"
                rows="4"
              ></textarea>
            </div>
            <!-- 房屋类型 -->
            <div class="form-group">
              <label class="form-label">房屋类型</label>
              <div class="type-select-wrapper">
                <select class="form-select type-select" v-model="formData.type">
                  <option v-for="type in houseTypes" :key="type" :value="type">{{ type }}</option>
                  <option v-for="type in customHouseTypes" :key="'custom-' + type" :value="type">{{ type }}</option>
                </select>
              </div>
            </div>
            <!-- 自定义房屋类型 -->
            <div class="form-group">
              <label class="form-label">自定义房屋类型</label>
              <div class="custom-input-group">
                <input 
                  type="text" 
                  class="form-input" 
                  v-model="formData.customType"
                  placeholder="输入自定义房屋类型"
                />
                <button 
                  type="button" 
                  class="btn-add-fun" 
                  @click="applyCustomType"
                >
                  <span class="btn-icon">+</span>
                  <span>添加</span>
                </button>
              </div>
            </div>
          </div>
          <!-- 地址信息 -->
          <div class="form-section">
            <h3 class="section-title">地址信息 <span class="required">*</span></h3>
            <div class="form-row">
              <div class="form-group flex-1">
                <label class="form-label">省份</label>
                <input type="text" class="form-input" v-model="formData.address.province" placeholder="省份" />
              </div>
              <div class="form-group flex-1">
                <label class="form-label">城市</label>
                <input type="text" class="form-input" v-model="formData.address.city" placeholder="城市" />
              </div>
              <div class="form-group flex-1">
                <label class="form-label">区县</label>
                <input type="text" class="form-input" v-model="formData.address.district" placeholder="区县" />
              </div>
            </div>
            <div class="form-row">
              <div class="form-group flex-1">
                <label class="form-label">镇/街道</label>
                <input type="text" class="form-input" v-model="formData.address.town" placeholder="镇/街道" />
              </div>
              <div class="form-group flex-2">
                <label class="form-label">详细地址</label>
                <input type="text" class="form-input" v-model="formData.address.street" placeholder="街道门牌号" />
              </div>
            </div>
            
            <div class="form-group">
              <label class="form-label">补充地址</label>
              <input type="text" class="form-input" v-model="formData.address.other" placeholder="其他地址信息（如小区名称、楼栋号等）" />
            </div>
          </div>
          <!-- 房间信息 -->
          <div class="form-section">
            <h3 class="section-title">房间信息 <span class="required">*</span></h3>
            <!-- 房间数量 -->
            <div class="room-count-row">
              <div class="room-count-item">
                <label class="room-count-label">卧室</label>
                <div class="room-count-control">
                  <button type="button" class="count-btn minus" @click="formData.room_details.bedrooms > 0 && formData.room_details.bedrooms--">-</button>
                  <span class="count-value">{{ formData.room_details.bedrooms }}</span>
                  <button type="button" class="count-btn plus" @click="formData.room_details.bedrooms++">+</button>
                </div>
              </div>
              <div class="room-count-item">
                <label class="room-count-label">客厅</label>
                <div class="room-count-control">
                  <button type="button" class="count-btn minus" @click="formData.room_details.livingRooms > 0 && formData.room_details.livingRooms--">-</button>
                  <span class="count-value">{{ formData.room_details.livingRooms }}</span>
                  <button type="button" class="count-btn plus" @click="formData.room_details.livingRooms++">+</button>
                </div>
              </div>
              <div class="room-count-item">
                <label class="room-count-label">卫生间</label>
                <div class="room-count-control">
                  <button type="button" class="count-btn minus" @click="formData.room_details.bathrooms > 0 && formData.room_details.bathrooms--">-</button>
                  <span class="count-value">{{ formData.room_details.bathrooms }}</span>
                  <button type="button" class="count-btn plus" @click="formData.room_details.bathrooms++">+</button>
                </div>
              </div>
            </div>
            
            <!-- 自定义房间类型 -->
            <div class="form-group">
              <label class="form-label">自定义房间</label>
              <div class="custom-room-group">
                <input 
                  type="text" 
                  class="form-input" 
                  v-model="formData.customRoomName"
                  placeholder="输入房间名称，如：书房、储物间等"
                />
                <div class="room-count-control">
                  <button type="button" class="count-btn minus" @click="formData.customRoomCount > 0 && formData.customRoomCount--">-</button>
                  <span class="count-value">{{ formData.customRoomCount || 0 }}</span>
                  <button type="button" class="count-btn plus" @click="formData.customRoomCount = (formData.customRoomCount || 0) + 1">+</button>
                </div>
                <button 
                  type="button" 
                  class="btn-add-fun" 
                  @click="addCustomRoom"
                >
                  <span class="btn-icon">+</span>
                  <span>添加</span>
                </button>
              </div>
            </div>
            
            <!-- 已添加的自定义房间 -->
            <div v-if="customRooms.length > 0" class="custom-rooms-list">
              <div v-for="(room, index) in customRooms" :key="index" class="custom-room-tag">
                <span>{{ room.name }} × {{ room.count }}</span>
                <button type="button" class="remove-room-btn" @click="removeCustomRoom(index)">×</button>
              </div>
            </div>
            
            <div class="form-group">
              <label class="form-label">房屋面积 (平方米)</label>
              <input type="number" min="0" step="0.01" class="form-input" v-model="formData.area" placeholder="请输入房屋面积" />
            </div>
          </div>
          <!-- 租金信息 -->
          <div class="form-section">
            <h3 class="section-title">租金信息 <span class="required">*</span></h3>
            
            <div class="form-row">
              <div class="form-group flex-1">
                <label class="form-label">租金 (元/每周期)</label>
                <input type="number" min="0" class="form-input" v-model="formData.rent" placeholder="每个支付周期的租金" />
              </div>
              <div class="form-group flex-1">
                <label class="form-label">押金 (元)</label>
                <input type="number" min="0" class="form-input" v-model="formData.deposit" placeholder="押金金额" />
              </div>
            </div>
            
            <div class="form-group">
              <label class="form-label">支付周期 (天)</label>
              <input type="number" min="1" class="form-input" v-model="formData.payment_cycle" placeholder="默认30天" />
            </div>
          </div>
          <!-- 房屋设施 -->
          <div class="form-section">
            <h3 class="section-title">房屋设施</h3>
            <div class="facilities-grid">
              <label 
                v-for="facility in facilityOptions" 
                :key="facility"
                class="facility-checkbox"
                :class="{ active: formData.facilities.includes(facility) }"
              >
                <input 
                  type="checkbox" 
                  :value="facility" 
                  v-model="formData.facilities"
                  class="hidden"
                />
                <span>{{ facility }}</span>
              </label>
              <label 
                v-for="facility in customFacilities" 
                :key="'custom-' + facility"
                class="facility-checkbox"
                :class="{ active: formData.facilities.includes(facility) }"
              >
                <input 
                  type="checkbox" 
                  :value="facility" 
                  v-model="formData.facilities"
                  class="hidden"
                />
                <span>{{ facility }}</span>
              </label>
            </div>
            
            <!-- 自定义设施 -->
            <div class="form-group">
              <label class="form-label">自定义设施</label>
              <div class="custom-input-group">
                <input 
                  type="text" 
                  class="form-input" 
                  v-model="formData.customFacility"
                  placeholder="输入自定义设施，如：智能家居、健身房等"
                />
                <button 
                  type="button" 
                  class="btn-add-fun" 
                  @click="addCustomFacility"
                >
                  <span class="btn-icon">+</span>
                  <span>添加</span>
                </button>
              </div>
            </div>
          </div>
          
          <!-- 图片上传 -->
          <div class="form-section">
            <h3 class="section-title">房屋图片 <span class="required">*</span></h3>
            <div class="image-upload-section">
              <div class="image-preview-grid">
                <div v-for="(url, index) in imagePreviewUrls" :key="index" class="image-preview-item">
                  <img :src="url" alt="房屋图片" />
                  <button type="button" class="remove-image-btn" @click="removeImage(index)">×</button>
                </div>
                <label v-if="imageFiles.length < 5" class="upload-btn">
                  <input type="file" accept="image/*" multiple @change="handleImageChange" class="hidden" />
                  <span>+</span>
                  <p>上传图片</p>
                </label>
              </div>
              <p class="upload-tip">最多上传5张图片，单张不超过5MB</p>
            </div>
          </div>
          <!-- 提交按钮 -->
          <div class="form-actions">
            <button type="button" class="btn btn-secondary" @click="goBack">取消</button>
            <button type="submit" class="btn btn-primary">发布房源</button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<style scoped>
.create-house-container {
  position: relative;
  min-height: 100vh;
  padding: 40px 20px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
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

/* 创建房屋卡片 */
.create-house-card {
  position: relative;
  z-index: 1;
  max-width: 800px;
  margin: 0 auto;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(10px);
  border-radius: 16px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
  padding: 40px;
  animation: slideIn 0.5s ease-out;
}

@keyframes slideIn {
  from {
    opacity: 0;
    transform: translateY(-30px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.page-header {
  margin-bottom: 30px;
  position: relative;
}

.back-btn {
  position: absolute;
  left: 0;
  top: 0;
  background: transparent;
  border: none;
  color: #667eea;
  font-size: 14px;
  cursor: pointer;
  padding: 8px 12px;
  border-radius: 6px;
  transition: all 0.3s ease;
}

.back-btn:hover {
  background: rgba(102, 126, 234, 0.1);
}

.page-title {
  font-size: 24px;
  font-weight: 600;
  color: #333;
  text-align: center;
  margin-bottom: 8px;
}

.page-subtitle {
  font-size: 14px;
  color: #666;
  text-align: center;
}

/* 表单样式 */
.house-form {
  display: flex;
  flex-direction: column;
  gap: 30px;
}

.form-section {
  border-bottom: 1px solid #e0e0e0;
  padding-bottom: 25px;
}

.form-section:last-of-type {
  border-bottom: none;
}

.section-title {
  font-size: 18px;
  font-weight: 600;
  color: #333;
  margin-bottom: 20px;
}

.required {
  color: #f44336;
}

.form-group {
  margin-bottom: 16px;
}

.form-row {
  display: flex;
  gap: 16px;
  margin-bottom: 16px;
}

.flex-1 {
  flex: 1;
}

.flex-2 {
  flex: 2;
}

.form-label {
  display: block;
  font-size: 14px;
  font-weight: 500;
  color: #333;
  margin-bottom: 8px;
}

.form-input,
.form-textarea,
.form-select {
  width: 100%;
  padding: 12px 16px;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  font-size: 14px;
  transition: all 0.3s ease;
  background: rgba(255, 255, 255, 0.8);
}

.form-input:focus,
.form-textarea:focus,
.form-select:focus {
  outline: none;
  border-color: #64b5f6;
  box-shadow: 0 0 0 3px rgba(100, 181, 246, 0.1);
  background: white;
}

.form-textarea {
  resize: vertical;
  min-height: 100px;
}

/* 设施选择 */
.facilities-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(100px, 1fr));
  gap: 12px;
}

.facility-checkbox {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 10px 16px;
  border: 2px solid #e0e0e0;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s ease;
  font-size: 14px;
  color: #666;
}

.facility-checkbox:hover {
  border-color: #64b5f6;
  color: #64b5f6;
}

.facility-checkbox.active {
  border-color: #667eea;
  background: rgba(102, 126, 234, 0.1);
  color: #667eea;
}

.hidden {
  display: none;
}

/* 图片上传 */
.image-upload-section {
  margin-top: 10px;
}

.image-preview-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
  gap: 16px;
}

.image-preview-item {
  position: relative;
  aspect-ratio: 1;
  border-radius: 8px;
  overflow: hidden;
  border: 2px solid #e0e0e0;
}

.image-preview-item img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.remove-image-btn {
  position: absolute;
  top: 4px;
  right: 4px;
  width: 24px;
  height: 24px;
  background: rgba(244, 67, 54, 0.9);
  color: white;
  border: none;
  border-radius: 50%;
  cursor: pointer;
  font-size: 16px;
  line-height: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s ease;
}

.remove-image-btn:hover {
  background: #f44336;
  transform: scale(1.1);
}

.upload-btn {
  aspect-ratio: 1;
  border: 2px dashed #ccc;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.3s ease;
  color: #999;
}

.upload-btn:hover {
  border-color: #64b5f6;
  color: #64b5f6;
}

.upload-btn span {
  font-size: 32px;
  font-weight: 300;
}

.upload-btn p {
  font-size: 12px;
  margin-top: 4px;
}

.upload-tip {
  font-size: 12px;
  color: #999;
  margin-top: 12px;
  text-align: center;
}

/* 提交按钮 */
.form-actions {
  display: flex;
  gap: 16px;
  justify-content: center;
  padding-top: 20px;
}

.btn {
  padding: 14px 40px;
  border: none;
  border-radius: 8px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
}

.btn-primary {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.btn-primary:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
}

.btn-secondary {
  background: #f5f5f5;
  color: #666;
}

.btn-secondary:hover {
  background: #e0e0e0;
}

/* 有趣的添加按钮样式 */
.btn-add-fun {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 20px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border: none;
  border-radius: 25px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 4px 15px rgba(102, 126, 234, 0.3);
}

.btn-add-fun:hover {
  transform: translateY(-3px) scale(1.05);
  box-shadow: 0 6px 20px rgba(102, 126, 234, 0.4);
}

.btn-add-fun:active {
  transform: translateY(-1px) scale(0.98);
}

.btn-add-fun .btn-icon {
  font-size: 18px;
  font-weight: 700;
  background: rgba(255, 255, 255, 0.2);
  width: 22px;
  height: 22px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 房屋类型选择框样式 */
.type-select-wrapper {
  position: relative;
}

.type-select {
  appearance: none;
  -webkit-appearance: none;
  -moz-appearance: none;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24' fill='none' stroke='%23667eea' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 12px center;
  background-size: 20px;
  padding-right: 40px;
  border-radius: 12px;
  border: 2px solid #e8e8e8;
  transition: all 0.3s ease;
}

.type-select:focus {
  border-color: #667eea;
  box-shadow: 0 0 0 4px rgba(102, 126, 234, 0.1);
}

/* 房间数量控制样式 */
.room-count-row {
  display: flex;
  gap: 24px;
  margin-bottom: 20px;
  flex-wrap: wrap;
}

.room-count-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.room-count-label {
  font-size: 14px;
  font-weight: 500;
  color: #666;
}

.room-count-control {
  display: flex;
  align-items: center;
  gap: 12px;
  background: #f8f9fa;
  padding: 6px;
  border-radius: 25px;
}

.count-btn {
  width: 32px;
  height: 32px;
  border: none;
  border-radius: 50%;
  font-size: 18px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  justify-content: center;
}

.count-btn.minus {
  background: #fff;
  color: #f44336;
  box-shadow: 0 2px 8px rgba(244, 67, 54, 0.2);
}

.count-btn.minus:hover {
  background: #f44336;
  color: white;
  transform: scale(1.1);
}

.count-btn.plus {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  box-shadow: 0 2px 8px rgba(102, 126, 234, 0.3);
}

.count-btn.plus:hover {
  transform: scale(1.1);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
}

.count-value {
  font-size: 18px;
  font-weight: 600;
  color: #333;
  min-width: 30px;
  text-align: center;
}

/* 自定义房间组样式 */
.custom-room-group {
  display: flex;
  gap: 12px;
  align-items: center;
  flex-wrap: wrap;
}

.custom-room-group .form-input {
  flex: 1;
  min-width: 200px;
}

/* 自定义房间标签列表 */
.custom-rooms-list {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 12px;
  margin-bottom: 16px;
}

.custom-room-tag {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%);
  border: 2px solid rgba(102, 126, 234, 0.3);
  border-radius: 20px;
  font-size: 14px;
  color: #667eea;
  font-weight: 500;
}

.remove-room-btn {
  width: 20px;
  height: 20px;
  border: none;
  background: rgba(244, 67, 54, 0.1);
  color: #f44336;
  border-radius: 50%;
  cursor: pointer;
  font-size: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s ease;
}

.remove-room-btn:hover {
  background: #f44336;
  color: white;
}

/* 自定义输入组样式 */
.custom-input-group {
  display: flex;
  gap: 12px;
  align-items: center;
}

.custom-input-group .form-input {
  flex: 1;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .create-house-card {
    padding: 24px;
  }
  
  .form-row {
    flex-direction: column;
    gap: 0;
  }
  
  .facilities-grid {
    grid-template-columns: repeat(auto-fill, minmax(80px, 1fr));
  }
  
  .image-preview-grid {
    grid-template-columns: repeat(auto-fill, minmax(100px, 1fr));
  }
  
  .custom-input-group {
    flex-direction: column;
    align-items: stretch;
  }
  
  .custom-input-group .btn-add-fun {
    width: 100%;
    justify-content: center;
  }
  
  .room-count-row {
    justify-content: center;
  }
  
  .custom-room-group {
    flex-direction: column;
    align-items: stretch;
  }
  
  .custom-room-group .form-input {
    min-width: auto;
  }
  
  .custom-room-group .room-count-control {
    justify-content: center;
  }
}
</style>
