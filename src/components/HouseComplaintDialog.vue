<template>
  <div class="complaint-dialog-overlay" v-if="visible" @click="handleOverlayClick">
    <div class="complaint-dialog" @click.stop>
      <div class="dialog-header">
        <h3>投诉虚假招租</h3>
        <button class="close-btn" @click="handleClose">×</button>
      </div>
      <div class="dialog-content">
        <form @submit.prevent="handleSubmit">
          <!-- 投诉类型 -->
          <div class="form-item">
            <label class="form-label">投诉类型</label>
            <select v-model="form.complaintType" class="form-select" required>
              <option value="">请选择投诉类型</option>
              <option value="虚假租金">虚假租金</option>
              <option value="虚假图片">虚假图片</option>
              <option value="违法违规">违法违规</option>
              <option value="其他">其他</option>
            </select>
          </div>
          <!-- 投诉内容 -->
          <div class="form-item">
            <label class="form-label">投诉内容</label>
            <textarea 
              v-model="form.complaintContent" 
              class="form-textarea" 
              placeholder="请详细描述虚假招租的具体情况，如房源信息不符、图片造假等"
              rows="4"
              required
            ></textarea>
            <div class="textarea-counter">{{ form.complaintContent.length }}/1000</div>
          </div>
          <!-- 举证图片 -->
          <div class="form-item">
            <label class="form-label">举证图片（最多5张）</label>
            <div class="image-uploader">
              <div class="upload-area" v-if="imageFiles.length < 5">
                <input 
                  type="file" 
                  accept="image/jpeg,image/png,image/webp" 
                  multiple
                  @change="handleImageUpload" 
                  class="file-input"
                />
                <div class="upload-icon">+</div>
                <div class="upload-text">点击上传</div>
              </div>
              <div class="image-preview-list">
                <div 
                  v-for="(url, index) in imagePreviewUrls" 
                  :key="index"
                  class="image-preview-item"
                >
                  <img :src="url" alt="举证图片" class="preview-image" />
                  <button 
                    type="button" 
                    class="remove-image-btn"
                    @click="handleRemoveImage(index)"
                  >×</button>
                </div>
              </div>
            </div>
            <div class="form-hint">仅支持jpg/png/jpeg/webp格式，单张不超过5MB</div>
          </div>
          <!-- 操作按钮 -->
          <div class="dialog-footer">
            <button type="button" class="cancel-btn" @click="handleClose">取消</button>
            <button type="submit" class="submit-btn" :disabled="loading">
              {{ loading ? '提交中...' : '提交' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
  
  <!-- 通知组件 -->
  <div 
    v-if="notification.show" 
    class="notification" 
    :class="notification.type"
  >
    <span>{{ notification.message }}</span>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue';
import complaintApi from '../api/complaintApi';
// 定义属性
const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  },
  houseId: {
    type: String,
    required: true
  }
});
// 定义事件触发函数
const emit = defineEmits(['update:visible', 'submit-success']);

// 表单数据
const form = ref({
  complaintType: '',
  complaintContent: '',
  complaintImages: []
});

// 上传的图片文件
const imageFiles = ref([]);
const imagePreviewUrls = ref([]);

// 加载状态
const loading = ref(false);

// 通知消息
const notification = ref({
  show: false,
  message: '',
  type: 'info'
});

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
};

// 处理关闭弹窗
const handleClose = () => {
  // 重置表单
  form.value = {
    complaintType: '',
    complaintContent: '',
    complaintImages: []
  };
  // 清理图片文件和预览URL
  imageFiles.value.forEach((_, index) => {
    URL.revokeObjectURL(imagePreviewUrls.value[index]);
  });
  imageFiles.value = [];
  imagePreviewUrls.value = [];
  emit('update:visible', false);
};

// 处理点击遮罩层
const handleOverlayClick = () => {
  handleClose();
};

// 处理图片上传
const handleImageUpload = (event) => {
  const files = Array.from(event.target.files);
  if (files.length + imageFiles.value.length > 5) {
    showNotification('最多只能上传5张图片', 'error');
    return;
  }
  
  files.forEach(file => {
    if (file.size > 5 * 1024 * 1024) {
      showNotification('单张图片不能超过5MB', 'error');
      return;
    }
    
    // 验证文件类型
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      showNotification('仅支持jpg/png/jpeg/webp格式', 'error');
      return;
    }
    
    imageFiles.value.push(file);
    const url = URL.createObjectURL(file);
    imagePreviewUrls.value.push(url);
  });
  
  // 重置文件输入，允许用户再次选择相同的文件
  event.target.value = '';
};

// 处理删除图片
const handleRemoveImage = (index) => {
  imageFiles.value.splice(index, 1);
  URL.revokeObjectURL(imagePreviewUrls.value[index]);
  imagePreviewUrls.value.splice(index, 1);
};

