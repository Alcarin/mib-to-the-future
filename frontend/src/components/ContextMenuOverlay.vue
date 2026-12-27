<template>
  <div v-if="state.visible">
    <div
      class="fixed inset-0 z-[9990] bg-transparent"
      @click="$emit('close')"
      @contextmenu.prevent="$emit('close')"
    />
    <div
      class="ui-popover-enter fixed z-[9991] min-w-[220px] max-w-[min(280px,calc(100vw-16px))] overflow-hidden rounded-xl border border-border bg-surface-high p-1 shadow-ds-lg"
      data-test="context-menu"
      :style="{ left: `${state.x}px`, top: `${state.y}px` }"
      @contextmenu.stop.prevent
      @click.stop
    >
      <template v-for="item in state.items" :key="item.key">
        <div v-if="item.type === 'divider'" class="my-1 h-px bg-border" />
        <button
          v-else
          type="button"
          class="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-surface-foreground transition-colors hover:bg-surface-highest focus:bg-surface-highest focus:outline-none"
          @click="$emit('select', item)"
        >
          <UiIcon :name="item.icon" :size="16" class="text-primary shrink-0" />
          <span class="flex-1 truncate">{{ item.label }}</span>
        </button>
      </template>
    </div>
  </div>
</template>

<script setup>
import UiIcon from './ui/UiIcon.vue'

defineProps({
  state: {
    type: Object,
    required: true
  }
})
defineEmits(['close', 'select'])
</script>
