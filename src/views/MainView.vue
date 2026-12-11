<template>
  <v-app>
    <!-- 顶栏 -->
    <v-app-bar color="surface" density="compact" height="56" class="top-bar" :elevation="1">
      <div class="bar-left">
        <v-btn icon @click="toggleSidebar" class="sidebar-toggle-btn">
          <v-icon>{{ isMobile ? 'mdi-menu' : (sidebarRail ? 'mdi-menu-open' : 'mdi-menu') }}</v-icon>
        </v-btn>
        <div class="brand">
          <v-icon color="primary" size="22">mdi-vault-outline</v-icon>
          <span class="brand-text">ToolVault</span>
        </div>
        <v-chip color="primary" size="x-small" variant="tonal" class="ml-2">v1.0</v-chip>
      </div>

      <div class="bar-center d-none d-md-flex">
        <v-text-field
          v-model="searchQuery"
          placeholder="搜索工具、标签、描述..."
          prepend-inner-icon="mdi-magnify"
          density="compact"
          variant="outlined"
          hide-details
          class="search-field"
          color="surface-variant"
          bg-color="surface"
        />
      </div>

      <div class="bar-right">
        <v-btn icon @click="viewMode = viewMode === 'grid' ? 'list' : viewMode === 'list' ? 'mindmap' : 'grid'" :title="`视图: ${viewMode}`">
          <v-icon>{{ viewMode === 'grid' ? 'mdi-view-grid' : viewMode === 'list' ? 'mdi-view-list' : 'mdi-share-variant' }}</v-icon>
        </v-btn>
        <v-btn icon @click="showImportDialog = true" title="导入">
          <v-icon>mdi-import</v-icon>
        </v-btn>
        <v-btn icon @click="showAddDialog = true" title="添加工具">
          <v-icon>mdi-plus</v-icon>
        </v-btn>
        <v-btn icon @click="showVersionDialog = true" title="版本历史">
          <v-icon>mdi-history</v-icon>
        </v-btn>
        <v-btn icon @click="showDevicesDialog = true; loadDevices()" title="登录设备">
          <v-icon>mdi-devices</v-icon>
        </v-btn>
        <v-btn icon @click="showPasswordDialog = true" title="改密码">
          <v-icon>mdi-key-variant</v-icon>
        </v-btn>
        <v-btn icon v-if="feishuEnabled" @click="showFeishuDialog = true" title="飞书设置" :color="feishuBound ? 'success' : ''">
          <v-icon>mdi-wechat</v-icon>
        </v-btn>
        <v-btn icon @click="$emit('logout')" title="退出">
          <v-icon>mdi-logout</v-icon>
        </v-btn>
      </div>
    </v-app-bar>

    <!-- 侧边栏：桌面 rail 可折叠 / 移动端抽屉 -->
    <v-navigation-drawer
      :model-value="drawerVisible"
      @update:model-value="mobileDrawerOpen = $event"
      location="left"
      :width="260"
      :rail="sidebarRail"
      rail-width="64"
      permanent
      :temporary="isMobile"
      class="side-bar"
      app
    >
      <div class="side-content">
        <!-- 折叠态：只留图标 -->
        <template v-if="sidebarRail">
          <div class="stats-rail">
            <div class="rail-stat" title="工具总数">
              <v-icon size="20" color="primary">mdi-tools</v-icon>
              <div class="rail-stat-num">{{ tools.length }}</div>
            </div>
            <div class="rail-stat" title="分类数">
              <v-icon size="20" color="primary">mdi-folder</v-icon>
              <div class="rail-stat-num">{{ categories.length }}</div>
            </div>
          </div>
          <div class="rail-divider"></div>
          <div
            v-for="cat in categories"
            :key="cat.id"
            class="rail-cat"
            :class="{ active: activeCategory === cat.id }"
            :title="cat.name"
            @click="activeCategory = cat.id"
          >
            <v-icon size="20" :color="cat.color">{{ cat.icon }}</v-icon>
          </div>
          <div
            class="rail-cat"
            :class="{ active: activeCategory === 'all' }"
            title="全部"
            @click="activeCategory = 'all'"
          >
            <v-icon size="20" color="#94a3b8">mdi-all-inclusive</v-icon>
          </div>
        </template>

        <!-- 展开态：完整内容 -->
        <template v-else>
          <!-- 统计卡片 -->
          <div class="stats-card">
            <div class="stat-item">
              <div class="stat-value">{{ tools.length }}</div>
              <div class="stat-label">工具总数</div>
            </div>
            <div class="stat-divider"></div>
            <div class="stat-item">
              <div class="stat-value">{{ categories.length }}</div>
              <div class="stat-label">分类</div>
            </div>
          </div>

          <!-- 分类列表 -->
          <div class="section-title">分类浏览</div>
          <div class="cat-list">
            <div
              v-for="cat in categories"
              :key="cat.id"
              class="cat-item"
              :class="{ active: activeCategory === cat.id }"
              @click="activeCategory = cat.id"
            >
              <div class="cat-icon" :style="{ background: cat.color + '20', color: cat.color }">
                <v-icon size="18">{{ cat.icon }}</v-icon>
              </div>
              <div class="cat-info">
                <div class="cat-name">{{ cat.name }}</div>
                <div class="cat-count">{{ countByCategory[cat.id] || 0 }} 个</div>
              </div>
              <v-icon size="16" class="cat-arrow">mdi-chevron-right</v-icon>
            </div>
            <div
              class="cat-item"
              :class="{ active: activeCategory === 'all' }"
              @click="activeCategory = 'all'"
            >
              <div class="cat-icon" style="background: rgba(148,163,184,0.2); color: #94a3b8;">
                <v-icon size="18">mdi-all-inclusive</v-icon>
              </div>
              <div class="cat-info">
                <div class="cat-name">全部</div>
                <div class="cat-count">{{ tools.length }} 个</div>
              </div>
            </div>
          </div>
          <!-- 新增分类按钮 -->
          <div class="cat-add-btn" @click="showCategoryDialog = true">
            <v-icon size="16" color="primary">mdi-plus</v-icon>
            <span>新增分类</span>
          </div>

          <!-- 标签云 -->
          <div class="section-title mt-6">热门标签</div>
          <div class="tag-cloud">
            <v-chip
              v-for="(tag, i) in topTags"
              :key="tag.name"
              size="small"
              variant="tonal"
              :color="'primary'"
              :style="{ fontSize: 11 + Math.min(tag.count, 12) + 'px' }"
              class="tag-chip"
              @click="toggleTag(tag.name)"
              :class="{ activeTag: activeTags.includes(tag.name) }"
            >
              {{ tag.name }}
            </v-chip>
          </div>
        </template>
      </div>
    </v-navigation-drawer>

    <!-- 主内容 -->
    <v-main class="main-area">
      <!-- 移动端搜索 -->
      <div class="d-md-none p-3">
        <v-text-field
          v-model="searchQuery"
          placeholder="搜索..."
          prepend-inner-icon="mdi-magnify"
          density="compact"
          variant="outlined"
          hide-details
          color="surface-variant"
          bg-color="surface"
        />
      </div>

      <!-- 顶部概览图表 -->
      <div class="overview-panel">
        <div class="chart-wrap">
          <div ref="pieChartRef" class="chart-canvas"></div>
        </div>
        <div class="chart-wrap">
          <div ref="tagChartRef" class="chart-canvas"></div>
        </div>
      </div>

      <!-- 工具展示区 -->
      <div class="tools-header">
        <h2 class="section-heading">
          <v-icon color="primary" class="mr-1">{{ activeCategory === 'all' ? 'mdi-view-grid' : (getCatIcon(activeCategory) || 'mdi-folder') }}</v-icon>
          {{ activeCategory === 'all' ? '全部工具' : (getCatName(activeCategory) || '分类') }}
          <span class="count-badge">{{ filteredTools.length }}</span>
        </h2>
      </div>

      <!-- 空状态 -->
      <div v-if="filteredTools.length === 0" class="empty-state">
        <v-icon size="64" color="surface-variant">mdi-inbox-outline</v-icon>
        <p class="empty-text">暂无工具，点击右上角添加或导入</p>
        <v-btn color="primary" prepend-icon="mdi-plus" @click="showAddDialog = true">
          添加工具
        </v-btn>
      </div>

      <!-- 网格视图 -->
      <div v-else-if="viewMode === 'grid'" class="tools-grid">
        <ToolCard
          v-for="tool in filteredTools"
          :key="tool.id"
          :tool="tool"
          :category="getCategory(tool.category)"
          @edit="openEditDialog"
          @delete="confirmDelete"
        />
      </div>

      <!-- 列表视图 -->
      <v-list v-else-if="viewMode === 'list'" class="tools-list">
        <v-list-item v-for="tool in filteredTools" :key="tool.id" class="tool-list-item">
          <template #prepend>
            <div class="list-cat-icon" :style="{ background: getCategory(tool.category)?.color + '20', color: getCategory(tool.category)?.color }">
              <v-icon size="20">{{ getCategory(tool.category)?.icon || 'mdi-tool' }}</v-icon>
            </div>
          </template>
          <v-list-item-title class="list-title">{{ tool.name }}</v-list-item-title>
          <v-list-item-subtitle class="list-sub">{{ tool.description || '—' }}</v-list-item-subtitle>
          <template #append>
            <div class="list-actions">
              <v-chip v-if="tool.tags?.length" size="x-small" variant="tonal" color="primary">{{ tool.tags?.[0] }}</v-chip>
              <v-btn icon size="small" @click="openEditDialog(tool)">
                <v-icon size="16">mdi-pencil</v-icon>
              </v-btn>
              <v-btn icon size="small" @click="confirmDelete(tool)">
                <v-icon size="16">mdi-delete-outline</v-icon>
              </v-btn>
            </div>
          </template>
        </v-list-item>
      </v-list>

      <!-- 思维导图视图 -->
      <div v-else-if="viewMode === 'mindmap'" class="mindmap-wrap">
        <div ref="mindmapRef" class="mindmap-canvas"></div>
      </div>
    </v-main>

    <!-- 添加/编辑对话框 -->
    <ToolDialog
      v-model="showAddDialog"
      :tool="editingTool"
      :categories="categories"
      @save="onSaveTool"
    />

    <!-- 导入对话框 -->
    <ImportDialog
      v-model="showImportDialog"
      :categories="categories"
      :token="token"
      @imported="loadData"
    />

    <!-- 版本历史对话框 -->
    <VersionDialog
      v-model="showVersionDialog"
      :token="token"
      @restored="loadData"
    />

    <!-- 设备管理对话框 -->
    <v-dialog v-model="showDevicesDialog" max-width="620" persistent>
      <v-card>
        <v-card-title class="d-flex align-center ga-2">
          <v-icon color="primary">mdi-devices</v-icon>
          登录设备管理
          <v-spacer />
          <v-chip v-if="feishuBound" color="success" variant="tonal" size="x-small">飞书已绑定</v-chip>
        </v-card-title>
        <v-card-text>
          <div class="text-caption text-medium-emphasis mb-3">
            共 {{ deviceList.length }} 台设备在线 · 主设备标记为 ⭐ · 当前设备标记为 ▶
          </div>
          <v-list>
            <v-list-item v-for="d in deviceList" :key="d.deviceId" class="py-2">
              <template #prepend>
                <v-avatar :color="d.isMain ? 'warning' : 'surface'" size="40" variant="tonal">
                  <v-icon :color="d.isMain ? 'warning' : 'primary'">{{ d.kind?.startsWith('📱') ? 'mdi-cellphone' : d.kind?.startsWith('🍎') ? 'mdi-laptop-mac' : d.kind?.startsWith('🐧') ? 'mdi-laptop' : 'mdi-monitor' }}</v-icon>
                </v-avatar>
              </template>
              <v-list-item-title class="font-weight-medium">
                {{ d.label }}
                <v-icon v-if="d.isCurrent" color="success" size="14" class="ml-1">mdi-play-circle</v-icon>
                <v-icon v-if="d.isMain" color="warning" size="14" class="ml-1">mdi-star</v-icon>
              </v-list-item-title>
              <v-list-item-subtitle>
                {{ d.sessions }} 个会话 · 活跃 {{ new Date(d.lastActiveAt).toLocaleString() }}
                <span v-if="d.feishuBound" class="ml-2 text-success">· 飞书绑定</span>
              </v-list-item-subtitle>
              <template #append>
                <v-btn v-if="!d.isMain" icon size="small" title="设为主设备" @click="setMainDevice(d.deviceId)">
                  <v-icon size="16">mdi-star-outline</v-icon>
                </v-btn>
                <v-btn icon size="small" color="error" variant="tonal" title="踢下线" @click="kickDevice(d.deviceId)">
                  <v-icon size="16">mdi-logout-variant</v-icon>
                </v-btn>
              </template>
            </v-list-item>
          </v-list>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn @click="showDevicesDialog = false">关闭</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- 改密码对话框 -->
    <v-dialog v-model="showPasswordDialog" max-width="420">
      <v-card>
        <v-card-title class="d-flex align-center ga-2">
          <v-icon color="primary">mdi-key-variant</v-icon>
          修改密码
        </v-card-title>
        <v-card-text>
          <v-text-field v-model="pwdOld" label="原密码" type="password" hide-details outlined density="compact" class="mb-3" />
          <v-text-field v-model="pwdNew" label="新密码" type="password" hide-details outlined density="compact" class="mb-3" />
          <v-text-field v-model="pwdConfirm" label="确认新密码" type="password" hide-details outlined density="compact" class="mb-3" />
          <v-alert v-if="pwdMsg" :type="pwdMsgType" variant="tonal" density="compact">{{ pwdMsg }}</v-alert>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn @click="showPasswordDialog = false">取消</v-btn>
          <v-btn color="primary" @click="submitChangePassword">确认修改</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- 飞书设置对话框 -->
    <v-dialog v-model="showFeishuDialog" max-width="520">
      <v-card>
        <v-card-title class="d-flex align-center ga-2">
          <v-icon color="success">mdi-wechat</v-icon>
          飞书登录设置
          <v-spacer />
          <v-chip v-if="feishuEnabled" color="success" variant="tonal" size="x-small">已启用</v-chip>
        </v-card-title>
        <v-card-text>
          <div class="text-caption text-medium-emphasis mb-3">
            在飞书开放平台创建「自建应用」后，把 App ID / App Secret 填到这里即可启用飞书一键登录。
            <div class="mt-1">授权回调地址需添加：<code>https://你的域名/api/auth/feishu/callback</code></div>
            <div class="mt-1 text-grey">本地测试：<code>http://localhost:3099/api/auth/feishu/callback</code></div>
          </div>
          <v-text-field v-model="feishuAppId" label="App ID" outlined density="compact" class="mb-3" placeholder="cli_xxxxxxxxxxxxxxxx" />
          <v-text-field v-model="feishuAppSecret" label="App Secret" outlined density="compact" class="mb-3" placeholder="xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" type="password" hide-details />
          <v-alert v-if="feishuMsg" :type="feishuMsgType" variant="tonal" density="compact" class="mb-3">{{ feishuMsg }}</v-alert>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn v-if="feishuEnabled" color="success" variant="tonal" @click="apiFeishuLogin()">立即测试飞书登录</v-btn>
          <v-btn @click="showFeishuDialog = false">关闭</v-btn>
          <v-btn color="primary" @click="submitBindFeishu">保存配置</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- 分类管理 Dialog -->
    <v-dialog v-model="showCategoryDialog" max-width="480" persistent>
      <v-card>
        <v-card-title class="d-flex align-center ga-2">
          <v-icon color="primary">mdi-folder-plus</v-icon>
          分类管理
        </v-card-title>
        <v-card-text>
          <!-- 添加新分类 -->
          <div class="d-flex ga-2 mb-4">
            <v-text-field v-model="newCatName" placeholder="分类名称（如：音乐、游戏）" hide-details density="compact" variant="outlined" class="flex-grow-1" />
            <v-btn color="primary" @click="addCategory" :disabled="!newCatName.trim()">
              <v-icon start>mdi-plus</v-icon>添加
            </v-btn>
          </div>
          <!-- 现有分类列表 -->
          <div class="section-title mb-2">现有分类</div>
          <div class="cat-manage-list">
            <div v-for="cat in categories" :key="cat.id" class="cat-manage-item">
              <div class="cat-manage-left">
                <div class="cat-icon" :style="{ background: cat.color + '20', color: cat.color }">
                  <v-icon size="16">{{ cat.icon }}</v-icon>
                </div>
                <span class="ml-2">{{ cat.name }}</span>
              </div>
              <div class="cat-manage-right">
                <span class="text-caption text-medium-emphasis mr-3">{{ countByCategory[cat.id] || 0 }} 个</span>
                <v-btn icon size="small" variant="tonal" color="error"
                  :disabled="isBuiltinCat(cat.id) || (countByCategory[cat.id] > 0)"
                  @click="deleteCategory(cat.id)">
                  <v-icon size="14">mdi-delete</v-icon>
                </v-btn>
              </div>
            </div>
          </div>
          <div v-if="catMsg" class="text-caption mt-2" :class="catMsgType === 'error' ? 'text-error' : 'text-success'">{{ catMsg }}</div>
          <div class="text-caption text-medium-emphasis mt-2">
            · 内置分类（影音/硬件/软件/日常/开发/AI 工具）不可删除<br>
            · 正在使用的分类需先清理工具再删除
          </div>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn @click="showCategoryDialog = false">关闭</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-app>
