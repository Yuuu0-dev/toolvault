<template>
  <v-card class="tool-card" elevation="2" rounded="xl">
    <div class="card-header" :style="{ borderColor: (category?.color || '#64748b') + '40' }">
      <div class="cat-badge" :style="{ background: (category?.color || '#64748b') + '20', color: category?.color || '#94a3b8' }">
        <v-icon size="16">{{ category?.icon || 'mdi-tool' }}</v-icon>
      </div>
      <v-menu offset-y>
        <template #activator="{ props: menuProps }">
          <v-btn icon size="small" v-bind="menuProps" class="more-btn">
            <v-icon size="18">mdi-dots-vertical</v-icon>
          </v-btn>
        </template>
        <v-list>
          <v-list-item @click="$emit('edit', tool)">
            <template #prepend><v-icon size="18">mdi-pencil-outline</v-icon></template>
            <v-list-item-title>编辑</v-list-item-title>
          </v-list-item>
          <v-list-item @click="$emit('delete', tool)">
            <template #prepend><v-icon size="18" color="#ef4444">mdi-delete-outline</v-icon></template>
            <v-list-item-title class="text-red-400">删除</v-list-item-title>
          </v-list-item>
        </v-list>
      </v-menu>
    </div>

    <div class="card-body">
      <h3 class="tool-name">{{ tool.name }}</h3>
      <p class="tool-desc">{{ tool.description || '暂无描述' }}</p>
    </div>

    <div class="card-tags" v-if="tool.tags?.length">
      <v-chip
        v-for="tag in tool.tags.slice(0, 3)"
        :key="tag"
        size="x-small"
        variant="tonal"
        color="surface-variant"
        class="tag-item"
      >{{ tag }}</v-chip>
      <span v-if="tool.tags.length > 3" class="tag-more">+{{ tool.tags.length - 3 }}</span>
    </div>

    <div class="card-footer">
      <span class="date">{{ formatDate(tool.addedAt) }}</span>
      <v-btn
        v-if="tool.url"
        variant="tonal"
        size="small"
        color="primary"
        density="compact"
        href="javascript:void(0)"
        @click="tool.url && window.open(tool.url, '_blank')"
      >
        <v-icon size="14" class="mr-1">mdi-open-in-new</v-icon>
        打开
      </v-btn>
    </div>
  </v-card>
</template>

<script setup>
defineProps({ tool: Object, category: Object });
defineEmits(['edit', 'delete']);

function formatDate(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}
</script>

<style scoped>
.tool-card {
  background: rgba(17, 24, 39, 0.6) !important;
  border: 1px solid rgba(148,163,184,0.1);
  backdrop-filter: blur(10px);
  transition: all 0.25s ease;
  overflow: hidden;
}
.tool-card:hover {
  transform: translateY(-4px);
  border-color: rgba(99,102,241,0.4);
  box-shadow: 0 12px 40px -12px rgba(99,102,241,0.3);
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px 0;
  border-top: 3px solid transparent;
}

.cat-badge {
  width: 36px; height: 36px;
  border-radius: 10px;
  display: flex; align-items: center; justify-content: center;
}
.more-btn { color: #64748b; }
.more-btn:hover { color: #e2e8f0; }

.card-body { padding: 8px 16px 0; }
.tool-name {
  font-size: 15px; font-weight: 600; color: #e2e8f0;
  margin-bottom: 4px;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.tool-desc {
  font-size: 12px; color: #94a3b8;
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  min-height: 36px;
}

.card-tags {
  padding: 12px 16px 0;
  display: flex; flex-wrap: wrap; gap: 4px; align-items: center;
}
.tag-item { font-size: 11px; }
.tag-more { font-size: 11px; color: #64748b; margin-left: 4px; }

.card-footer {
  padding: 12px 16px 14px;
  display: flex; align-items: center; justify-content: space-between;
  border-top: 1px solid rgba(148,163,184,0.08);
  margin-top: 8px;
}
.date { font-size: 11px; color: #64748b; }
</style>
