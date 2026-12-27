import { computed, unref } from 'vue'
import { useVirtualizer } from '@tanstack/vue-virtual'

/**
 * Reusable wrapper around `@tanstack/vue-virtual` for large MIB trees and log lists.
 *
 * @param {Object} options
 * @param {import('vue').Ref<Array<any>>} options.items
 * @param {import('vue').Ref<HTMLElement|null>} options.scrollElement
 * @param {number} [options.estimateSize=34]
 * @param {number} [options.overscan=8]
 */
export function useVirtualList({ items, scrollElement, estimateSize = 34, overscan = 8 }) {
  const virtualizer = useVirtualizer(
    computed(() => ({
      count: (unref(items) || []).length,
      getScrollElement: () => unref(scrollElement),
      estimateSize: () => estimateSize,
      overscan,
    }))
  )

  const virtualItems = computed(() => virtualizer.value.getVirtualItems())
  const totalSize = computed(() => virtualizer.value.getTotalSize())

  return {
    virtualizer,
    virtualItems,
    totalSize,
  }
}
