<template>
  <div class="dashboard-container">
    <h1>平台数据表</h1>
    
    <!-- 统计概览 -->
    <div class="stats-overview">
      <div class="stat-card">
        <div class="stat-icon">🏠</div>
        <div class="stat-content">
          <div class="stat-number">{{ dashboardData.summary?.totalHouses || 0 }}</div>
          <div class="stat-label">房屋总数</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon">⚠️</div>
        <div class="stat-content">
          <div class="stat-number">{{ dashboardData.summary?.totalComplaints || 0 }}</div>
          <div class="stat-label">投诉总数</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon">👥</div>
        <div class="stat-content">
          <div class="stat-number">{{ dashboardData.summary?.totalUsers || 0 }}</div>
          <div class="stat-label">用户总数</div>
        </div>
      </div>
    </div>

    <!-- 图表区域 -->
    <div class="charts-section">
      <!-- 房屋状态分布 -->
      <div class="chart-card">
        <h3>房屋状态分布</h3>
        <div ref="houseStatusChart" class="chart"></div>
      </div>
      
      <!-- 投诉状态分布 -->
      <div class="chart-card">
        <h3>投诉状态分布</h3>
        <div ref="complaintStatusChart" class="chart"></div>
      </div>
      
      <!-- 房屋创建趋势 -->
      <div class="chart-card full-width">
        <h3>最近7天房屋创建趋势</h3>
        <div ref="houseTrendChart" class="chart"></div>
      </div>
      
      <!-- 投诉处理趋势 -->
      <div class="chart-card full-width">
        <h3>最近7天投诉处理趋势</h3>
        <div ref="complaintTrendChart" class="chart"></div>
      </div>
    </div>

    <!-- 自动刷新控制 -->
    <div class="refresh-control">
      <label>
        <input type="checkbox" v-model="autoRefresh"> 自动刷新数据
      </label>
      <span class="refresh-time">上次刷新: {{ lastRefreshTime }}</span>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch } from 'vue';
import * as echarts from 'echarts';
import { dashboardApi } from './API/adminApi.js';

const dashboardData = ref({});
const loading = ref(false);
const autoRefresh = ref(true);
const lastRefreshTime = ref('');
const refreshInterval = ref(null);

// 图表引用
const houseStatusChart = ref(null);
const complaintStatusChart = ref(null);
const houseTrendChart = ref(null);
const complaintTrendChart = ref(null);

// 图表实例
let houseStatusChartInstance = null;
let complaintStatusChartInstance = null;
let houseTrendChartInstance = null;
let complaintTrendChartInstance = null;

// 获取dashboard数据
const fetchDashboardData = async () => {
  loading.value = true;
  try {
    const response = await dashboardApi.getDashboardData();
    
    // 响应拦截器已经处理了错误，这里直接使用response作为数据
    dashboardData.value = response;
    updateCharts();
    lastRefreshTime.value = new Date().toLocaleString();
  } catch (error) {
    console.error('获取dashboard数据失败:', error);
  } finally {
    loading.value = false;
  }
};

// 更新图表
const updateCharts = () => {
  if (dashboardData.value.houseStats) {
    updateHouseStatusChart();
    updateHouseTrendChart();
  }
  if (dashboardData.value.complaintStats) {
    updateComplaintStatusChart();
    updateComplaintTrendChart();
  }
};

// 更新房屋状态分布图表
const updateHouseStatusChart = () => {
  if (!houseStatusChart.value) return;
  
  if (!houseStatusChartInstance) {
    houseStatusChartInstance = echarts.init(houseStatusChart.value);
  }
  
  const statusStats = dashboardData.value.houseStats.statusStats || [];
  const data = statusStats.map(item => ({
    name: item.status,
    value: item.count
  }));
  
  const option = {
    tooltip: {
      trigger: 'item',
      formatter: '{a} <br/>{b}: {c} ({d}%)'
    },
    legend: {
      orient: 'vertical',
      left: 'left',
      data: statusStats.map(item => item.status)
    },
    series: [
      {
        name: '房屋状态',
        type: 'pie',
        radius: '50%',
        data: data,
        emphasis: {
          itemStyle: {
            shadowBlur: 10,
            shadowOffsetX: 0,
            shadowColor: 'rgba(0, 0, 0, 0.5)'
          }
        }
      }
    ]
  };
  
  houseStatusChartInstance.setOption(option);
};

// 更新投诉状态分布图表
const updateComplaintStatusChart = () => {
  if (!complaintStatusChart.value) return;
  
  if (!complaintStatusChartInstance) {
    complaintStatusChartInstance = echarts.init(complaintStatusChart.value);
  }
  
  const statusStats = dashboardData.value.complaintStats.statusStats || [];
  const data = statusStats.map(item => ({
    name: item.complaint_status,
    value: item.count
  }));
  
  const option = {
    tooltip: {
      trigger: 'item',
      formatter: '{a} <br/>{b}: {c} ({d}%)'
    },
    legend: {
      orient: 'vertical',
      left: 'left',
      data: statusStats.map(item => item.complaint_status)
    },
    series: [
      {
        name: '投诉状态',
        type: 'pie',
        radius: '50%',
        data: data,
        emphasis: {
          itemStyle: {
            shadowBlur: 10,
            shadowOffsetX: 0,
            shadowColor: 'rgba(0, 0, 0, 0.5)'
          }
        }
      }
    ]
  };
  
  complaintStatusChartInstance.setOption(option);
};

