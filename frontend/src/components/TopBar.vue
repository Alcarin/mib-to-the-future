<script setup>
/**
 * @vue-component
 * @description The main top bar of the application, containing controls for host configuration,
 * OID input, operation selection, and main actions like executing SNMP queries.
 *
 * @vue-prop {Object} host - The current host configuration object.
 * @vue-prop {String} selectedOid - The currently selected or entered OID.
 * @vue-prop {String} operation - The currently selected SNMP operation.
 *
 * @vue-event {Object} update:host - Emitted when the host configuration is updated.
 * @vue-event {string} update:selectedOid - Emitted when the OID is updated.
 * @vue-event {string} update:operation - Emitted when the SNMP operation is changed.
 * @vue-event {void} execute - Emitted to trigger the execution of the selected SNMP operation.
 * @vue-event {void} load-mib - Emitted to open the MIB manager dialog for loading MIBs.
 */
import { computed, ref, watch, onBeforeUnmount } from 'vue'
import HostSettingsModal from './HostSettingsModal.vue'
import PreferencesModal from './PreferencesModal.vue'
import {
  UiButton,
  UiInput,
  UiSelect,
  UiDropdownMenu,
  UiDropdownMenuItem,
  UiDropdownMenuSeparator,
} from './ui'

const props = defineProps({
  host: Object,
  selectedOid: String,
  operation: String,
  hostSuggestions: {
    type: Array,
    default: () => []
  }
})

const emit = defineEmits(['update:host', 'update:selectedOid', 'update:operation', 'execute', 'load-mib', 'delete-host'])

const hostModel = computed(() => props.host ?? {
  address: '',
  port: 161,
  community: 'public',
  version: 'v2c',
  contextName: '',
  securityLevel: '',
  securityUsername: '',
  authProtocol: '',
  authPassword: '',
  privProtocol: '',
  privPassword: ''
})

const sanitizeSuggestion = (entry) => ({
  address: entry?.address ?? '',
  port: Number.parseInt(entry?.port, 10) > 0 ? Number.parseInt(entry.port, 10) : 161,
  community: entry?.community ?? 'public',
  writeCommunity: entry?.writeCommunity ?? entry?.community ?? 'public',
  version: entry?.version ?? 'v2c',
  contextName: entry?.contextName ?? '',
  securityLevel: entry?.securityLevel ?? '',
  securityUsername: entry?.securityUsername ?? '',
  authProtocol: entry?.authProtocol ?? '',
  authPassword: entry?.authPassword ?? '',
  privProtocol: entry?.privProtocol ?? '',
  privPassword: entry?.privPassword ?? '',
  lastUsedAt: entry?.lastUsedAt ?? ''
})

const hostSuggestionsModel = computed(() => {
  if (!Array.isArray(props.hostSuggestions)) {
    return []
  }
  const seen = new Set()
  const result = []
  for (const entry of props.hostSuggestions) {
    const normalized = sanitizeSuggestion(entry)
    if (!normalized.address || seen.has(normalized.address)) {
      continue
    }
    seen.add(normalized.address)
    result.push(normalized)
  }
  return result
})

const showHostSuggestions = ref(false)
const highlightedSuggestionIndex = ref(-1)
let hideSuggestionsTimer = null

const filteredHostSuggestions = computed(() => {
  const base = hostSuggestionsModel.value
  if (base.length === 0) {
    return []
  }

  const query = hostModel.value.address?.toLowerCase?.().trim() ?? ''
  if (!query) {
    return base
  }

  return base.filter((item) => item.address.toLowerCase().includes(query))
})

const shouldShowHostSuggestions = computed(
  () => showHostSuggestions.value && filteredHostSuggestions.value.length > 0
)

const emitHostUpdate = (patch) => {
  emit('update:host', {
    ...hostModel.value,
    ...patch
  })
}

const openHostSuggestions = () => {
  if (filteredHostSuggestions.value.length === 0) {
    showHostSuggestions.value = false
    highlightedSuggestionIndex.value = -1
    return
  }
  showHostSuggestions.value = true
}

const closeHostSuggestions = () => {
  showHostSuggestions.value = false
  highlightedSuggestionIndex.value = -1
}

const cancelHideSuggestions = () => {
  if (hideSuggestionsTimer) {
    clearTimeout(hideSuggestionsTimer)
    hideSuggestionsTimer = null
  }
}

