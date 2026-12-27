import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useTheme } from '../composables/useTheme'

/**
 * Central Pinia store for shared UI preferences and workspace layout state.
 */
export const useUiStore = defineStore('ui', () => {
  const { theme, colorTheme, toggleTheme, setColorTheme } = useTheme()
  const sidebarCollapsed = ref(false)

  function toggleSidebar() {
    sidebarCollapsed.value = !sidebarCollapsed.value
  }

  return {
    theme,
    colorTheme,
    toggleTheme,
    setColorTheme,
    sidebarCollapsed,
    toggleSidebar,
  }
})
