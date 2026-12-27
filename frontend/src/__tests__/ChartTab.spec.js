import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { ref } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('../../bindings/mib-to-the-future/backend/app/app')

const echartsMocks = vi.hoisted(() => ({
  initMock: vi.fn(() => ({
    setOption: vi.fn(),
    resize: vi.fn(),
    dispose: vi.fn()
  }))
}))

vi.mock('echarts/core', () => ({
  use: vi.fn(),
  init: echartsMocks.initMock
}))

import ChartTab from '../components/ChartTab.vue'
import { useChartPolling } from '../composables/useChartPolling'
vi.mock('../composables/useChartPolling')

const { initMock } = echartsMocks

const UiSwitchStub = {
  props: ['modelValue', 'disabled'],
  emits: ['update:modelValue'],
  template: `
    <input
      type="checkbox"
      class="ui-switch-stub"
      :checked="modelValue"
      :disabled="disabled"
      @change="$emit('update:modelValue', $event.target.checked)"
    />
  `,
}

const createComponent = (overrides = {}) => {
  return mount(ChartTab, {
    props: {
      tabInfo: {
        oid: '1.3.6.1.2.1.1.5.0',
        chartState: {
          pollingInterval: 5,
          isPolling: false,
          useLogScale: false,
          useDifference: false,
          useDerivative: false,
          enforceNonNegative: false,
          samples: [],
          lastRawValue: null,
          lastSampleTimestamp: null
        },
        ...overrides.tabInfo
      },
      hostConfig: {
        address: '192.0.2.10',
        port: 161,
        community: 'public',
        version: 'v2c',
        ...overrides.hostConfig
      }
    },
    global: {
      stubs: {
        UiSwitch: UiSwitchStub,
      },
    },
    attachTo: document.body
  })
}

