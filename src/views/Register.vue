<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import Header from '../components/Header.vue'
import { simpleRegister, registerWithCode, sendVerifyEmailCode } from '../api/user_api'

const router = useRouter()

// 注册方式：'simple' - 邮箱+密码，'code' - 邮箱+密码+验证码
const registerMode = ref('simple')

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
    minLength: 8,
    pattern: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)|(?=.*[a-z])(?=.*[A-Z])(?=.*[!@#$%^&*])|(?=.*[a-z])(?=.*\d)(?=.*[!@#$%^&*])|(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*])/,
    message: '密码至少8位，且包含大小写字母、数字、特殊字符中的至少两种'
  },
  verificationCode: {
    required: true,
    length: 6,
    message: '请输入6位验证码'
  }
}

// 验证密码强度
const validatePassword = (password) => {
  if (password.length < 8) {
    return false
  }
  let typeCount = 0
  if (/[a-z]/.test(password)) typeCount++//包含小写字母
  if (/[A-Z]/.test(password)) typeCount++//包含大写字母
  if (/\d/.test(password)) typeCount++//包含数字
  if (/[!@#$%^&*]/.test(password)) typeCount++//特性字符
  return typeCount >= 2
}

// 切换注册方式
const switchRegisterMode = (mode) => {
  registerMode.value = mode
  // 清空验证码
  formData.value.verificationCode = ''
  showPassword.value = false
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
    const temp = await sendVerifyEmailCode(formData.value.email)
    console.log(temp)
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

// 注册提交
const handleRegister = async () => {
  // 简单验证
  if (!formData.value.email) {
    showNotification('请输入邮箱地址', 'error')
    return
  }
  
  if (!formData.value.password) {
    showNotification('请输入密码', 'error')
    return
  }
  
  // 验证密码强度
  if (!validatePassword(formData.value.password)) {
    showNotification('密码至少8位，且包含大小写字母、数字、特殊字符中的至少两种', 'error')
    return
  }
  
  // 验证码注册方式需要验证验证码
  if (registerMode.value === 'code' && !formData.value.verificationCode) {
    showNotification('请输入验证码', 'error')
    return
  }
  
  try {
    let response
    
    if (registerMode.value === 'simple') {
      // 简单注册：只需要邮箱+密码
      response = await simpleRegister({
        email: formData.value.email,
        password: formData.value.password
      })
    } else {
      // 验证码注册：邮箱+密码+验证码
      response = await registerWithCode({
        email: formData.value.email,
        password: formData.value.password,
        code: formData.value.verificationCode
      })
    }
    console.log(response)
    
    // 注册成功后存储token和用户信息到localStorage
    if (response && response.token) {
      localStorage.setItem('token', response.token)
      localStorage.setItem('id', response.user.id)
      localStorage.setItem('username', response.user.username)
    }
    
    // 注册成功后跳转到主页
    showNotification('注册成功', 'success')
    setTimeout(() => {
      router.push('/')
    }, 1500)
  } catch (error) {
    console.error('注册失败:', error)
    // 显示错误信息
    showNotification(error.response?.data?.message || '注册失败，请稍后重试', 'error')
  }
}

// 跳转到登录页
const goToLogin = () => {
  router.push('/login')
}
</script>

<template>
  <div class="register">
    <!-- 固定透明悬浮导航栏 -->
    <Header />
    
    <div class="register-container">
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
      
      <!-- 注册卡片 -->
      <div class="register-card">
        <div class="page-header">
          <h2 class="page-title">创建账号</h2>
          <p class="page-subtitle">大学生房屋租赁系统</p>
        </div>
        
        <!-- 注册方式切换 -->
        <div class="register-mode-switch">
          <button 
            class="mode-btn" 
            :class="{ active: registerMode === 'simple' }"
            @click="switchRegisterMode('simple')"
          >
            快速注册
          </button>
          <button 
            class="mode-btn" 
            :class="{ active: registerMode === 'code' }"
            @click="switchRegisterMode('code')"
          >
            验证码注册
          </button>
        </div>
        
        <!-- 注册表单 -->
        <div class="register-form">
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
          <div class="form-group">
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
          
          <!-- 验证码输入 - 仅在验证码注册模式下显示 -->
          <div v-if="registerMode === 'code'" class="form-group">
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
          
          <!-- 注册按钮 -->
          <button class="register-button" @click="handleRegister">
            注册
          </button>
          
          <!-- 其他链接 -->
          <div class="register-footer">
            <span class="footer-text">已有账号？</span>
            <a href="javascript:void(0)" class="footer-link" @click="goToLogin">立即登录</a>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.register-container {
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

.register-card {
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

.page-header {
  text-align: center;
  margin-bottom: 30px;
}

.page-title {
  font-size: 24px;
  font-weight: 600;
  color: #333;
  margin-bottom: 8px;
}

.page-subtitle {
  font-size: 14px;
  color: #666;
}

/* 注册方式切换样式 */
.register-mode-switch {
  display: flex;
  gap: 10px;
  margin-bottom: 20px;
  padding: 4px;
  background: rgba(102, 126, 234, 0.1);
  border-radius: 10px;
}

.mode-btn {
  flex: 1;
  padding: 10px 16px;
  background: transparent;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  color: #666;
  cursor: pointer;
  transition: all 0.3s ease;
}

.mode-btn.active {
  background: white;
  color: #667eea;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.mode-btn:hover:not(.active) {
  color: #667eea;
}

.register-form {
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

.register-button {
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

.register-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
}

.register-button:active {
  transform: translateY(0);
}

.register-footer {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  margin-top: 20px;
  gap: 8px;
}

.footer-text {
  font-size: 14px;
  color: #666;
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
  .register-card {
    padding: 30px;
    margin: 0 20px;
  }
  
  .page-title {
    font-size: 20px;
  }
  
  .form-input {
    padding: 10px 14px;
  }
  
  .register-button {
    padding: 12px;
  }
  
  .notification {
    left: 20px;
    right: 20px;
    transform: translateX(-50%);
  }
}

@media (max-width: 480px) {
  .register-card {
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