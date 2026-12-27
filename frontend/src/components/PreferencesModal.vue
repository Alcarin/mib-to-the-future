<script setup>
/**
 * @vue-component
 * @description A modal dialog for managing user preferences, such as theme and color scheme.
 *
 * @vue-prop {Boolean} show - Controls the visibility of the modal.
 *
 * @vue-event {boolean} update:show - Emitted to update the visibility of the modal. The payload is a boolean.
 */
import { useTheme } from '../composables/useTheme.js'
import { UiDialog, UiSwitch, UiButton } from './ui'

defineProps({
  show: Boolean
})

const emit = defineEmits(['update:show'])

const { theme, toggleTheme, colorTheme, setColorTheme } = useTheme()

const colorOptions = [
  { value: 'purple', label: 'Purple', color: '#6750A4' },
  { value: 'blue', label: 'Blue', color: '#0061a4' },
  { value: 'green', label: 'Green', color: '#006e2c' },
  { value: 'orange', label: 'Orange', color: '#B35900' },
  { value: 'red', label: 'Red', color: '#B3261E' }
]

const closeModal = () => {
  emit('update:show', false)
}
</script>

<template>
  <UiDialog
    :open="show"
    title="Preferences"
    description="Customize appearance and accent palette."
    @update:open="(val) => emit('update:show', val)"
  >
    <div class="space-y-5">
      <!-- Appearance Mode -->
      <div class="flex items-center justify-between gap-4">
        <div>
          <label for="theme-switch" class="text-sm font-medium text-surface-foreground">Appearance</label>
          <p class="text-xs text-muted">Switch between light and dark surfaces.</p>
        </div>
        <div class="flex items-center gap-2.5 text-xs font-medium">
          <span :class="theme === 'light' ? 'text-surface-foreground' : 'text-muted'">Light</span>
          <UiSwitch
            id="theme-switch"
            :model-value="theme === 'dark'"
            @update:model-value="toggleTheme"
          />
          <span :class="theme === 'dark' ? 'text-surface-foreground' : 'text-muted'">Dark</span>
        </div>
      </div>

      <div class="h-px bg-border" />

      <!-- Accent Color Theme -->
      <div class="space-y-3">
        <div>
          <span class="text-sm font-medium text-surface-foreground">Color Theme</span>
          <p class="text-xs text-muted">Choose the primary accent color across the workspace.</p>
        </div>
        <div class="grid grid-cols-5 gap-2">
          <label
            v-for="option in colorOptions"
            :key="option.value"
            class="flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border px-2 py-2.5 transition-all"
            :class="
              colorTheme === option.value
                ? 'border-primary bg-primary-soft/40 text-surface-foreground shadow-ds-sm'
                : 'border-border bg-surface-low/50 text-muted hover:bg-surface-high hover:text-surface-foreground'
            "
          >
            <input
              type="radio"
              name="color-theme"
              class="sr-only"
              :value="option.value"
              :checked="colorTheme === option.value"
              @change="setColorTheme(option.value)"
            />
            <span
              class="h-6 w-6 rounded-full border border-black/15 shadow-inner transition-transform"
              :class="colorTheme === option.value ? 'scale-110 ring-2 ring-primary ring-offset-2 ring-offset-surface' : ''"
              :style="{ backgroundColor: option.color }"
            />
            <span class="text-[11px] font-medium">{{ option.label }}</span>
          </label>
        </div>
      </div>
    </div>

    <template #footer>
      <UiButton variant="ghost" size="sm" @click="closeModal">Close</UiButton>
    </template>
  </UiDialog>
</template>
