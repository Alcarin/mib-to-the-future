<script setup>
import { ref, watch } from 'vue'
import { UiDialog, UiInput, UiButton } from './ui'

const props = defineProps({
  show: { type: Boolean, default: false },
  title: { type: String, default: 'New folder' },
  confirmLabel: { type: String, default: 'Create' },
  defaultName: { type: String, default: '' }
})

const emit = defineEmits(['update:show', 'confirm'])

const name = ref(props.defaultName)
const errorMessage = ref('')

watch(() => props.defaultName, (value) => {
  name.value = value || ''
  errorMessage.value = ''
})

watch(() => props.show, (visible) => {
  if (visible) {
    name.value = props.defaultName || ''
    errorMessage.value = ''
  }
})

const closeModal = () => {
  emit('update:show', false)
}

const confirm = () => {
  const trimmed = (name.value || '').trim()
  if (!trimmed) {
    errorMessage.value = 'Name is required'
    return
  }
  emit('confirm', trimmed)
}
</script>

<template>
  <UiDialog
    :open="show"
    :title="title"
    @update:open="(val) => emit('update:show', val)"
  >
    <div class="space-y-1.5">
      <UiInput
        v-model="name"
        label="Folder name"
        placeholder="e.g. Core Routers"
        autofocus
        @keydown.enter="confirm"
      />
      <p v-if="errorMessage" class="text-xs font-medium text-danger">{{ errorMessage }}</p>
    </div>

    <template #footer>
      <UiButton variant="ghost" size="sm" @click="closeModal">Cancel</UiButton>
      <UiButton variant="primary" size="sm" @click="confirm">{{ confirmLabel }}</UiButton>
    </template>
  </UiDialog>
</template>
