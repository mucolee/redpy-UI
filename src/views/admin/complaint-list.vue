<template>
  <div class="complaint-list-container">
    <h1>投诉处理</h1>
    
    <!-- 筛选和搜索 -->
    <div class="filter-section">
      <div class="filter-item">
        <label for="status">状态筛选：</label>
        <select id="status" v-model="filter.status" @change="fetchComplaints">
          <option value="">全部</option>
          <option value="待处理">待处理</option>
          <option value="已处理">已处理</option>
          <option value="已驳回">已驳回</option>
        </select>
      </div>
      
      <!-- 搜索框 -->
      <div class="search-section">
        <input 
          type="text" 
          v-model="searchKeyword" 
          placeholder="搜索投诉（ID、房屋、投诉人、内容等）" 
          class="search-input"
        >
        <button class="search-button" @click="handleSearch">搜索</button>
        <button class="cancel-button" @click="cancelSearch" v-if="isSearching">取消</button>
      </div>
      
      <button class="refresh-button" @click="fetchComplaints">刷新</button>
    </div>

    <!-- 投诉列表 -->
    <div class="complaint-list">
      <div v-if="loading" class="loading">加载中...</div>
      <div v-else-if="complaints.length === 0" class="empty">暂无投诉数据</div>
      <div v-else class="table-container">
        <table class="complaint-table">
          <thead>
            <tr>
              <th class="resizable-header">
                <span>ID</span>
                <div class="resize-handle"></div>
              </th>
              <th class="resizable-header">
                <span>房屋</span>
                <div class="resize-handle"></div>
              </th>
              <th class="resizable-header">
                <span>投诉人</span>
                <div class="resize-handle"></div>
              </th>
              <th class="resizable-header">
                <span>投诉类型</span>
                <div class="resize-handle"></div>
              </th>
              <th class="resizable-header">
                <span>投诉状态</span>
                <div class="resize-handle"></div>
              </th>
              <th class="resizable-header">
                <span>投诉时间</span>
                <div class="resize-handle"></div>
              </th>
              <th class="resizable-header">
                <span>操作</span>
                <div class="resize-handle"></div>
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="complaint in complaints" :key="complaint.id">
              <td>{{ complaint.id }}</td>
              <td>{{ complaint.House?.title || '未知房屋' }}</td>
              <td>{{ complaint.Complainant?.username || '未知用户' }}</td>
              <td>{{ complaint.complaint_type }}</td>
              <td>
                <span class="status-tag" :class="getStatusClass(complaint.complaint_status)">
                  {{ complaint.complaint_status }}
                </span>
              </td>
              <td>{{ formatDate(complaint.create_time) }}</td>
              <td>
                <button class="view-button" @click="viewComplaint(complaint.id)">查看</button>
                <button class="handle-button" @click="handleComplaint(complaint.id)">
                  {{ complaint.complaint_status === '待处理' ? '处理' : '重新处理' }}
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 加载更多 -->
    <div v-if="hasMore && !loading" class="load-more">
      <button @click="loadMore" :disabled="isLoadingMore">
        {{ isLoadingMore ? '加载中...' : '加载更多' }}
      </button>
    </div>
    <div v-else-if="!hasMore && complaints.length > 0" class="end-message">
      已加载全部数据
    </div>

    <!-- 处理弹窗 -->
    <div v-if="handleDialogVisible" class="dialog-overlay">
      <div class="dialog">
        <h3>处理投诉</h3>
        <div class="dialog-content">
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
        </div>
        <div class="dialog-actions">
          <button class="cancel-button" @click="handleDialogVisible = false">取消</button>
          <button class="confirm-button" @click="submitHandle" :disabled="submitting">
            {{ submitting ? '提交中...' : '提交' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import { complaintApi } from './API/adminApi.js';

const router = useRouter();
const complaints = ref([]);
const loading = ref(false);
const isLoadingMore = ref(false);
const hasMore = ref(true);
const pageNum = ref(1);
const pageSize = ref(20);
const filter = ref({ status: '' });
const searchKeyword = ref('');
const isSearching = ref(false);
const handleDialogVisible = ref(false);
const currentComplaintId = ref(null);
const submitting = ref(false);
const handleForm = ref({ status: '已处理', handle_result: '' });

// 获取投诉列表
const fetchComplaints = async (isLoadMore = false) => {
  if (isLoadMore && !hasMore.value) return;
  
  const currentPage = isLoadMore ? pageNum.value + 1 : 1;
  
  try {
    if (isLoadMore) {
      isLoadingMore.value = true;
    } else {
      loading.value = true;
      complaints.value = [];
      hasMore.value = true;
    }
    
    // 构建请求参数，当status为空字符串时不包含该参数
    const params = {
      pageNum: currentPage,
      pageSize: pageSize.value
    };
    
    // 只有当status不为空字符串时才添加到参数中
    if (filter.value.status !== '') {
      params.status = filter.value.status;
    }
    
    // 搜索模式下添加关键词
    if (isSearching.value && searchKeyword.value) {
      params.keyword = searchKeyword.value;
    }
    
    // 根据是否搜索调用不同的接口
    const response = isSearching.value 
      ? await complaintApi.searchComplaints(params) 
      : await complaintApi.getComplaintList(params);
    
    // 响应拦截器已经处理了错误，这里直接使用response作为数据
    const newComplaints = response.list;
    if (isLoadMore) {
      complaints.value = [...complaints.value, ...newComplaints];
      pageNum.value = currentPage;
    } else {
      complaints.value = newComplaints;
      pageNum.value = 1;
    }
    
    // 检查是否还有更多数据
    hasMore.value = newComplaints.length === pageSize.value;
  } catch (error) {
    console.error('获取投诉列表失败:', error);
    alert('获取投诉列表失败，请稍后重试');
  } finally {
    loading.value = false;
    isLoadingMore.value = false;
  }
};

// 加载更多
const loadMore = () => {
  fetchComplaints(true);
};

// 查看投诉详情
const viewComplaint = (complaintId) => {
  router.push(`/admin/complaint-detail/${complaintId}`);
};

// 处理投诉
const handleComplaint = async (complaintId) => {
  currentComplaintId.value = complaintId;
  handleForm.value = { status: '已处理', handle_result: '' };
  
  // 获取投诉详情，加载处理备注
  try {
    const response = await complaintApi.getComplaintDetail(complaintId);
    if (response.complaint_status) {
      handleForm.value.status = response.complaint_status;
    }
    if (response.handle_remark) {
      handleForm.value.handle_result = response.handle_remark;
    }
  } catch (error) {
    console.error('获取投诉详情失败:', error);
  }
  
  handleDialogVisible.value = true;
};

// 提交处理
const submitHandle = async () => {
  if (!currentComplaintId.value) return;
  
  submitting.value = true;
  try {
    const response = await complaintApi.handleComplaint(currentComplaintId.value, {
      status: handleForm.value.status,
      handle_result: handleForm.value.handle_result
    });
    
    if (response.status) {
      alert('处理成功');
      handleDialogVisible.value = false;
      fetchComplaints();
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

// 处理搜索
const handleSearch = () => {
  if (searchKeyword.value.trim()) {
    isSearching.value = true;
    pageNum.value = 1;
    hasMore.value = true;
    fetchComplaints();
  }
};

// 取消搜索
const cancelSearch = () => {
  searchKeyword.value = '';
  isSearching.value = false;
  pageNum.value = 1;
  hasMore.value = true;
  fetchComplaints();
};

// 格式化日期获取状态样式类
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

// 表格列宽调整功能
let resizeState = {
  isResizing: false,
  currentHeader: null,
  startX: 0,
  startWidth: 0
};

// 处理鼠标按下事件
const handleMouseDown = (e, header) => {
  e.preventDefault();
  resizeState.isResizing = true;
  resizeState.currentHeader = header;
  resizeState.startX = e.clientX;
  resizeState.startWidth = header.offsetWidth;
  
  // 添加鼠标移动和释放事件监听器
  document.addEventListener('mousemove', handleMouseMove);
  document.addEventListener('mouseup', handleMouseUp);
  
  // 添加激活状态
  header.querySelector('.resize-handle').classList.add('active');
};

// 处理鼠标移动事件
const handleMouseMove = (e) => {
  if (!resizeState.isResizing) return;
  
  const width = resizeState.startWidth + (e.clientX - resizeState.startX);
  if (width > 50) { // 最小宽度限制
    resizeState.currentHeader.style.width = `${width}px`;
    resizeState.currentHeader.style.minWidth = `${width}px`;
  }
};

// 处理鼠标释放事件
const handleMouseUp = () => {
  if (resizeState.isResizing) {
    // 移除事件监听器
    document.removeEventListener('mousemove', handleMouseMove);
    document.removeEventListener('mouseup', handleMouseUp);
    
    // 移除激活状态
    if (resizeState.currentHeader) {
      resizeState.currentHeader.querySelector('.resize-handle').classList.remove('active');
    }
    
    // 重置状态
    resizeState = {
      isResizing: false,
      currentHeader: null,
      startX: 0,
      startWidth: 0
    };
  }
};

// 组件挂载时获取投诉列表
onMounted(() => {
  fetchComplaints();
  
  // 添加列宽调整事件监听器
  setTimeout(() => {
    const resizeHandles = document.querySelectorAll('.resize-handle');
    resizeHandles.forEach(handle => {
      handle.addEventListener('mousedown', (e) => {
        const header = handle.closest('.resizable-header');
        handleMouseDown(e, header);
      });
    });
  }, 100);
});

// 组件卸载时清理事件监听器
onUnmounted(() => {
  document.removeEventListener('mousemove', handleMouseMove);
  document.removeEventListener('mouseup', handleMouseUp);
});
</script>

<style scoped>
.complaint-list-container {
  background: white;
  border-radius: 8px;
  padding: 20px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.complaint-list-container h1 {
  margin-bottom: 20px;
  color: #333;
}

/* 筛选区域 */
.filter-section {
  display: flex;
  align-items: center;
  margin-bottom: 20px;
  gap: 20px;
  flex-wrap: wrap;
  justify-content: center;
}

.filter-item {
  display: flex;
  align-items: center;
  gap: 10px;
}

.filter-item select {
  padding: 8px 12px;
  border: 1px solid #ddd;
  border-radius: 4px;
}

.search-section {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-left: auto;
}

.search-input {
  padding: 8px 12px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 14px;
  width: 300px;
}

.search-button {
  padding: 8px 16px;
  background-color: #4CAF50;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
}

.search-button:hover {
  background-color: #45a049;
}

.cancel-button {
  padding: 8px 16px;
  background-color: #f44336;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
}

.cancel-button:hover {
  background-color: #da190b;
}

.refresh-button {
  padding: 8px 16px;
  background: #3498db;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  transition: background 0.3s;
}

.refresh-button:hover {
  background: #2980b9;
}

/* 投诉列表 */
.complaint-list {
  margin-bottom: 20px;
}

.loading, .empty {
  text-align: center;
  padding: 40px;
  color: #666;
}

/* 表格容器 */
.table-container {
  overflow-x: auto;
  border: 1px solid #e0e0e0;
  border-radius: 4px;
}

/* 投诉表格 */
.complaint-table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
}

.complaint-table th,
.complaint-table td {
  padding: 12px;
  text-align: center;
  border: 1px solid #e0e0e0;
  white-space: normal;
  word-wrap: break-word;
  overflow: hidden;
  max-width: 200px;
}

/* 为操作列设置最小宽度 */
.complaint-table th:last-child,
.complaint-table td:last-child {
  min-width: 120px;
  max-width: 150px;
}

/* 固定表头 */
.complaint-table thead {
  position: sticky;
  top: 0;
  z-index: 10;
  background: #e3f2fd;
}

.complaint-table th {
  background: #e3f2fd;
  font-weight: 500;
  color: #333;
  position: relative;
  cursor: default;
}

.complaint-table tr:hover {
  background: #f9f9f9;
}

/* 可拖动列 */
.resizable-header {
  position: relative;
  user-select: none;
}

.resize-handle {
  position: absolute;
  top: 0;
  right: 0;
  width: 5px;
  height: 100%;
  cursor: col-resize;
  background: transparent;
  z-index: 20;
}

.resize-handle:hover {
  background: #3498db;
}

.resize-handle.active {
  background: #3498db;
}

/* 状态标签 */
.status-tag {
  padding: 4px 8px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 500;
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

/* 操作按钮 */
.view-button,
.handle-button {
  padding: 6px 12px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
  margin-right: 8px;
  transition: background 0.3s;
}

.view-button {
  background: #3498db;
  color: white;
}

.view-button:hover {
  background: #2980b9;
}

.handle-button {
  background: #f39c12;
  color: white;
}

.handle-button:hover {
  background: #e67e22;
}

/* 加载更多 */
.load-more,
.end-message {
  text-align: center;
  padding: 20px;
}

.load-more button {
  padding: 8px 16px;
  background: #3498db;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  transition: background 0.3s;
}

.load-more button:hover {
  background: #2980b9;
}

.load-more button:disabled {
  background: #ccc;
  cursor: not-allowed;
}

.end-message {
  color: #666;
  font-size: 14px;
}

/* 处理弹窗 */
.dialog-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}

.dialog {
  background: white;
  border-radius: 8px;
  padding: 20px;
  width: 500px;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
}

.dialog h3 {
  margin-top: 0;
  margin-bottom: 20px;
  color: #333;
}

.dialog-content {
  margin-bottom: 20px;
}

.form-group {
  margin-bottom: 15px;
}

.form-group label {
  display: block;
  margin-bottom: 8px;
  font-weight: 500;
  color: #555;
}

.form-group select,
.form-group textarea {
  width: 100%;
  padding: 8px 12px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 14px;
}

.form-group textarea {
  resize: vertical;
  min-height: 100px;
}

.dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

.cancel-button,
.confirm-button {
  padding: 8px 16px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  transition: background 0.3s;
}

.cancel-button {
  background: #95a5a6;
  color: white;
}

.cancel-button:hover {
  background: #7f8c8d;
}

.confirm-button {
  background: #3498db;
  color: white;
}

.confirm-button:hover {
  background: #2980b9;
}

.confirm-button:disabled {
  background: #ccc;
  cursor: not-allowed;
}
</style>