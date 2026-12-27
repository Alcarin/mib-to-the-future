<script setup>
import {
  DialogRoot,
  DialogPortal,
  DialogOverlay,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogClose,
} from 'reka-ui'
import { cn } from '@/utils/cn'

const props = defineProps({
  open: {
    type: Boolean,
    default: false,
  },
  title: {
    type: String,
    default: '',
  },
  description: {
    type: String,
    default: '',
  },
  class: {
    type: [String, Array, Object],
    default: '',
  },
})

const emit = defineEmits(['update:open'])
</script>

<template>
  <DialogRoot :open="open" @update:open="emit('update:open', $event)">
    <DialogPortal>
      <DialogOverlay
        class="ui-overlay-enter fixed inset-0 z-[1000] bg-black/50 backdrop-blur-[2px]"
      />
      <DialogContent
        :class="
          cn(
            'ui-popover-enter fixed left-1/2 top-1/2 z-[1001] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-border bg-surface text-surface-foreground shadow-ds-lg focus:outline-none',
            props.class
          )
        "
      >
        <div class="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
          <div class="min-w-0">
            <DialogTitle v-if="title" class="text-base font-semibold tracking-tight text-surface-foreground">
              {{ title }}
            </DialogTitle>
            <DialogDescription v-if="description" class="mt-0.5 text-xs text-muted">
              {{ description }}
            </DialogDescription>
            <DialogDescription v-else class="sr-only">
              {{ title || 'Dialog' }}
            </DialogDescription>
          </div>
          <DialogClose
            aria-label="Close"
            class="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-high hover:text-surface-foreground cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
          >
            <UiIcon name="close" class="text-[18px]" />
          </DialogClose>
        </div>

        <div class="px-5 py-4">
          <slot />
        </div>

        <div v-if="$slots.footer" class="flex items-center justify-end gap-2 border-t border-border bg-surface-low/60 px-5 py-3 rounded-b-2xl">
          <slot name="footer" />
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>
