<script setup>
/**
 * @vue-component
 * @description A panel that displays and manages a collection of tabs using Reka UI Tabs
 * for WAI-ARIA keyboard navigation and `@atlaskit/pragmatic-drag-and-drop` for smooth reordering.
 *
 * @vue-prop {Array} tabs - The array of tab objects to display.
 * @vue-prop {String} activeTabId - The ID of the currently active tab.
 *
 * @vue-event {Array} update:tabs - Emitted when the tabs array is updated (e.g., reordered).
 * @vue-event {string} update:activeTabId - Emitted when the active tab changes.
 * @vue-event {void} add-tab - Emitted to request the creation of a new tab.
 * @vue-event {string} close-tab - Emitted to request the closing of a tab.
 * @vue-event {object} rename-tab - Emitted to request renaming a tab.
 */
import { computed, defineAsyncComponent, onBeforeUnmount, ref } from 'vue'
import { TabsList, TabsRoot, TabsTrigger } from 'reka-ui'
import { combine } from '@atlaskit/pragmatic-drag-and-drop/combine'
import { draggable, dropTargetForElements } from '@atlaskit/pragmatic-drag-and-drop/element/adapter'
import LogTab from './LogTab.vue'
import TableTab from './TableTab.vue'
const ChartTab = defineAsyncComponent(() => import('./ChartTab.vue'))
import { UiButton } from './ui'

const props = defineProps({
  tabs: {
    type: Array,
    default: () => []
  },
  activeTabId: {
    type: String,
    default: ''
  }
})

const emit = defineEmits([
  'update:tabs',
  'update:activeTabId',
  'add-tab',
  'close-tab',
  'rename-tab',
  'log-entry-select',
  'table-data-updated',
  'chart-state-updated'
])

const activeTab = computed(() => {
  return props.tabs.find(t => t.id === props.activeTabId)
})

const activeComponent = computed(() => {
  const tab = activeTab.value
  if (!tab) {
    return LogTab
  }
  switch (tab.type) {
    case 'table':
      return TableTab
    case 'chart':
      return ChartTab
    default:
      return LogTab
  }
})

const tabComponentProps = computed(() => {
  const tab = activeTab.value
  const base = {
    data: tab?.data || [],
    tabInfo: tab || null
  }
  if (tab?.type === 'table' || tab?.type === 'chart') {
    const hostConfig = tab?.hostSnapshot ? { ...tab.hostSnapshot } : null
    return {
      ...base,
      hostConfig
    }
  }
  return base
})

const draggedTabId = ref(null)
const dragOverIndex = ref(null)
const dragOverEdge = ref(null)
const isDragging = ref(false)
const tabCleanups = new Map()

const closeTab = (tabId) => {
  emit('close-tab', tabId)
}

const selectTab = (tabId) => {
  if (!tabId || tabId === props.activeTabId) return
  emit('update:activeTabId', tabId)
}

const addTab = () => {
  emit('add-tab')
}

const resetDragState = () => {
  draggedTabId.value = null
  dragOverIndex.value = null
  dragOverEdge.value = null
  isDragging.value = false
}

const reorderTabs = (sourceTabId, targetIndex) => {
  if (!sourceTabId) return
  const sourceIndex = props.tabs.findIndex(t => t.id === sourceTabId)
  if (sourceIndex === -1 || targetIndex < 0 || targetIndex >= props.tabs.length || sourceIndex === targetIndex) {
    resetDragState()
    return
  }

  const newTabs = [...props.tabs]
  const [draggedTab] = newTabs.splice(sourceIndex, 1)
  newTabs.splice(targetIndex, 0, draggedTab)

  emit('update:tabs', newTabs)
  resetDragState()
}

const getClosestHorizontalEdge = (element, clientX) => {
  const rect = element.getBoundingClientRect()
  const midpoint = rect.left + rect.width / 2
  return clientX < midpoint ? 'left' : 'right'
}

