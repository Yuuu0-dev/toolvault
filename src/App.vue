<template>
  <v-app>
    <!-- 登录页面 -->
    <LoginView v-if="!authenticated" @login-success="onLoginSuccess" />
    <!-- 主界面 -->
    <MainView v-else :token="token" @logout="onLogout" />
  </v-app>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import LoginView from './views/LoginView.vue';
import MainView from './views/MainView.vue';
import { apiCheckAuth, apiLogout } from './lib/api.js';

const authenticated = ref(false);
const token = ref('');

// 从 localStorage 恢复认证状态
onMounted(async () => {
  // 飞书 OAuth 回跳时 token 在 cookie 里，LoginView 已处理；这里兜底
  const storedTok = localStorage.getItem('tv_token');
  if (storedTok) {
    token.value = storedTok;
    authenticated.value = true;
    return;
  }
  const check = await apiCheckAuth();
  if (check.authenticated) {
    authenticated.value = true;
    token.value = storedTok || 'local';
  }
});

function onLoginSuccess(t) {
  token.value = t;
  authenticated.value = true;
}

function onLogout() {
  apiLogout();
  token.value = '';
  authenticated.value = false;
}
</script>
