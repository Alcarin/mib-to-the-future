import { ref, unref } from 'vue'
import {
  useVueTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
} from '@tanstack/vue-table'

/**
 * Reusable wrapper around `@tanstack/vue-table` with reactive sorting and global filtering.
 *
 * @param {Object} options
 * @param {import('vue').Ref<Array<Object>>|Array<Object>} options.data
 * @param {import('vue').Ref<Array<Object>>|Array<Object>} options.columns
 * @param {import('vue').Ref<string>} [options.globalFilter]
 */
export function useDataTable({ data, columns, globalFilter = ref('') }) {
  const sorting = ref([])

  const table = useVueTable({
    get data() {
      return unref(data) || []
    },
    get columns() {
      return unref(columns) || []
    },
    state: {
      get sorting() {
        return sorting.value
      },
      get globalFilter() {
        return unref(globalFilter) || ''
      },
    },
    onSortingChange: (updater) => {
      sorting.value = typeof updater === 'function' ? updater(sorting.value) : updater
    },
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  })

  return {
    table,
    sorting,
    globalFilter,
  }
}
