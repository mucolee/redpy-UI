<template>
  <div class="search-page">
    <div class="page-background"></div>
    <Header />
    
    <!-- 搜索结果头部 -->
    <div class="search-header">
      <div class="container">
        <div class="search-actions">
          <div class="search-input-wrapper">
            <input 
              v-model="searchKeyword" 
              type="text" 
              placeholder="输入关键词搜索房屋..."
              @keyup.enter="handleSearch"
            />
            <button @click="handleSearch" class="search-btn">
              <span class="search-icon">🔍</span>
            </button>
          </div>
          <button @click="showPreciseSearch = true" class="precise-search-btn">
            精准搜索
          </button>
        </div>
      </div>
    </div>
    
    <!-- 搜索结果内容 -->
    <div class="search-content">
      <div class="container">
        <!-- 加载状态 -->
        <div v-if="loading" class="loading">
          <span>加载中...</span>
        </div>
        
        <!-- 无结果状态 -->
        <div v-else-if="houses.length === 0" class="no-results">
          <p>没有找到符合条件的房屋</p>
        </div>
        
        <!-- 搜索结果列表 -->
        <div v-else class="house-list">
          <HouseCard 
            v-for="house in houses" 
            :key="house.id" 
            :house="house"
          />
        </div>
        
        <!-- 加载更多状态 -->
        <div v-if="!loading && houses.length > 0" class="load-more">
          <div v-if="loadingMore" class="loading-more">
            <span>加载中...</span>
          </div>
          <div v-else-if="!hasMore" class="no-more">
            <span>没有更多数据了</span>
          </div>
        </div>
      </div>
    </div>
    
    <!-- 精准搜索弹窗 -->
    <div v-if="showPreciseSearch" class="modal-overlay" @click="closePreciseSearch">
      <div class="modal-content" @click.stop>
        <div class="modal-header">
          <h2>精准搜索</h2>
          <button @click="closePreciseSearch" class="close-btn">×</button>
        </div>
        <div class="modal-body">
          <form @submit.prevent="handlePreciseSearch">
            <div class="form-group">
              <label>租金范围</label>
              <div class="range-input">
                <input 
                  v-model="preciseSearchParams.rent_min" 
                  type="number" 
                  placeholder="最小"
                />
                <span class="range-separator">-</span>
                <input 
                  v-model="preciseSearchParams.rent_max" 
                  type="number" 
                  placeholder="最大"
                />
              </div>
            </div>
            <div class="form-group">
              <label>付款周期（天）</label>
              <div class="range-input">
                <input 
                  v-model="preciseSearchParams.payment_cycle_min" 
                  type="number" 
                  placeholder="最小"
                />
                <span class="range-separator">-</span>
                <input 
                  v-model="preciseSearchParams.payment_cycle_max" 
                  type="number" 
                  placeholder="最大"
                />
              </div>
            </div>
            <div class="form-group">
              <label>押金范围</label>
              <div class="range-input">
                <input 
                  v-model="preciseSearchParams.deposit_min" 
                  type="number" 
                  placeholder="最小"
                />
                <span class="range-separator">-</span>
                <input 
                  v-model="preciseSearchParams.deposit_max" 
                  type="number" 
                  placeholder="最大"
                />
              </div>
            </div>
            <div class="form-group">
              <label>房间详情</label>
              <input 
                v-model="preciseSearchParams.room_details" 
                type="text" 
                placeholder="如：2室1厅"
              />
            </div>
            <div class="form-group">
              <label>面积范围（㎡）</label>
              <div class="range-input">
                <input 
                  v-model="preciseSearchParams.area_min" 
                  type="number" 
                  placeholder="最小"
                />
                <span class="range-separator">-</span>
                <input 
                  v-model="preciseSearchParams.area_max" 
                  type="number" 
                  placeholder="最大"
                />
              </div>
            </div>
            <div class="form-group">
              <label>房屋类型</label>
              <input 
                v-model="preciseSearchParams.type" 
                type="text" 
                placeholder="如：公寓、别墅"
              />
            </div>
            <div class="form-group">
              <label>设施</label>
              <input 
                v-model="preciseSearchParams.facilities" 
                type="text" 
                placeholder="如：空调、洗衣机"
              />
            </div>
            <div class="form-actions">
              <button type="button" @click="closePreciseSearch" class="cancel-btn">
                取消
              </button>
              <button type="submit" class="search-btn">
                搜索
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import Header from '../components/Header.vue'
import HouseCard from '../components/HouseCard.vue'
import { searchHouses, preciseSearchHouses, getRecommendedHouses } from '../api/house_api'

const router = useRouter()
const route = useRoute()

// 搜索状态
const searchKeyword = ref('')
const houses = ref([])
const loading = ref(false)
const loadingMore = ref(false)
const currentPage = ref(1)
const pageSize = ref(20)
const total = ref(0)
const showPreciseSearch = ref(false)
const hasMore = ref(true)

