<template>
  <v-dialog v-model="dialog" max-width="500" persistent :close-on-content-click="false">
    <v-card class="dialog-card">
      <v-card-title class="dialog-title">
        <v-icon class="mr-2">{{ form.id ? 'mdi-pencil' : 'mdi-plus-circle' }}</v-icon>
        {{ form.id ? '编辑工具' : '添加工具' }}
      </v-card-title>

      <v-card-text>
        <v-form>
          <v-text-field
            v-model="form.name"
            label="工具名称 *"
            placeholder="例如：VS Code"
            density="comfortable"
            outlined
            hide-details="auto"
          />

          <v-row>
            <v-col cols="8">
              <v-select
                v-model="form.category"
                :items="categories"
                item-title="name"
                item-value="id"
                label="分类"
                density="comfortable"
                outlined
                hide-details="auto"
              />
            </v-col>
            <v-col cols="4">
              <v-select
                v-model="form.rating"
                :items="[0,1,2,3,4,5]"
                label="评分"
                density="comfortable"
                outlined
                hide-details="auto"
                return-object
              >
                <template #item="{ props: itemProps, item }">
                  <v-list-item v-bind="itemProps">
                    <v-list-item-title>
                      <span v-for="n in 5" :key="n" class="star" :class="{ active: n <= item }">★</span>
                    </v-list-item-title>
                  </v-list-item>
                </template>
              </v-select>
            </v-col>
          </v-row>

          <v-text-field
            v-model="form.url"
            label="链接"
            placeholder="https://..."
            prepend-inner-icon="mdi-link"
            density="comfortable"
            outlined
            hide-details="auto"
          />

          <v-textarea
            v-model="form.description"
            label="描述"
            placeholder="简要介绍..."
            rows="3"
            density="comfortable"
            outlined
            hide-details="auto"
          />

          <v-text-field
            v-model="tagsInput"
            label="标签"
            placeholder="用逗号分隔，如：开发,编辑器,免费"
            density="comfortable"
            outlined
            hide-details="auto"
            hint="按 Enter 或逗号添加标签"
            @keydown.enter="addTag"
          >
            <template #append>
              <v-btn icon @click="addTag">
                <v-icon>mdi-plus</v-icon>
              </v-btn>
            </template>
          </v-text-field>

          <div class="tags-area" v-if="form.tags?.length">
            <v-chip
              v-for="(tag, i) in form.tags"
              :key="i"
              closable
              @click:close="removeTag(i)"
              size="small"
              variant="tonal"
              color="primary"
              class="mr-2 mb-2"
            >{{ tag }}</v-chip>
          </div>
        </v-form>
      </v-card-text>

      <v-card-actions class="dialog-actions">
        <v-spacer />
        <v-btn variant="tonal" @click="cancel">取消</v-btn>
        <v-btn color="primary" @click="save" :disabled="!form.name">保存</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup>
import { watch, reactive, ref } from 'vue';

const props = defineProps({
  modelValue: Boolean,
  tool: Object,
  categories: Array
});
const emit = defineEmits(['update:modelValue', 'save']);

const dialog = ref(false);
const form = reactive({
  id: '',
  name: '',
  category: 'software',
  description: '',
  url: '',
  icon: '',
  tags: [],
  rating: 0
});
const tagsInput = ref('');

watch(() => props.modelValue, (v) => {
  dialog.value = v;
  if (v) {
    if (props.tool) {
      Object.assign(form, props.tool);
    } else {
      Object.assign(form, {
        id: '', name: '', category: 'software', description: '', url: '', icon: '', tags: [], rating: 0
      });
    }
  }
});

watch(dialog, (v) => emit('update:modelValue', v));

function addTag() {
  const raw = tagsInput.value.trim();
  if (!raw) return;
  const tags = raw.split(/[,，]/).map(s => s.trim()).filter(Boolean);
  for (const t of tags) {
    if (!form.tags.includes(t)) form.tags.push(t);
  }
  tagsInput.value = '';
}

function removeTag(i) { form.tags.splice(i, 1); }

function cancel() { dialog.value = false; }

function save() {
  if (!form.name.trim()) return;
  const payload = {
    ...form,
    name: form.name.trim(),
    tags: [...form.tags],
    rating: typeof form.rating === 'object' ? form.rating.rating ?? Number(form.rating) : Number(form.rating) || 0
  };
  emit('save', payload);
}
</script>

<style scoped>
.dialog-card { background: rgba(17,24,39,0.95) !important; backdrop-filter: blur(20px); }
.dialog-title { font-weight: 600; background: linear-gradient(135deg, #6366f1, #8b5cf6); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
.dialog-actions { padding: 16px 24px; border-top: 1px solid rgba(148,163,184,0.1); }
.tags-area { margin-top: 8px; }
.star { color: #334155; font-size: 14px; }
.star.active { color: #f59e0b; }
</style>
