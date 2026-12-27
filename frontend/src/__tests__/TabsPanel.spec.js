import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import TabsPanel from '../components/TabsPanel.vue'

const baseTabs = [
  { id: 'log-1', title: 'Log 1', type: 'log', data: [{ message: 'entry' }] },
  { id: 'table-1', title: 'Table 1', type: 'table', data: [{ column: 'value' }] }
]

const mountPanel = (overrideProps = {}) => {
  return mount(TabsPanel, {
    props: {
      tabs: baseTabs,
      activeTabId: 'log-1',
      ...overrideProps
    },
    global: {
      stubs: {
        LogTab: { template: '<div class="log-tab-stub" />' },
        TableTab: { template: '<div class="table-tab-stub" />' },
      }
    }
  })
}

describe('TabsPanel', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('emits add-tab when the add button is clicked', async () => {
    const wrapper = mountPanel()

    await wrapper.find('.add-tab-btn').trigger('click')

    expect(wrapper.emitted()['add-tab']).toBeTruthy()
    wrapper.unmount()
  })

  it('emits close-tab with correct id when close icon is clicked', async () => {
    const wrapper = mountPanel()

    await wrapper.find('.close-tab-btn').trigger('click')

    expect(wrapper.emitted()['close-tab'][0]).toEqual(['log-1'])
    wrapper.unmount()
  })

  it('renders table component when active tab is of type table', () => {
    const wrapper = mountPanel({ activeTabId: 'table-1' })

    expect(wrapper.find('.table-tab-stub').exists()).toBe(true)
    expect(wrapper.find('.log-tab-stub').exists()).toBe(false)

    wrapper.unmount()
  })

  it('emits update:activeTabId when clicking or activating a tab via Reka UI', async () => {
    const wrapper = mountPanel()

    await wrapper.find('[data-testid="tab-table-1"]').trigger('mousedown', { button: 0 })
    await wrapper.find('[data-testid="tab-table-1"]').trigger('click')

    expect(wrapper.emitted()['update:activeTabId'][0]).toEqual(['table-1'])
    wrapper.unmount()
  })

  it('renders WAI-ARIA tablist, tab, and tabpanel roles', () => {
    const wrapper = mountPanel()

    expect(wrapper.find('[role="tablist"]').exists()).toBe(true)
    const tabs = wrapper.findAll('[role="tab"]')
    expect(tabs).toHaveLength(2)
    expect(tabs[0].attributes('aria-selected')).toBe('true')
    expect(tabs[1].attributes('aria-selected')).toBe('false')
    expect(wrapper.find('[role="tabpanel"]').exists()).toBe(true)

    wrapper.unmount()
  })

  it('emits reordered tabs when reorderTabs is invoked', () => {
    const wrapper = mountPanel()

    wrapper.vm.reorderTabs('log-1', 1)

    const emittedTabs = wrapper.emitted()['update:tabs'][0][0]
    expect(emittedTabs.map((tab) => tab.id)).toEqual(['table-1', 'log-1'])

    wrapper.unmount()
  })
})