</template>

<script setup>import { ref, computed, onMounted, nextTick, watch, defineAsyncComponent } from 'vue';
import * as echarts from 'echarts';
import {
  apiGetTools, apiSaveTools, apiImportTools, apiGetVersions, apiRestoreVersion,
  apiGetDevices, apiKickDevice, apiSetMainDevice, apiChangePassword, apiCheckAuth,
  apiBindFeishu, apiFeishuLogin,
  apiGetCategories, apiAddCategory, apiDeleteCategory,
} from '../lib/api.js';
const props = defineProps({ token: String });
defineEmits(['logout']);
const ToolCard = defineAsyncComponent(() => import('../components/ToolCard.vue'));
const ToolDialog = defineAsyncComponent(() => import('../components/ToolDialog.vue'));
const ImportDialog = defineAsyncComponent(() => import('../components/ImportDialog.vue'));
const VersionDialog = defineAsyncComponent(() => import('../components/VersionDialog.vue'));
// 状态
const tools = ref([]);
const categories = ref([]);
const activeCategory = ref('all');
const searchQuery = ref('');
const activeTags = ref([]);
const viewMode = ref('grid');
const sidebarOpen = ref(true);
const showAddDialog = ref(false);
const showImportDialog = ref(false);
const showVersionDialog = ref(false);
const editingTool = ref(null);
// 新增：设备管理
const showDevicesDialog = ref(false);
const deviceList = ref([]);
const currentDeviceId = ref('');
const mainDeviceId = ref('');
// 新增：改密码
const showPasswordDialog = ref(false);
const pwdOld = ref('');
const pwdNew = ref('');
const pwdConfirm = ref('');
const pwdMsg = ref('');
const pwdMsgType = ref('info');
// 新增：飞书
const showFeishuDialog = ref(false);
const feishuEnabled = ref(false);
const feishuBound = ref(false);
const feishuAppId = ref('');
const feishuAppSecret = ref('');
const feishuMsg = ref('');
const feishuMsgType = ref('info');
// 分类管理
const showCategoryDialog = ref(false);
const newCatName = ref('');
const catMsg = ref('');
const catMsgType = ref('info');
const BUILTIN_CAT_IDS = ['media','hardware','software','daily','dev','ai'];
function isBuiltinCat(id) { return BUILTIN_CAT_IDS.includes(id); }
async function addCategory() {
  const name = newCatName.value.trim();
  if (!name) return;
  try {
    const r = await apiAddCategory(name);
    if (r.ok) {
      categories.value = r.categories;
      newCatName.value = '';
      catMsg.value = `✓ 添加"${name}"成功`; catMsgType.value = 'success';
    } else {
      catMsg.value = r.error || '添加失败'; catMsgType.value = 'error';
    }
  } catch { catMsg.value = '网络错误'; catMsgType.value = 'error'; }
  setTimeout(() => catMsg.value = '', 2500);
}
async function deleteCategory(id) {
  try {
    const r = await apiDeleteCategory(id);
    if (r.ok) {
      categories.value = r.categories;
      if (activeCategory.value === id) activeCategory.value = 'all';
      catMsg.value = '✓ 删除成功'; catMsgType.value = 'success';
    } else {
      catMsg.value = r.error || '删除失败'; catMsgType.value = 'error';
    }
  } catch { catMsg.value = '网络错误'; catMsgType.value = 'error'; }
  setTimeout(() => catMsg.value = '', 2500);
}
// 侧栏状态：桌面用 rail 折叠，移动端用抽屉
const isMobile = ref(window.innerWidth < 960);
const sidebarRail = ref(false);      // 桌面折叠态（rail 模式）
const mobileDrawerOpen = ref(false);  // 移动端抽屉开关
const drawerVisible = computed({
  get: () => isMobile.value ? mobileDrawerOpen.value : true,
  set: (v) => { if (isMobile.value) mobileDrawerOpen.value = v; }
});
function toggleSidebar() {
  if (isMobile.value) {
    mobileDrawerOpen.value = !mobileDrawerOpen.value;
  } else {
    sidebarRail.value = !sidebarRail.value;
  }
}
window.addEventListener('resize', () => {
  const now = window.innerWidth < 960;
  if (now !== isMobile.value) {
    isMobile.value = now;
    if (!now) mobileDrawerOpen.value = false;
  }
});
// DOM refs
const pieChartRef = ref(null);
const tagChartRef = ref(null);
const mindmapRef = ref(null);
let pieChart = null;
let tagChart = null;
let mindmapChart = null;

