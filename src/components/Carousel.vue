<script setup>
import { ref, onMounted, onUnmounted } from 'vue'

const props = defineProps({
  slides: {
    type: Array,
    required: true
  },
  interval: {
    type: Number,
    default: 3000
  },
  customHeight: {
    type: Boolean,
    default: false
  }
})

// 当前轮播图索引
const currentIndex = ref(0)
// 自动轮播定时器
let timer = null

// 切换到指定幻灯片
const goToSlide = (index) => {
  currentIndex.value = index
}

// 切换到下一张幻灯片
const nextSlide = () => {
  currentIndex.value = (currentIndex.value + 1) % props.slides.length
}

// 切换到上一张幻灯片
const prevSlide = () => {
  currentIndex.value = (currentIndex.value - 1 + props.slides.length) % props.slides.length
}

// 开始自动轮播
const startAutoPlay = () => {
  timer = setInterval(() => {
    nextSlide()
  }, props.interval)
}

// 停止自动轮播
const stopAutoPlay = () => {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
}

// 组件挂载时开始自动轮播
onMounted(() => {
  startAutoPlay()
})

// 组件卸载时停止自动轮播
onUnmounted(() => {
  stopAutoPlay()
})
</script>

<template>
  <div class="carousel-container" @mouseenter="stopAutoPlay" @mouseleave="startAutoPlay">
    <!-- 轮播图轨道 -->
    <div class="carousel-track" :style="{ transform: `translateX(${-currentIndex * 100}%)` }">
      <div 
        class="carousel-slide" 
        v-for="(slide, index) in slides" 
        :key="slide.id"
      >
        <a :href="slide.link" class="slide-link">
          <img 
            :src="slide.image" 
            :alt="slide.title" 
            class="slide-image"
            @error="$event.target.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KICA8cmVjdCB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgZmlsbD0iI2ZmZmZmZiIgZmlsbC1vcGFjaXR5PSIwLjEiLz4KICA8Y2lyY2xlIGN4PSI1MCIgY3k9IjUwIiByPSI0MCIgZmlsbD0iIzAwYTlkNiIgZmlsbC1vcGFjaXR5PSIwLjMiLz4KICA8cGF0aCBkPSJNNTAgMzBhMjAgMjAgMCAxIDEgMCA0MCAyMCAyMCAwIDEgMSAwLTQwIi8+Cjwvc3ZnPg==='"
          />
          <div class="slide-overlay">
            <h3 class="slide-title">{{ slide.title }}</h3>
          </div>
        </a>
      </div>
    </div>
    
    <!-- 轮播指示点 -->
    <div class="carousel-indicators">
      <button 
        v-for="(slide, index) in slides" 
        :key="slide.id"
        class="indicator-dot"
        :class="{ active: index === currentIndex }"
        @click="goToSlide(index)"
      ></button>
    </div>
    
    <!-- 左右切换按钮 -->
    <button class="carousel-control prev" @click="prevSlide">
      <span class="control-icon">‹</span>
    </button>
    <button class="carousel-control next" @click="nextSlide">
      <span class="control-icon">›</span>
    </button>
  </div>
</template>

<style scoped>
.carousel-container {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 461px; 
  overflow: hidden;
  border-radius: 12px;
  background-color: #f0f0f0;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.carousel-track {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  display: flex;
  transition: transform 0.5s ease-in-out;
}

.carousel-slide {
  flex: 0 0 100%;
  height: 100%;
}

.slide-link {
  display: block;
  width: 100%;
  height: 100%;
  position: relative;
  text-decoration: none;
  color: inherit;
}

.slide-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.5s ease;
  aspect-ratio: 16 / 9;
}

.carousel-slide:hover .slide-image {
  transform: scale(1.05);
}

.slide-overlay {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  background: linear-gradient(to top, rgba(0, 0, 0, 0.7), transparent);
  padding: 40px 20px 20px;
  color: white;
}

.slide-title {
  font-size: 20px;
  font-weight: 600;
  margin: 0;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
}

/* 轮播指示点 */
.carousel-indicators {
  position: absolute;
  bottom: 15px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  gap: 8px;
  z-index: 10;
}

.indicator-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  border: none;
  background-color: rgba(255, 255, 255, 0.5);
  cursor: pointer;
  transition: all 0.3s ease;
  padding: 0;
}

.indicator-dot:hover {
  background-color: rgba(255, 255, 255, 0.8);
  transform: scale(1.2);
}

.indicator-dot.active {
  background-color: #64b5f6;
  width: 16px;
  border-radius: 4px;
}

/* 左右切换按钮 */
.carousel-control {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  width: 40px;
  height: 60px;
  border: none;
  background-color: rgba(0, 0, 0, 0.3);
  color: white;
  font-size: 24px;
  cursor: pointer;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 10;
}

.carousel-control:hover {
  background-color: rgba(0, 0, 0, 0.5);
}

.carousel-control.prev {
  left: 0;
  border-radius: 0 4px 4px 0;
}

.carousel-control.next {
  right: 0;
  border-radius: 4px 0 0 4px;
}

.control-icon {
  font-size: 32px;
  font-weight: bold;
  line-height: 1;
}
</style>