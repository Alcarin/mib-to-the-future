import { computed, unref } from 'vue'
import { observeElementRect as defaultObserveElementRect, useVirtualizer } from '@tanstack/vue-virtual'

/**
 * Reusable wrapper around `@tanstack/vue-virtual` for large MIB trees and log lists.
 *
 * @param {Object} options
 * @param {import('vue').Ref<Array<any>>} options.items
 * @param {import('vue').Ref<HTMLElement|null>} options.scrollElement
 * @param {number} [options.estimateSize=34]
 * @param {number} [options.overscan=8]
 * @param {{ width: number, height: number }} [options.initialRect]
 */
export function useVirtualList({ items, scrollElement, estimateSize = 34, overscan = 8, initialRect }) {
  const virtualizer = useVirtualizer(
    computed(() => ({
      count: (unref(items) || []).length,
      getScrollElement: () => unref(scrollElement),
      estimateSize: () => estimateSize,
      overscan,
      ...(initialRect
        ? {
            initialRect,
            observeElementRect: (instance, cb) =>
              defaultObserveElementRect(instance, (rect) => {
                cb(rect.height > 0 ? rect : initialRect)
              }),
          }
        : {}),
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
