<template>
  <v-app>
    <!-- 顶栏 -->
    <v-app-bar color="surface" density="compact" height="56" class="top-bar" :elevation="1">
      <div class="bar-left">
        <v-btn icon @click="sidebarOpen = !sidebarOpen" class="d-block d-md-none">
          <v-icon>mdi-menu</v-icon>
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
        <v-btn icon @click="$emit('logout')" title="退出">
          <v-icon>mdi-logout</v-icon>
        </v-btn>
      </div>
    </v-app-bar>

    <!-- 侧边栏（移动端抽屉） -->
    <v-navigation-drawer
      :model-value="sidebarOpen"
      @update:model-value="sidebarOpen = $event"
      location="left"
      width="260"
      permanent
      class="side-bar"
      :class="{ 'd-none d-md-flex': !sidebarOpen }"
    >
      <div class="side-content">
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
  </v-app>
</template>

<script setup>import { ref, computed, onMounted, nextTick, watch, defineAsyncComponent } from 'vue';
import * as echarts from 'echarts';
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
// DOM refs
const pieChartRef = ref(null);
const tagChartRef = ref(null);
const mindmapRef = ref(null);
let pieChart = null;
let tagChart = null;
let mindmapChart = null;
// API
async function apiFetch(path, opts = {}) {
 const res = await fetch(`/api${path}`, {
 ...opts,
 headers: {
 'Authorization': `Bearer ${props.token}`,
 'Content-Type': 'application/json',
 ...(opts.headers || {})
 }
 });
 return res.json();
}
async function loadData() {
 const data = await apiFetch('/tools');
 if (data.ok) {
 tools.value = data.tools || [];
 categories.value = data.categories || [];
 await nextTick();
 renderCharts();
 }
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
 const res = await apiFetch('/tools', {
 method: 'POST',
 body: JSON.stringify({ action, ...(action === 'update' ? { id: payload.id, updates: payload } : payload) })
 });
 if (res.ok) {
 showAddDialog.value = false;
 editingTool.value = null;
 await loadData();
 }
}
async function confirmDelete(tool) {
 if (!confirm(`确定删除工具 "${tool.name}"？此操作将创建版本快照，可恢复。`))
 return;
 const res = await apiFetch('/tools', {
 method: 'POST',
 body: JSON.stringify({ action: 'delete', id: tool.id })
 });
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
  background: rgba(17,24,39,0.6) !important;
  border-right: 1px solid rgba(99,102,241,0.1) !important;
}
.side-content { padding: 16px; }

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
