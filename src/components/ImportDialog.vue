<template>
  <v-dialog v-model="dialog" max-width="600" persistent :close-on-content-click="false">
    <v-card class="dialog-card">
      <v-card-title class="dialog-title">
        <v-icon class="mr-2">mdi-import</v-icon>
        批量导入工具
      </v-card-title>

      <v-card-text>
        <div class="import-area">
          <!-- JSON 导入 -->
          <div class="import-section">
            <div class="section-label">方式 1：JSON 粘贴</div>
            <v-textarea
              v-model="jsonInput"
              rows="8"
              placeholder='[{"name":"VS Code","url":"https://code.visualstudio.com","description":"编辑器"}]'
              density="compact"
              outlined
              hide-details="auto"
              class="json-input"
            />
            <v-btn color="primary" variant="tonal" size="small" @click="tryParseJson">
              <v-icon size="16" class="mr-1">mdi-play</v-icon> 解析预览
            </v-btn>
          </div>

          <v-divider class="my-4" />

          <!-- 文件导入 -->
          <div class="import-section">
            <div class="section-label">方式 2：文件导入（.json / .csv）</div>
            <label class="file-drop" :class="{ 'has-file': file }">
              <input type="file" accept=".json,.csv" @change="onFileSelect" hidden />
              <div v-if="!file" class="drop-content">
                <v-icon size="40" color="primary">mdi-cloud-upload-outline</v-icon>
                <div class="drop-text">点击或拖拽文件到此处</div>
                <div class="drop-hint">支持 .json 和 .csv 格式</div>
              </div>
              <div v-else class="file-info">
                <v-icon color="success">mdi-file-document</v-icon>
                <span>{{ file.name }}</span>
                <span class="file-size">{{ (file.size / 1024).toFixed(1) }} KB</span>
              </div>
            </label>
          </div>

          <v-divider class="my-4" />

          <!-- 预览 -->
          <div v-if="preview.length" class="preview-section">
            <div class="section-label">
              预览 <span class="count-badge">{{ preview.length }}</span> 个工具
            </div>
            <div class="preview-list">
              <div v-for="(item, i) in preview.slice(0, 10)" :key="i" class="preview-item">
                <v-icon size="16" color="primary">mdi-tool</v-icon>
                <span class="p-name">{{ item.name }}</span>
                <v-chip size="x-small" variant="tonal" :color="getCatColor(item.category)">{{ getCatName(item.category) }}</v-chip>
              </div>
              <div v-if="preview.length > 10" class="preview-more">还有 {{ preview.length - 10 }} 个...</div>
            </div>
          </div>

          <!-- CSV 模板说明 -->
          <div class="hint-box">
            <v-icon size="18" class="mr-1" color="info">mdi-information-outline</v-icon>
            <span>CSV 格式：<code>name,category,description,url,tags</code>（分类可留空，系统自动识别）</span>
          </div>
        </div>
      </v-card-text>

      <v-card-actions class="dialog-actions">
        <v-spacer />
        <v-btn variant="tonal" @click="cancel">取消</v-btn>
        <v-btn color="primary" @click="doImport" :disabled="!preview.length" :loading="loading">
          确认导入 {{ preview.length }} 个
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup>
import { ref, watch } from 'vue';

const props = defineProps({ modelValue: Boolean, categories: Array, token: String });
const emit = defineEmits(['update:modelValue', 'imported']);

const dialog = ref(false);
const jsonInput = ref('');
const file = ref(null);
const preview = ref([]);
const loading = ref(false);

watch(() => props.modelValue, v => { dialog.value = v; if (v) { jsonInput.value = ''; file.value = null; preview.value = []; } });
watch(dialog, v => emit('update:modelValue', v));

function onFileSelect(e) {
  const f = e.target.files?.[0];
  if (!f) return;
  file.value = f;
  const reader = new FileReader();
  reader.onload = () => {
    const text = reader.result;
    if (f.name.endsWith('.json')) {
      try {
        const arr = JSON.parse(text);
        if (Array.isArray(arr)) preview.value = arr.map(normalizeItem);
      } catch (err) {
        alert('JSON 解析失败：' + err.message);
      }
    } else if (f.name.endsWith('.csv')) {
      preview.value = parseCSV(text).map(normalizeItem);
    }
  };
  reader.readAsText(f);
}

