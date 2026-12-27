<script setup>
import { ref, watch } from 'vue'
import { UiDialog, UiButton } from './ui'

const props = defineProps({
  show: { type: Boolean, default: false },
  nodeName: { type: String, default: '' },
  nodeOid: { type: String, default: '' },
  folders: { type: Array, default: () => [] },
  selectedKey: { type: String, default: 'bookmarks' }
})

const emit = defineEmits(['update:show', 'confirm', 'create-folder'])

const selection = ref(props.selectedKey || 'bookmarks')

watch(() => props.selectedKey, (value) => {
  selection.value = value || 'bookmarks'
})

watch(() => props.show, (visible) => {
  if (visible) {
    selection.value = props.selectedKey || 'bookmarks'
  }
})

const closeModal = () => {
  emit('update:show', false)
}

const confirm = () => {
  emit('confirm', selection.value || 'bookmarks')
}

const createFolder = () => {
  emit('create-folder', selection.value || 'bookmarks')
}
</script>

<template>
  <UiDialog
    :open="show"
    title="Add bookmark"
    @update:open="(val) => emit('update:show', val)"
  >
    <div class="space-y-4">
      <div class="rounded-xl border border-border bg-surface-container px-3.5 py-2.5">
        <div class="truncate text-sm font-semibold text-surface-foreground" :title="nodeName">
          {{ nodeName || 'Unnamed OID' }}
        </div>
        <div v-if="nodeOid" class="mt-0.5 break-all font-mono text-xs text-muted">
          {{ nodeOid }}
        </div>
      </div>

      <div class="space-y-2">
        <label for="bookmark-folder-select" class="block text-xs font-semibold uppercase tracking-wider text-muted">
          Folder
        </label>
        <select
          id="bookmark-folder-select"
          v-model="selection"
          class="folder-select h-9 w-full rounded-lg border border-border bg-surface px-3 text-sm text-surface-foreground transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
        >
          <option v-for="option in folders" :key="option.key" :value="option.key">
            {{ option.label }}
          </option>
        </select>
        <UiButton variant="outline" size="sm" @click="createFolder">
          <UiIcon name="create_new_folder" class="text-[16px]" />
          <span>New folder</span>
        </UiButton>
      </div>
    </div>

    <template #footer>
      <UiButton variant="ghost" size="sm" @click="closeModal">Cancel</UiButton>
      <UiButton variant="primary" size="sm" @click="confirm">Add</UiButton>
    </template>
  </UiDialog>
</template>
