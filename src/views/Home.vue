<script setup>
import { onMounted, onUnmounted, ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import Header from '../components/Header.vue'
import Carousel from '../components/Carousel.vue'
import HouseCard from '../components/HouseCard.vue'
import { getRecommendedHouses } from '../api/house_api.js'

const router = useRouter()

// 跳转到创建房屋页面
const goToCreateHouse = () => {
  router.push('/create-house')
}

// 轮播图数据
const carouselData = ref([])

// 生成轮播图数据
const generateCarouselData = (houses) => {
  if (!houses || houses.length === 0) return []
  // 随机选择5个房屋
  const shuffled = [...houses].sort(() => 0.5 - Math.random())
  const selected = shuffled.slice(0, 5)
  return selected.map(house => ({
    id: house.id,
    image: house.images && house.images.length > 0 ? house.images[0] : 'https://tse4-mm.cn.bing.net/th/id/OIP-C.gyE13jFhE-BXTQvfEMCaNAHaHa?w=176&h=180&c=7&r=0&o=7&dpr=1.5&pid=1.7&rm=3',
    title: house.title,
    link: `/house/${house.id}`
  }))
}

// 房源数据
const houseData = ref([])
const loading = ref(true)
const loadingMore = ref(false)
const error = ref(null)
const currentPage = ref(1)
const pageSize = ref(14)
const hasMore = ref(true)

// 从后端获取推荐房源
const fetchRecommendedHouses = async (isLoadMore = false) => {
  try {
    if (isLoadMore) {
      loadingMore.value = true;
      //pageSize.value = 15
    } else {
      loading.value = true
      //pageSize.value = 14
    }
    error.value = null
    const response = await getRecommendedHouses({
      pageNum: currentPage.value,
      pageSize: pageSize.value})
    // 处理后端返回的数据格式
    let houses = []
    if (response && Array.isArray(response)) {
      // 后端返回的是数组
      houses = response
    } else if (response && response.list) {
      // 后端返回的是包含list的对象
      houses = response.list
    }
    // 对获取到的数据进行随机排序
    houses = houses.sort(() => 0.5 - Math.random())
    if (isLoadMore) {
      // 加载更多，拼接数据
      houseData.value = [...houseData.value, ...houses]
    } else {
      // 首次加载，替换数据
      houseData.value = houses
      // 生成轮播图数据
      carouselData.value = generateCarouselData(houseData.value)
    }
    // 检查是否还有更多数据
    hasMore.value = (houses.length === pageSize.value)
    // 增加页码
    if (isLoadMore) {
      currentPage.value++
    }
  } catch (err) {
    error.value = '获取房源失败，请稍后重试'
    console.error('home获取推荐房源失败:', err)
  } finally {
    loading.value = false
    loadingMore.value = false
  }
}

// 加载更多数据
const loadMore = async () => {
  if (loadingMore.value || !hasMore.value) return
  await fetchRecommendedHouses(true)
}

// 滚动监听事件
const handleScroll = () => {
  const scrollTop = document.documentElement.scrollTop || document.body.scrollTop//获取滚动距离
  const scrollHeight = document.documentElement.scrollHeight || document.body.scrollHeight//获取总高度
  console.log(scrollHeight)
  
  const clientHeight = document.documentElement.clientHeight//获取视口高度
  
  // 当滚动到距离底部200px时加载更多
  if (scrollTop + clientHeight >= scrollHeight - 200) {
    loadMore()
  }
}

// 生命周期钩子：组件挂载时获取数据
onMounted(() => {
  fetchRecommendedHouses()
  // 添加滚动监听
  window.addEventListener('scroll', handleScroll)
})

// 生命周期钩子：组件卸载时移除滚动监听
onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll)
})

// 上部右侧4个房源卡片
const topRightHouses = computed(() => houseData.value.slice(0, 4))
// 下部房源卡片列表（从第5个开始，避免重复）
const bottomHouses = computed(() => houseData.value.slice(4))
</script>

