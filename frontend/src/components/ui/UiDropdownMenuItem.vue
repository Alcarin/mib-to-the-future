<script setup>
import { DropdownMenuItem } from 'reka-ui'

defineProps({
  disabled: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['select'])
</script>

<template>
  <DropdownMenuItem
    :disabled="disabled"
    class="flex cursor-pointer select-none items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-surface-foreground outline-none transition-colors data-[highlighted]:bg-surface-high data-[disabled]:pointer-events-none data-[disabled]:opacity-50"
    @select="emit('select', $event)"
  >
    <slot />
  </DropdownMenuItem>
</template>