async function loadData() {
 const data = await apiGetTools();
 if (data.ok) {
   tools.value = data.tools || [];
   categories.value = data.categories || [];
   await nextTick();
   renderCharts();
 }
}

async function loadAuthStatus() {
 try {
   const r = await apiCheckAuth();
   feishuEnabled.value = !!r.feishuEnabled;
   feishuBound.value = !!r.feishuBound;
 } catch {}
}

async function loadDevices() {
 try {
   const r = await apiGetDevices();
   if (r.ok) {
     deviceList.value = r.devices;
     currentDeviceId.value = r.currentDeviceId;
     mainDeviceId.value = r.mainDeviceId;
   }
 } catch {}
}

async function kickDevice(id) {
 if (!confirm('确定踢下线这个设备？该设备上的所有登录态将失效。')) return;
 try {
   await apiKickDevice(id);
   await loadDevices();
 } catch {}
}

async function setMainDevice(id) {
 try {
   await apiSetMainDevice(id);
   await loadDevices();
 } catch {}
}

async function submitChangePassword() {
 pwdMsg.value = '';
 if (!pwdOld.value || !pwdNew.value) { pwdMsg.value = '请填写完整'; pwdMsgType.value = 'error'; return; }
 if (pwdNew.value !== pwdConfirm.value) { pwdMsg.value = '两次新密码不一致'; pwdMsgType.value = 'error'; return; }
 try {
   const r = await apiChangePassword(pwdOld.value, pwdNew.value);
   if (r.ok) {
     pwdMsg.value = '✓ 密码修改成功'; pwdMsgType.value = 'success';
     pwdOld.value = ''; pwdNew.value = ''; pwdConfirm.value = '';
     setTimeout(() => { showPasswordDialog.value = false; pwdMsg.value = ''; }, 1200);
   } else {
     pwdMsg.value = r.error || '修改失败'; pwdMsgType.value = 'error';
   }
 } catch { pwdMsg.value = '网络错误'; pwdMsgType.value = 'error'; }
}

