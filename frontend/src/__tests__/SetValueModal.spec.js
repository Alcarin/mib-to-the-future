import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import SetValueModal from '../components/SetValueModal.vue'

const UiDialogStub = {
  props: ['open', 'title'],
  emits: ['update:open'],
  template: `
    <div v-if="open" class="ui-dialog-stub">
      <h2>{{ title }}</h2>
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

describe('SetValueModal', () => {
  const global = {
    stubs: {
      UiDialog: UiDialogStub,
      UiSelect: UiSelectStub,
    }
  }

  const baseNode = {
    name: 'sysLocation',
    oid: '1.3.6.1.2.1.1.6',
    type: 'scalar',
    syntax: 'INTEGER (0..100)'
  }

  it('renders summary information', () => {
    const wrapper = mount(SetValueModal, {
      props: {
        show: true,
        node: baseNode
      },
      global
    })

    expect(wrapper.text()).toContain('sysLocation')
    expect(wrapper.text()).toContain('1.3.6.1.2.1.1.6')
    expect(wrapper.text()).toContain('INTEGER (0..100)')
  })

  it('emits confirm payload for numeric syntax', async () => {
    const wrapper = mount(SetValueModal, {
      props: {
        show: true,
        node: baseNode
      },
      global
    })

    const setupState = wrapper.vm.$.setupState
    setupState.formValue = '42'
    await setupState.submit()

    const emitted = wrapper.emitted('confirm')
    expect(emitted).toBeTruthy()
    const payload = emitted[0][0]
    expect(payload.valueType).toBe('integer')
    expect(payload.value).toBe(42)
    expect(payload.displayValue).toBe('42')
  })
})
