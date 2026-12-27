// frontend/src/composables/useTheme.js
import { computed, watchEffect } from 'vue'
import { useLocalStorage, usePreferredDark } from '@vueuse/core'

const storedTheme = useLocalStorage('mib-theme-mode', '')
const colorTheme = useLocalStorage('mib-theme-color', 'purple')
const prefersDark = usePreferredDark()

/**
 * A Vue composable for managing application theme and color scheme.
 * Backed by `@vueuse/core` (`useLocalStorage` and `usePreferredDark`).
 */
export function useTheme() {
  const theme = computed({
    get: () => storedTheme.value || (prefersDark.value ? 'dark' : 'light'),
    set: (val) => {
      storedTheme.value = val
    },
  })

  watchEffect(() => {
    if (typeof document === 'undefined') return
    document.documentElement.dataset.theme = theme.value
    document.documentElement.dataset.colorTheme = colorTheme.value || 'purple'
  })

  function toggleTheme() {
    theme.value = theme.value === 'dark' ? 'light' : 'dark'
  }

  function setColorTheme(newColor) {
    colorTheme.value = newColor
  }

  return { theme, toggleTheme, colorTheme, setColorTheme }
}
