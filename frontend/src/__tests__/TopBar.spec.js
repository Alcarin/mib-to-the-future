import { describe, it, expect } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import TopBar from '../components/TopBar.vue'

const HostSettingsModal = {
  props: ['show', 'host'],
  template: '<div v-if="show" class="host-settings-modal-stub"></div>',
}

const PreferencesModal = {
  props: ['show'],
  template: '<div v-if="show" class="preferences-modal-stub"></div>',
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

const UiDropdownMenuStub = {
  template: '<div class="dropdown-stub"><slot name="trigger" /><slot /></div>',
}

const UiDropdownMenuItemStub = {
  emits: ['select'],
  template: '<button type="button" class="dropdown-item-stub" @click="$emit(\'select\')"><slot /></button>',
}

const UiDropdownMenuSeparatorStub = {
  template: '<hr />',
}

describe('TopBar.vue', () => {
  const host = { address: 'localhost', port: 161, community: 'public', version: 'v2c' }

  const globalStubs = {
    HostSettingsModal,
    PreferencesModal,
    UiSelect: UiSelectStub,
    UiDropdownMenu: UiDropdownMenuStub,
    UiDropdownMenuItem: UiDropdownMenuItemStub,
    UiDropdownMenuSeparator: UiDropdownMenuSeparatorStub,
  }

  it('emits update events when inputs are changed', async () => {
    const wrapper = mount(TopBar, {
      props: { host, selectedOid: '.1.3.6', operation: 'get' },
      global: { stubs: globalStubs },
    })

    // Host
    const hostInput = wrapper.find('[data-testid="host-input"]')
    await hostInput.setValue('127.0.0.1')
    await flushPromises()
    expect(wrapper.emitted('update:host')[0][0].address).toBe('127.0.0.1')

    // OID
    const oidInput = wrapper.find('[data-testid="oid-input"]')
    await oidInput.setValue('.1.3.6.1.2')
    await flushPromises()
    expect(wrapper.emitted('update:selectedOid')[0]).toEqual(['.1.3.6.1.2'])

    // Operation
    const opSelect = wrapper.find('select')
    await opSelect.setValue('walk')
    await flushPromises()
    expect(wrapper.emitted('update:operation')[0]).toEqual(['walk'])
  })

  it('emits execute event when execute button is clicked', async () => {
    const wrapper = mount(TopBar, {
      props: { host, selectedOid: '.1.3.6', operation: 'get' },
      global: { stubs: globalStubs },
    })

    await wrapper.find('[data-testid="execute-btn"]').trigger('click')
    expect(wrapper.emitted('execute')).toBeTruthy()
  })

  it('opens the host settings modal', async () => {
    const wrapper = mount(TopBar, {
      props: { host, selectedOid: '.1.3.6', operation: 'get' },
      global: { stubs: globalStubs },
    })

    expect(wrapper.find('.host-settings-modal-stub').exists()).toBe(false)
    await wrapper.find('[data-testid="host-settings-btn"]').trigger('click')
    expect(wrapper.find('.host-settings-modal-stub').exists()).toBe(true)
  })

  it('opens the preferences modal', async () => {
    const wrapper = mount(TopBar, {
      props: { host, selectedOid: '.1.3.6', operation: 'get' },
      global: { stubs: globalStubs },
    })

    expect(wrapper.find('.preferences-modal-stub').exists()).toBe(false)
    const prefsItem = wrapper.findAll('.dropdown-item-stub').find(item => item.text().includes('Preferences'))
    await prefsItem.trigger('click')

    expect(wrapper.find('.preferences-modal-stub').exists()).toBe(true)
  })

  it('shows host suggestions and emits selection', async () => {
    const wrapper = mount(TopBar, {
      props: {
        host: { address: '', port: 161, community: 'public', version: 'v2c' },
        selectedOid: '.1.3.6',
        operation: 'get',
        hostSuggestions: [
          { address: 'router.local', port: 162, community: 'private', version: 'v3' },
          { address: 'server.lab', port: 161, community: 'public', version: 'v2c' }
        ]
      },
      global: { stubs: globalStubs },
    })

    await wrapper.find('[data-testid="host-input"]').trigger('focus')
    await flushPromises()

    const suggestions = wrapper.findAll('button.host-suggestion__select')
    expect(suggestions.length).toBe(2)

    await suggestions[0].trigger('mousedown')
    await flushPromises()

    const emitted = wrapper.emitted('update:host')
    const lastEmission = emitted[emitted.length - 1][0]
    expect(lastEmission.address).toBe('router.local')
    expect(lastEmission.port).toBe(162)
    expect(lastEmission.community).toBe('private')
    expect(lastEmission.version).toBe('v3')

    expect(wrapper.findAll('button.host-suggestion__select').length).toBe(0)
  })

  it('emits delete-host when clicking the delete icon on a suggestion', async () => {
    const wrapper = mount(TopBar, {
      props: {
        host: { address: '', port: 161, community: 'public', version: 'v2c' },
        selectedOid: '.1.3.6',
        operation: 'get',
        hostSuggestions: [
          { address: 'router.local', port: 162, community: 'private', version: 'v3' }
        ]
      },
      global: { stubs: globalStubs },
    })

    await wrapper.find('[data-testid="host-input"]').trigger('focus')
    await flushPromises()

    const deleteButton = wrapper.find('.host-suggestion__delete')
    expect(deleteButton.exists()).toBe(true)

    await deleteButton.trigger('click')
    expect(wrapper.emitted('delete-host')[0]).toEqual(['router.local'])
  })
})