const computeTargetIndex = (sourceIndex, overIndex, edge) => {
  if (sourceIndex === -1 || overIndex === -1) return -1
  let target = edge === 'right' ? overIndex + 1 : overIndex
  if (sourceIndex < target) {
    target -= 1
  }
  return Math.max(0, Math.min(target, props.tabs.length - 1))
}

const registerTabElement = (tabId, index, el) => {
  const prevCleanup = tabCleanups.get(tabId)
  if (prevCleanup) {
    prevCleanup()
    tabCleanups.delete(tabId)
  }

  if (!el || !(el instanceof HTMLElement)) {
    return
  }

  const cleanup = combine(
    draggable({
      element: el,
      getInitialData: () => ({ type: 'workspace-tab', tabId }),
      canDrag: () => renamingTabId.value !== tabId,
      onDragStart: () => {
        draggedTabId.value = tabId
        isDragging.value = true
      },
      onDrop: () => {
        resetDragState()
      }
    }),
    dropTargetForElements({
      element: el,
      canDrop: ({ source }) => source.data?.type === 'workspace-tab' && source.data?.tabId !== tabId,
      getData: ({ input }) => ({
        type: 'workspace-tab',
        tabId,
        index,
        edge: getClosestHorizontalEdge(el, input.clientX)
      }),
      onDragEnter: ({ self }) => {
        dragOverIndex.value = index
        dragOverEdge.value = self.data.edge
      },
      onDrag: ({ self }) => {
        dragOverIndex.value = index
        dragOverEdge.value = self.data.edge
      },
      onDragLeave: () => {
        if (dragOverIndex.value === index) {
          dragOverIndex.value = null
          dragOverEdge.value = null
        }
      },
      onDrop: ({ source, self }) => {
        const sourceId = source.data?.tabId
        const sourceIndex = props.tabs.findIndex(t => t.id === sourceId)
        const targetIndex = computeTargetIndex(sourceIndex, index, self.data.edge)
        reorderTabs(sourceId, targetIndex)
      }
    })
  )

  tabCleanups.set(tabId, cleanup)
}

onBeforeUnmount(() => {
  for (const cleanup of tabCleanups.values()) {
    cleanup()
  }
  tabCleanups.clear()
})

const handleLogEntrySelect = (payload) => {
  emit('log-entry-select', payload)
}

const resolveTabIcon = (tab) => {
  if (!tab) {
    return 'list_alt'
  }
  switch (tab.type) {
    case 'table':
      return 'table_chart'
    case 'chart':
      return 'show_chart'
    default:
      return 'list_alt'
  }
}

const forwardChartStateUpdate = (payload) => {
  if (!payload) {
    return
  }
  const tabId = payload.tabId || payload.id || activeTab.value?.id || null
  if (!tabId) {
    return
  }
  // eslint-disable-next-line no-unused-vars
  const { tabId: _ignored, ...state } = payload
  emit('chart-state-updated', tabId, state)
}

const renamingTabId = ref(null)
const editedTitle = ref('')

const startRenaming = (tab) => {
  renamingTabId.value = tab.id
  editedTitle.value = tab.title
}

const finishRenaming = (tabId) => {
  if (renamingTabId.value !== null) {
    emit('rename-tab', { id: tabId, title: editedTitle.value })
    renamingTabId.value = null
    editedTitle.value = ''
  }
}

const vFocus = {
  mounted: (el) => {
    el.focus()
    el.select()
  }
}

defineExpose({ reorderTabs })
</script>

