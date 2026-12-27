<script setup>
/**
 * @vue-component
 * @description A themed toast notification component backed by semantic design tokens.
 *
 * @vue-prop {Object} notification - Notification payload ({ message, type }).
 * @vue-event {void} close - Emitted when the notification should be dismissed.
 */
import { onMounted, onBeforeUnmount, computed } from 'vue'
import UiIcon from './ui/UiIcon.vue'

const props = defineProps({
  notification: {
    type: Object,
    required: true,
  },
})

const emit = defineEmits(['close'])

let dismissTimer = null
onMounted(() => {
  dismissTimer = setTimeout(() => emit('close'), 5000)
})
onBeforeUnmount(() => {
  if (dismissTimer) clearTimeout(dismissTimer)
})

const iconName = computed(() => {
  const map = {
    success: 'check_circle',
    error: 'error',
    warning: 'warning',
    info: 'info',
  }
  return map[props.notification.type] || 'info'
})

const variantClass = computed(() => {
  switch (props.notification.type) {
    case 'success':
      return 'toast--success border-success/40 bg-success-soft text-success'
    case 'error':
      return 'toast--error border-danger/40 bg-danger-soft text-danger-soft-foreground'
    case 'warning':
      return 'toast--warning border-warning/40 bg-warning-soft text-warning'
    default:
      return 'toast--info border-primary/40 bg-primary-soft text-primary-soft-foreground'
  }
})
</script>

<template>
  <div
    role="status"
    class="toast ui-popover-enter mt-3 flex items-center gap-3 rounded-xl border px-4 py-3 text-sm shadow-ds-md"
    :class="variantClass"
  >
    <UiIcon :name="iconName" :size="18" class="shrink-0" />
    <p class="m-0 flex-1 leading-snug">{{ notification.message }}</p>
    <button
      type="button"
      aria-label="Close notification"
      class="close-btn inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md opacity-70 transition-opacity hover:opacity-100"
      @click="emit('close')"
    >
      <UiIcon name="close" :size="15" />
    </button>
  </div>
</template>
