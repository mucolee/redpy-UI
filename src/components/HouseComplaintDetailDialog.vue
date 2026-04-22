<template>
  <div class="complaint-detail-dialog-overlay" v-if="visible" @click="handleOverlayClick">
    <div class="complaint-detail-dialog" @click.stop>
      <div class="dialog-header">
        <h3>投诉详情</h3>
        <button class="close-btn" @click="handleClose">×</button>
      </div>
      <div class="dialog-content">
        <div v-if="loading" class="loading-state">
          <p>加载中...</p>
        </div>
        <div v-else-if="error" class="error-state">
          <p>{{ error }}</p>
          <button @click="fetchComplaintDetail" class="retry-btn">重试</button>
        </div>
        <div v-else-if="complaint" class="complaint-detail">
          <!-- 基础信息 -->
          <div class="detail-section">
            <h4 class="section-title">基础信息</h4>
            <div class="info-item">
              <label class="info-label">房屋名称：</label>
              <span class="info-value">
                {{ complaint.House ? complaint.House.title : '房屋已下架' }}
                <span v-if="!complaint.House" class="removed-tag">已下架</span>
              </span>
            </div>
            <div class="info-item">
              <label class="info-label">投诉类型：</label>
              <span class="info-value">{{ getComplaintTypeText(complaint.complaint_type) }}</span>
            </div>
            <div class="info-item">
              <label class="info-label">投诉时间：</label>
              <span class="info-value">{{ formatTime(complaint.create_time) }}</span>
            </div>
            <div class="info-item">
              <label class="info-label">投诉状态：</label>
              <span class="info-value status-badge" :class="getStatusClass(complaint.complaint_status)">
                {{ complaint.complaint_status }}
              </span>
            </div>
          </div>

          <!-- 投诉内容 -->
          <div class="detail-section">
            <h4 class="section-title">投诉内容</h4>
            <div class="complaint-content">
              {{ complaint.complaint_content }}
            </div>
          </div>

          <!-- 举证图片 -->
          <div class="detail-section" v-if="complaint.complaint_images && complaint.complaint_images.length > 0">
            <h4 class="section-title">举证图片</h4>
            <div class="image-gallery">
              <div 
                v-for="(image, index) in complaint.complaint_images" 
                :key="index"
                class="image-item"
                @click="handleImagePreview(image)"
              >
                <img :src="image" alt="举证图片" class="gallery-image" />
              </div>
            </div>
          </div>

          <!-- 处理信息 -->
          <div class="detail-section" v-if="complaint.complaint_status !== '待处理'">
            <h4 class="section-title">处理信息</h4>
            <div class="info-item">
              <label class="info-label">处理状态：</label>
              <span class="info-value status-badge" :class="getStatusClass(complaint.complaint_status)">
                {{ complaint.complaint_status }}
              </span>
            </div>
            <div class="info-item" v-if="complaint.handle_remark">
              <label class="info-label">处理备注：</label>
              <span class="info-value">{{ complaint.handle_remark }}</span>
            </div>
            <div class="info-item" v-if="complaint.update_time">
              <label class="info-label">处理时间：</label>
              <span class="info-value">{{ formatTime(complaint.update_time) }}</span>
            </div>
          </div>
        </div>
      </div>
      <div class="dialog-footer">
        <button class="close-btn" @click="handleClose">关闭</button>
      </div>
    </div>
  </div>
  
  <!-- 图片预览弹窗 -->
  <div class="image-preview-overlay" v-if="imagePreviewVisible" @click="handleImagePreviewClose">
    <div class="image-preview-content" @click.stop>
      <button class="preview-close-btn" @click="handleImagePreviewClose">×</button>
      
      <!-- 左右切换按钮 -->
      <button class="preview-nav-btn preview-nav-btn-left" @click="handlePrevImage" title="上一张">
        <span>&lt;</span>
      </button>
      <button class="preview-nav-btn preview-nav-btn-right" @click="handleNextImage" title="下一张">
        <span>&gt;</span>
      </button>
      
      <!-- 图片显示区域 -->
      <div class="preview-image-container">
        <img 
          :src="previewImage" 
          alt="预览图片" 
          class="preview-image" 
          :style="{ transform: `scale(${scale})` }"
        />
      </div>
      
      <!-- 图片信息 -->
      <div class="preview-info">
        <span>{{ previewImageIndex + 1 }} / {{ complaint?.complaint_images?.length || 0 }}</span>
      </div>
      
      <!-- 缩放控制按钮 -->
      <div class="preview-zoom-controls">
        <button class="zoom-btn" @click="handleZoomOut" title="缩小">
          <span>−</span>
        </button>
        <button class="zoom-btn" @click="handleResetZoom" title="重置">
          <span>1:1</span>
        </button>
        <button class="zoom-btn" @click="handleZoomIn" title="放大">
          <span>+</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted } from 'vue';
