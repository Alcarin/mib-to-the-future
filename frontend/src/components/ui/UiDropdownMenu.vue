<script setup>
import {
  DropdownMenuRoot,
  DropdownMenuTrigger,
  DropdownMenuPortal,
  DropdownMenuContent,
} from 'reka-ui'

defineProps({
  align: {
    type: String,
    default: 'start',
  },
  sideOffset: {
    type: Number,
    default: 6,
  },
})
</script>

<template>
  <DropdownMenuRoot>
    <DropdownMenuTrigger as-child>
      <slot name="trigger" />
    </DropdownMenuTrigger>
    <DropdownMenuPortal>
      <DropdownMenuContent
        :align="align"
        :side-offset="sideOffset"
        class="ui-popover-enter z-[1000] min-w-[180px] rounded-xl border border-border bg-surface p-1 text-surface-foreground shadow-ds-lg"
      >
        <slot />
      </DropdownMenuContent>
    </DropdownMenuPortal>
  </DropdownMenuRoot>
</template>