function tryParseJson() {
  const raw = jsonInput.value.trim();
  if (!raw) return;
  try {
    const arr = JSON.parse(raw);
    preview.value = (Array.isArray(arr) ? arr : [arr]).map(normalizeItem);
  } catch (err) {
    alert('JSON 解析失败：' + err.message);
  }
}

function parseCSV(text) {
  const lines = text.split('\n').filter(l => l.trim());
  if (lines.length < 2) return [];
  const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
  return lines.slice(1).map(line => {
    const cols = line.split(',').map(c => c.trim());
    const obj = {};
    headers.forEach((h, i) => obj[h] = cols[i] || '');
    return obj;
  });
}

function normalizeItem(item) {
  return {
    name: item.name || item.名称 || '',
    category: item.category || item.分类 || '',
    description: item.description || item.描述 || '',
    url: item.url || item.链接 || '',
    tags: (item.tags || '').split(/[,，]/).filter(Boolean),
    source: 'import'
  };
}

function getCatName(id) { return props.categories.find(c => c.id === id)?.name || '自动'; }
function getCatColor(id) { return props.categories.find(c => c.id === id)?.color || '#64748b'; }

function cancel() { dialog.value = false; }

async function doImport() {
  if (!preview.value.length) return;
  loading.value = true;
  try {
    const res = await fetch('/api/tools', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${props.token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ action: 'import', items: preview.value })
    });
    const data = await res.json();
    if (data.ok) {
      alert(`成功导入 ${data.total} 个工具！`);
      dialog.value = false;
      emit('imported');
    }
  } catch (e) {
    alert('导入失败：' + e.message);
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.dialog-card { background: rgba(17,24,39,0.95) !important; backdrop-filter: blur(20px); }
.dialog-title { font-weight: 600; background: linear-gradient(135deg, #6366f1, #06b6d4); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
.dialog-actions { padding: 16px 24px; border-top: 1px solid rgba(148,163,184,0.1); }

.section-label { font-size: 12px; font-weight: 600; color: #94a3b8; margin-bottom: 8px; text-transform: uppercase; letter-spacing: 1px; }
.count-badge { background: rgba(99,102,241,0.2); color: #a5b4fc; padding: 2px 8px; border-radius: 10px; font-size: 11px; margin-left: 4px; }
.json-input :deep(.v-field) { font-family: 'Consolas', monospace !important; }

.file-drop {
  border: 2px dashed rgba(99,102,241,0.3);
  border-radius: 12px;
  padding: 32px;
  text-align: center;
  cursor: pointer;
  transition: all 0.2s;
  display: block;
}
.file-drop:hover { border-color: rgba(99,102,241,0.6); background: rgba(99,102,241,0.05); }
.drop-content { color: #64748b; }
.drop-text { margin-top: 8px; color: #94a3b8; font-weight: 500; }
.drop-hint { font-size: 12px; margin-top: 4px; }
.file-info { display: flex; align-items: center; gap: 8px; color: #10b981; }
.file-size { font-size: 12px; color: #64748b; }

.preview-list { max-height: 180px; overflow-y: auto; }
.preview-item { display: flex; align-items: center; gap: 8px; padding: 6px 10px; border-radius: 6px; font-size: 13px; }
.preview-item:nth-child(odd) { background: rgba(99,102,241,0.05); }
.p-name { flex: 1; color: #e2e8f0; }
.preview-more { text-align: center; color: #64748b; font-size: 12px; padding: 8px; }

.hint-box {
  display: flex; align-items: center;
  background: rgba(59,130,246,0.1); border: 1px solid rgba(59,130,246,0.2);
  border-radius: 8px; padding: 10px 12px; font-size: 12px; color: #94a3b8;
}
.hint-box code { background: rgba(148,163,184,0.15); padding: 2px 6px; border-radius: 4px; font-size: 11px; }
</style>