<template>
  <div class="home">
    <!-- 固定透明悬浮导航栏 -->
    <Header />
    
    <!-- 广告区域 -->
    <div class="ad-section">
      <div class="ad-content">
        <p>大学生房屋租赁系统 - 为您提供优质房源</p>
      </div>
    </div>
    
    <!-- 主体内容模块 -->
    <div class="main-content">
      <div class="container">
        <!-- 左侧轮播图 -->
        <div class="carousel-section">
          <Carousel :slides="carouselData" :custom-height="true" />
        </div>
        <!-- 右侧房源卡片 -->
        <div class="house-cards-section">
          <div v-if="loading" class="loading-state">
            <p>加载中...</p>
          </div>
          <div v-else-if="error" class="error-state">
            <p>{{ error }}</p>
            <button @click="fetchRecommendedHouses" class="retry-btn">重试</button>
          </div>
          <div v-else class="grid grid-cols-2 gap-16">
            <HouseCard 
              v-for="house in topRightHouses" 
              :key="house.id" 
              :house="house" 
              :small="false" 
              :showFacilities="false"
              class="home-house-card"
            />
            <div v-if="topRightHouses.length === 0" class="empty-state">
              <p>暂无推荐房源</p>
            </div>
          </div>
        </div>
      </div>
    </div>
    
    <!-- 发布房源按钮 -->
    <!-- <div class="create-house-section">
      <button class="create-house-btn" @click="goToCreateHouse">
        <span class="btn-icon">+</span>
        <span class="btn-text">发布房源</span>
      </button>
    </div> -->
    
    <!-- 通栏房源展示区 -->
    <div class="full-width-section">
      <div class="section-inner">
        <h2 class="section-title">热门房源推荐</h2>
        <div class="full-width-house-grid">
          <div v-if="loading" class="loading-state">
            <p>加载中...</p>
          </div>
          <div v-else-if="error" class="error-state">
            <p>{{ error }}</p>
            <button @click="fetchRecommendedHouses" class="retry-btn">重试</button>
          </div>
          <div v-else-if="bottomHouses.length === 0" class="empty-state">
            <p>暂无推荐房源</p>
          </div>
          <template v-else>
            <HouseCard 
              v-for="house in bottomHouses" 
              :key="house.id" 
              :house="house" 
              :small="false" 
            />
          </template>
          <!-- 加载更多状态 -->
          <div v-if="loadingMore" class="loading-more">
            <p>加载中...</p>
          </div>
          <div v-else-if="!hasMore && houseData.length > 0" class="no-more">
            <p>已加载全部房源</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.home {
  background-color: #ffffff;
  min-height: 100vh;
  position: relative;
  margin: 0;
  padding: 0;
}

/* 广告区域 */
.ad-section {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  width: 100%;
  height: 70px; 
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  margin: 0;
  padding: 0;
  position: relative;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  margin-bottom: 5.35px; /* 广告区高度的5%：107px × 0.05 ≈ 5.35px */
}

.ad-section::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  /* 广告区域背景图片 */
  background-image: url('https://picsum.photos/id/1039/1920/1080');
  background-size: cover;
  background-position: center;
  opacity: 0.3;
  z-index: 1;
}

.ad-content {
  font-size: 24px;
  font-weight: 600;
  color: white;
  position: relative;
  z-index: 2;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
}

/* 主体内容模块 */
.main-content {
  margin-bottom: 10px;
}

.container {
  width: 1440px;
  margin: 0 auto;
  display: flex;
  gap: 0;
  align-items: flex-start;
  position: relative;
}

.carousel-section {
  width: 58%;
  display: flex;
}

.house-cards-section {
  width: 42%;
  display: flex;
  padding-left: 16px;
}

.house-cards-section .grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
  width: 100%;
}

/* 首页房源卡片高度调整 */
.home-house-card {
  height: 240px !important; 
  min-height: 240px !important;
}

/* 发布房源按钮区域 */
.create-house-section {
  display: flex;
  justify-content: center;
  padding: 30px 0;
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.05) 0%, rgba(118, 75, 162, 0.05) 100%);
}

.create-house-btn {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px 40px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border: none;
  border-radius: 50px;
  font-size: 18px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 4px 15px rgba(102, 126, 234, 0.3);
}

.create-house-btn:hover {
  transform: translateY(-3px);
  box-shadow: 0 6px 20px rgba(102, 126, 234, 0.4);
}

.btn-icon {
  font-size: 24px;
  font-weight: 300;
}

/* 通栏房源展示区 */
.full-width-section {
  background-color: #fafafa;
  margin-bottom: 60px;
}

.section-inner {
  width: 1440px;
  margin: 0 auto;
  padding: 0 20px;
}

.section-title {
  font-size: 24px;
  font-weight: 600;
  margin-bottom: 20px;
  color: #333;
}

/* 通栏房源网格 */
.full-width-house-grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 16px;
}

/* 加载状态 */
.loading-state {
  grid-column: 1 / -1;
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

/* 错误状态 */
.error-state {
  grid-column: 1 / -1;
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

/* 空状态 */
.empty-state {
  grid-column: 1 / -1;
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

/* 加载更多状态 */
.loading-more {
  grid-column: 1 / -1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 30px 20px;
  text-align: center;
}

.loading-more p {
  margin: 0;
  color: #666;
  font-size: 14px;
}

/* 已加载全部状态 */
.no-more {
  grid-column: 1 / -1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 30px 20px;
  text-align: center;
}

.no-more p {
  margin: 0;
  color: #999;
  font-size: 14px;
}

/* 响应式设计 */
@media (max-width: 1440px) {
  .container,
  .section-inner {
    width: 100%;
    padding: 0 20px;
  }
}
</style>