const scheduleHideSuggestions = () => {
  cancelHideSuggestions()
  hideSuggestionsTimer = setTimeout(() => {
    closeHostSuggestions()
  }, 120)
}

const handleHostInput = (event) => {
  emitHostUpdate({ address: event.target.value })
  cancelHideSuggestions()
  openHostSuggestions()
}

const handleHostFocus = () => {
  cancelHideSuggestions()
  openHostSuggestions()
}

const handleHostBlur = () => {
  scheduleHideSuggestions()
}

const selectHostSuggestion = (suggestion) => {
  if (!suggestion?.address) {
    return
  }
  // eslint-disable-next-line no-unused-vars
  const { lastUsedAt, createdAt, ...rest } = suggestion
  emit('update:host', {
    ...hostModel.value,
    ...rest
  })
  closeHostSuggestions()
}

const handleHostKeydown = (event) => {
  if (!shouldShowHostSuggestions.value) {
    if (event.key === 'Escape') {
      closeHostSuggestions()
    }
    return
  }

  switch (event.key) {
    case 'ArrowDown':
      event.preventDefault()
      highlightedSuggestionIndex.value =
        (highlightedSuggestionIndex.value + 1) % filteredHostSuggestions.value.length
      break
    case 'ArrowUp':
      event.preventDefault()
      highlightedSuggestionIndex.value =
        highlightedSuggestionIndex.value <= 0
          ? filteredHostSuggestions.value.length - 1
          : highlightedSuggestionIndex.value - 1
      break
    case 'Enter':
      if (highlightedSuggestionIndex.value >= 0) {
        event.preventDefault()
        selectHostSuggestion(filteredHostSuggestions.value[highlightedSuggestionIndex.value])
      } else {
        closeHostSuggestions()
      }
      break
    case 'Escape':
      event.preventDefault()
      closeHostSuggestions()
      break
    default:
      break
  }
}

const formatHostSuggestionMeta = (suggestion) => {
  const version = suggestion?.version ? suggestion.version.toUpperCase() : 'SNMP'
  const port = suggestion?.port ?? 161
  if ((suggestion?.version ?? '').toLowerCase() === 'v3') {
    const level = suggestion?.securityLevel || 'noAuthNoPriv'
    return `${level} • ${version} • :${port}`
  }
  const community = suggestion?.community ?? 'public'
  const writeCommunity = suggestion?.writeCommunity ?? community
  const label = writeCommunity && writeCommunity !== community
    ? `${community}→${writeCommunity}`
    : community
  return `${label} • ${version} • :${port}`
}

watch(filteredHostSuggestions, (next) => {
  if (next.length === 0) {
    highlightedSuggestionIndex.value = -1
    return
  }
  if (highlightedSuggestionIndex.value >= next.length) {
    highlightedSuggestionIndex.value = -1
  }
})

watch(showHostSuggestions, (isVisible) => {
  if (!isVisible) {
    highlightedSuggestionIndex.value = -1
  }
})

onBeforeUnmount(() => {
  cancelHideSuggestions()
})

const oidModel = computed({
  get: () => props.selectedOid,
  set: (val) => emit('update:selectedOid', val)
})

const operationModel = computed({
  get: () => props.operation,
  set: (val) => emit('update:operation', val)
})

const isSettingsModalOpen = ref(false)
const isPreferencesModalOpen = ref(false)

const operations = [
  { value: 'get', label: 'GET' },
  { value: 'getnext', label: 'GET NEXT' },
  { value: 'getbulk', label: 'GET BULK' },
  { value: 'walk', label: 'WALK' },
  { value: 'set', label: 'SET' }
]

const snmpVersions = [
  { value: 'v1', label: 'SNMPv1' },
  { value: 'v2c', label: 'SNMPv2c' },
  { value: 'v3', label: 'SNMPv3' }
]
</script>

