<script setup>
import { computed } from 'vue'
import { cn } from '@/utils/cn'

defineOptions({ inheritAttrs: false })

const props = defineProps({
  modelValue: {
    type: [String, Number],
    default: '',
  },
  label: {
    type: String,
    default: '',
  },
  type: {
    type: String,
    default: 'text',
  },
  placeholder: {
    type: String,
    default: '',
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  autocomplete: {
    type: String,
    default: 'off',
  },
  mono: {
    type: Boolean,
    default: false,
  },
  class: {
    type: [String, Array, Object],
    default: '',
  },
})

const emit = defineEmits(['update:modelValue', 'input', 'focus', 'blur', 'keydown'])

const inputClasses = computed(() =>
  cn(
    'w-full h-9 rounded-lg border border-border bg-surface text-sm text-surface-foreground placeholder:text-muted/70 transition-colors duration-150',
    'hover:border-outline/70 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25',
    'disabled:cursor-not-allowed disabled:opacity-50',
    props.mono && 'font-mono text-[13px] tracking-tight',
    props.class
  )
)

const onInput = (event) => {
  emit('update:modelValue', event.target.value)
  emit('input', event)
}
</script>

<template>
  <div class="relative flex items-center w-full">
    <span
      v-if="label"
      class="pointer-events-none absolute -top-2 left-2.5 z-10 rounded bg-surface-container px-1 text-[10px] font-semibold uppercase tracking-wider text-muted"
    >
      {{ label }}
    </span>
    <span v-if="$slots.leading" class="pointer-events-none absolute left-2.5 flex items-center text-muted">
      <slot name="leading" />
    </span>
    <input
      v-bind="$attrs"
      :type="type"
      :value="modelValue"
      :placeholder="placeholder"
      :disabled="disabled"
      :autocomplete="autocomplete"
      :class="[
        inputClasses,
        $slots.leading ? 'pl-8' : 'pl-3',
        $slots.trailing ? 'pr-9' : 'pr-3',
      ]"
      @input="onInput"
      @focus="emit('focus', $event)"
      @blur="emit('blur', $event)"
      @keydown="emit('keydown', $event)"
    />
    <span v-if="$slots.trailing" class="absolute right-1 flex items-center">
      <slot name="trailing" />
    </span>
  </div>
</template>