// 精准搜索参数
const preciseSearchParams = ref({
  rent_min: '',
  rent_max: '',
  payment_cycle_min: '',
  payment_cycle_max: '',
  deposit_min: '',
  deposit_max: '',
  room_details: '',
  area_min: '',
  area_max: '',
  type: '',
  facilities: ''
})

// 计算总页数
const totalPages = computed(() => {
  return Math.ceil(total.value / pageSize.value)
})

// 处理搜索
const handleSearch = async () => {
  if (!searchKeyword.value.trim()) return
  
  loading.value = true
  currentPage.value = 1
  hasMore.value = true
  
  try {
    const response = await searchHouses(searchKeyword.value, {
      pageNum: currentPage.value,
      pageSize: pageSize.value
    })
    
    if (response && response.list) {
      houses.value = response.list
      total.value = response.total || 0
      // 检查是否还有更多数据
      hasMore.value = houses.value.length < total.value
    }
  } catch (error) {
    console.error('搜索失败:', error)
  } finally {
    loading.value = false
  }
}

// 处理精准搜索
const handlePreciseSearch = async () => {
  loading.value = true
  currentPage.value = 1
  hasMore.value = true
  
  try {
    const response = await preciseSearchHouses(searchKeyword.value, preciseSearchParams.value, {
      pageNum: currentPage.value,
      pageSize: pageSize.value
    })
    
    if (response && response.list) {
      houses.value = response.list
      total.value = response.total || 0
      // 检查是否还有更多数据
      hasMore.value = houses.value.length < total.value
    }
    
    showPreciseSearch.value = false
  } catch (error) {
    console.error('精准搜索失败:', error)
  } finally {
    loading.value = false
  }
}

// 加载更多数据
const loadMore = async () => {
  if (loadingMore.value || !hasMore.value) return
  
  loadingMore.value = true
  currentPage.value++
  
  try {
    const response = await searchHouses(searchKeyword.value, {
      pageNum: currentPage.value,
      pageSize: pageSize.value
    })
    
    if (response && response.list && response.list.length > 0) {
      houses.value = [...houses.value, ...response.list]
      // 检查是否还有更多数据
      hasMore.value = houses.value.length < total.value
    } else {
      hasMore.value = false
    }
  } catch (error) {
    console.error('加载更多失败:', error)
  } finally {
    loadingMore.value = false
  }
}

// 跳转到房屋详情
const goToHouseDetail = (houseId) => {
  router.push(`/house/${houseId}`)
}

// 关闭精准搜索弹窗
const closePreciseSearch = () => {
  showPreciseSearch.value = false
}

// 滚动监听事件
const handleScroll = () => {
  const scrollTop = document.documentElement.scrollTop || document.body.scrollTop
  const scrollHeight = document.documentElement.scrollHeight || document.body.scrollHeight
  const clientHeight = document.documentElement.clientHeight
  
  // 当滚动到距离底部100px时加载更多
  if (scrollTop + clientHeight >= scrollHeight - 100) {
    loadMore()
  }
}

// 监听路由参数变化
watch(() => route.query.keyword, (newKeyword) => {
  if (newKeyword) {
    searchKeyword.value = newKeyword
    handleSearch()
  }
})

// 加载推荐房源数据
const loadRecommendedHouses = async () => {
  loading.value = true
  try {
    const response = await getRecommendedHouses()
    if (response) {
      houses.value = response.sort(() => 0.5 - Math.random())// 对获取到的数据进行随机排序
      total.value = response.length
      hasMore.value = false
    }
  } catch (error) {
    console.error('加载推荐房源失败:', error)
  } finally {
    loading.value = false
  }
}

// 组件挂载时初始化
onMounted(() => {
  // 如果路由中有useRecommended参数，加载推荐房源
  if (route.query.useRecommended === 'true') {
    loadRecommendedHouses()
  } 
  // 如果路由中有搜索参数，自动搜索
  else if (route.query.keyword) {
    searchKeyword.value = route.query.keyword
    handleSearch()
  }
  // 添加滚动监听
  window.addEventListener('scroll', handleScroll)
})

// 组件卸载时移除滚动监听
onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll)
})
</script>

