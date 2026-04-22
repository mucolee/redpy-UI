<template>
  <div class="login-container">
    <div class="login-form">
      <h2>管理员登录</h2>
      <form @submit.prevent="handleLogin">
        <div class="form-group">
          <label for="username">用户名/邮箱/手机号</label>
          <input 
            type="text" 
            id="username" 
            v-model="loginForm.username" 
            required
            placeholder="请输入管理员账号"
          >
        </div>
        <div class="form-group">
          <label for="password">密码</label>
          <input 
            type="password" 
            id="password" 
            v-model="loginForm.password" 
            required
            placeholder="请输入密码"
          >
        </div>
        <div class="form-group remember">
          <input type="checkbox" id="remember" v-model="loginForm.remember">
          <label for="remember">记住密码</label>
        </div>
        <button type="submit" class="login-button" :disabled="loading">
          {{ loading ? '登录中...' : '登录' }}
        </button>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import axios from 'axios';

const router = useRouter();
const loading = ref(false);
const loginForm = ref({
  username: '',
  password: '',
  remember: false
});

// 组件挂载时，从localStorage加载记住的密码
onMounted(() => {
  const savedUsername = localStorage.getItem('adminUsername');
  const savedPassword = localStorage.getItem('adminPassword');
  const savedRemember = localStorage.getItem('adminRemember') === 'true';
  
  if (savedRemember && savedUsername && savedPassword) {
    loginForm.value.username = savedUsername;
    loginForm.value.password = savedPassword;
    loginForm.value.remember = savedRemember;
  }
});

// 处理登录
const handleLogin = async () => {
  loading.value = true;
  try {
    const response = await axios.post('/v1/api/admin/login', {
      username: loginForm.value.username,
      password: loginForm.value.password
    });
    
    if (response.data.status) {
      // 保存token到localStorage
      localStorage.setItem('adminToken', response.data.data.token);
      
      // 保存登录信息
      if (loginForm.value.remember) {
        localStorage.setItem('adminUsername', loginForm.value.username);
        localStorage.setItem('adminPassword', loginForm.value.password);
        localStorage.setItem('adminRemember', 'true');
      } else {
        localStorage.removeItem('adminUsername');
        localStorage.removeItem('adminPassword');
        localStorage.removeItem('adminRemember');
      }
      
      // 跳转到后台首页
      router.push('/admin');
    } else {
      alert(response.data.msg);
    }
  } catch (error) {
    console.error('登录失败:', error);
    alert('登录失败，请稍后重试');
  } finally {
    loading.value = false;
  }
};
</script>

<style scoped>
.login-container {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.login-form {
  background: white;
  padding: 40px;
  border-radius: 8px;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
  width: 400px;
}

.login-form h2 {
  text-align: center;
  margin-bottom: 30px;
  color: #333;
}

.form-group {
  margin-bottom: 20px;
}

.form-group label {
  display: block;
  margin-bottom: 8px;
  font-weight: 500;
  color: #555;
}

.form-group input {
  width: 100%;
  padding: 12px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 14px;
}

.form-group.remember {
  display: flex;
  align-items: center;
}

.form-group.remember input {
  width: auto;
  margin-right: 8px;
}

.login-button {
  width: 100%;
  padding: 12px;
  background: #667eea;
  color: white;
  border: none;
  border-radius: 4px;
  font-size: 16px;
  font-weight: 500;
  cursor: pointer;
  transition: background 0.3s;
}

.login-button:hover {
  background: #5a6fd8;
}

.login-button:disabled {
  background: #ccc;
  cursor: not-allowed;
}
</style>