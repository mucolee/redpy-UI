<script setup></script>

<template>
  <router-view />
</template>

<style>
/* 全局样式重置 */
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  font-size: 14px;
  line-height: 1.5;
  color: #333;
  background-color: #ffffff;
}

/* 确保页面内容在固定导航栏下方 */
.home {
  padding-top: 60px;
}

/* 其他页面的内容容器 */
.login,
.register,
.create-house,
.house-detail,
.profile {
  padding-top: 60px;
}
</style>
