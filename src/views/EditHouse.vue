<script setup>
import { ref, reactive, onMounted, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import Header from '../components/Header.vue'
import { queryHouse, updateHouse } from '../api/house_api'

// 比较两个对象是否相等（忽略属性顺序）
const areObjectsEqual = (obj1, obj2) => {
  // 获取两个对象的键并排序
  const keys1 = Object.keys(obj1).sort()
  const keys2 = Object.keys(obj2).sort()
  // 检查键的数量是否相同
  if (keys1.length !== keys2.length) {
    return false
  }
  // 检查键名是否完全相同
  for (let i = 0; i < keys1.length; i++) {
    if (keys1[i] !== keys2[i]) {
      return false
    }
  }
  // 检查每个键对应的值是否相同
  for (let i = 0; i < keys1.length; i++) {
    const key = keys1[i]
    if (obj1[key] !== obj2[key]) {
      return false
    }
  }
  return true
}

const router = useRouter()
const route = useRoute()

// 使用computed确保能正确获取路由参数
const houseId = computed(() => route.params.id)

// 原始数据，用于比较修改
const originalData = ref(null)

const formData = reactive({
  id: route.params.id,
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

const customHouseTypes = ref([])
const customFacilities = ref([])
const customRooms = ref([])

const imageFiles = ref([])
const imagePreviewUrls = ref([])
const oldImageUrls = ref([])
const removedImageUrls = ref([])

const notification = ref({
  show: false,
  message: '',
  type: 'info'
})

const loading = ref(false)

// 预设设施选项
const facilityOptions = [
  '空调', '热水器', '洗衣机', '冰箱', '电视', '宽带',
  '床', '衣柜', '沙发', '餐桌', '燃气灶', '油烟机',
  '电梯', '停车位', '阳台', '独立卫生间'
]

/**
 * 显示通知消息
 * @param {string} message - 通知消息内容
 * @param {string} type - 通知类型（info/success/error）
 */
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

/**
 * 获取房屋信息
 * 从后端查询房屋详细信息并填充到表单中
 */
const fetchHouseInfo = async () => {
  try {
    loading.value = true
    // 调用后端接口查询房屋信息
    // 接口路径：/v1/api/houses/query
    // 请求方法：GET
    // 请求参数：house_id（房屋ID）
    // 返回值：房屋详细信息，包含title、description、address、rent、payment_cycle、deposit、area、type、facilities、room_details、images等字段
    const response = await queryHouse(houseId.value)
    const house = response
    console.log('原始房屋数据:', house)
    
    // 保存原始数据用于比较
    originalData.value = JSON.parse(JSON.stringify(house))
    
    formData.title = house.title || ''
    formData.description = house.description || ''
    formData.address = house.address || {
      province: '',
      city: '',
      district: '',
      town: '',
      street: '',
      other: ''
    }
    formData.rent = house.rent || ''
    formData.payment_cycle = house.payment_cycle || 30
    formData.deposit = house.deposit || ''
    formData.area = house.area || ''
    formData.type = house.type || '公寓'
    formData.facilities = house.facilities || []
    
    if (house.room_details) {
      formData.room_details.bedrooms = house.room_details['卧室'] || 0
      formData.room_details.livingRooms = house.room_details['客厅'] || 0
      formData.room_details.bathrooms = house.room_details['卫生间'] || 0
      
      Object.keys(house.room_details).forEach(key => {
        if (!['卧室', '客厅', '卫生间'].includes(key)) {
          customRooms.value.push({
            name: key,
            count: house.room_details[key]
          })
        }
      })
    }
    
    if (house.images && house.images.length > 0) {
      oldImageUrls.value = [...house.images]
      imagePreviewUrls.value = [...house.images]
    }
  } catch (error) {
    console.error('获取房屋信息失败:', error)
    showNotification('获取房屋信息失败', 'error')
    router.push('/profile')
  } finally {
    loading.value = false
  }
}

/**
 * 处理图片上传
 * @param {Event} event - 文件选择事件
 */
const handleImageChange = (event) => {
  const files = Array.from(event.target.files)
  if (files.length + imageFiles.value.length + oldImageUrls.value.length > 5) {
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

/**
 * 删除图片
 * @param {number} index - 图片索引
 */
const removeImage = (index) => {
  const url = imagePreviewUrls.value[index]
  
  if (oldImageUrls.value.includes(url)) {
    removedImageUrls.value.push(url)
    oldImageUrls.value = oldImageUrls.value.filter(u => u !== url)
  } else {
    const fileIndex = index - oldImageUrls.value.length
    if (fileIndex >= 0 && fileIndex < imageFiles.value.length) {
      URL.revokeObjectURL(imagePreviewUrls.value[index])
      imageFiles.value.splice(fileIndex, 1)
    }
  }
  
  imagePreviewUrls.value.splice(index, 1)
}

/**
 * 切换设施选中状态
 * @param {string} facility - 设施名称
 */
const toggleFacility = (facility) => {
  const index = formData.facilities.indexOf(facility)
  if (index > -1) {
    formData.facilities.splice(index, 1)
    showNotification(`已取消选择${facility}`, 'info')
  } else {
    formData.facilities.push(facility)
  }
}

/**
 * 添加自定义设施
 */
const addCustomFacility = () => {
  if (formData.customFacility.trim() && !customFacilities.value.includes(formData.customFacility.trim())) {
    customFacilities.value.push(formData.customFacility.trim())
    formData.facilities.push(formData.customFacility.trim())
    formData.customFacility = ''
  }
}

/**
 * 删除自定义设施
 * @param {number} index - 设施索引
 */
const removeCustomFacility = (index) => {
  const facility = customFacilities.value[index]
  customFacilities.value.splice(index, 1)
  const facilityIndex = formData.facilities.indexOf(facility)
  if (facilityIndex > -1) {
    formData.facilities.splice(facilityIndex, 1)
  }
}

/**
 * 应用自定义房屋类型
 */
const applyCustomType = () => {
  if (formData.customType.trim() && !customHouseTypes.value.includes(formData.customType.trim())) {
    customHouseTypes.value.push(formData.customType.trim())
    formData.type = formData.customType.trim()
    formData.customType = ''
  }
}

/**
 * 添加自定义房间
 */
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

/**
 * 删除自定义房间
 * @param {number} index - 房间索引
 */
const removeCustomRoom = (index) => {
  customRooms.value.splice(index, 1)
}

/**
 * 验证表单
 * @returns {boolean} 验证结果
 */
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
  if (imageFiles.value.length + oldImageUrls.value.length === 0) {
    showNotification('请至少上传一张房屋图片', 'error')
    return false
  }
  return true
}

/**
 * 构建房间详情对象
 * @returns {Object} 房间详情对象
 */
const buildRoomDetails = () => {
  const roomDetails = {}
  
  if (formData.room_details.bedrooms > 0) {
    roomDetails['卧室'] = formData.room_details.bedrooms
  }
  if (formData.room_details.livingRooms > 0) {
    roomDetails['客厅'] = formData.room_details.livingRooms
  }
  if (formData.room_details.bathrooms > 0) {
    roomDetails['卫生间'] = formData.room_details.bathrooms
  }
  customRooms.value.forEach(room => {// 处理自定义房间
    if (room.count > 0) {
      roomDetails[room.name] = room.count
    }
  })
  if (Object.keys(roomDetails).length === 0) {
    roomDetails['卧室'] = 1
  }
  return roomDetails
}

/**
 * 获取修改过的字段
 * 比较当前表单数据和原始数据，只返回修改过的字段
 * @returns {Object} 修改过的字段
 */
const getChangedFields = () => {
  if (!originalData.value) {
    return {}
  }
  
  const changedFields = {}
  const currentRoomDetails = buildRoomDetails()
  
  // 比较基本字段
  const basicFields = ['title', 'description', 'rent', 'payment_cycle', 'deposit', 'area', 'type']
  basicFields.forEach(field => {
    if (formData[field] !== originalData.value[field]) {
      changedFields[field] = formData[field]
    }
  })
  
  // 比较地址字段
  const addressFields = ['province', 'city', 'district', 'town', 'street', 'other']
  const addressChanged = addressFields.some(field => {
    return formData.address[field] !== (originalData.value.address ? originalData.value.address[field] : '')
  })
  
  if (addressChanged) {
    changedFields.address = formData.address
  }
  
  // 比较房间详情
  const originalRoomDetails = originalData.value.room_details || {}
  // 忽略属性顺序，只比较内容是否相同
  const roomDetailsChanged = !areObjectsEqual(currentRoomDetails, originalRoomDetails)
  console.log('roomDetailsChanged:', roomDetailsChanged);
  console.log('currentRoomDetails:', currentRoomDetails);
  console.log('originalRoomDetails:', originalRoomDetails);
  if (roomDetailsChanged) {
    changedFields.room_details = currentRoomDetails
  }
  
  // 比较设施
  const facilitiesChanged = JSON.stringify(formData.facilities.sort()) !== JSON.stringify((originalData.value.facilities || []).sort())
  
  if (facilitiesChanged) {
    changedFields.facilities = formData.facilities
  }
  
  return changedFields
}

/**
 * 提交表单
 * 只传递修改过的字段和id
 */
const handleSubmit = async () => {
  if (!validateForm()) return

  try {
    loading.value = true
    
    // 确保houseId有值
    const currentHouseId = houseId.value || route.params.id
    if (!currentHouseId) {
      showNotification('房屋ID不能为空', 'error')
      return
    }

    // 获取修改过的字段
    const changedFields = getChangedFields()
    
    // 构建更新数据，只包含id和修改过的字段
    const updateData = {
      id: String(currentHouseId),
      ...changedFields
    }
    
    // 如果有新上传的图片或删除的图片，添加相关字段
    if (imageFiles.value.length > 0 || removedImageUrls.value.length > 0) {
      updateData.has_image_changes = true
      updateData.removed_images = removedImageUrls.value
    }
    
    console.log('修改过的字段:', changedFields)
    console.log('更新数据:', updateData)
    
    // 如果没有任何修改，提示用户
    if (Object.keys(changedFields).length === 0 && imageFiles.value.length === 0 && removedImageUrls.value.length === 0) {
      showNotification('没有任何修改', 'info')
      return
    }
    
    // 调用后端接口更新房屋信息
    // 接口路径：/v1/api/houses/update
    // 请求方法：PUT
    // 请求参数：updateData（只包含修改过的字段）和imageFiles（新上传的图片文件）
    // 返回值：更新成功的房屋信息
    const response = await updateHouse(updateData, imageFiles.value)
    showNotification('房屋更新成功', 'success')
    
    // 保存成功后不跳转，留在当前页面
  } catch (error) {
    console.error('更新房屋失败:', error)
    showNotification(error.message || '更新失败，请重试', 'error')
  } finally {
    loading.value = false
  }
}

/**
 * 返回上一页
 */
const goBack = () => {
  router.push('/profile')
}

onMounted(() => {
  fetchHouseInfo()
})
</script>

<template>
  <div class="edit-house">
    <Header />
    
    <div class="edit-house-container">
      <div class="page-background"></div>
      
      <div 
        v-if="notification.show" 
        class="notification" 
        :class="notification.type"
      >
        {{ notification.message }}
      </div>
      
      <div class="edit-house-content">
        <div class="edit-house-header">
          <h1 class="page-title">编辑房屋信息</h1>
          <button class="back-btn" @click="goBack">
            <span>←</span> 返回个人中心
          </button>
        </div>
        
        <div v-if="loading" class="loading-state">
          <div class="loading-spinner"></div>
          <p>加载中...</p>
        </div>
        
        <form v-else class="edit-house-form" @submit.prevent="handleSubmit">
          <div class="form-section">
            <h3 class="section-title">基本信息</h3>
            
            <div class="form-group">
              <label class="form-label">房屋标题 <span class="required">*</span></label>
              <input 
                type="text" 
                class="form-input" 
                v-model="formData.title"
                placeholder="请输入房屋标题"
              />
            </div>
            
            <div class="form-group">
              <label class="form-label">房屋描述</label>
              <textarea 
                class="form-textarea" 
                v-model="formData.description"
                placeholder="请输入房屋描述"
                rows="4"
              ></textarea>
            </div>
            
            <div class="form-group">
              <label class="form-label">房屋类型</label>
              <div class="type-selector">
                <select class="form-select" v-model="formData.type">
                  <option value="公寓">公寓</option>
                  <option value="别墅">别墅</option>
                  <option value="普通住宅">普通住宅</option>
                  <option value="商住两用">商住两用</option>
                  <option value="其他">其他</option>
                </select>
                <input 
                  v-if="formData.type === '其他'"
                  type="text" 
                  class="form-input custom-type-input" 
                  v-model="formData.customType"
                  placeholder="请输入自定义类型"
                />
                <button 
                  v-if="formData.type === '其他' && formData.customType.trim()"
                  type="button" 
                  class="apply-btn"
                  @click="applyCustomType"
                >
                  应用
                </button>
              </div>
            </div>
          </div>
          
          <div class="form-section">
            <h3 class="section-title">地址信息</h3>
            
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">省份 <span class="required">*</span></label>
                <input 
                  type="text" 
                  class="form-input" 
                  v-model="formData.address.province"
                  placeholder="请输入省份"
                />
              </div>
              
              <div class="form-group">
                <label class="form-label">城市 <span class="required">*</span></label>
                <input 
                  type="text" 
                  class="form-input" 
                  v-model="formData.address.city"
                  placeholder="请输入城市"
                />
              </div>
            </div>
            
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">区/县</label>
                <input 
                  type="text" 
                  class="form-input" 
                  v-model="formData.address.district"
                  placeholder="请输入区/县"
                />
              </div>
              
              <div class="form-group">
                <label class="form-label">街道/镇</label>
                <input 
                  type="text" 
                  class="form-input" 
                  v-model="formData.address.town"
                  placeholder="请输入街道/镇"
                />
              </div>
            </div>
            
            <div class="form-group">
              <label class="form-label">详细地址</label>
              <input 
                type="text" 
                class="form-input" 
                v-model="formData.address.other"
                placeholder="请输入详细地址"
              />
            </div>
          </div>
          
          <div class="form-section">
            <h3 class="section-title">租赁信息</h3>
            
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">租金（元） <span class="required">*</span></label>
                <input 
                  type="number" 
                  class="form-input" 
                  v-model="formData.rent"
                  placeholder="请输入租金"
                />
              </div>
              
              <div class="form-group">
                <label class="form-label">付款周期（天）</label>
                <input 
                  type="number" 
                  class="form-input" 
                  v-model="formData.payment_cycle"
                  placeholder="请输入付款周期"
                />
              </div>
            </div>
            
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">押金（元） <span class="required">*</span></label>
                <input 
                  type="number" 
                  class="form-input" 
                  v-model="formData.deposit"
                  placeholder="请输入押金"
                />
              </div>
              
              <div class="form-group">
                <label class="form-label">面积（平方米）</label>
                <input 
                  type="number" 
                  class="form-input" 
                  v-model="formData.area"
                  placeholder="请输入面积"
                />
              </div>
            </div>
          </div>
          
          <div class="form-section">
            <h3 class="section-title">房间信息</h3>
            
            <div class="form-group">
              <label class="form-label">房间详情</label>
              <div class="room-details">
                <div class="room-item">
                  <label>卧室</label>
                  <input 
                    type="number" 
                    class="form-input" 
                    v-model="formData.room_details.bedrooms"
                    min="0"
                  />
                </div>
                <div class="room-item">
                  <label>客厅</label>
                  <input 
                    type="number" 
                    class="form-input" 
                    v-model="formData.room_details.livingRooms"
                    min="0"
                  />
                </div>
                <div class="room-item">
                  <label>卫生间</label>
                  <input 
                    type="number" 
                    class="form-input" 
                    v-model="formData.room_details.bathrooms"
                    min="0"
                  />
                </div>
              </div>
            </div>
            
            <div class="form-group">
              <label class="form-label">自定义房间</label>
              <div class="custom-room-input">
                <input 
                  type="text" 
                  class="form-input" 
                  v-model="formData.customRoomName"
                  placeholder="房间名称，如：书房"
                />
                <input 
                  type="number" 
                  class="form-input" 
                  v-model="formData.customRoomCount"
                  placeholder="数量"
                />
                <button type="button" class="add-btn" @click="addCustomRoom">添加</button>
              </div>
              
              <div v-if="customRooms.length > 0" class="custom-rooms-list">
                <div 
                  v-for="(room, index) in customRooms" 
                  :key="index"
                  class="custom-room-item"
                >
                  <span>{{ room.name }}: {{ room.count }}</span>
                  <button type="button" class="remove-room-btn" @click="removeCustomRoom(index)">×</button>
                </div>
              </div>
            </div>
          </div>
          
          <div class="form-section">
            <h3 class="section-title">房屋设施</h3>
            
            <div class="facilities-grid">
              <div 
                v-for="facility in facilityOptions" 
                :key="facility"
                class="facility-item"
                :class="{ active: formData.facilities.includes(facility) }"
                @click="toggleFacility(facility)"
              >
                {{ facility }}
              </div>
            </div>
            
            <div class="form-group">
              <label class="form-label">自定义设施</label>
              <div class="custom-facility-input">
                <input 
                  type="text" 
                  class="form-input" 
                  v-model="formData.customFacility"
                  placeholder="请输入自定义设施"
                />
                <button type="button" class="add-btn" @click="addCustomFacility">添加</button>
              </div>
              
              <div v-if="customFacilities.length > 0" class="custom-facilities-list">
                <div 
                  v-for="(facility, index) in customFacilities" 
                  :key="index"
                  class="custom-facility-item"
                >
                  <span>{{ facility }}</span>
                  <button type="button" class="remove-facility-btn" @click="removeCustomFacility(index)">×</button>
                </div>
              </div>
            </div>
          </div>
          
          <div class="form-section">
            <h3 class="section-title">房屋图片</h3>
            
            <div class="image-upload-area">
              <div class="image-preview-container">
                <div 
                  v-for="(url, index) in imagePreviewUrls" 
                  :key="index"
                  class="image-preview-item"
                >
                  <img :src="url" :alt="`图片 ${index + 1}`" />
                  <button 
                    type="button" 
                    class="remove-image-btn"
                    @click="removeImage(index)"
                  >
                    ×
                  </button>
                </div>
                
                <label v-if="imagePreviewUrls.length < 5" class="image-upload-btn">
                  <input 
                    type="file" 
                    accept="image/*" 
                    multiple 
                    @change="handleImageChange"
                    style="display: none"
                  />
                  <span>+</span>
                </label>
              </div>
              <p class="image-upload-tip">最多上传5张图片，每张不超过5MB</p>
            </div>
          </div>
          
          <div class="form-actions">
            <button type="button" class="cancel-btn" @click="goBack">取消</button>
            <button type="submit" class="submit-btn" :disabled="loading">
              {{ loading ? '提交中...' : '保存修改' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<style scoped>
.edit-house {
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.edit-house-container {
  position: relative;
  min-height: calc(100vh - 80px);
  padding: 60px;
}

.page-background {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: url('data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="rgba(255,255,255,0.1)"/></svg>') repeat;
  opacity: 0.3;
  pointer-events: none;
}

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

@keyframes slideDown {
  from {
    transform: translate(-50%, -20px);
    opacity: 0;
  }
  to {
    transform: translate(-50%, 0);
    opacity: 1;
  }
}

.edit-house-content {
  position: relative;
  max-width: 800px;
  margin: 0 auto;
  background: white;
  border-radius: 16px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.1);
  overflow: hidden;
}

.edit-house-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 30px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.page-title {
  margin: 0;
  font-size: 24px;
  font-weight: 600;
}

.back-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 20px;
  background: rgba(255, 255, 255, 0.2);
  border: none;
  border-radius: 8px;
  color: white;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.back-btn:hover {
  background: rgba(255, 255, 255, 0.3);
}

.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px;
}

.loading-spinner {
  width: 40px;
  height: 40px;
  border: 4px solid #f3f3f3;
  border-top: 4px solid #667eea;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.edit-house-form {
  padding: 30px;
}

.form-section {
  margin-bottom: 30px;
}

.section-title {
  margin: 0 0 20px 0;
  padding-bottom: 10px;
  border-bottom: 2px solid #f0f0f0;
  font-size: 18px;
  font-weight: 600;
  color: #333;
}

.form-group {
  margin-bottom: 20px;
}

.form-label {
  display: block;
  margin-bottom: 8px;
  font-size: 14px;
  font-weight: 500;
  color: #555;
}

.required {
  color: #eb3349;
}

.form-input,
.form-textarea,
.form-select {
  width: 100%;
  padding: 12px 16px;
  border: 2px solid #e0e0e0;
  border-radius: 8px;
  font-size: 14px;
  transition: border-color 0.3s ease;
  box-sizing: border-box;
}

.form-input:focus,
.form-textarea:focus,
.form-select:focus {
  outline: none;
  border-color: #667eea;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
}

.type-selector {
  display: flex;
  gap: 10px;
  align-items: center;
}

.custom-type-input {
  flex: 1;
}

.apply-btn {
  padding: 12px 20px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border: none;
  border-radius: 8px;
  color: white;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.apply-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
}

.room-details {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 15px;
}

.room-item {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.room-item label {
  font-size: 14px;
  color: #666;
}

.custom-room-input {
  display: flex;
  gap: 10px;
  margin-bottom: 10px;
}

.add-btn {
  padding: 12px 20px;
  background: linear-gradient(135deg, #e3f2fd 0%, #bbdefb 100%);
  border: none;
  border-radius: 8px;
  color: #1976d2;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.1s ease;
  white-space: nowrap;
}

.add-btn:hover {
  background: linear-gradient(135deg, #bbdefb 0%, #90caf9 100%);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(25, 118, 210, 0.3);
}

.custom-rooms-list {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 10px;
}

.custom-room-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  background: linear-gradient(135deg, #e8f5e9 0%, #c8e6c9 100%);
  border-radius: 6px;
  font-size: 14px;
  border: 1px solid #a5d6a7;
}

.remove-room-btn {
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #eb3349;
  border: none;
  border-radius: 50%;
  color: white;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.remove-room-btn:hover {
  background: #d32f2f;
}

.facilities-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
  gap: 10px;
  margin-bottom: 20px;
}

.facility-item {
  padding: 12px;
  text-align: center;
  background: #f8f9fa;
  border: 2px solid #e0e0e0;
  border-radius: 8px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.12s ease;
}

.facility-item:hover {
  border-color: #667eea;
}

.facility-item.active {
  background: linear-gradient(135deg, #96c4e0 0%, #199bec 100%);
  border-color: #667eea;
  color: rgb(0, 0, 0);
}

.custom-facility-input {
  display: flex;
  gap: 10px;
  margin-bottom: 10px;
}

.custom-facilities-list {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 10px;
}

.custom-facility-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  background: linear-gradient(135deg, #fff3e0 0%, #ffe0b2 100%);
  border-radius: 6px;
  font-size: 14px;
  border: 1px solid #ffcc80;
}

.remove-facility-btn {
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #eb3349;
  border: none;
  border-radius: 50%;
  color: white;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.remove-facility-btn:hover {
  background: #d32f2f;
}

.image-upload-area {
  margin-top: 10px;
}

.image-preview-container {
  display: flex;
  flex-wrap: wrap;
  gap: 15px;
}

.image-preview-item {
  position: relative;
  width: 120px;
  height: 120px;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.image-preview-item img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.remove-image-btn {
  position: absolute;
  top: 5px;
  right: 5px;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(235, 51, 73, 0.9);
  border: none;
  border-radius: 50%;
  color: white;
  font-size: 16px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.remove-image-btn:hover {
  background: #d32f2f;
  transform: scale(1.1);
}

.image-upload-btn {
  width: 120px;
  height: 120px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f8f9fa;
  border: 2px dashed #d0d0d0;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.image-upload-btn:hover {
  border-color: #667eea;
  background: #f0f0ff;
}

.image-upload-btn span {
  font-size: 32px;
  color: #999;
}

.image-upload-tip {
  margin-top: 10px;
  font-size: 12px;
  color: #999;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 15px;
  padding-top: 20px;
  border-top: 2px solid #f0f0f0;
}

.cancel-btn {
  padding: 12px 30px;
  background: #f8f9fa;
  border: 2px solid #e0e0e0;
  border-radius: 8px;
  font-size: 16px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.cancel-btn:hover {
  background: #e9ecef;
  border-color: #d0d0d0;
}

.submit-btn {
  padding: 12px 30px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border: none;
  border-radius: 8px;
  color: white;
  font-size: 16px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.submit-btn:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
}

.submit-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

@media (max-width: 768px) {
  .edit-house-header {
    flex-direction: column;
    gap: 15px;
    text-align: center;
  }
  
  .form-row {
    grid-template-columns: 1fr;
  }
  
  .room-details {
    grid-template-columns: 1fr;
  }
  
  .type-selector,
  .custom-room-input,
  .custom-facility-input {
    flex-direction: column;
  }
  
  .form-actions {
    flex-direction: column;
  }
  
  .cancel-btn,
  .submit-btn {
    width: 100%;
  }
}
</style>
