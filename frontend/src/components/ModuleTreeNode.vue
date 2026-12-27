<script setup>
import { computed } from 'vue'

defineOptions({ name: 'ModuleTreeNode' })

const props = defineProps({
  node: {
    type: Object,
    required: true
  },
  level: {
    type: Number,
    default: 0
  },
  expanded: {
    type: Object,
    required: true
  }
})

const emit = defineEmits(['toggle'])

const hasChildren = computed(() => Array.isArray(props.node?.children) && props.node.children.length > 0)
const isExpanded = computed(() => props.expanded.has(props.node?.oid))

const handleToggle = (event) => {
  event?.stopPropagation?.()
  if (hasChildren.value) {
    emit('toggle', props.node.oid)
  }
}

const handleKeydown = (event) => {
  if (!hasChildren.value) return
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    handleToggle(event)
  } else if (event.key === 'ArrowRight' && !isExpanded.value) {
    event.preventDefault()
    emit('toggle', props.node.oid)
  } else if (event.key === 'ArrowLeft' && isExpanded.value) {
    event.preventDefault()
    emit('toggle', props.node.oid)
  }
}
</script>

<template>
  <li
    class="module-tree-node"
    role="treeitem"
    :aria-level="level + 1"
    :aria-expanded="hasChildren ? isExpanded : undefined"
  >
    <div
      class="module-tree-row"
      tabindex="0"
      :style="{ paddingLeft: `${level * 16}px` }"
      @click="handleToggle"
      @keydown="handleKeydown"
    >
      <UiIcon
        v-if="hasChildren"
        :name="isExpanded ? 'expand_more' : 'chevron_right'"
        :size="16"
        class="toggle-icon"
      />
      <span v-else class="toggle-icon toggle-icon--placeholder"></span>
      <span class="module-tree-name">{{ node.name || node.oid }}</span>
    </div>
    <ul v-if="hasChildren && isExpanded" role="group" class="module-tree-children">
      <ModuleTreeNode
        v-for="child in node.children"
        :key="child.oid"
        :node="child"
        :level="level + 1"
        :expanded="expanded"
        @toggle="emit('toggle', $event)"
      />
    </ul>
  </li>
</template>

<style scoped>
.module-tree-node {
  list-style: none;
}

.module-tree-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 8px;
  border-radius: 12px;
  cursor: pointer;
  transition: background-color 0.15s ease;
  color: var(--md-sys-color-on-surface);
}

.module-tree-row:hover {
  background-color: var(--md-sys-color-surface-container-high);
}

.module-tree-row:focus-visible {
  outline: 2px solid var(--md-sys-color-primary);
  outline-offset: -2px;
}

.module-tree-name {
  font-size: 14px;
}

.toggle-icon {
  font-size: 18px;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--md-sys-color-on-surface-variant);
}

.toggle-icon--placeholder {
  width: 24px;
  height: 24px;
}

.module-tree-children {
  padding-left: 0;
  margin: 0;
}
</style>