// 处理提交投诉
const handleSubmit = async () => {
  // 验证表单
  if (!form.value.complaintType) {
    showNotification('请选择投诉类型', 'error');
    return;
  }
  if (!form.value.complaintContent) {
    showNotification('请输入投诉内容', 'error');
    return;
  }
  if (form.value.complaintContent.length < 10) {
    showNotification('投诉内容长度不能少于10字', 'error');
    return;
  }
  if (form.value.complaintContent.length > 1000) {
    showNotification('投诉内容长度不能超过1000字', 'error');
    return;
  }
  try {
    loading.value = true;
    console.log('提交投诉请求:', props.houseId, form.value);
    // 构建投诉信息
    const info = {
      houseId: String(props.houseId),//字符串避免精度丢失
      complaintType: form.value.complaintType,
      complaintContent: form.value.complaintContent,
    };
    // 上传图片并提交投诉
    const response = await complaintApi.submitComplaintWithImages(imageFiles.value, info);
    console.log('提交投诉响应:', response);
    // 由于响应拦截器已经处理了status检查，这里直接认为请求成功
    showNotification('投诉提交成功，等待管理员处理', 'success');
    emit('submit-success');//触发提交成功事件
    handleClose();
  } catch (error) {
    console.error('提交投诉失败:', error);
    showNotification('提交投诉失败，请稍后重试', 'error');
  } finally {
    loading.value = false;
  }
};
</script>

<style scoped>
.complaint-dialog-overlay {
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

.complaint-dialog {
  background-color: white;
  border-radius: 8px;
  width: 600px;
  max-width: 90%;
  max-height: 90vh;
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

.form-item {
  margin-bottom: 20px;
}

.form-label {
  display: block;
  margin-bottom: 8px;
  font-size: 14px;
  font-weight: 500;
  color: #333;
}

.form-select {
  width: 100%;
  padding: 10px;
  border: 1px solid #d9d9d9;
  border-radius: 4px;
  font-size: 14px;
  transition: all 0.3s;
}

.form-select:hover {
  border-color: #64b5f6;
}

.form-select:focus {
  outline: none;
  border-color: #64b5f6;
  box-shadow: 0 0 0 2px rgba(100, 181, 246, 0.2);
}

.form-textarea {
  width: 100%;
  padding: 10px;
  border: 1px solid #d9d9d9;
  border-radius: 4px;
  font-size: 14px;
  resize: vertical;
  transition: all 0.3s;
}

.form-textarea:hover {
  border-color: #64b5f6;
}

.form-textarea:focus {
  outline: none;
  border-color: #64b5f6;
  box-shadow: 0 0 0 2px rgba(100, 181, 246, 0.2);
}

.textarea-counter {
  text-align: right;
  font-size: 12px;
  color: #999;
  margin-top: 4px;
}

.image-uploader {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.upload-area {
  width: 100px;
  height: 100px;
  border: 1px dashed #d9d9d9;
  border-radius: 4px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.3s;
  position: relative;
}

.upload-area:hover {
  border-color: #64b5f6;
  background-color: rgba(100, 181, 246, 0.05);
}

.file-input {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  cursor: pointer;
}

.upload-icon {
  font-size: 24px;
  color: #999;
  margin-bottom: 8px;
}

.upload-text {
  font-size: 12px;
  color: #999;
}

.image-preview-list {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.image-preview-item {
  position: relative;
  width: 100px;
  height: 100px;
  border-radius: 4px;
  overflow: hidden;
}

.preview-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.remove-image-btn {
  position: absolute;
  top: 4px;
  right: 4px;
  background-color: rgba(0, 0, 0, 0.6);
  color: white;
  border: none;
  border-radius: 50%;
  width: 20px;
  height: 20px;
  font-size: 14px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
}

.form-hint {
  font-size: 12px;
  color: #999;
  margin-top: 4px;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 30px;
  padding-top: 20px;
  border-top: 1px solid #e8e8e8;
}

.cancel-btn {
  padding: 8px 20px;
  border: 1px solid #d9d9d9;
  border-radius: 4px;
  background-color: white;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s;
}

.cancel-btn:hover {
  border-color: #64b5f6;
  color: #64b5f6;
}

.submit-btn {
  padding: 8px 20px;
  border: none;
  border-radius: 4px;
  background-color: #64b5f6;
  color: white;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s;
}

.submit-btn:hover {
  background-color: #42a5f5;
}

.submit-btn:disabled {
  background-color: #ccc;
  cursor: not-allowed;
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

/* 响应式设计 */
@media (max-width: 768px) {
  .complaint-dialog {
    width: 90%;
  }
}
</style>