import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    vueDevTools(),
  ],
  server: {
    host: '127.0.0.1',
    port: 9090, // 开发环境端口
    open: true, // 启动时自动打开浏览器
    proxy: {
      // 配置接口代理，匹配/api开头的请求转发至后端
      '/v1/api': {
        target: 'http://localhost:7023', // 后端服务地址
        changeOrigin: true, // 开启跨域
      }
    }
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    },
  },
})