<template>
  <TabsRoot
    :model-value="activeTabId"
    activation-mode="automatic"
    class="flex h-full flex-col bg-surface-container"
    @update:model-value="selectTab"
  >
    <!-- Tab Headers -->
    <div class="flex items-center border-b border-border bg-surface-low pr-2">
      <TabsList
        aria-label="Open tabs"
        class="flex flex-1 items-center overflow-x-auto"
        :class="{ 'is-dragging-tab': isDragging }"
      >
        <TabsTrigger
          v-for="(tab, index) in tabs"
          :key="tab.id"
          :value="tab.id"
          as="div"
          :ref="(comp) => registerTabElement(tab.id, index, comp?.$el || comp)"
          :aria-label="tab.title"
          :data-testid="`tab-${tab.id}`"
          class="group relative flex h-10 max-w-[230px] shrink-0 cursor-pointer select-none items-center gap-2 border-r border-border/60 px-3 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/60"
          :class="[
            tab.id === activeTabId
              ? 'bg-surface-container font-medium text-surface-foreground'
              : 'bg-surface-low text-muted hover:bg-surface-high/60 hover:text-surface-foreground',
            tab.id === draggedTabId ? 'opacity-50' : '',
            index === dragOverIndex && dragOverEdge === 'left' ? 'border-l-2 border-l-primary bg-surface-high' : '',
            index === dragOverIndex && dragOverEdge === 'right' ? 'border-r-2 border-r-primary bg-surface-high' : '',
            tab.type === 'chart' && tab.chartState?.isPolling ? 'polling-active' : '',
          ]"
          @dblclick="startRenaming(tab)"
        >
          <!-- Active indicator bar -->
          <span
            v-if="tab.id === activeTabId"
            class="absolute bottom-0 left-0 right-0 h-[2px] bg-primary"
          />

          <UiIcon
            :name="resolveTabIcon(tab)"
            :size="16"
            class="tab-icon shrink-0"
            :class="tab.id === activeTabId ? 'text-primary' : 'text-muted'"
          />

          <input
            v-if="renamingTabId === tab.id"
            v-model="editedTitle"
            v-focus
            type="text"
            class="tab-title-input w-full min-w-[60px] rounded border border-primary bg-surface px-1.5 py-0.5 text-sm text-surface-foreground outline-none"
            @click.stop
            @blur.stop="finishRenaming(tab.id)"
            @keydown.enter.stop="finishRenaming(tab.id)"
            @keydown.esc="renamingTabId = null"
            @keydown.left.stop
            @keydown.right.stop
            @keydown.home.stop
            @keydown.end.stop
          />
          <span v-else class="tab-title truncate">{{ tab.title }}</span>

          <button
            v-if="tabs.length > 1"
            type="button"
            aria-label="Close tab"
            class="close-tab-btn ml-1 -mr-1 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-muted transition-all hover:bg-danger-soft hover:text-danger cursor-pointer"
            :class="tab.id === activeTabId ? 'opacity-70 hover:opacity-100' : 'opacity-0 group-hover:opacity-100'"
            @click.stop="closeTab(tab.id)"
          >
            <UiIcon name="close" class="text-[15px]" />
          </button>
        </TabsTrigger>
      </TabsList>

      <UiButton
        variant="ghost"
        size="icon-sm"
        class="add-tab-btn ml-1 shrink-0"
        title="Add new log tab"
        aria-label="Add new log tab"
        @click="addTab"
      >
        <UiIcon name="add" class="text-[18px]" />
      </UiButton>
    </div>

    <!-- Tab Content -->
    <div role="tabpanel" class="flex-1 overflow-hidden bg-surface-container">
      <KeepAlive>
        <component
          :is="activeComponent"
          :key="activeTab?.id"
          v-bind="tabComponentProps"
          @entry-select="handleLogEntrySelect"
          @data-updated="$emit('table-data-updated', activeTab.id, $event)"
          @state-update="forwardChartStateUpdate"
        />
      </KeepAlive>
    </div>
  </TabsRoot>
</template>

<style scoped>
.is-dragging-tab [role="tab"] * {
  pointer-events: none;
}

.polling-active .tab-icon {
  animation: tab-pulse 1.2s ease-in-out infinite;
}

@keyframes tab-pulse {
  0%, 100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.45;
    transform: scale(0.92);
  }
}
</style>
