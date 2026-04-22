<template>
  <div class="complaint-detail-container">
    <h1>投诉处理详情</h1>
    
    <div v-if="loading" class="loading">加载中...</div>
    <div v-else-if="!complaint" class="empty">投诉不存在</div>
    <div v-else class="complaint-detail">
      <!-- 基本信息 -->
      <div class="section">
        <h2>基本信息</h2>
        <div class="info-grid">
          <div class="info-item">
            <label>投诉ID：</label>
            <span>{{ complaint.id }}</span>
          </div>
          <div class="info-item">
            <label>投诉类型：</label>
            <span>{{ complaint.complaint_type }}</span>
          </div>
          <div class="info-item">
            <label>投诉状态：</label>
            <span class="status-tag" :class="getStatusClass(complaint.complaint_status)">{{ complaint.complaint_status }}</span>
          </div>
          <div class="info-item">
            <label>投诉时间：</label>
            <span>{{ formatDate(complaint.create_time) }}</span>
          </div>
        </div>
      </div>

      <!-- 房屋信息 -->
      <div class="section" v-if="complaint.House">
        <h2>房屋信息</h2>
        <div class="house-info">
          <p><strong>房屋ID：</strong>{{ complaint.House.id }}</p>
          <p><strong>房屋标题：</strong>{{ complaint.House.title }}</p>
          <p v-if="complaint.House.address"><strong>房屋地址：</strong>{{ formatAddress(complaint.House.address) }}</p>
          <div class="house-actions">
            <button class="view-house-button" @click="viewHouseDetail">查看房屋详情</button>
          </div>
        </div>
      </div>

      <!-- 投诉人信息 -->
      <div class="section" v-if="complaint.Complainant">
        <h2>投诉人信息</h2>
        <div class="user-info">
          <p><strong>用户ID：</strong>{{ complaint.Complainant.id }}</p>
          <p><strong>用户名：</strong>{{ complaint.Complainant.username }}</p>
          <p v-if="complaint.Complainant.phone"><strong>手机号：</strong>{{ complaint.Complainant.phone }}</p>
        </div>
      </div>

      <!-- 投诉内容 -->
      <div class="section">
        <h2>投诉内容</h2>
        <div class="complaint-content">
          {{ complaint.complaint_content }}
        </div>
      </div>

      <!-- 投诉图片 -->
      <div class="section" v-if="complaint.complaint_images && complaint.complaint_images.length > 0">
        <h2>投诉图片</h2>
        <div class="images-grid">
          <div v-for="(image, index) in complaint.complaint_images" :key="index" class="image-item">
            <img :src="image" :alt="`投诉图片${index + 1}`" @click="previewImage(image)">
          </div>
        </div>
      </div>

      <!-- 处理信息 -->
      <div class="section" v-if="complaint.complaint_status !== '待处理'">
        <h2>处理信息</h2>
        <div class="handle-info">
          <p><strong>处理状态：</strong>{{ complaint.complaint_status }}</p>
          <p v-if="complaint.handle_remark"><strong>处理备注：</strong>{{ complaint.handle_remark }}</p>
          <p v-if="complaint.handle_admin_id"><strong>处理管理员：</strong>{{ complaint.handle_admin_id }}</p>
          <p v-if="complaint.update_time"><strong>处理时间：</strong>{{ formatDate(complaint.update_time) }}</p>
        </div>
      </div>

      <!-- 处理操作 -->
      <div class="section handle-section">
        <h2>处理操作</h2>
        <div class="handle-form">
          <div class="form-group">
            <label for="handle-status">处理状态：</label>
            <select id="handle-status" v-model="handleForm.status">
              <option value="已处理">已处理</option>
              <option value="已驳回">已驳回</option>
            </select>
          </div>
          <div class="form-group">
            <label for="handle-result">处理结果：</label>
            <textarea id="handle-result" v-model="handleForm.handle_result" rows="4" placeholder="请输入处理结果"></textarea>
          </div>
          <div class="form-actions">
            <button class="back-button" @click="goBack">返回列表</button>
            <button class="submit-button" @click="submitHandle" :disabled="submitting">
              {{ submitting ? '提交中...' : '提交处理' }}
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
import { complaintApi } from './API/adminApi.js';