import complaintApi from '../api/complaintApi';

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  },
  complaintId: {
    type: [String, Number, null],
    default: null
  }
});

const emit = defineEmits(['update:visible']);

// 投诉详情数据
const complaint = ref(null);
const loading = ref(false);
const error = ref(null);

// 图片预览
const imagePreviewVisible = ref(false);
const previewImage = ref('');
const previewImageIndex = ref(0);
const scale = ref(1);

// 监听投诉ID变化，重新获取详情
watch(() => props.complaintId, (newId) => {
  if (newId && props.visible) {
    fetchComplaintDetail();
  }
});

// 监听弹窗显示状态，获取详情
watch(() => props.visible, (newVisible) => {
  if (newVisible && props.complaintId) {
    fetchComplaintDetail();
  }
});

// 格式化时间
const formatTime = (timeString) => {
  if (!timeString) return '';
  const date = new Date(timeString);
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
};

// 获取投诉类型文本
const getComplaintTypeText = (type) => {
  const typeMap = {
    'FALSE_RENT': '虚假招租',
    'IMAGE_FAKE': '图片造假',
    'INFO_MISMATCH': '信息不符',
    'OTHER': '其他'
  };
  return typeMap[type] || type;
};

// 获取状态样式类
const getStatusClass = (status) => {
  const statusMap = {
    '待处理': 'status-pending',
    '已处理': 'status-processed',
    '已驳回': 'status-rejected'
  };
  return statusMap[status] || '';
};

// 获取投诉详情
const fetchComplaintDetail = async () => {
  if (!props.complaintId) return;
  
  try {
    loading.value = true;
    error.value = null;
    const response = await complaintApi.getComplaintDetail(props.complaintId);
    // 由于响应拦截器已经处理了status检查，这里直接使用response
    complaint.value = response;
  } catch (err) {
    console.error('获取投诉详情失败:', err);
    error.value = '获取投诉详情失败，请稍后重试';
  } finally {
    loading.value = false;
  }
};

// 处理关闭弹窗
const handleClose = () => {
  emit('update:visible', false);
  // 重置数据
  complaint.value = null;
  error.value = null;
};

// 处理点击遮罩层
const handleOverlayClick = () => {
  handleClose();
};

// 处理图片预览
const handleImagePreview = (image) => {
  previewImage.value = image;
  // 记录当前图片索引
  if (complaint.value && complaint.value.complaint_images) {
    previewImageIndex.value = complaint.value.complaint_images.indexOf(image);
  }
  scale.value = 1; // 重置缩放比例
  imagePreviewVisible.value = true;
};

// 处理关闭图片预览
const handleImagePreviewClose = () => {
  imagePreviewVisible.value = false;
  previewImage.value = '';
  scale.value = 1; // 重置缩放比例
};

// 切换到上一张图片
const handlePrevImage = () => {
  if (complaint.value && complaint.value.complaint_images) {
    previewImageIndex.value = (previewImageIndex.value - 1 + complaint.value.complaint_images.length) % complaint.value.complaint_images.length;
    previewImage.value = complaint.value.complaint_images[previewImageIndex.value];
    scale.value = 1; // 重置缩放比例
  }
};

// 切换到下一张图片
const handleNextImage = () => {
  if (complaint.value && complaint.value.complaint_images) {
    previewImageIndex.value = (previewImageIndex.value + 1) % complaint.value.complaint_images.length;
    previewImage.value = complaint.value.complaint_images[previewImageIndex.value];
    scale.value = 1; // 重置缩放比例
  }
};

// 放大图片
const handleZoomIn = () => {
  if (scale.value < 3) { // 限制最大放大倍数
    scale.value += 0.2;
  }
};

// 缩小图片
const handleZoomOut = () => {
  if (scale.value > 0.5) { // 限制最小缩小倍数
    scale.value -= 0.2;
  }
};

// 重置图片大小
const handleResetZoom = () => {
  scale.value = 1;
};

// 组件挂载时获取数据
onMounted(() => {
  if (props.visible && props.complaintId) {
    fetchComplaintDetail();
  }
});
</script>

<style scoped>
.complaint-detail-dialog-overlay {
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
}

.complaint-detail-dialog {
  background-color: white;
  border-radius: 8px;
  width: 700px;
  max-width: 90%;
  max-height: 80vh;
  overflow-y: auto;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.dialog-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px;
  border-bottom: 1px solid #e8e8e8;
}

.dialog-header h3 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  color: #333;
}

.close-btn {
  background: none;
  border: none;
  font-size: 24px;
  cursor: pointer;
  color: #999;
  padding: 0;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.close-btn:hover {
  color: #333;
}

.dialog-content {
  padding: 20px;
}

.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  background-color: #f8f9fa;
  border-radius: 8px;
  text-align: center;
}

