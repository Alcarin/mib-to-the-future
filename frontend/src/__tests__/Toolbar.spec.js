import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref, nextTick } from 'vue'
import Toolbar from '../components/Toolbar.vue'

const theme = ref('dark')
const colorTheme = ref('default')
const toggleTheme = vi.fn()
const setColorTheme = vi.fn()

vi.mock('../composables/useTheme.js', () => ({
  useTheme: () => ({
    theme,
    toggleTheme,
    colorTheme,
    setColorTheme
  })
}))

describe('Toolbar', () => {
  beforeEach(() => {
    theme.value = 'dark'
    colorTheme.value = 'default'
    toggleTheme.mockClear()
    setColorTheme.mockClear()

    if (typeof window.matchMedia !== 'function') {
      window.matchMedia = vi.fn().mockReturnValue({
        matches: false,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn()
      })
    }

    localStorage.clear()
  })

  it('marks the active navigation button with the tonal variant', () => {
    const wrapper = mount(Toolbar, {
      props: { tabAttiva: 'browser' }
    })

    const browserBtn = wrapper.find('[data-testid="nav-browser"]')
    expect(browserBtn.text()).toContain('Browser MIB')
    expect(browserBtn.classes()).toContain('bg-primary-soft')

    expect(wrapper.find('[data-testid="nav-query"]').classes()).toContain('bg-transparent')
    expect(wrapper.find('[data-testid="nav-log"]').classes()).toContain('bg-transparent')
    wrapper.unmount()
  })

  it('emits cambia-tab when a navigation button is clicked', async () => {
    const wrapper = mount(Toolbar, {
      props: { tabAttiva: 'browser' }
    })

    await wrapper.find('[data-testid="nav-query"]').trigger('click')
    expect(wrapper.emitted()['cambia-tab'][0]).toEqual(['query'])
    wrapper.unmount()
  })

  it('invokes toggleTheme and updates label when the theme button is clicked', async () => {
    const wrapper = mount(Toolbar, {
      props: { tabAttiva: 'browser' }
    })

    const themeButton = wrapper.find('[data-testid="theme-toggle"]')
    expect(themeButton.text()).toContain('Dark')

    await themeButton.trigger('click')
    expect(toggleTheme).toHaveBeenCalledTimes(1)

    theme.value = 'light'
    await nextTick()

    expect(themeButton.text()).toContain('Light')
    wrapper.unmount()
  })
})
