<script setup>
import { useRouter } from 'vue-router'

const router = useRouter()

const props = defineProps({
  house: {
    type: Object,
    required: true
  },
  small: {
    type: Boolean,
    default: false
  },
  showFacilities: {
    type: Boolean,
    default: true
  }
})

// 点击房源卡片事件
const handleClick = () => {
  // 跳转到房源详情页
  router.push(`/house/${props.house.id}`)
}

// 根据支付周期计算价格单位
const getPriceUnit = (paymentCycle) => {
  if (!paymentCycle) return '/月'//如果没有支付周期，默认月付
  console.log(paymentCycle)
  switch (parseInt(paymentCycle)) {
    case 7:
      return '/周'
    case 14:
      return '/两周'
    case 15:
      return '/半月'
    case 30:
      return '/月'
    case 90:
      return '/季'
    case 180:
      return '/半年'
    case 365:
      return '/年'
    default:
      return `/每${paymentCycle}天`
  }
}
</script>

<template>
  <div 
    class="house-card" 
    :class="{ 'small-card': small }"
    @click="handleClick"
  >
    <!-- 房源封面图 -->
    <div class="card-image-container">
      <img 
        :src="house.images && house.images.length > 0 ? house.images[0] : 'https://via.placeholder.com/300x169?text=No+Image'" 
        :alt="house.title" 
        class="card-image"
        @error="$event.target.src = 'https://via.placeholder.com/300x169?text=No+Image'" 
      />
    </div>
    
    <!-- 房源信息 -->
    <div class="card-content">
      <!-- 房源标题 -->
      <h3 class="house-title">{{ house.title }}</h3>
      
      <!-- 房源价格 -->
      <div class="house-price">
        <span class="price-number">¥{{ house.rent }}</span>
        <span class="price-unit">{{ getPriceUnit(house.payment_cycle) }}</span>
      </div>
      
      <!-- 特色标签 -->
      <div v-if="showFacilities" class="house-tags">
        <span 
          v-for="(facility, index) in (house.facilities || [])" 
          :key="index"
          class="tag-item"
        >
          {{ facility }}
        </span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.house-card {
  background-color: white;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  transition: all 0.3s ease;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  width: 100%;
  min-height: 280px;
  height: auto;
}

.house-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
}

/* 小尺寸卡片样式 */
.house-card.small-card {
  font-size: 12px;
  display: flex;
  flex-direction: column;
  height: 245px !important; /* 固定高度，使用!important确保覆盖 */
  min-height: 245px !important;
}

/* 卡片图片容器 */
.card-image-container {
  width: 100%;
  height: 0;
  padding-bottom: 56.25%; /* 16:9 比例 */
  position: relative;
  overflow: hidden;
  border-radius: 12px 12px 0 0;
}

.small-card .card-image-container {
  padding-bottom: 56.25%; /* 保持16:9比例 */
}

.card-image {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.3s ease;
}

.house-card:hover .card-image {
  transform: scale(1.05);
}

/* 卡片内容 */
.card-content {
  padding: 12px;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

/* 小尺寸卡片内容 */
.small-card .card-content {
  padding: 10px;
  gap: 6px;
  flex: 1;
}

/* 房源标题 */
.house-title {
  font-size: 14px;
  font-weight: 500;
  color: #333;
  line-height: 1.4;
  margin: 0;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

/* 小尺寸卡片标题 */
.small-card .house-title {
  font-size: 12px;
  -webkit-line-clamp: 2;
  line-height: 1.3;
}

/* 房源价格 */
.house-price {
  display: flex;
  align-items: baseline;
  gap: 4px;
}

.price-number {
  font-size: 16px;
  font-weight: 600;
  color: #ff6b6b;
}

.price-unit {
  background-color: #e0f2ff;
  color: #058dbe;
  padding: 2px 8px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 400;
  /* font-size: 12px;
  color: #999;
  background-color: #e0f2ff;
  color: #0088b8; */
}

/* 小尺寸卡片价格 */
.small-card .price-number {
  font-size: 14px;
}

.small-card .price-unit {
  font-size: 11px;
}

/* 特色标签 */
.house-tags {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  margin-top: auto;
  max-height: 52px; /* 限制最大高度，约2行 */
  overflow: hidden;
}

.tag-item {
  background-color: #e0f2ff;
  color: #058dbe;
  padding: 2px 8px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 400;
}

/* 小尺寸卡片标签 */
.small-card .tag-item {
  font-size: 11px;
  padding: 2px 7px;
  white-space: nowrap;
}
</style>