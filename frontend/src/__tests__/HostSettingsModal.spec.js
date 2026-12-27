import { mount } from '@vue/test-utils'
import { describe, it, expect } from 'vitest'
import HostSettingsModal from '../components/HostSettingsModal.vue'

const UiDialogStub = {
  props: ['open', 'title'],
  emits: ['update:open'],
  template: `
    <div v-if="open" class="modal-overlay">
      <h2>{{ title }}</h2>
      <button type="button" class="dialog-close-btn" @click="$emit('update:open', false)">Close</button>
      <slot />
      <slot name="footer" />
    </div>
  `,
}

const UiSelectStub = {
  props: ['modelValue', 'options', 'label'],
  emits: ['update:modelValue', 'change'],
  template: `
    <select :value="modelValue" @change="$emit('update:modelValue', $event.target.value); $emit('change', $event.target.value)">
      <option v-for="opt in options" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
    </select>
  `,
}

describe('HostSettingsModal', () => {
  const snmpVersions = [
    { value: 'v1', label: 'SNMPv1' },
    { value: 'v2c', label: 'SNMPv2c' },
    { value: 'v3', label: 'SNMPv3' }
  ]

  const global = {
    stubs: {
      UiDialog: UiDialogStub,
      UiSelect: UiSelectStub,
    },
  }

  it('renders correctly when shown', () => {
    const wrapper = mount(HostSettingsModal, {
      props: {
        show: true,
        host: { port: 161, version: 'v2c', community: 'public' },
        snmpVersions
      },
      global,
    })
    expect(wrapper.find('.modal-overlay').exists()).toBe(true)
    expect(wrapper.find('h2').text()).toBe('Host Settings')
  })

  it('does not render when hidden', () => {
    const wrapper = mount(HostSettingsModal, {
      props: { show: false, host: {}, snmpVersions },
      global,
    })
    expect(wrapper.find('.modal-overlay').exists()).toBe(false)
  })

  it('emits update:show when close button is clicked', async () => {
    const wrapper = mount(HostSettingsModal, {
      props: { show: true, host: {}, snmpVersions },
      global,
    })
    await wrapper.find('.dialog-close-btn').trigger('click')
    expect(wrapper.emitted('update:show')[0]).toEqual([false])
  })

  it('emits update:host when a field is changed', async () => {
    const wrapper = mount(HostSettingsModal, {
      props: {
        show: true,
        host: { port: 161, version: 'v2c', community: 'public' },
        snmpVersions
      },
      global,
    })

    const portInput = wrapper.find('[data-testid="host-port-input"]')
    await portInput.setValue('162')
    expect(wrapper.emitted('update:host')[0][0]).toEqual({ port: 162, version: 'v2c', community: 'public' })
  })

  it('shows community string for v2c', () => {
    const wrapper = mount(HostSettingsModal, {
      props: {
        show: true,
        host: { version: 'v2c' },
        snmpVersions
      },
      global,
    })
    expect(wrapper.find('[data-testid="host-community-input"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="host-write-community-input"]').exists()).toBe(true)
    expect(wrapper.find('.v3-controls').exists()).toBe(false)
  })

  it('hides community string and shows v3 fields for v3', async () => {
    const wrapper = mount(HostSettingsModal, {
      props: {
        show: true,
        host: { version: 'v2c' },
        snmpVersions
      },
      global,
    })

    expect(wrapper.find('[data-testid="host-community-input"]').exists()).toBe(true)
    expect(wrapper.find('.v3-controls').exists()).toBe(false)

    await wrapper.setProps({ host: { version: 'v3' } })

    expect(wrapper.find('[data-testid="host-community-input"]').exists()).toBe(false)
    expect(wrapper.find('.v3-controls').exists()).toBe(true)
  })
})