async function submitBindFeishu() {
 feishuMsg.value = '';
 if (!feishuAppId.value || !feishuAppSecret.value) { feishuMsg.value = '请填写 App ID 和 App Secret'; feishuMsgType.value = 'error'; return; }
 try {
   const r = await apiBindFeishu({ appId: feishuAppId.value, appSecret: feishuAppSecret.value });
   if (r.ok) {
     feishuMsg.value = '✓ 保存成功，可点下方"立即测试"'; feishuMsgType.value = 'success';
     feishuEnabled.value = true;
   } else {
     feishuMsg.value = '保存失败'; feishuMsgType.value = 'error';
   }
 } catch { feishuMsg.value = '网络错误'; feishuMsgType.value = 'error'; }
}
// 计算属性
const countByCategory = computed(() => {
 const out = {};
 for (const t of tools.value) {
 out[t.category] = (out[t.category] || 0) + 1;
 }
 return out;
});
const topTags = computed(() => {
 const map = {};
 for (const t of tools.value) {
 for (const tag of (t.tags || [])) {
 map[tag] = (map[tag] || 0) + 1;
 }
 }
 return Object.entries(map)
 .map(([name, count]) => ({ name, count }))
 .sort((a, b) => b.count - a.count)
 .slice(0, 15);
});
const filteredTools = computed(() => {
 let result = tools.value;
 if (activeCategory.value !== 'all') {
 result = result.filter(t => t.category === activeCategory.value);
 }
 if (searchQuery.value.trim()) {
 const q = searchQuery.value.toLowerCase();
 result = result.filter(t => (t.name || '').toLowerCase().includes(q) ||
 (t.description || '').toLowerCase().includes(q) ||
 (t.tags || []).some(tag => tag.toLowerCase().includes(q)));
 }
 if (activeTags.value.length) {
 result = result.filter(t => activeTags.value.every(tag => (t.tags || []).includes(tag)));
 }
 return result;
});
function toggleTag(tag) {
 const i = activeTags.value.indexOf(tag);
 if (i >= 0)
 activeTags.value.splice(i, 1);
 else
 activeTags.value.push(tag);
}
// 分类辅助
function getCategory(id) { return categories.value.find(c => c.id === id); }
function getCatName(id) { return getCategory(id)?.name; }
function getCatIcon(id) { return getCategory(id)?.icon; }
// CRUD
function openEditDialog(tool) {
 editingTool.value = { ...tool };
 showAddDialog.value = true;
}
async function onSaveTool(payload) {
 const action = payload.id ? 'update' : 'add';
 let list = [...tools.value];
 if (action === 'update') {
 list = list.map(t => t.id === payload.id ? { ...t, ...payload } : t);
 } else {
 list.push({ ...payload, id: 't' + Date.now() });
 }
 const res = apiSaveTools(list);
 if (res.ok) {
 showAddDialog.value = false;
 editingTool.value = null;
 await loadData();
 }
}
async function confirmDelete(tool) {
 if (!confirm(`确定删除工具 "${tool.name}"？此操作将创建版本快照，可恢复。`))
 return;
 const list = tools.value.filter(t => t.id !== tool.id);
 const res = apiSaveTools(list);
 if (res.ok)
 await loadData();
}
// 图表渲染
function renderCharts() {
 renderPie();
 renderTagCloud();
 if (viewMode.value === 'mindmap')
 renderMindmap();
}
function renderPie() {
 if (!pieChartRef.value)
 return;
 if (!pieChart)
 pieChart = echarts.init(pieChartRef.value);
 const data = categories.value
 .filter(c => countByCategory.value[c.id])
 .map(c => ({
 value: countByCategory.value[c.id],
 name: c.name,
 itemStyle: { color: c.color }
 }));
 pieChart.setOption({
 tooltip: { trigger: 'item', backgroundColor: 'rgba(17,24,39,0.9)', borderColor: 'rgba(99,102,241,0.3)', textStyle: { color: '#e2e8f0' } },
 legend: { bottom: 0, textStyle: { color: '#94a3b8', fontSize: 11 } },
 series: [{
 type: 'pie',
 radius: ['45%', '70%'],
 center: ['50%', '45%'],
 avoidLabelOverlap: true,
 itemStyle: { borderRadius: 6, borderColor: '#111827', borderWidth: 2 },
 label: { show: false },
 emphasis: { itemStyle: { shadowBlur: 20, shadowColor: 'rgba(0,0,0,0.5)' } },
 data
 }]
 }, true);
}
function renderTagCloud() {
 if (!tagChartRef.value || topTags.value.length === 0) {
 if (tagChartRef.value) {
 if (!tagChart)
 tagChart = echarts.init(tagChartRef.value);
 tagChart.clear();
 tagChart.setOption({
 graphic: {
 type: 'text',
 left: 'center',
 top: 'middle',
 style: { text: '暂无标签数据', fill: '#64748b', fontSize: 14 }
 }
 });
 }
 return;
 }
 if (!tagChart)
 tagChart = echarts.init(tagChartRef.value);
 // ECharts 5.5+ 内置词云（通过 heatmap + 旋转 trick 或使用 graph）
 tagChart.setOption({
 tooltip: { trigger: 'item' },
 series: [{
 type: 'graph',
 layout: 'force',
 data: topTags.value.map((t, i) => ({
 name: t.name,
 value: t.count,
 symbolSize: Math.min(60, 20 + t.count * 5),
 label: { show: true, fontSize: Math.min(16, 10 + t.count), color: '#e2e8f0' },
 itemStyle: {
 color: ['#6366f1', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ec4899'][i % 6]
 }
 })),
 force: { repulsion: 200, edgeLength: [50, 100] },
 roam: true,
 label: { position: 'inside' }
 }]
 }, true);
}
function renderMindmap() {
 if (!mindmapRef.value)
 return;
 if (!mindmapChart)
 mindmapChart = echarts.init(mindmapRef.value);
 // 构建思维导图数据
 const catNodes = categories.value
 .filter(c => countByCategory.value[c.id])
 .map(c => ({
 name: c.name,
 category: 0,
 itemStyle: { color: c.color },
 children: tools.value
 .filter(t => t.category === c.id)
 .slice(0, 30)
 .map(t => ({
 name: t.name,
 category: 1,
 symbolSize: 20,
 url: t.url
 }))
 }));
 mindmapChart.setOption({
 tooltip: {
 trigger: 'item',
 formatter: p => p.data?.url ? `<a href="${p.data.url}" target="_blank">${p.name}</a>` : p.name
 },
 series: [{
 type: 'tree',
 data: [{ name: 'ToolVault', children: catNodes }],
 top: '5%',
 left: '15%',
 bottom: '5%',
 right: '15%',
 symbolSize: 10,
 orient: 'LR',
 label: {
 position: 'left',
 verticalAlign: 'middle',
 align: 'right',
 fontSize: 12,
 color: '#cbd5e1'
 },
 leaves: { label: { position: 'right', align: 'left' } },
 lineStyle: { color: '#334155', width: 1.5, curveness: 0.5 },
 emphasis: { focus: 'descendant' },
 roam: true,
 expandAndCollapse: true,
 animationDuration: 550,
 animationDurationUpdate: 750
 }]
 }, true);
 mindmapChart.off('click');
 mindmapChart.on('click', params => {
 if (params.data?.url) {
 window.open(params.data.url, '_blank');
 }
 });
}
// 响应式
watch(viewMode, async (v) => {
 await nextTick();
 if (v === 'mindmap')
 renderMindmap();
});
watch([() => props.token], () => {
 if (props.token)
 loadData();
});
onMounted(() => {
 loadData();
 loadAuthStatus();
 window.addEventListener('resize', () => {
 pieChart?.resize();
 tagChart?.resize();
 mindmapChart?.resize();
 });
});
</script>

<style scoped>
.top-bar {
  border-bottom: 1px solid rgba(99,102,241,0.15);
  background: rgba(17,24,39,0.95) !important;
  backdrop-filter: blur(12px);
}
.bar-left { display: flex; align-items: center; gap: 8px; }
.brand { display: flex; align-items: center; gap: 6px; }
.brand-text { font-weight: 700; font-size: 18px; letter-spacing: -0.5px; }
.bar-center { flex: 1; max-width: 500px; margin: 0 auto; }
.search-field :deep(.v-field) { border-radius: 20px !important; }
.bar-right { display: flex; align-items: center; }

.side-bar {
  background: rgba(17,24,39,0.95) !important;
  border-right: 1px solid rgba(99,102,241,0.1) !important;
  z-index: 9 !important;
}
.side-content { padding: 16px 14px; overflow-y: auto; height: 100%; }

/* 侧栏新增分类按钮 */
.cat-add-btn {
  display: flex; align-items: center; justify-content: center; gap: 6px;
  padding: 10px; border-radius: 10px; cursor: pointer;
  border: 1px dashed rgba(99,102,241,0.4);
  color: #a5b4fc; font-size: 12px; font-weight: 500;
  margin-top: 4px; margin-bottom: 4px;
  transition: all 0.2s;
}
.cat-add-btn:hover { background: rgba(99,102,241,0.1); border-color: rgba(99,102,241,0.6); }

/* 分类管理 Dialog */
.cat-manage-list { display: flex; flex-direction: column; gap: 4px; }
.cat-manage-item {
  display: flex; align-items: center; justify-content: space-between;
  padding: 8px 12px; border-radius: 8px;
  background: rgba(17,24,39,0.4);
}
.cat-manage-left { display: flex; align-items: center; font-size: 13px; color: #e2e8f0; }
.cat-manage-right { display: flex; align-items: center; }

/* rail 折叠态 */
.stats-rail {
  display: flex; flex-direction: column; gap: 10px; align-items: center; padding: 12px 0;
  margin-bottom: 12px;
}
.rail-stat { display: flex; flex-direction: column; align-items: center; gap: 2px; }
.rail-stat-num { font-size: 11px; font-weight: 600; color: #a5b4fc; }
.rail-divider { height: 1px; width: 36px; background: rgba(99,102,241,0.2); margin: 4px auto 12px; }
.rail-cat {
  display: flex; align-items: center; justify-content: center;
  width: 40px; height: 40px; border-radius: 10px; margin: 0 auto 6px;
  cursor: pointer; transition: all 0.2s;
}
.rail-cat:hover { background: rgba(99,102,241,0.12); }
.rail-cat.active { background: rgba(99,102,241,0.2); box-shadow: inset 0 0 0 1px rgba(99,102,241,0.3); }

.stats-card {
  display: flex;
  background: linear-gradient(135deg, rgba(99,102,241,0.15), rgba(139,92,246,0.1));
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 20px;
  border: 1px solid rgba(99,102,241,0.2);
}
.stat-item { flex: 1; text-align: center; }
.stat-value { font-size: 24px; font-weight: 700; background: linear-gradient(135deg, #6366f1, #8b5cf6); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
.stat-label { font-size: 11px; color: #94a3b8; margin-top: 2px; }
.stat-divider { width: 1px; background: rgba(148,163,184,0.2); margin: 0 12px; }

.section-title { font-size: 11px; font-weight: 600; color: #64748b; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 10px; }
.cat-list { display: flex; flex-direction: column; gap: 4px; }
.cat-item {
  display: flex; align-items: center; padding: 10px 12px; border-radius: 10px; cursor: pointer;
  transition: all 0.2s;
}
.cat-item:hover { background: rgba(99,102,241,0.1); }
.cat-item.active { background: rgba(99,102,241,0.15); border: 1px solid rgba(99,102,241,0.3); }
.cat-icon {
  width: 32px; height: 32px; border-radius: 8px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; margin-right: 10px;
}
.cat-info { flex: 1; min-width: 0; }
.cat-name { font-size: 13px; font-weight: 500; color: #e2e8f0; }
.cat-count { font-size: 11px; color: #64748b; }
.cat-arrow { color: #64748b; }

.tag-cloud { display: flex; flex-wrap: wrap; gap: 6px; }
.tag-chip { cursor: pointer; transition: all 0.2s; }
.tag-chip.activeTag { background: rgba(99,102,241,0.3) !important; }

.main-area {
  background: linear-gradient(180deg, #0a0e1a 0%, #0f172a 100%);
  padding: 16px;
}
.overview-panel {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  margin-bottom: 24px;
}
@media (max-width: 768px) {
  .overview-panel { grid-template-columns: 1fr; }
}
.chart-wrap {
  background: rgba(17,24,39,0.6);
  border-radius: 16px;
  padding: 16px;
  border: 1px solid rgba(99,102,241,0.1);
  backdrop-filter: blur(10px);
}
.chart-canvas { width: 100%; height: 200px; }

.tools-header { margin-bottom: 16px; }
.section-heading {
  display: flex; align-items: center; font-size: 18px; font-weight: 600;
}
.count-badge {
  margin-left: 8px; background: rgba(99,102,241,0.2); color: #a5b4fc;
  padding: 2px 10px; border-radius: 12px; font-size: 12px;
}

.empty-state {
  text-align: center; padding: 80px 20px; color: #64748b;
}
.empty-text { margin: 16px 0; font-size: 14px; }

.tools-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 16px;
}
.tools-list { background: rgba(17,24,39,0.4); border-radius: 12px; }
.tool-list-item { border-bottom: 1px solid rgba(148,163,184,0.08); }
.list-cat-icon { width: 36px; height: 36px; border-radius: 8px; display: flex; align-items: center; justify-content: center; }
.list-title { font-weight: 500; }
.list-sub { font-size: 12px; color: #64748b; }
.list-actions { display: flex; align-items: center; gap: 4px; }

.mindmap-wrap { height: calc(100vh - 220px); min-height: 400px; background: rgba(17,24,39,0.4); border-radius: 16px; overflow: hidden; }
.mindmap-canvas { width: 100%; height: 100%; }
</style>
