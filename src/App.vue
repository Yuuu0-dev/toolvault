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

const authenticated = ref(false);
const token = ref('');

// 从 localStorage 恢复 token
onMounted(async () => {
  const saved = localStorage.getItem('tv_token');
  if (saved) {
    try {
      const res = await fetch('/api/auth', {
        headers: { 'Authorization': `Bearer ${saved}` }
      });
      if (res.ok) {
        authenticated.value = true;
        token.value = saved;
      } else {
        localStorage.removeItem('tv_token');
      }
    } catch {
      localStorage.removeItem('tv_token');
    }
  }
});

function onLoginSuccess(t) {
  token.value = t;
  authenticated.value = true;
  localStorage.setItem('tv_token', t);
}

async function onLogout() {
  try {
    await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token.value}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'logout' })
    });
  } catch {}
  token.value = '';
  authenticated.value = false;
  localStorage.removeItem('tv_token');
}
</script>
