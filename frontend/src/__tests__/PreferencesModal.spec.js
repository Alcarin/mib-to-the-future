import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import PreferencesModal from '../components/PreferencesModal.vue'

const mockToggleTheme = vi.fn()
const mockSetColorTheme = vi.fn()
vi.mock('../composables/useTheme.js', () => ({
  useTheme: () => ({
    theme: ref('dark'),
    toggleTheme: mockToggleTheme,
    colorTheme: ref('purple'),
    setColorTheme: mockSetColorTheme,
  }),
}))

const UiDialogStub = {
  props: ['open', 'title'],
  emits: ['update:open'],
  template: `
    <div v-if="open" class="ui-dialog-stub">
      <button type="button" class="dialog-close-stub" @click="$emit('update:open', false)">X</button>
      <slot />
      <slot name="footer" />
    </div>
  `,
}

const UiSwitchStub = {
  props: ['modelValue', 'id'],
  emits: ['update:modelValue'],
  template: `
    <button
      :id="id"
      type="button"
      class="ui-switch-stub"
      @click="$emit('update:modelValue', !modelValue)"
    />
  `,
}

describe('PreferencesModal.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('emits update:show when close button is clicked', async () => {
    const wrapper = mount(PreferencesModal, {
      props: { show: true },
      global: { stubs: { UiDialog: UiDialogStub, UiSwitch: UiSwitchStub } },
    })
    await wrapper.find('.dialog-close-stub').trigger('click')
    expect(wrapper.emitted('update:show')[0]).toEqual([false])
  })

  it('calls toggleTheme when the theme switch is changed', async () => {
    const wrapper = mount(PreferencesModal, {
      props: { show: true },
      global: { stubs: { UiDialog: UiDialogStub, UiSwitch: UiSwitchStub } },
    })
    await wrapper.find('.ui-switch-stub').trigger('click')
    expect(mockToggleTheme).toHaveBeenCalled()
  })

  it('calls setColorTheme when a color option is selected', async () => {
    const wrapper = mount(PreferencesModal, {
      props: { show: true },
      global: { stubs: { UiDialog: UiDialogStub, UiSwitch: UiSwitchStub } },
    })
    const blueRadio = wrapper.find('input[value="blue"]')
    await blueRadio.trigger('change')
    expect(mockSetColorTheme).toHaveBeenCalledWith('blue')
  })
})
