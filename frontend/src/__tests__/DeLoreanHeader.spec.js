import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import DeLoreanHeader from '../components/DeLoreanHeader.vue'

describe('DeLoreanHeader.vue', () => {
  it('renders the search input and emits update:search event', async () => {
    const wrapper = mount(DeLoreanHeader, {
      props: {
        search: 'initial search',
      },
    })

    const searchInput = wrapper.find('[data-testid="mib-search-input"]')
    expect(searchInput.exists()).toBe(true)
    expect(searchInput.element.value).toBe('initial search')

    await searchInput.setValue('new search')

    expect(wrapper.emitted('update:search')).toBeTruthy()
    expect(wrapper.emitted('update:search')[0][0]).toBe('new search')
  })
})
