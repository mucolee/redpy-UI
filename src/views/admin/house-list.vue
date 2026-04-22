<template>
  <div class="house-list-container">
    <h1>房屋审核</h1>
    
    <!-- 筛选和搜索 -->
    <div class="filter-section">
      <div class="filter-item">
        <label for="status">状态筛选：</label>
        <select id="status" v-model="filter.status">
          <option value="">全部</option>
          <option value="已禁用">已禁用</option>
          <option value="已删除">已删除</option>
          <option value="已取消">已取消</option>
          <option value="可用">可用</option>
          <option value="锁定">锁定</option>
          <option value="已下架">已下架</option>
        </select>
      </div>
      
      <!-- 搜索框 -->
      <div class="search-section">
        <input 
          type="text" 
          v-model="searchKeyword" 
          placeholder="搜索房屋（ID、标题、地址、租金等）" 
          class="search-input"
        >
        <button class="search-button" @click="handleSearch">搜索</button>
        <button class="cancel-button" @click="cancelSearch" v-if="isSearching">取消</button>
      </div>
    </div>

    <!-- 房屋列表 -->
    <div class="house-list">
      <div v-if="loading" class="loading">加载中...</div>
      <div v-else-if="houses.length === 0" class="empty">暂无房屋数据</div>
      <div v-else class="table-container">
        <table class="house-table">
          <thead>
            <tr>
              <th class="resizable-header">
                <span>ID</span>
                <div class="resize-handle"></div>
              </th>
              <th class="resizable-header">
                <span>标题</span>
                <div class="resize-handle"></div>
              </th>
              <th class="resizable-header">
                <span>地址</span>
                <div class="resize-handle"></div>
              </th>
              <th class="resizable-header">
                <span>租金</span>
                <div class="resize-handle"></div>
              </th>
              <th class="resizable-header">
                <span>支付周期</span>
                <div class="resize-handle"></div>
              </th>
              <th class="resizable-header">
                <span>状态</span>
                <div class="resize-handle"></div>
              </th>
              <th class="resizable-header">
                <span>创建时间</span>
                <div class="resize-handle"></div>
              </th>
              <th class="resizable-header">
                <span>操作</span>
                <div class="resize-handle"></div>
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="house in houses" :key="house.id">
              <td>{{ house.id }}</td>
              <td>{{ house.title }}</td>
              <td>{{ formatAddress(house.address) }}</td>
              <td>{{ house.rent }}元</td>
              <td>{{ getPaymentCycleText(house.payment_cycle) }}</td>
              <td>
                <span class="status-tag" :class="getStatusClass(house.status)">
                  {{ house.status }}
                </span>
              </td>
              <td>{{ formatDate(house.createdAt) }}</td>
              <td>
                <button class="view-button" @click="viewHouse(house.id)">查看</button>
                <button class="audit-button" @click="auditHouse(house.id)">审核</button>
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
    <div v-else-if="!hasMore && houses.length > 0" class="end-message">
      已加载全部数据
    </div>

    <!-- 审核弹窗 -->
    <div v-if="auditDialogVisible" class="dialog-overlay">
      <div class="dialog">
        <h3>审核房屋</h3>
        <div class="dialog-content">
          <div class="form-group">
          <label for="audit-status">审核状态：</label>
          <select id="audit-status" v-model="auditForm.status">
            <option value="已禁用">已禁用</option>
            <option value="已删除">已删除</option>
            <option value="已取消">已取消</option>
            <option value="可用">可用</option>
            <option value="锁定">锁定</option>
            <option value="已下架">已下架</option>
          </select>
        </div>
          <div class="form-group">
            <label for="audit-remark">审核备注：</label>
            <textarea id="audit-remark" v-model="auditForm.remark" rows="3"></textarea>
          </div>
        </div>
        <div class="dialog-actions">
          <button class="cancel-button" @click="auditDialogVisible = false">取消</button>
          <button class="confirm-button" @click="submitAudit" :disabled="submitting">
            {{ submitting ? '提交中...' : '提交' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, watch, onMounted, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import { houseAuditApi } from './API/adminApi.js';

const router = useRouter();
const houses = ref([]);
const loading = ref(false);
const isLoadingMore = ref(false);
const hasMore = ref(true);
const pageNum = ref(1);
const pageSize = ref(12);
const filter = reactive({ status: '' });
const searchKeyword = ref('');
const isSearching = ref(false);
const auditDialogVisible = ref(false);
const currentHouseId = ref(null);
const submitting = ref(false);
const auditForm = ref({ status: '已审核', remark: '' });

// 获取房屋列表
const fetchHouses = async (isLoadMore = false) => {
  console.log('查询状态:', filter.status);
  if (isLoadMore && !hasMore.value) return;
  console.log(new Date().toLocaleString());
  const currentPage = isLoadMore ? pageNum.value + 1 : 1;
  try {
    if (isLoadMore) {
      isLoadingMore.value = true;
    } else {
      loading.value = true;
      houses.value = [];
      hasMore.value = true;
    }
    // 构建请求参数，当status为空字符串时不包含该参数
    const params = {
      pageNum: currentPage,
      pageSize: pageSize.value
    };
    console.log('查询状态:', filter.status);
    // 只有当status不为空字符串时才添加到参数中
    if (filter.status !== '') {
      params.status = filter.status;
    }
    
    // 搜索模式下添加关键词
    if (isSearching.value && searchKeyword.value) {
      params.keyword = searchKeyword.value;
    }
    
    // 根据是否搜索调用不同的接口
    const data = isSearching.value 
      ? await houseAuditApi.searchHouses(params) 
      : await houseAuditApi.getHouseList(params);
    
    const newHouses = data.list;
    if (isLoadMore) {
      houses.value = [...houses.value, ...newHouses];
      pageNum.value = currentPage;
    } else {
      houses.value = newHouses;
      pageNum.value = 1;
    }
    
    // 检查是否还有更多数据
    hasMore.value = newHouses.length === pageSize.value;
  } catch (error) {
    console.error('获取房屋列表失败:', error);
    alert('获取房屋列表失败，请稍后重试');
  } finally {
    loading.value = false;
    isLoadingMore.value = false;
  }
};

// 加载更多
const loadMore = () => {
  fetchHouses(true);
};

// 查看房屋详情
const viewHouse = (houseId) => {
  router.push(`/admin/house-detail/${houseId}`);
};

// 审核房屋
const auditHouse = async (houseId) => {
  currentHouseId.value = houseId;
  auditForm.value = { status: '可用', remark: '' };
  
  // 获取房屋详情，加载审核备注
  try {
    const response = await houseAuditApi.getHouseDetail(houseId);
    if (response.status) {
      auditForm.value.status = response.status;
    }
    if (response.remark) {
      auditForm.value.remark = response.remark;
    }
  } catch (error) {
    console.error('获取房屋详情失败:', error);
  }
  
  auditDialogVisible.value = true;
};

// 提交审核
const submitAudit = async () => {
  if (!currentHouseId.value) return;
  
  submitting.value = true;
  try {
    await houseAuditApi.auditHouse(currentHouseId.value, {
      status: auditForm.value.status,
      remark: auditForm.value.remark
    });
    
    alert('审核成功');
    auditDialogVisible.value = false;
    fetchHouses();
  } catch (error) {
    console.error('审核失败:', error);
    alert('审核失败，请稍后重试');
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
    fetchHouses();
  }
};

// 取消搜索
const cancelSearch = () => {
  searchKeyword.value = '';
  isSearching.value = false;
  pageNum.value = 1;
  hasMore.value = true;
  fetchHouses();
};

// 格式化地址
const formatAddress = (address) => {
  if (!address) return '';
  if (typeof address === 'object') {
    return `${address.province || ''} ${address.city || ''} ${address.district || ''} ${address.street || ''}`;
  }
  return address;
};

// 获取支付周期文本
const getPaymentCycleText = (cycle) => {
  switch (cycle) {
    case 7: return '周付';
    case 14: return '两周付';
    case 15: return '半月付';
    case 30: return '月付';
    case 90: return '季付';
    case 180: return '半年付';
    case 365: return '年付';
    default: return `${cycle}天`;
  }
};

// 获取状态样式类
const getStatusClass = (status) => {
  switch (status) {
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

// 监听filter.status变化，当状态改变时重新获取房屋列表
watch(() => filter.status, (newStatus, oldStatus) => {
  console.log('状态从', oldStatus, '变为', newStatus);
  // 重置分页和hasMore状态
  pageNum.value = 1;
  hasMore.value = true;
  fetchHouses(false);
});

// 组件挂载时获取房屋列表
onMounted(() => {
  fetchHouses();
  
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
.house-list-container {
  background: white;
  border-radius: 8px;
  padding: 20px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.house-list-container h1 {
  margin-bottom: 20px;
  color: #333;
}

/* 筛选区域 */
.filter-section {
  display: flex;
  align-items: center;
  gap: 20px;
  margin-bottom: 20px;
  flex-wrap: wrap;
  justify-content: center;
}

.filter-item {
  display: flex;
  align-items: center;
  gap: 10px;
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

.filter-item select {
  padding: 8px 12px;
  border: 1px solid #ddd;
  border-radius: 4px;
}
/* 房屋列表 */
.house-list {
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

/* 房屋表格 */
.house-table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
}

.house-table th,
.house-table td {
  padding: 12px;
  text-align: center;
  border: 1px solid #e0e0e0;
  white-space: normal;
  word-wrap: break-word;
  overflow: hidden;
  max-width: 200px;
}

/* 为操作列设置最小宽度 */
.house-table th:last-child,
.house-table td:last-child {
  min-width: 120px;
  max-width: 150px;
}

/* 固定表头 */
.house-table thead {
  position: sticky;
  top: 0;
  z-index: 10;
  background: #e3f2fd;
}

.house-table th {
  background: #e3f2fd;
  font-weight: 500;
  color: #333;
  position: relative;
  cursor: default;
}

.house-table tr:hover {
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
  background: #9b59b6;
  color: white;
}

/* 操作按钮 */
.view-button,
.audit-button {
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

.audit-button {
  background: #f39c12;
  color: white;
}

.audit-button:hover {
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

/* 审核弹窗 */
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
  min-height: 80px;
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