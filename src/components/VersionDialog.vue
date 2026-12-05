<template>
  <v-dialog v-model="dialog" max-width="600" persistent :close-on-content-click="false">
    <v-card class="dialog-card">
      <v-card-title class="dialog-title">
        <v-icon class="mr-2">mdi-history</v-icon>
        版本历史
        <span class="count-chip">{{ versions.length }} 个快照</span>
      </v-card-title>

      <v-card-text>
        <div class="version-toolbar mb-4">
          <v-btn color="primary" size="small" variant="tonal" @click="createSnapshot" :loading="creating">
            <v-icon size="16" class="mr-1">mdi-camera</v-icon>
            创建当前快照
          </v-btn>
        </div>

        <div v-if="!versions.length" class="empty-history">
          <v-icon size="48" color="surface-variant">mdi-clock-outline</v-icon>
          <p>暂无版本快照</p>
          <span class="hint">每次增删改工具都会自动创建快照</span>
        </div>

        <v-timeline v-else dense>
          <v-timeline-item
            v-for="(v, i) in versions"
            :key="v.id"
            :location="i === 0 ? 'start' : 'end'"
            :size="i === 0 ? 16 : 10"
            :color="i === 0 ? 'primary' : 'surface-variant'"
          >
            <div class="version-entry">
              <div class="v-header">
                <span class="v-time">{{ formatTime(v.timestamp) }}</span>
                <v-chip v-if="i === 0" size="x-small" color="primary">最新</v-chip>
              </div>
              <div class="v-desc">{{ v.description }}</div>
              <div class="v-meta">{{ v.toolsCount }} 个工具</div>
              <div class="v-actions">
                <v-btn
                  v-if="i > 0"
                  size="small"
                  variant="tonal"
                  color="warning"
                  @click="restore(v)"
                  :disabled="restoring === v.id"
                >
                  <v-icon size="14" class="mr-1">mdi-undo</v-icon>
                  恢复到此版本
                </v-btn>
              </div>
            </div>
          </v-timeline-item>
        </v-timeline>
      </v-card-text>

      <v-card-actions class="dialog-actions">
        <v-spacer />
        <v-btn variant="tonal" @click="dialog = false">关闭</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup>
import { ref, watch, onMounted } from 'vue';

const props = defineProps({ modelValue: Boolean, token: String });
const emit = defineEmits(['update:modelValue', 'restored']);

const dialog = ref(false);
const versions = ref([]);
const creating = ref(false);
const restoring = ref(null);

watch(() => props.modelValue, v => { dialog.value = v; if (v) loadVersions(); });
watch(dialog, v => emit('update:modelValue', v));

onMounted(() => { if (props.token) loadVersions(); });

async function loadVersions() {
  const res = await fetch('/api/versions', {
    headers: { 'Authorization': `Bearer ${props.token}` }
  });
  const data = await res.json();
  if (data.ok) versions.value = data.versions || [];
}

async function createSnapshot() {
  creating.value = true;
  try {
    const res = await fetch('/api/versions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${props.token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ action: 'create', description: '手动快照' })
    });
    const data = await res.json();
    if (data.ok) {
      alert('快照创建成功！');
      await loadVersions();
    }
  } finally { creating.value = false; }
}

async function restore(v) {
  if (!confirm(`确定恢复到 ${formatTime(v.timestamp)} 的状态？当前数据会被覆盖（恢复操作本身也会创建快照）。`)) return;
  restoring.value = v.id;
  try {
    const res = await fetch('/api/versions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${props.token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ action: 'restore', id: v.id })
    });
    const data = await res.json();
    if (data.ok) {
      alert('已恢复！');
      emit('restored');
      dialog.value = false;
    }
  } finally { restoring.value = null; }
}

function formatTime(ts) {
  const d = new Date(ts);
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
</script>

<style scoped>
.dialog-card { background: rgba(17,24,39,0.95) !important; backdrop-filter: blur(20px); }
.dialog-title { font-weight: 600; background: linear-gradient(135deg, #f59e0b, #ef4444); -webkit-background-clip: text; -webkit-text-fill-color: transparent; display: flex; align-items: center; gap: 8px; }
.dialog-actions { padding: 16px 24px; border-top: 1px solid rgba(148,163,184,0.1); }

.count-chip {
  margin-left: 8px;
  font-size: 11px;
  background: rgba(245,158,11,0.2);
  color: #fbbf24;
  padding: 2px 8px;
  border-radius: 10px;
}

.version-toolbar { padding: 12px; background: rgba(99,102,241,0.05); border-radius: 8px; }

.empty-history { text-align: center; padding: 40px 20px; color: #64748b; }
.empty-history p { margin: 12px 0 4px; font-weight: 500; color: #94a3b8; }
.empty-history .hint { font-size: 12px; }

.version-entry { padding: 4px 0; }
.v-header { display: flex; align-items: center; gap: 8px; }
.v-time { font-weight: 600; color: #e2e8f0; }
.v-desc { color: #94a3b8; font-size: 13px; margin: 4px 0; }
.v-meta { color: #64748b; font-size: 12px; }
.v-actions { margin-top: 8px; }
</style>
