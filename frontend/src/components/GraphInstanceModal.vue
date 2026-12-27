<script setup>
/**
 * @vue-component
 * @description Modal dialog requesting the instance identifier needed to poll a tabular OID column.
 *
 * @vue-prop {boolean} show - Controls visibility of the modal.
 * @vue-prop {object|null} node - The node metadata for which we are requesting an instance.
 *
 * @vue-event {void} cancel - Emitted when the user cancels the dialog.
 * @vue-event {string} confirm - Emitted with the selected instance identifier when the user confirms.
 */
import { ref, watch, computed } from 'vue'
import { UiDialog, UiInput, UiButton } from './ui'

const props = defineProps({
  show: {
    type: Boolean,
    default: false
  },
  node: {
    type: Object,
    default: () => null
  }
})

const emit = defineEmits(['cancel', 'confirm'])

const instanceId = ref('')
const errorMessage = ref('')

const nodeName = computed(() => props.node?.name || props.node?.oid || '')
const baseOid = computed(() => props.node?.oid || '')

watch(
  () => props.show,
  (visible) => {
    if (visible) {
      instanceId.value = ''
      errorMessage.value = ''
    }
  }
)

const close = () => {
  emit('cancel')
}

const handleConfirm = () => {
  const trimmed = instanceId.value.trim()
  if (!trimmed) {
    errorMessage.value = 'Instance ID is required.'
    return
  }
  errorMessage.value = ''
  emit('confirm', trimmed)
}

const handleKeyDown = (event) => {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault()
    handleConfirm()
  } else if (event.key === 'Escape') {
    event.preventDefault()
    close()
  }
}
</script>

<template>
  <UiDialog
    :open="show"
    title="Select table instance"
    class="max-w-lg"
    @update:open="(val) => { if (!val) close() }"
  >
    <div class="space-y-4" @keydown="handleKeyDown">
      <p class="text-sm leading-relaxed text-muted">
        Choose the table instance to poll for <strong class="font-semibold text-surface-foreground">{{ nodeName }}</strong>.
        Provide the numeric index (for example
        <code class="rounded bg-surface-highest px-1.5 py-0.5 font-mono text-xs text-surface-foreground">2</code>
        or
        <code class="rounded bg-surface-highest px-1.5 py-0.5 font-mono text-xs text-surface-foreground">2.10</code>)
        that identifies the row.
      </p>

      <div class="space-y-1.5">
        <UiInput
          v-model="instanceId"
          label="Instance ID"
          mono
          placeholder="e.g. 2 or 2.10"
          @keydown.enter.stop.prevent="handleConfirm"
        >
          <template #leading>
            <UiIcon name="data_object" class="text-[17px]" />
          </template>
        </UiInput>
        <p v-if="errorMessage" class="text-xs font-medium text-danger">{{ errorMessage }}</p>
      </div>

      <p class="text-xs text-muted">
        Base OID:
        <code class="rounded bg-surface-highest px-1.5 py-0.5 font-mono text-xs text-surface-foreground">{{ baseOid }}</code>
      </p>
    </div>

    <template #footer>
      <UiButton variant="ghost" size="sm" @click="close">Cancel</UiButton>
      <UiButton variant="primary" size="sm" @click="handleConfirm">Continue</UiButton>
    </template>
  </UiDialog>
</template>