describe('ChartTab', () => {
  let originalResizeObserver
  const startPollingMock = vi.fn()
  const stopPollingMock = vi.fn()

  beforeEach(() => {
    originalResizeObserver = global.ResizeObserver
    global.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    initMock.mockClear()
    startPollingMock.mockClear()
    stopPollingMock.mockClear()

    useChartPolling.mockReturnValue({
      pollingInterval: ref(5),
      intervalInput: ref('5'),
      isPolling: ref(false),
      isFetching: ref(false),
      samples: ref([]),
      lastRawValue: ref(null),
      lastSampleTimestamp: ref(null),
      startPolling: startPollingMock,
      stopPolling: stopPollingMock,
      pausePolling: vi.fn(),
      clearData: vi.fn(),
      commitIntervalInput: vi.fn(),
      setSamples: vi.fn(),
      lastError: ref(null)
    })
  })

  afterEach(() => {
    if (originalResizeObserver) {
      global.ResizeObserver = originalResizeObserver
    } else {
      delete global.ResizeObserver
    }
  })

  it('initializes ECharts and renders controls', async () => {
    const wrapper = createComponent()
    await flushPromises()

    expect(initMock).toHaveBeenCalledTimes(1)

    const intervalField = wrapper.find('input[type="number"]')
    expect(intervalField.exists()).toBe(true)

    const toggles = wrapper.findAll('.ui-switch-stub')
    expect(toggles).toHaveLength(4)

    wrapper.unmount()
  })

  it('mostra intestazione con host e OID bloccati', async () => {
    const wrapper = createComponent({
      tabInfo: {
        displayName: 'sysUpTime',
        baseOid: '1.3.6.1.2.1.1.3'
      }
    })
    await flushPromises()

    expect(wrapper.find('.chart-header__title').text()).toBe('sysUpTime')
    expect(wrapper.find('.chart-header__oid').text()).toContain('1.3.6.1.2.1.1.5.0')
    expect(wrapper.text()).toContain('Host: 192.0.2.10:161 · v2c')

    wrapper.unmount()
  })

  it('emits state updates when polling starts', async () => {
    const isPolling = ref(false)
    startPollingMock.mockImplementation(async () => {
      isPolling.value = true
    })
    useChartPolling.mockReturnValueOnce({
      pollingInterval: ref(5),
      intervalInput: ref('5'),
      isPolling,
      isFetching: ref(false),
      samples: ref([{ rawValue: 42 }]),
      lastRawValue: ref(null),
      lastSampleTimestamp: ref(null),
      startPolling: startPollingMock,
      stopPolling: stopPollingMock,
      pausePolling: vi.fn(),
      clearData: vi.fn(),
      commitIntervalInput: vi.fn(),
      setSamples: vi.fn(),
      lastError: ref(null)
    })

    const wrapper = createComponent()
    await flushPromises()

    const actionButton = wrapper.find('.chart-controls__action')
    await actionButton.trigger('click')
    await flushPromises()

    expect(startPollingMock).toHaveBeenCalled()

    const events = wrapper.emitted('state-update') || []
    const sampleEvent = events.map(event => event[0]).find(payload => payload.isPolling)
    expect(sampleEvent).toBeDefined()
    expect(sampleEvent?.isPolling).toBe(true)

    wrapper.unmount()
  })

  it('emits transformations when toggles change', async () => {
    const wrapper = createComponent()
    await flushPromises()

    const toggles = wrapper.findAll('.ui-switch-stub')
    expect(toggles).toHaveLength(4)

    await toggles[0].setValue(true)
    await flushPromises()

    await toggles[1].setValue(true)
    await flushPromises()

    await toggles[3].setValue(true)
    await flushPromises()

    // Disable difference so derivative becomes enabled, then enable derivative
    await toggles[1].setValue(false)
    await flushPromises()
    await toggles[2].setValue(true)
    await flushPromises()

    const events = wrapper.emitted('state-update') || []
    const lastPayload = events[events.length - 1]?.[0]
    expect(lastPayload?.useLogScale).toBe(true)
    expect(lastPayload?.useDifference).toBe(false)
    expect(lastPayload?.useDerivative).toBe(true)
    expect(lastPayload?.enforceNonNegative).toBe(true)

    wrapper.unmount()
  })

  it('mostra l\'errore del polling quando presente', async () => {
    const lastError = ref({ message: 'Incomplete SNMP configuration. Check host and credentials.' })
    useChartPolling.mockReturnValueOnce({
      pollingInterval: ref(5),
      intervalInput: ref('5'),
      isPolling: ref(false),
      isFetching: ref(false),
      samples: ref([]),
      lastRawValue: ref(null),
      lastSampleTimestamp: ref(null),
      startPolling: startPollingMock,
      stopPolling: stopPollingMock,
      pausePolling: vi.fn(),
      clearData: vi.fn(),
      commitIntervalInput: vi.fn(),
      setSamples: vi.fn(),
      lastError
    })

    const wrapper = createComponent({
      hostConfig: { address: '192.0.2.10' }
    })
    await flushPromises()

    const errorBanner = wrapper.find('.chart-error')
    expect(errorBanner.exists()).toBe(true)
    expect(errorBanner.text()).toContain('Incomplete SNMP configuration')

    wrapper.unmount()
  })

  it('displays an error message when polling fails', async () => {
    const lastError = ref(null)
    const startPollingMock = vi.fn().mockImplementation(() => {
      lastError.value = { message: 'SNMP request failed: boom' }
    })

    useChartPolling.mockReturnValueOnce({
      pollingInterval: ref(5),
      intervalInput: ref('5'),
      isPolling: ref(false),
      isFetching: ref(false),
      samples: ref([]),
      lastRawValue: ref(null),
      lastSampleTimestamp: ref(null),
      startPolling: startPollingMock,
      stopPolling: vi.fn(),
      pausePolling: vi.fn(),
      clearData: vi.fn(),
      commitIntervalInput: vi.fn(),
      setSamples: vi.fn(),
      lastError
    })

    const wrapper = createComponent()
    await flushPromises()

    const actionButton = wrapper.find('.chart-controls__action')
    await actionButton.trigger('click')
    await flushPromises()

    expect(startPollingMock).toHaveBeenCalled()
    const errorBanner = wrapper.find('.chart-error')
    expect(errorBanner.exists()).toBe(true)
    expect(errorBanner.text()).toContain('SNMP request failed: boom')

    wrapper.unmount()
  })
})