// 更新房屋创建趋势图表
const updateHouseTrendChart = () => {
  if (!houseTrendChart.value) return;
  
  if (!houseTrendChartInstance) {
    houseTrendChartInstance = echarts.init(houseTrendChart.value);
  }
  
  const trendStats = dashboardData.value.houseStats.trendStats || [];
  const dates = trendStats.map(item => item.date);
  const counts = trendStats.map(item => item.count);
  
  const option = {
    tooltip: {
      trigger: 'axis'
    },
    xAxis: {
      type: 'category',
      data: dates
    },
    yAxis: {
      type: 'value'
    },
    series: [
      {
        data: counts,
        type: 'line',
        smooth: true,
        areaStyle: {}
      }
    ]
  };
  
  houseTrendChartInstance.setOption(option);
};

// 更新投诉处理趋势图表
const updateComplaintTrendChart = () => {
  if (!complaintTrendChart.value) return;
  
  if (!complaintTrendChartInstance) {
    complaintTrendChartInstance = echarts.init(complaintTrendChart.value);
  }
  
  const trendStats = dashboardData.value.complaintStats.trendStats || [];
  const dates = trendStats.map(item => item.date);
  const counts = trendStats.map(item => item.count);
  
  const option = {
    tooltip: {
      trigger: 'axis'
    },
    xAxis: {
      type: 'category',
      data: dates
    },
    yAxis: {
      type: 'value'
    },
    series: [
      {
        data: counts,
        type: 'line',
        smooth: true,
        areaStyle: {}
      }
    ]
  };
  
  complaintTrendChartInstance.setOption(option);
};

// 监听自动刷新设置
watch(autoRefresh, (newValue) => {
  if (newValue) {
    startAutoRefresh();
  } else {
    stopAutoRefresh();
  }
});

// 开始自动刷新
const startAutoRefresh = () => {
  if (refreshInterval.value) {
    clearInterval(refreshInterval.value);
  }
  // 每30秒刷新一次
  refreshInterval.value = setInterval(fetchDashboardData, 30000);
};
// 停止自动刷新
const stopAutoRefresh = () => {
  if (refreshInterval.value) {
    clearInterval(refreshInterval.value);
    refreshInterval.value = null;
  }
};

// 响应式调整图表大小
const handleResize = () => {
  if (houseStatusChartInstance) houseStatusChartInstance.resize();
  if (complaintStatusChartInstance) complaintStatusChartInstance.resize();
  if (houseTrendChartInstance) houseTrendChartInstance.resize();
  if (complaintTrendChartInstance) complaintTrendChartInstance.resize();
};

// 组件挂载
onMounted(() => {
  fetchDashboardData();
  if (autoRefresh.value) {
    startAutoRefresh();
  }
  window.addEventListener('resize', handleResize);
});

// 组件卸载
onUnmounted(() => {
  stopAutoRefresh();
  window.removeEventListener('resize', handleResize);
  // 销毁图表实例
  if (houseStatusChartInstance) houseStatusChartInstance.dispose();
  if (complaintStatusChartInstance) complaintStatusChartInstance.dispose();
  if (houseTrendChartInstance) houseTrendChartInstance.dispose();
  if (complaintTrendChartInstance) complaintTrendChartInstance.dispose();
});
</script>

<style scoped>
.dashboard-container {
  background: white;
  border-radius: 8px;
  padding: 20px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.dashboard-container h1 {
  margin-bottom: 20px;
  color: #333;
}

/* 统计概览 */
.stats-overview {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 20px;
  margin-bottom: 30px;
}

.stat-card {
  background: #f5f7fa;
  border-radius: 8px;
  padding: 20px;
  display: flex;
  align-items: center;
  gap: 15px;
  transition: transform 0.3s;
}

.stat-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
}

.stat-icon {
  font-size: 32px;
}

.stat-content {
  flex: 1;
}

.stat-number {
  font-size: 24px;
  font-weight: bold;
  color: #333;
}

.stat-label {
  font-size: 14px;
  color: #666;
  margin-top: 4px;
}

/* 图表区域 */
.charts-section {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(400px, 1fr));
  gap: 20px;
  margin-bottom: 30px;
}

.chart-card {
  background: #f5f7fa;
  border-radius: 8px;
  padding: 20px;
}

.chart-card.full-width {
  grid-column: 1 / -1;
}

.chart-card h3 {
  margin-top: 0;
  margin-bottom: 15px;
  color: #333;
  font-size: 16px;
}

.chart {
  height: 300px;
  width: 100%;
}

/* 刷新控制 */
.refresh-control {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 20px;
  border-top: 1px solid #eee;
  font-size: 14px;
  color: #666;
}

.refresh-control label {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .charts-section {
    grid-template-columns: 1fr;
  }
  
  .stats-overview {
    grid-template-columns: 1fr;
  }
  
  .chart-card {
    padding: 15px;
  }
  
  .chart {
    height: 250px;
  }
}
</style>