<script setup>
import { ref, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import Header from '../components/Header.vue'
import { simpleLogin, sendVerifyEmailCode, emailCodeLogin } from '../api/user_api'

const router = useRouter()
const route = useRoute()
// 登录方式切换
const loginMethod = ref('password') // 'password' 或 'verification'
// 表单数据
const formData = ref({
  email: '',
  password: '',
  verificationCode: ''
})
// 验证码倒计时
const countdown = ref(0)
const isCounting = ref(false)
// 密码显示状态
const showPassword = ref(false)
// 通知消息
const notification = ref({
  show: false,
  message: '',
  type: 'info' // success, error, info
})
// 验证规则
const rules = {
  email: {
    required: true,
    pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    message: '请输入有效的邮箱地址'
  },
  password: {
    required: true,
    minLength: 6,
    message: '密码长度至少6位'
  },
  verificationCode: {
    required: true,
    length: 6,
    message: '请输入6位验证码'
  }
}

// 显示通知
const showNotification = (message, type = 'info') => {
  notification.value = {
    show: true,
    message,
    type
  }
  // 3秒后自动关闭（配合CSS动画）
  setTimeout(() => {
    notification.value.show = false
  }, 3000)
}

// 切换登录方式
const switchLoginMethod = (method) => {
  loginMethod.value = method
}

// 切换密码显示状态
const togglePasswordVisibility = () => {
  showPassword.value = !showPassword.value
}

// 发送验证码
const sendVerificationCode = async () => {
  if (!formData.value.email || !rules.email.pattern.test(formData.value.email)) {
    showNotification('请输入有效的邮箱地址', 'error')
    return
  }
  
  try {
    await sendVerifyEmailCode(formData.value.email,'login')
    showNotification('验证码已发送到您的邮箱', 'success')
    // 开始倒计时
    countdown.value = 60
    isCounting.value = true
    const timer = setInterval(() => {
      countdown.value--
      if (countdown.value <= 0) {
        clearInterval(timer)
        isCounting.value = false
      }
    }, 1000)
  } catch (error) {
    console.error('发送验证码失败:', error)
  }
}

// 登录提交
const handleLogin = async () => {
  // 简单验证
  if (!formData.value.email) {
    showNotification('请输入邮箱地址', 'error')
    return
  }
  
  if (loginMethod.value === 'password' && !formData.value.password) {
    showNotification('请输入密码', 'error')
    return
  }
  
  if (loginMethod.value === 'verification' && !formData.value.verificationCode) {
    showNotification('请输入验证码', 'error')
    return
  }
  
  try {
    let response
    if (loginMethod.value === 'password') {
      // 使用简单登录接口
      response = await simpleLogin({
        email: formData.value.email,
        password: formData.value.password
      })
    } else {
      // 使用验证码登录（需要后端支持）
      response = await emailCodeLogin({
        email: formData.value.email,
        code: formData.value.verificationCode
      })
    }  
    // 存储token和用户简单信息
    if (response && response.token) {
      localStorage.setItem('token', response.token)
      localStorage.setItem('id', response.user.id)
      localStorage.setItem('username', response.user.username)
      console.log('is_landlord:', response.user.is_landlord)
      // 登录成功后跳转到原目标页面或首页
      const redirect = route.query.redirect//源目标
      if (redirect) {
        router.push(redirect)
      } else {
        router.push('/')
      }
    } else {
      showNotification('登录失败，请检查响应数据', 'error')
    }
  } catch (error) {
    console.error('登录失败:', error)
    // 显示错误信息
    showNotification(error.message || '登录失败，请重试', 'error')
  }
}

// 计算属性：按钮文字
const loginButtonText = computed(() => {
  return loginMethod.value === 'password' ? '登录' : '验证码登录'
})
</script>

<template>
  <div class="login">
    <!-- 固定透明悬浮导航栏 -->
    <Header />
    
    <div class="login-container">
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
      
      <!-- 登录卡片 -->
      <div class="login-card">
        <div class="login-header">
          <h2 class="login-title">欢迎登录</h2>
          <p class="login-subtitle">大学生房屋租赁系统</p>
        </div>
        
        <!-- 登录方式切换 -->
        <div class="login-tabs">
          <button 
            class="tab-button" 
            :class="{ active: loginMethod === 'password' }"
            @click="switchLoginMethod('password')"
          >
            密码登录
          </button>
          <button 
            class="tab-button" 
            :class="{ active: loginMethod === 'verification' }"
            @click="switchLoginMethod('verification')"
          >
            验证码登录
          </button>
        </div>
        
        <!-- 登录表单 -->
        <div class="login-form">
          <!-- 邮箱输入 -->
          <div class="form-group">
            <label class="form-label">邮箱地址</label>
            <input 
              type="email" 
              class="form-input" 
              v-model="formData.email"
              placeholder="请输入您的邮箱"
            />
          </div>
          
          <!-- 密码输入 -->
          <div class="form-group" v-if="loginMethod === 'password'">
            <label class="form-label">密码</label>
            <div class="password-input-container">
              <input 
                :type="showPassword ? 'text' : 'password'" 
                class="form-input password-input"
                v-model="formData.password"
                placeholder="请输入您的密码"
              />
              <button 
                type="button" 
                class="password-toggle"
                @click="togglePasswordVisibility"
              >
                {{ showPassword ? '🙈' : '👁️' }}
              </button>
            </div>
          </div>
          
          <!-- 验证码输入 -->
          <div class="form-group" v-if="loginMethod === 'verification'">
            <label class="form-label">验证码</label>
            <div class="verification-input-container">
              <input 
                type="text" 
                class="form-input verification-input"
                v-model="formData.verificationCode"
                placeholder="请输入验证码"
                maxlength="6"
              />
              <button 
                class="verification-btn"
                :disabled="isCounting"
                @click="sendVerificationCode"
              >
                {{ isCounting ? `${countdown}s后重新发送` : '发送验证码' }}
              </button>
            </div>
          </div>
          
          <!-- 登录按钮 -->
          <button class="login-button" @click="handleLogin">
            {{ loginButtonText }}
          </button>
          
          <!-- 其他链接 -->
          <div class="login-footer">
            <a href="#" class="footer-link">忘记密码？</a>
            <a href="/register" class="footer-link">立即注册</a>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.login-container {
  position: relative;
  min-height: 100vh;
  padding: 40px 20px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex;
  align-items: center;
  justify-content: center;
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

.login-card {
  position: relative;
  z-index: 1;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(10px);
  border-radius: 16px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
  padding: 40px;
  width: 100%;
  max-width: 400px;
  animation: slideIn 0.5s ease-out;
}

@keyframes slideIn {
  from {
    opacity: 0;
    transform: translateY(-50px) scale(0.9);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.login-header {
  text-align: center;
  margin-bottom: 30px;
}

.login-title {
  font-size: 24px;
  font-weight: 600;
  color: #333;
  margin-bottom: 8px;
}

.login-subtitle {
  font-size: 14px;
  color: #666;
}

.login-tabs {
  display: flex;
  margin-bottom: 30px;
  border-bottom: 1px solid #e0e0e0;
}

.tab-button {
  flex: 1;
  padding: 12px 0;
  background: transparent;
  border: none;
  font-size: 16px;
  font-weight: 500;
  color: #666;
  cursor: pointer;
  transition: all 0.3s ease;
  position: relative;
}

.tab-button:hover {
  color: #64b5f6;
}

.tab-button.active {
  color: #64b5f6;
  font-weight: 600;
}

.tab-button.active::after {
  content: '';
  position: absolute;
  bottom: -1px;
  left: 0;
  right: 0;
  height: 2px;
  background-color: #64b5f6;
  animation: tabSlide 0.3s ease;
}

@keyframes tabSlide {
  from {
    width: 0;
    left: 50%;
  }
  to {
    width: 100%;
    left: 0;
  }
}

.login-form {
  margin-bottom: 20px;
}

.form-group {
  margin-bottom: 20px;
}

.form-label {
  display: block;
  font-size: 14px;
  font-weight: 500;
  color: #333;
  margin-bottom: 8px;
}

.form-input {
  width: 100%;
  padding: 12px 16px;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  font-size: 14px;
  transition: all 0.3s ease;
  background: rgba(255, 255, 255, 0.8);
}

.form-input:focus {
  outline: none;
  border-color: #64b5f6;
  box-shadow: 0 0 0 3px rgba(100, 181, 246, 0.1);
  background: white;
  transform: translateY(-1px);
}

.password-input-container {
  position: relative;
}

.password-input {
  padding-right: 48px;
}

.password-toggle {
  position: absolute;
  right: 12px;
  top: 50%;
  transform: translateY(-50%);
  background: transparent;
  border: none;
  font-size: 18px;
  cursor: pointer;
  padding: 4px;
  border-radius: 4px;
  transition: background-color 0.3s ease;
}

.password-toggle:hover {
  background-color: rgba(0, 0, 0, 0.05);
}

.verification-input-container {
  display: flex;
  gap: 12px;
}

.verification-input {
  flex: 1;
}

.verification-btn {
  padding: 0 20px;
  background-color: #64b5f6;
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
  min-width: 120px;
}

.verification-btn:hover:not(:disabled) {
  background-color: #42a5f5;
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(100, 181, 246, 0.3);
}

.verification-btn:disabled {
  background-color: #e0e0e0;
  color: #999;
  cursor: not-allowed;
}

.login-button {
  width: 100%;
  padding: 14px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  margin-top: 10px;
}

.login-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
}

.login-button:active {
  transform: translateY(0);
}

.login-footer {
  display: flex;
  justify-content: space-between;
  margin-top: 20px;
}

.footer-link {
  font-size: 14px;
  color: #64b5f6;
  text-decoration: none;
  transition: all 0.3s ease;
}

.footer-link:hover {
  color: #42a5f5;
  text-decoration: underline;
}

/* 通知样式 */
.notification {
  position: fixed;
  top: 30px;
  left: 50%;
  transform: translateX(-50%);
  padding: 14px 24px;
  border-radius: 12px;
  color: white;
  font-size: 14px;
  font-weight: 500;
  z-index: 1000;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.15);
  backdrop-filter: blur(10px);
  animation: fadeInOut 3s ease-in-out forwards;
  min-width: 200px;
  text-align: center;
}

.notification.success {
  background: linear-gradient(135deg, #4caf50 0%, #45a049 100%);
}

.notification.error {
  background: linear-gradient(135deg, #f44336 0%, #da190b 100%);
}

.notification.info {
  background: linear-gradient(135deg, #2196f3 0%, #1976d2 100%);
}

@keyframes fadeInOut {
  0% {
    opacity: 0;
    transform: translateX(-50%) translateY(-20px);
  }
  10% {
    opacity: 1;
    transform: translateX(-50%) translateY(0);
  }
  80% {
    opacity: 1;
    transform: translateX(-50%) translateY(0);
  }
  100% {
    opacity: 0;
    transform: translateX(-50%) translateY(-20px);
  }
}

/* 响应式设计 */
@media (max-width: 768px) {
  .login-card {
    padding: 30px;
    margin: 0 20px;
  }
  
  .login-title {
    font-size: 20px;
  }
  
  .form-input {
    padding: 10px 14px;
  }
  
  .login-button {
    padding: 12px;
  }
  
  .notification {
    left: 20px;
    right: 20px;
    transform: translateX(-50%);
  }
}

@media (max-width: 480px) {
  .login-card {
    padding: 24px;
  }
  
  .verification-input-container {
    flex-direction: column;
  }
  
  .verification-btn {
    padding: 12px;
    min-width: unset;
  }
}
</style>