.loading-state p {
  margin: 0;
  color: #666;
  font-size: 16px;
}

.error-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  background-color: #f8f9fa;
  border-radius: 8px;
  text-align: center;
  gap: 16px;
}

.error-state p {
  margin: 0;
  color: #dc3545;
  font-size: 16px;
}

.retry-btn {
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

.complaint-detail {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.detail-section {
  padding: 16px;
  background-color: #f9f9f9;
  border-radius: 8px;
}

.section-title {
  margin: 0 0 12px 0;
  font-size: 16px;
  font-weight: 600;
  color: #333;
  border-bottom: 1px solid #e0e0e0;
  padding-bottom: 8px;
}

.info-item {
  display: flex;
  margin-bottom: 8px;
  align-items: flex-start;
}

.info-label {
  width: 100px;
  font-size: 14px;
  font-weight: 500;
  color: #666;
  flex-shrink: 0;
}

.info-value {
  flex: 1;
  font-size: 14px;
  color: #333;
  line-height: 1.4;
}

.status-badge {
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

.removed-tag {
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 500;
  background-color: rgba(220, 53, 69, 0.1);
  color: #dc3545;
  margin-left: 8px;
}

.complaint-content {
  font-size: 14px;
  color: #333;
  line-height: 1.5;
  white-space: pre-wrap;
}

.image-gallery {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 8px;
}

.image-item {
  width: 100px;
  height: 100px;
  border-radius: 4px;
  overflow: hidden;
  cursor: pointer;
  transition: all 0.3s;
}

.image-item:hover {
  transform: scale(1.05);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
}

.gallery-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  padding: 20px;
  border-top: 1px solid #e8e8e8;
  background-color: #f9f9f9;
}

.dialog-footer .close-btn {
  padding: 8px 20px;
  border: 1px solid #d9d9d9;
  border-radius: 4px;
  background-color: white;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s;
  width: auto;
  height: auto;
  color: #333;
}

.dialog-footer .close-btn:hover {
  border-color: #64b5f6;
  color: #64b5f6;
}

/* 图片预览样式 */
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
}

.image-preview-content {
  position: relative;
  max-width: 90%;
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.preview-close-btn {
  position: absolute;
  top: -40px;
  right: 0;
  background: none;
  border: none;
  font-size: 32px;
  cursor: pointer;
  color: white;
  padding: 0;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 10;
}

/* 左右导航按钮 */
.preview-nav-btn {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  background: rgba(0, 0, 0, 0.5);
  border: none;
  border-radius: 50%;
  width: 48px;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: white;
  font-size: 24px;
  z-index: 5;
  transition: all 0.3s;
}

.preview-nav-btn:hover {
  background: rgba(0, 0, 0, 0.8);
}

.preview-nav-btn-left {
  left: -60px;
}

.preview-nav-btn-right {
  right: -60px;
}

/* 图片显示容器 */
.preview-image-container {
  position: relative;
  max-width: 100%;
  max-height: 80vh;
  overflow: auto;
  display: flex;
  align-items: center;
  justify-content: center;
}

.preview-image {
  max-width: 100%;
  max-height: 80vh;
  object-fit: contain;
  border-radius: 4px;
  transition: transform 0.3s ease;
}

/* 图片信息 */
.preview-info {
  position: absolute;
  bottom: -30px;
  left: 50%;
  transform: translateX(-50%);
  color: white;
  font-size: 14px;
  background: rgba(0, 0, 0, 0.6);
  padding: 4px 12px;
  border-radius: 12px;
}

/* 缩放控制按钮 */
.preview-zoom-controls {
  position: absolute;
  bottom: -60px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  gap: 8px;
  background: rgba(0, 0, 0, 0.6);
  padding: 6px;
  border-radius: 20px;
}

.zoom-btn {
  background: rgba(255, 255, 255, 0.2);
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: 4px;
  color: white;
  font-size: 14px;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.3s;
}

.zoom-btn:hover {
  background: rgba(255, 255, 255, 0.3);
  border-color: rgba(255, 255, 255, 0.5);
}

/* 响应式设计 */
@media (max-width: 768px) {
  .preview-nav-btn-left {
    left: 10px;
  }
  
  .preview-nav-btn-right {
    right: 10px;
  }
  
  .preview-info {
    bottom: 10px;
    left: 10px;
    transform: none;
  }
  
  .preview-zoom-controls {
    bottom: 10px;
    right: 10px;
    left: auto;
    transform: none;
  }
}

/* 响应式设计 */
@media (max-width: 768px) {
  .complaint-detail-dialog {
    width: 90%;
    max-height: 90vh;
  }
  
  .dialog-header,
  .dialog-content,
  .dialog-footer {
    padding: 16px;
  }
  
  .info-item {
    flex-direction: column;
    gap: 4px;
  }
  
  .info-label {
    width: 100%;
  }
}
</style>