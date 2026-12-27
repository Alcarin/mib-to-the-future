<script setup>
import { computed } from 'vue'
import { cva } from 'class-variance-authority'
import { cn } from '@/utils/cn'

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg font-medium text-sm transition-all duration-150 select-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-1 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98]',
  {
    variants: {
      variant: {
        primary: 'bg-primary text-primary-foreground shadow-ds-sm hover:brightness-110',
        secondary: 'bg-secondary-soft text-secondary-soft-foreground hover:brightness-95',
        tonal: 'bg-primary-soft text-primary-soft-foreground hover:brightness-95',
        outline: 'border border-border bg-surface text-surface-foreground hover:bg-surface-high',
        ghost: 'bg-transparent text-surface-foreground hover:bg-surface-high',
        danger: 'bg-danger text-danger-foreground shadow-ds-sm hover:brightness-110',
        'danger-ghost': 'bg-transparent text-muted hover:bg-danger-soft hover:text-danger',
      },
      size: {
        sm: 'h-8 px-3 text-xs',
        md: 'h-9 px-3.5 text-sm',
        lg: 'h-10 px-4 text-sm',
        icon: 'h-9 w-9 p-0',
        'icon-sm': 'h-7 w-7 p-0',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  }
)

const props = defineProps({
  variant: {
    type: String,
    default: 'primary',
  },
  size: {
    type: String,
    default: 'md',
  },
  type: {
    type: String,
    default: 'button',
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

const classes = computed(() => cn(buttonVariants({ variant: props.variant, size: props.size }), props.class))
</script>

<template>
  <button :type="type" :disabled="disabled" :class="classes">
    <slot />
  </button>
</template>
