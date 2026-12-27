<script setup>
import {
  SelectRoot,
  SelectTrigger,
  SelectValue,
  SelectPortal,
  SelectContent,
  SelectViewport,
  SelectItem,
  SelectItemText,
  SelectItemIndicator,
} from 'reka-ui'
import { cn } from '@/utils/cn'

const props = defineProps({
  modelValue: {
    type: String,
    default: '',
  },
  options: {
    type: Array,
    default: () => [],
  },
  label: {
    type: String,
    default: '',
  },
  placeholder: {
    type: String,
    default: 'Select...',
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  class: {
    type: [String, Array, Object],
    default: '',
  },
})

const emit = defineEmits(['update:modelValue', 'change'])

const handleUpdate = (val) => {
  emit('update:modelValue', val)
  emit('change', val)
}
</script>

<template>
  <div class="relative inline-flex items-center">
    <span
      v-if="label"
      class="pointer-events-none absolute -top-2 left-2.5 z-10 rounded bg-surface-container px-1 text-[10px] font-semibold uppercase tracking-wider text-muted"
    >
      {{ label }}
    </span>
    <SelectRoot :model-value="modelValue" :disabled="disabled" @update:model-value="handleUpdate">
      <SelectTrigger
        :aria-label="label || placeholder"
        :class="
          cn(
            'inline-flex h-9 min-w-[132px] items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 text-sm font-medium text-surface-foreground transition-colors duration-150 cursor-pointer',
            'hover:border-outline/70 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25',
            'disabled:cursor-not-allowed disabled:opacity-50',
            props.class
          )
        "
      >
        <SelectValue :placeholder="placeholder" />
        <UiIcon name="expand_more" class="text-[18px] text-muted shrink-0" />
      </SelectTrigger>

      <SelectPortal>
        <SelectContent
          position="popper"
          :side-offset="6"
          class="ui-popover-enter z-[1000] min-w-[var(--reka-select-trigger-width)] overflow-hidden rounded-xl border border-border bg-surface shadow-ds-lg"
        >
          <SelectViewport class="p-1">
            <SelectItem
              v-for="option in options"
              :key="option.value"
              :value="option.value"
              class="relative flex cursor-pointer select-none items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-sm text-surface-foreground outline-none transition-colors data-[highlighted]:bg-surface-high data-[state=checked]:bg-primary-soft/60 data-[state=checked]:text-primary-soft-foreground data-[state=checked]:font-semibold"
            >
              <SelectItemText>{{ option.label }}</SelectItemText>
              <SelectItemIndicator class="flex items-center">
                <UiIcon name="check" class="text-[16px] text-primary" />
              </SelectItemIndicator>
            </SelectItem>
          </SelectViewport>
        </SelectContent>
      </SelectPortal>
    </SelectRoot>
  </div>
</template>