<template>
  <header class="relative z-20 flex flex-wrap items-center gap-3 border-b border-border bg-surface-container px-3 py-2.5 shadow-ds-sm">
    <!-- App Menu -->
    <UiDropdownMenu align="start">
      <template #trigger>
        <UiButton variant="ghost" size="icon" title="File Menu" aria-label="File Menu">
          <UiIcon name="menu" class="text-[20px]" />
        </UiButton>
      </template>

      <UiDropdownMenuItem @select="emit('load-mib')">
        <UiIcon name="folder_open" class="text-[18px] text-muted" />
        <span>Load MIB</span>
      </UiDropdownMenuItem>
      <UiDropdownMenuSeparator />
      <UiDropdownMenuItem @select="isPreferencesModalOpen = true">
        <UiIcon name="tune" class="text-[18px] text-muted" />
        <span>Preferences</span>
      </UiDropdownMenuItem>
    </UiDropdownMenu>

    <!-- Host Configuration -->
    <div class="relative min-w-[230px] max-w-[300px] flex-[0.8_1_230px]">
      <UiInput
        data-testid="host-input"
        label="Host"
        :model-value="hostModel.address"
        placeholder="192.168.1.1"
        autocomplete="off"
        @input="handleHostInput"
        @focus="handleHostFocus"
        @blur="handleHostBlur"
        @keydown="handleHostKeydown"
      >
        <template #leading>
          <UiIcon name="dns" class="text-[17px]" />
        </template>
        <template #trailing>
          <UiButton
            variant="ghost"
            size="icon-sm"
            data-testid="host-settings-btn"
            title="Host Settings"
            aria-label="Host Settings"
            @click="isSettingsModalOpen = true"
          >
            <UiIcon name="settings" class="text-[17px]" />
          </UiButton>
        </template>
      </UiInput>

      <div
        v-if="shouldShowHostSuggestions"
        class="ui-popover-enter absolute left-0 right-0 top-[calc(100%+6px)] z-40 max-h-60 overflow-y-auto overflow-x-hidden rounded-xl border border-border bg-surface p-1 shadow-ds-lg"
        role="listbox"
      >
        <div
          v-for="(suggestion, index) in filteredHostSuggestions"
          :key="suggestion.address"
          class="flex min-w-0 items-center gap-1 rounded-lg px-1 py-0.5 transition-colors"
          :class="index === highlightedSuggestionIndex ? 'bg-surface-high' : 'hover:bg-surface-high'"
          role="option"
          :aria-selected="index === highlightedSuggestionIndex"
          @mouseenter="() => { highlightedSuggestionIndex = index; cancelHideSuggestions() }"
        >
          <button
            type="button"
            class="host-suggestion__select flex min-w-0 flex-1 flex-col items-start gap-0.5 rounded-md px-2.5 py-1.5 text-left cursor-pointer focus:outline-none"
            @mousedown.prevent="selectHostSuggestion(suggestion)"
            @focus="highlightedSuggestionIndex = index"
          >
            <span class="max-w-full truncate text-sm font-semibold text-surface-foreground">{{ suggestion.address }}</span>
            <span class="max-w-full truncate font-mono text-[11px] text-muted">{{ formatHostSuggestionMeta(suggestion) }}</span>
          </button>
          <UiButton
            variant="danger-ghost"
            size="icon-sm"
            class="host-suggestion__delete shrink-0"
            title="Remove host"
            aria-label="Remove host"
            @click.stop="emit('delete-host', suggestion.address)"
          >
            <UiIcon name="delete" class="text-[16px]" />
          </UiButton>
        </div>
      </div>
    </div>

    <!-- OID, Operation & Execute -->
    <div class="flex min-w-[360px] flex-1 items-center gap-2.5">
      <div class="flex-1 min-w-0">
        <UiInput
          data-testid="oid-input"
          label="OID"
          mono
          :model-value="oidModel"
          placeholder="1.3.6.1.2.1.1.1.0"
          @update:model-value="(val) => (oidModel = val)"
          @keydown.enter="emit('execute')"
        />
      </div>

      <UiSelect
        data-testid="operation-select"
        label="Operation"
        v-model="operationModel"
        :options="operations"
        class="w-[140px]"
      />

      <UiButton
        data-testid="execute-btn"
        variant="primary"
        size="md"
        class="shrink-0 px-4"
        @click="emit('execute')"
      >
        <UiIcon name="play_arrow" class="text-[18px]" />
        <span>Execute</span>
      </UiButton>
    </div>
  </header>

  <HostSettingsModal
    v-model:show="isSettingsModalOpen"
    :host="host"
    @update:host="emit('update:host', $event)"
    :snmp-versions="snmpVersions"
  />

  <PreferencesModal v-model:show="isPreferencesModalOpen" />
</template>