<style scoped>
.search-page {
  position: relative;
  min-height: 100vh;
  padding: 40px 20px;
  padding-top: 100px; /* 为固定的Header留出空间 */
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

.search-header {
  position: relative;
  z-index: 1;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(10px);
  padding: 20px 0;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  border-radius: 12px;
  margin-bottom: 30px;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 20px;
}

.search-header h1 {
  margin-bottom: 20px;
  font-size: 24px;
  color: #333;
  text-align: center;
}

.search-actions {
  display: flex;
  gap: 10px;
  align-items: center;
}

.search-input-wrapper {
  flex: 1;
  position: relative;
}

.search-input-wrapper input {
  width: 100%;
  padding: 12px 50px 12px 15px;
  border: 1px solid #ddd;
  border-radius: 25px;
  font-size: 14px;
  outline: none;
  transition: border-color 0.3s;
  background: rgba(255, 255, 255, 0.8);
}

.search-input-wrapper input:focus {
  border-color: #64b5f6;
  background: white;
}

.search-btn {
  position: absolute;
  right: 5px;
  top: 50%;
  transform: translateY(-50%);
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border: none;
  border-radius: 50%;
  width: 40px;
  height: 40px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s;
  box-shadow: 0 2px 8px rgba(102, 126, 234, 0.3);
}

.search-btn:hover {
  transform: translateY(-50%) scale(1.05);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
}

.precise-search-btn {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border: none;
  padding: 12px 20px;
  border-radius: 25px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s;
  box-shadow: 0 2px 8px rgba(102, 126, 234, 0.3);
}

.precise-search-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
}

.search-content {
  position: relative;
  z-index: 1;
}

.loading {
  text-align: center;
  padding: 40px 0;
  font-size: 16px;
  color: white;
}

.no-results {
  text-align: center;
  padding: 60px 0;
  font-size: 16px;
  color: white;
}

.house-list {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 16px;
  margin-bottom: 30px;
}

/* 加载更多样式 */
.load-more {
  text-align: center;
  padding: 30px 0;
}

.loading-more {
  font-size: 14px;
  color: white;
}

.no-more {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.8);
}

/* 范围输入样式 */
.range-input {
  display: flex;
  align-items: center;
  gap: 10px;
}

.range-input input {
  flex: 1;
}

.range-separator {
  color: #666;
  font-weight: bold;
}

/* 弹窗样式 */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal-content {
  background: white;
  border-radius: 12px;
  width: 90%;
  max-width: 500px;
  max-height: 80vh;
  overflow-y: auto;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
  animation: slideIn 0.3s ease-out;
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

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px;
  border-bottom: 1px solid #eee;
  background-color: #f9f9f9;
}

.modal-header h2 {
  margin: 0;
  font-size: 18px;
  color: #333;
}

.close-btn {
  background: none;
  border: none;
  font-size: 24px;
  cursor: pointer;
  color: #999;
  padding: 0;
  width: 30px;
  height: 30px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  transition: background-color 0.3s;
}

.close-btn:hover {
  background: #f0f0f0;
}

.modal-body {
  padding: 20px;
}

.form-group {
  margin-bottom: 15px;
}

.form-group label {
  display: block;
  margin-bottom: 5px;
  font-size: 14px;
  color: #333;
  font-weight: 500;
}

.form-group input {
  width: 100%;
  padding: 10px;
  border: 1px solid #ddd;
  border-radius: 8px;
  font-size: 14px;
  outline: none;
  transition: all 0.3s;
  background: rgba(255, 255, 255, 0.8);
}

.form-group input:focus {
  border-color: #64b5f6;
  box-shadow: 0 0 0 3px rgba(100, 181, 246, 0.1);
  background: white;
}

.form-actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
  margin-top: 25px;
  padding-top: 20px;
  border-top: 1px solid #eee;
}

.cancel-btn {
  background: #f0f0f0;
  border: 1px solid #ddd;
  padding: 10px 20px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s;
  font-size: 14px;
}

.cancel-btn:hover {
  background: #e0e0e0;
}

.form-actions .search-btn {
  position: static;
  transform: none;
  border-radius: 8px;
  width: auto;
  padding: 10px 20px;
  font-size: 14px;
  box-shadow: 0 2px 8px rgba(102, 126, 234, 0.3);
}

.form-actions .search-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
}

@media (max-width: 1440px) {
  .container {
    width: 100%;
    padding: 0 20px;
  }
  
  .house-list {
    grid-template-columns: repeat(4, 1fr);
  }
}

@media (max-width: 1200px) {
  .house-list {
    grid-template-columns: repeat(3, 1fr);
  }
}

@media (max-width: 768px) {
  .search-page {
    padding-top: 90px;
    padding: 90px 15px 30px;
  }
  
  .search-actions {
    flex-direction: column;
    align-items: stretch;
  }
  
  .house-list {
    grid-template-columns: 1fr;
    gap: 15px;
  }
  
  .load-more {
    padding: 20px 0;
  }
  
  .range-input {
    flex-direction: column;
    align-items: stretch;
  }
  
  .range-input input {
    width: 100%;
  }
  
  .range-separator {
    text-align: center;
    margin: 5px 0;
  }
}

@media (max-width: 480px) {
  .house-list {
    grid-template-columns: 1fr;
  }
}
</style>
