<template>
  <div class="house-detail-container">
    <h1>房屋审核详情</h1>
    <div v-if="loading" class="loading">加载中...</div>
    <div v-else-if="!house" class="empty">房屋不存在</div>
    <div v-else class="house-detail">
      <!-- 基本信息 -->
      <div class="section">
        <h2>基本信息</h2>
        <div class="info-grid">
          <div class="info-item">
            <label>房屋ID：</label>
            <span>{{ house.id }}</span>
          </div>
          <div class="info-item">
            <label>标题：</label>
            <span>{{ house.title }}</span>
          </div>
          <div class="info-item">
            <label>状态：</label>
            <span class="status-tag" :class="getStatusClass(house.status)">{{ house.status }}</span>
          </div>
          <div class="info-item">
            <label>是否可用：</label>
            <span>{{ house.is_available ? '是' : '否' }}</span>
          </div>
          <div class="info-item">
            <label>房东ID：</label>
            <span>{{ house.landlord_id }}</span>
          </div>
          <div class="info-item">
            <label>创建时间：</label>
            <span>{{ formatDate(house.createdAt) }}</span>
          </div>
          <div class="info-item">
            <label>更新时间：</label>
            <span>{{ formatDate(house.updatedAt) }}</span>
          </div>
          <div class="info-item" v-if="house.deletedAt">
            <label>删除时间：</label>
            <span>{{ formatDate(house.deletedAt) }}</span>
          </div>
        </div>
      </div>

      <!-- 房屋描述 -->
      <div class="section" v-if="house.description">
        <h2>房屋描述</h2>
        <div class="description">
          {{ house.description }}
        </div>
      </div>

      <!-- 地址信息 -->
      <div class="section">
        <h2>地址信息</h2>
        <div class="address-info">
          <p>{{ formatAddress(house.address) }}</p>
          <div v-if="house.location" class="location-info">
            <p>经度：{{ house.location.longitude }}</p>
            <p>纬度：{{ house.location.latitude }}</p>
            <p>定位来源：{{ house.location.source }}</p>
          </div>
        </div>
      </div>

      <!-- 价格信息 -->
      <div class="section">
        <h2>价格信息</h2>
        <div class="info-grid">
          <div class="info-item">
            <label>租金：</label>
            <span>{{ house.rent }}元/{{ getPaymentCycleText(house.payment_cycle) }}</span>
          </div>
          <div class="info-item">
            <label>押金：</label>
            <span>{{ house.deposit }}元</span>
          </div>
        </div>
      </div>

      <!-- 房屋详情 -->
      <div class="section">
        <h2>房屋详情</h2>
        <div class="info-grid">
          <div class="info-item">
            <label>面积：</label>
            <span>{{ house.area }}平方米</span>
          </div>
          <div class="info-item">
            <label>类型：</label>
            <span>{{ house.type }}</span>
          </div>
          <div class="info-item">
            <label>房间详情：</label>
            <span>{{ formatRoomDetails(house.room_details) }}</span>
          </div>
        </div>
      </div>

      <!-- 房屋设施 -->
      <div class="section" v-if="house.facilities && house.facilities.length > 0">
        <h2>房屋设施</h2>
        <div class="facilities-list">
          <span v-for="(facility, index) in house.facilities" :key="index" class="facility-tag">
            {{ facility }}
          </span>
        </div>
      </div>

      <!-- 房屋图片 -->
      <div class="section" v-if="house.images && house.images.length > 0">
        <h2>房屋图片</h2>
        <div class="images-grid">
          <div v-for="(image, index) in house.images" :key="index" class="image-item">
            <img :src="image" :alt="`房屋图片${index + 1}`" @click="previewImage(image)">
          </div>
        </div>
      </div>

      <!-- 审核操作 -->
      <div class="section audit-section">
        <h2>审核操作</h2>
        <div class="audit-form">
          <div class="form-group">
            <label for="audit-status">审核状态：</label>
            <select id="audit-status" v-model="auditForm.status">
              <option value="已禁用">已禁用</option>
              <option value="已删除">已删除</option>
              <option value="已取消">已取消</option>
              <option value="可用">可用</option>
              <option value="锁定">锁定</option>
            </select>
          </div>
          <div class="form-group">
            <label for="audit-remark">审核备注：</label>
            <textarea id="audit-remark" v-model="auditForm.remark" rows="3" placeholder="请输入审核备注"></textarea>
          </div>
          <div class="form-actions">
            <button v-if="fromComplaint" class="back-button" @click="goBackToComplaint">返回投诉详情</button>
            <button class="back-button" @click="goBack">返回列表</button>
            <button class="submit-button" @click="submitAudit" :disabled="submitting">
              {{ submitting ? '提交中...' : '提交审核' }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 图片预览弹窗 -->
    <div v-if="previewImageUrl" class="image-preview-overlay" @click="previewImageUrl = null">
      <div class="image-preview" @click.stop>
        <img :src="previewImageUrl" :alt="'预览图片'">
        <button class="close-button" @click="previewImageUrl = null">×</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { houseAuditApi } from './API/adminApi.js';

const router = useRouter();
const route = useRoute();
const houseId = route.params.id;
const fromComplaint = ref(!!route.query.complaintId);
const complaintId = ref(route.query.complaintId);
const house = ref(null);
const loading = ref(false);
const submitting = ref(false);
const auditForm = ref({ status: '可用', remark: '' });
const previewImageUrl = ref(null);

// 获取房屋详情
const fetchHouseDetail = async () => {
  loading.value = true;
  try {
    const response = await houseAuditApi.getHouseDetail(houseId);
    
    // 响应拦截器已经处理了错误，这里直接使用response作为数据
    house.value = response;
    
    // 加载审核备注到审核备注框
    if (response.status) {
      auditForm.value.status = response.status;
    }
    if (response.remark) {
      auditForm.value.remark = response.remark;
    }
  } catch (error) {
    console.error('获取房屋详情失败:', error);
    alert('获取房屋详情失败，请稍后重试');
  } finally {
    loading.value = false;
  }
};

// 提交审核
const submitAudit = async () => {
  submitting.value = true;
  try {
    const response = await houseAuditApi.auditHouse(houseId, {
      status: auditForm.value.status,
      remark: auditForm.value.remark
    });
    
    if (response.status) {
      alert('审核成功');
      goBack();
    } else {
      alert(response.msg);
    }
  } catch (error) {
    console.error('审核失败:', error);
    alert('审核失败，请稍后重试');
  } finally {
    submitting.value = false;
  }
};

// 返回列表
const goBack = () => {
  router.push('/admin/house-list');
};

// 返回投诉详情
const goBackToComplaint = () => {
  if (complaintId.value) {
    router.push(`/admin/complaint-detail/${complaintId.value}`);
  } else {
    goBack();
  }
};

// 预览图片
const previewImage = (imageUrl) => {
  previewImageUrl.value = imageUrl;
};

// 格式化地址
const formatAddress = (address) => {
  if (!address) return '';
  if (typeof address === 'object') {
    return `${address.province || ''} ${address.city || ''} ${address.district || ''} ${address.street || ''} ${address.other || ''}`;
  }
  return address;
};

// 获取支付周期文本
const getPaymentCycleText = (cycle) => {
  switch (cycle) {
    case 7: return '周';
    case 14: return '两周';
    case 15: return '半月';
    case 30: return '月';
    case 90: return '季';
    case 180: return '半年';
    case 365: return '年';
    default: return `${cycle}天`;
  }
};

// 格式化房间详情
const formatRoomDetails = (roomDetails) => {
  if (!roomDetails) return '';
  if (typeof roomDetails === 'object') {
    return `卧室: ${roomDetails.bedrooms || 0}, 客厅: ${roomDetails.livingRooms || 0}, 浴室: ${roomDetails.bathrooms || 0}`;
  }
  return roomDetails;
};

// 获取状态样式类
const getStatusClass = (status) => {
  switch (status) {
    case '待审核': return 'status-pending';
    case '已审核': return 'status-approved';
    case '已禁用': return 'status-disabled';
    case '已删除': return 'status-deleted';
    case '已取消': return 'status-canceled';
    case '可用': return 'status-available';
    case '锁定': return 'status-locked';
    case '已下架': return 'status-offline';
    default: return '';
  }
};

// 格式化日期
const formatDate = (date) => {
  if (!date) return '';
  return new Date(date).toLocaleString();
};

// 组件挂载时获取房屋详情
onMounted(() => {
  fetchHouseDetail();
});
</script>

<style scoped>
.house-detail-container {
  background: white;
  border-radius: 8px;
  padding: 20px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.page-header h1 {
  margin: 0;
  color: #333;
}

.back-button {
  padding: 8px 16px;
  background-color: #3498db;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  transition: background-color 0.3s;
}

.back-button:hover {
  background-color: #2980b9;
}

.loading, .empty {
  text-align: center;
  padding: 40px;
  color: #666;
}

/* 房屋详情 */
.house-detail {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.section {
  border: 1px solid #eee;
  border-radius: 8px;
  padding: 20px;
}

.section h2 {
  margin-top: 0;
  margin-bottom: 15px;
  color: #333;
  font-size: 16px;
  font-weight: 500;
}

/* 信息网格 */
.info-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 15px;
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.info-item label {
  font-size: 14px;
  color: #666;
  font-weight: 500;
}

.info-item span {
  font-size: 14px;
  color: #333;
}

/* 状态标签 */
.status-tag {
  padding: 4px 8px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 500;
  display: inline-block;
}

.status-pending {
  background: #f39c12;
  color: white;
}

.status-approved {
  background: #27ae60;
  color: white;
}

.status-disabled {
  background: #e74c3c;
  color: white;
}

.status-offline {
  background: #95a5a6;
  color: white;
}

.status-deleted {
  background: #e74c3c;
  color: white;
}

.status-canceled {
  background: #f39c12;
  color: white;
}

.status-available {
  background: #27ae60;
  color: white;
}

.status-locked {
  background: #3498db;
  color: white;
}

/* 地址信息 */
.address-info {
  font-size: 14px;
  color: #333;
  line-height: 1.5;
}

/* 房屋描述 */
.description {
  font-size: 14px;
  color: #333;
  line-height: 1.5;
  white-space: pre-wrap;
  word-break: break-word;
}

.location-info {
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid #eee;
  font-size: 13px;
  color: #666;
}

/* 房屋设施 */
.facilities-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.facility-tag {
  padding: 4px 8px;
  background: #f5f7fa;
  border: 1px solid #e1e4e8;
  border-radius: 4px;
  font-size: 12px;
  color: #555;
}

/* 房屋图片 */
.images-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 10px;
}

.image-item {
  position: relative;
  cursor: pointer;
}

.image-item img {
  width: 100%;
  height: 120px;
  object-fit: cover;
  border-radius: 4px;
  transition: transform 0.3s;
}

.image-item img:hover {
  transform: scale(1.05);
}

/* 审核操作 */
.audit-section {
  background: #f9f9f9;
}

.audit-form {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.form-group label {
  font-size: 14px;
  color: #666;
  font-weight: 500;
}

.form-group select,
.form-group textarea {
  padding: 8px 12px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 14px;
}

.form-group textarea {
  resize: vertical;
  min-height: 80px;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 10px;
}

.back-button,
.submit-button {
  padding: 8px 16px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  transition: background 0.3s;
}

.back-button {
  background: #95a5a6;
  color: white;
}

.back-button:hover {
  background: #7f8c8d;
}

.submit-button {
  background: #3498db;
  color: white;
}

.submit-button:hover {
  background: #2980b9;
}

.submit-button:disabled {
  background: #ccc;
  cursor: not-allowed;
}

/* 图片预览 */
.image-preview-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.8);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 2000;
}

.image-preview {
  position: relative;
  max-width: 80%;
  max-height: 80%;
}

.image-preview img {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
  border-radius: 4px;
}

.close-button {
  position: absolute;
  top: -30px;
  right: -30px;
  background: white;
  border: none;
  border-radius: 50%;
  width: 30px;
  height: 30px;
  font-size: 20px;
  cursor: pointer;
  display: flex;
  justify-content: center;
  align-items: center;
}
</style>