<template>
  <div class="my-complaints">
    <!-- 固定透明悬浮导航栏 -->
    <Header />
    
    <div class="complaints-container">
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
      
      <!-- 投诉列表卡片 -->
      <div class="complaints-card">
        <div class="complaints-header">
          <h1>我的投诉</h1>
        </div>
        
        <!-- 筛选和搜索 -->
        <div class="complaints-filter">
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
        <div class="complaints-content">
          <div v-if="loading" class="loading-state">
            <p>加载中...</p>
          </div>
          <div v-else-if="error" class="error-state">
            <p>{{ error }}</p>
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
                  <h3 class="house-title">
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
                <div class="complaint-content">
                  {{ complaint.complaint_content.length > 20 ? complaint.complaint_content.substring(0, 20) + '...' : complaint.complaint_content }}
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
        <div v-if="!loading && !error && complaints.length > 0" class="pagination">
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
    
    <!-- 投诉详情弹窗 -->
    <HouseComplaintDetailDialog 
      v-model:visible="detailDialogVisible"
      :complaintId="selectedComplaintId"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import Header from '../components/Header.vue';
import HouseComplaintDetailDialog from '../components/HouseComplaintDetailDialog.vue';
import complaintApi from '../api/complaintApi';

const router = useRouter();

// 通知消息
const notification = ref({
  show: false,
  message: '',
  type: 'info' // success, error, info
});

// 显示通知
const showNotification = (message, type = 'info') => {
  notification.value = {
    show: true,
    message,
    type
  };
  // 3秒后自动关闭
  setTimeout(() => {
    notification.value.show = false;
  }, 3000);
};

// 投诉列表数据
const complaints = ref([]);
const loading = ref(false);
const error = ref(null);

// 分页参数
const pageNum = ref(1);
const pageSize = ref(10);
const total = ref(0);

// 筛选参数
const filter = ref({
  status: ''
});

// 计算总页数
const totalPages = computed(() => {
  return Math.ceil(total.value / pageSize.value);
});

// 详情弹窗
const detailDialogVisible = ref(false);
const selectedComplaintId = ref(null);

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

// 获取投诉列表
const fetchComplaints = async () => {
  try {
    loading.value = true;
    error.value = null;
    const response = await complaintApi.getMyComplaints({
      pageNum: pageNum.value,
      pageSize: pageSize.value,
      status: filter.value.status
    });
    console.log('获取投诉列表响应:', response);
    // 由于响应拦截器已经处理了status检查，这里直接使用response
    complaints.value = response.list;
    total.value = response.total;
  } catch (err) {
    console.error('获取投诉列表失败:', err);
    error.value = '获取投诉列表失败，请稍后重试';
    showNotification('获取投诉列表失败', 'error');
  } finally {
    loading.value = false;
  }
};

// 处理筛选条件变化
const handleFilterChange = () => {
  pageNum.value = 1;
  fetchComplaints();
};

// 处理分页变化
const handlePageChange = (newPage) => {
  if (newPage >= 1 && newPage <= totalPages.value) {
    pageNum.value = newPage;
    fetchComplaints();
  }
};

// 处理查看详情
const handleViewDetail = (complaint) => {
  selectedComplaintId.value = String(complaint.id);
  detailDialogVisible.value = true;
};

// 组件挂载时获取数据
onMounted(() => {
  fetchComplaints();
});
</script>

<style scoped>
.my-complaints {
  position: relative;
  min-height: 100vh;
  padding-top: 80px; /* 为固定头部留出空间 */
  padding-bottom: 40px;
  padding-left: 20px;
  padding-right: 20px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex;
  align-items: flex-start;
  justify-content: center;
}

.complaints-container {
  position: relative;
  width: 100%;
  max-width: 1000px;
  z-index: 1;
  margin-top: 20px;
}

.page-background {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(255, 255, 255, 0.05);
  backdrop-filter: blur(10px);
  border-radius: 16px;
  z-index: 0;
}

.complaints-card {
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(10px);
  border-radius: 16px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
  overflow: hidden;
  animation: slideIn 0.5s ease-out;
}

.complaints-header {
  padding: 24px 30px;
  border-bottom: 1px solid #e0e0e0;
  background: rgba(255, 255, 255, 0.8);
  backdrop-filter: blur(10px);
}

.complaints-header h1 {
  margin: 0;
  font-size: 24px;
  font-weight: 600;
  color: #333;
}

.complaints-filter {
  padding: 20px 30px;
  border-bottom: 1px solid #e0e0e0;
  background-color: #f9f9f9;
}

.filter-section {
  display: flex;
  align-items: center;
  gap: 10px;
}

.filter-label {
  font-size: 14px;
  font-weight: 500;
  color: #333;
}

.filter-select {
  padding: 6px 12px;
  border: 1px solid #d9d9d9;
  border-radius: 4px;
  font-size: 14px;
  transition: all 0.3s;
}

.filter-select:hover {
  border-color: #64b5f6;
}

.filter-select:focus {
  outline: none;
  border-color: #64b5f6;
  box-shadow: 0 0 0 2px rgba(100, 181, 246, 0.2);
}

.complaints-content {
  padding: 30px;
  min-height: 400px;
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

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  background-color: #f8f9fa;
  border-radius: 8px;
  text-align: center;
}

.empty-state p {
  margin: 0;
  color: #666;
  font-size: 16px;
}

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

.house-title {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #333;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 600px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.removed-tag {
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 500;
  background-color: rgba(220, 53, 69, 0.1);
  color: #dc3545;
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

.complaint-content {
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

.pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 20px;
  padding: 20px 30px;
  border-top: 1px solid #e0e0e0;
  background-color: #f9f9f9;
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

/* 通知组件样式 */
.notification {
  position: fixed;
  top: 100px;
  right: 30px;
  padding: 16px 24px;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  z-index: 1000;
  animation: slideInRight 0.3s ease-out, fadeOut 0.3s ease-in 2.7s;
  opacity: 0;
  animation-fill-mode: forwards;
}

.notification.success {
  background-color: #52c41a;
  color: white;
}

.notification.error {
  background-color: #ff4757;
  color: white;
}

.notification.info {
  background-color: #1890ff;
  color: white;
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

@keyframes slideInRight {
  from {
    transform: translateX(100%);
    opacity: 0;
  }
  to {
    transform: translateX(0);
    opacity: 1;
  }
}

@keyframes fadeOut {
  from {
    opacity: 1;
  }
  to {
    opacity: 0;
  }
}

/* 响应式设计 */
@media (max-width: 768px) {
  .my-complaints {
    padding-left: 10px;
    padding-right: 10px;
  }
  
  .complaints-container {
    max-width: 100%;
  }
  
  .complaints-header {
    padding: 20px 20px;
  }
  
  .complaints-filter {
    padding: 15px 20px;
  }
  
  .complaints-content {
    padding: 20px;
  }
  
  .complaint-item {
    flex-direction: column;
    gap: 12px;
  }
  
  .complaint-actions {
    margin-left: 0;
    justify-content: flex-end;
  }
  
  .pagination {
    padding: 15px 20px;
  }
  
  .notification {
    top: 90px;
    right: 20px;
    left: 20px;
    width: auto;
  }
}
</style>