const router = useRouter();
const route = useRoute();
const complaintId = route.params.id;
const complaint = ref(null);
const loading = ref(false);
const submitting = ref(false);
const handleForm = ref({ status: '已处理', handle_result: '' });
const previewImageUrl = ref(null);

// 获取投诉详情
const fetchComplaintDetail = async () => {
  loading.value = true;
  try {
    const response = await complaintApi.getComplaintDetail(complaintId);
    
    // 响应拦截器已经处理了错误，这里直接使用response作为数据
    complaint.value = response;
    console.log('投诉详情:', response);
    
    // 加载处理备注到处理结果框
    if (response.complaint_status) {
      handleForm.value.status = response.complaint_status;
    }
    if (response.handle_remark) {
      handleForm.value.handle_result = response.handle_remark;
    }
  } catch (error) {
    console.error('获取投诉详情失败:', error);
    alert('获取投诉详情失败，请稍后重试');
  } finally {
    loading.value = false;
  }
};

// 提交处理
const submitHandle = async () => {
  submitting.value = true;
  try {
    const response = await complaintApi.handleComplaint(complaintId, {
      status: handleForm.value.status,
      handle_result: handleForm.value.handle_result
    });
    
    if (response.status) {
      alert('处理成功');
      fetchComplaintDetail();
    } else {
      alert(response.msg);
    }
  } catch (error) {
    console.error('处理投诉失败:', error);
    alert('处理投诉失败，请稍后重试');
  } finally {
    submitting.value = false;
  }
};

// 返回列表
const goBack = () => {
  router.push('/admin/complaint-list');
};

// 查看房屋详情
const viewHouseDetail = () => {
  if (complaint.value?.House?.id) {
    router.push({
      path: `/admin/house-detail/${complaint.value.House.id}`,
      query: { complaintId: complaint.value.id }
    });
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
    return `${address.province || ''} ${address.city || ''} ${address.district || ''} ${address.street || ''}`;
  }
  return address;
};

// 获取状态样式类
const getStatusClass = (status) => {
  switch (status) {
    case '待处理': return 'status-pending';
    case '已处理': return 'status-handled';
    case '已驳回': return 'status-rejected';
    default: return '';
  }
};

// 格式化日期
const formatDate = (date) => {
  if (!date) return '';
  return new Date(date).toLocaleString();
};

// 组件挂载时获取投诉详情
onMounted(() => {
  fetchComplaintDetail();
});
</script>

<style scoped>
.complaint-detail-container {
  background: white;
  border-radius: 8px;
  padding: 20px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.complaint-detail-container h1 {
  margin-bottom: 20px;
  color: #333;
}

.loading, .empty {
  text-align: center;
  padding: 40px;
  color: #666;
}

/* 投诉详情 */
.complaint-detail {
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

.status-handled {
  background: #27ae60;
  color: white;
}

.status-rejected {
  background: #e74c3c;
  color: white;
}

/* 房屋信息和用户信息 */
.house-info,
.user-info {
  font-size: 14px;
  color: #333;
  line-height: 1.5;
}

.house-info p,
.user-info p {
  margin: 5px 0;
}

/* 房屋操作按钮 */
.house-actions {
  margin-top: 15px;
  display: flex;
  justify-content: flex-start;
}

.view-house-button {
  padding: 8px 16px;
  background-color: #3498db;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  transition: background-color 0.3s;
}

.view-house-button:hover {
  background-color: #2980b9;
}

/* 投诉内容 */
.complaint-content {
  font-size: 14px;
  color: #333;
  line-height: 1.5;
  white-space: pre-wrap;
}

/* 投诉图片 */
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

/* 处理信息 */
.handle-info {
  font-size: 14px;
  color: #333;
  line-height: 1.5;
}

.handle-info p {
  margin: 5px 0;
}

/* 处理操作 */
.handle-section {
  background: #f9f9f9;
}

.handle-form {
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
  min-height: 100px;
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