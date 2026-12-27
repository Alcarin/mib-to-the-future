<script setup>
/**
 * @vue-component
 * @description A toolbar component with navigation buttons and a theme switcher.
 *
 * @vue-prop {String} tabAttiva - The key of the currently active tab.
 *
 * @vue-event {string} cambia-tab - Emitted when a tab is clicked. The payload is the key of the tab to switch to.
 */
import { useTheme } from '../composables/useTheme.js'
import { UiButton } from './ui'

defineProps({ tabAttiva: String })
defineEmits(['cambia-tab'])
const { theme, toggleTheme } = useTheme()
</script>

<template>
  <header class="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-border bg-surface-container px-4 py-2.5 shadow-ds-sm">
    <div class="flex items-center gap-2.5">
      <UiIcon name="rocket_launch" class="text-primary" />
      <span class="text-base font-bold tracking-tight text-surface-foreground">MIB to the Future</span>
    </div>
    <nav class="flex flex-1 items-center gap-1.5 pl-4">
      <UiButton
        data-testid="nav-browser"
        :variant="tabAttiva === 'browser' ? 'tonal' : 'ghost'"
        size="sm"
        @click="$emit('cambia-tab', 'browser')"
      >
        <UiIcon name="folder_tree" class="text-[17px]" />
        <span>Browser MIB</span>
      </UiButton>

      <UiButton
        data-testid="nav-query"
        :variant="tabAttiva === 'query' ? 'tonal' : 'ghost'"
        size="sm"
        @click="$emit('cambia-tab', 'query')"
      >
        <UiIcon name="lan" class="text-[17px]" />
        <span>Query SNMP</span>
      </UiButton>

      <UiButton
        data-testid="nav-log"
        :variant="tabAttiva === 'log' ? 'tonal' : 'ghost'"
        size="sm"
        @click="$emit('cambia-tab', 'log')"
      >
        <UiIcon name="list_alt" class="text-[17px]" />
        <span>Log</span>
      </UiButton>

      <span class="flex-1" />

      <UiButton
        data-testid="theme-toggle"
        variant="ghost"
        size="sm"
        @click="toggleTheme"
      >
        <UiIcon name="brightness_6" class="text-[17px]" />
        <span>{{ theme === 'dark' ? 'Dark' : 'Light' }}</span>
      </UiButton>
    </nav>
  </header>
</template>
