import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import DeLoreanHeader from '../components/DeLoreanHeader.vue'
import { createDeLoreanFireEngine, isDarkSurface } from '../utils/deloreanFireEngine'

describe('DeLoreanHeader.vue', () => {
  it('renders the search input, canvas, and emits update:search event', async () => {
    const wrapper = mount(DeLoreanHeader, {
      props: {
        search: 'initial search',
      },
    })

    const searchInput = wrapper.find('[data-testid="mib-search-input"]')
    expect(searchInput.exists()).toBe(true)
    expect(searchInput.element.value).toBe('initial search')
    expect(wrapper.find('canvas.fx-canvas').exists()).toBe(true)

    await searchInput.setValue('new search')

    expect(wrapper.emitted('update:search')).toBeTruthy()
    expect(wrapper.emitted('update:search')[0][0]).toBe('new search')
  })

  it('starts fire trail animation on mouseenter and cleans up on unmount', async () => {
    const wrapper = mount(DeLoreanHeader)
    await wrapper.find('.sidebar-title').trigger('mouseenter')
    expect(() => wrapper.unmount()).not.toThrow()
  })
})

describe('deloreanFireEngine', () => {
  it('detects dark vs light surfaces accurately', () => {
    expect(isDarkSurface('rgb(24, 24, 28)')).toBe(true)
    expect(isDarkSurface('rgb(245, 245, 248)')).toBe(false)
    expect(isDarkSurface('rgba(255, 255, 255, 0)')).toBe(true)
    expect(isDarkSurface('')).toBe(true)
  })

  it('handles start, state updates, flashes, and stop cleanly with a mock 2D context', () => {
    const mockGrad = { addColorStop: vi.fn() }
    const mockCtx = {
      setTransform: vi.fn(),
      clearRect: vi.fn(),
      save: vi.fn(),
      restore: vi.fn(),
      fillRect: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      closePath: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
      arc: vi.fn(),
      ellipse: vi.fn(),
      translate: vi.fn(),
      scale: vi.fn(),
      createLinearGradient: vi.fn(() => mockGrad),
      createRadialGradient: vi.fn(() => mockGrad),
      globalCompositeOperation: 'source-over',
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      lineCap: 'butt',
      lineJoin: 'miter',
    }
    const mockCanvas = {
      width: 0,
      height: 0,
      getContext: vi.fn(() => mockCtx),
    }

    const engine = createDeLoreanFireEngine(mockCanvas, { darkMode: true })
    engine.start({ width: 280, height: 38, dark: true })
    engine.updateState({
      trailStartX: 20,
      trailEndX: 200,
      trailActive: true,
      burnIntensity: 1,
      chargeIntensity: 0.8,
      carSpeed: 240,
    })
    engine.triggerFlash(240, 19)
    engine.triggerPortal(6, 19)
    engine.stop()

    expect(mockCanvas.width).toBeGreaterThan(0)
    expect(mockCanvas.height).toBeGreaterThan(0)
    expect(mockCtx.clearRect).toHaveBeenCalled()
  })
})
