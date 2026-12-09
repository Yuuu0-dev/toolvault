<template>
  <div class="login-wrap">
    <!-- 背景动效 -->
    <div class="bg-orb orb-1"></div>
    <div class="bg-orb orb-2"></div>
    <div class="bg-orb orb-3"></div>
    
    <v-card class="login-card" elevation="24" rounded="xl">
      <div class="login-header">
        <div class="logo-icon">
          <v-icon size="48" color="primary">mdi-vault-outline</v-icon>
        </div>
        <h1 class="login-title">ToolVault</h1>
        <p class="login-subtitle">个人工具宝库 · 知识图谱</p>
      </div>

      <v-form @submit.prevent="doLogin">
        <v-text-field
          v-model="password"
          type="password"
          label="登录密码"
          placeholder="请输入访问密码"
          prepend-inner-icon="mdi-lock-outline"
          :loading="loading"
          error-messages="请输入密码"
          :rules="[v => !!v || '密码不能为空']"
          outlined
          density="comfortable"
          color="primary"
          hide-details="auto"
        />

        <div class="login-tip" v-if="error">{{ error }}</div>

        <v-btn
          type="submit"
          color="primary"
          :loading="loading"
          block
          size="large"
          class="login-btn"
          rounded="lg"
        >
          <span class="btn-text">{{ loading ? '正在验证...' : '进入宝库' }}</span>
          <v-icon v-if="!loading" end class="btn-icon">mdi-arrow-right</v-icon>
        </v-btn>

        <!-- 飞书一键登录（仅当后端已配置） -->
        <template v-if="feishuEnabled">
          <div class="divider">
            <span class="divider-text">或</span>
          </div>
          <v-btn
            block
            size="large"
            color="success"
            variant="tonal"
            class="feishu-btn"
            rounded="lg"
            @click="doFeishuLogin"
          >
            <v-icon start>mdi-wechat</v-icon>
            飞书一键登录
          </v-btn>
          <div class="feishu-tip">浏览器已登录飞书？点此直接进入</div>
        </template>
      </v-form>

      <div class="login-footer">
        <span class="footer-text">🔒 登录保护 · 防爬 · 安全加密</span>
      </div>
    </v-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { apiLogin, apiCheckAuth, apiFeishuLogin } from '../lib/api.js';

const emit = defineEmits(['login-success']);
const password = ref('');
const loading = ref(false);
const error = ref('');
const feishuEnabled = ref(false);

onMounted(async () => {
  try {
    const r = await apiCheckAuth();
    if (r?.feishuEnabled) feishuEnabled.value = true;
  } catch {}
  // 飞书 OAuth 回跳后自动读取 cookie 里的 tv_token
  const cookieT = document.cookie.match(/tv_token=([^;]+)/)?.[1];
  const params = new URLSearchParams(window.location.search);
  if (cookieT && params.get('feishu_ok')) {
    localStorage.setItem('tv_token', cookieT);
    emit('login-success', cookieT);
    // 清理 URL
    history.replaceState({}, '', window.location.pathname);
  }
});

async function doLogin() {
  error.value = '';
  if (!password.value) return;
  loading.value = true;
  try {
    const result = await apiLogin(password.value);
    if (result.ok && result.token) {
      emit('login-success', result.token);
    } else {
      error.value = result.error || '登录失败';
    }
  } catch (e) {
    error.value = '登录失败，请重试';
  } finally {
    loading.value = false;
  }
}

function doFeishuLogin() {
  apiFeishuLogin(); // 直接 window.location.href 跳转
}
</script>

<style scoped>
.login-wrap {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  overflow: hidden;
  background: linear-gradient(135deg, #0a0e1a 0%, #1a1f3a 50%, #0f172a 100%);
}

.bg-orb {
  position: absolute;
  border-radius: 50%;
  filter: blur(100px);
  opacity: 0.4;
  animation: float 20s ease-in-out infinite;
}

.orb-1 {
  width: 500px; height: 500px;
  background: radial-gradient(circle, #6366f1, transparent);
  top: -10%; left: -10%;
}
.orb-2 {
  width: 400px; height: 400px;
  background: radial-gradient(circle, #8b5cf6, transparent);
  bottom: -10%; right: -10%;
  animation-delay: -7s;
}
.orb-3 {
  width: 300px; height: 300px;
  background: radial-gradient(circle, #06b6d4, transparent);
  top: 40%; right: 30%;
  animation-delay: -14s;
}

@keyframes float {
  0%, 100% { transform: translate(0, 0); }
  33% { transform: translate(30px, -50px); }
  66% { transform: translate(-20px, 30px); }
}

.login-card {
  width: 90%;
  max-width: 420px;
  background: rgba(17, 24, 39, 0.8) !important;
  backdrop-filter: blur(20px);
  border: 1px solid rgba(99, 102, 241, 0.2);
  padding: 40px 32px;
  position: relative;
  z-index: 1;
}

.login-header {
  text-align: center;
  margin-bottom: 32px;
}

.logo-icon {
  width: 80px; height: 80px;
  border-radius: 20px;
  background: linear-gradient(135deg, rgba(99,102,241,0.2), rgba(139,92,246,0.2));
  display: flex; align-items: center; justify-content: center;
  margin: 0 auto 16px;
  border: 1px solid rgba(99,102,241,0.3);
}

.login-title {
  font-size: 28px;
  font-weight: 700;
  background: linear-gradient(135deg, #6366f1, #8b5cf6, #06b6d4);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  margin-bottom: 4px;
}

.login-subtitle {
  font-size: 14px;
  color: #94a3b8;
}

.login-tip {
  color: #ef4444;
  font-size: 13px;
  margin-bottom: 12px;
  text-align: center;
}

.login-btn {
  height: 48px;
  margin-top: 8px;
  background: linear-gradient(135deg, #6366f1, #8b5cf6) !important;
  font-size: 16px;
  font-weight: 600;
  letter-spacing: 1px;
}

.btn-icon {
  margin-left: 8px;
}

.login-footer {
  margin-top: 24px;
  text-align: center;
}

.footer-text {
  font-size: 12px;
  color: #64748b;
}

:deep(.v-field--outlined .v-field__outline) {
  border-color: rgba(148,163,184,0.3) !important;
}
:deep(.v-field--focused .v-field__outline) {
  border-color: #6366f1 !important;
}

.divider {
  display: flex;
  align-items: center;
  margin: 20px 0 12px;
}
.divider::before, .divider::after {
  content: '';
  flex: 1;
  height: 1px;
  background: rgba(148,163,184,0.2);
}
.divider-text {
  padding: 0 12px;
  color: #64748b;
  font-size: 12px;
}
.feishu-btn {
  font-weight: 600 !important;
}
.feishu-tip {
  font-size: 11px;
  color: #64748b;
  text-align: center;
  margin-top: 6px;
}
</style>
