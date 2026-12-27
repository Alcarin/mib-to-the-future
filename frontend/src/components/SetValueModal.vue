<script setup>
/**
 * @vue-component
 * @description Modal dialog to perform SNMP SET operations on a writable MIB node.
 * It provides a dynamic form based on the node syntax (numeric, enum, string, OID, IP, bits).
 *
 * @vue-prop {boolean} show - Controls the visibility of the modal.
 * @vue-prop {object|null} node - The currently selected MIB node (must include name, oid, syntax, access).
 * @vue-prop {object|null} currentValue - Result of the pre-fetch SNMP GET (may be null when unavailable).
 * @vue-prop {boolean} loading - Indicates if the pre-fetch GET is in progress.
 * @vue-prop {string} loadError - Optional error message from the pre-fetch GET.
 *
 * @vue-event {void} cancel - Emitted when the user cancels the dialog.
 * @vue-event {object} confirm - Emitted with the payload to send to SNMP SET (valueType, value, displayValue, encoding?).
 */
import { computed, ref, watch } from 'vue'
import { UiDialog, UiInput, UiSelect, UiButton } from './ui'
import { ipv4Schema, oidSchema, validateWithSchema } from '../utils/validation'

const props = defineProps({
  show: {
    type: Boolean,
    default: false
  },
  node: {
    type: Object,
    default: () => null
  },
  currentValue: {
    type: Object,
    default: () => null
  },
  loading: {
    type: Boolean,
    default: false
  },
  loadError: {
    type: String,
    default: ''
  }
})

const emit = defineEmits(['cancel', 'confirm'])

const createEmptyMetadata = () => ({
  raw: '',
  baseType: '',
  baseTypeUpper: '',
  inputKind: 'text',
  valueType: 'string',
  ranges: [],
  size: null,
  enums: [],
  bits: [],
  isEnum: false,
  isBits: false
})

function parseSyntaxMetadata(syntax) {
  if (!syntax || typeof syntax !== 'string') {
    return createEmptyMetadata()
  }

  const raw = syntax.trim()
  if (!raw) {
    const metadata = createEmptyMetadata()
    metadata.raw = raw
    return metadata
  }

  const metadata = createEmptyMetadata()
  metadata.raw = raw
  const normalized = raw.replace(/\s+/g, ' ').trim()

  const baseMatch = normalized.match(/^[A-Za-z0-9-]+(?:\s+[A-Za-z0-9-]+)?/)
  const baseType = baseMatch ? baseMatch[0] : ''
  const baseTypeUpper = baseType.toUpperCase()

  metadata.baseType = baseType
  metadata.baseTypeUpper = baseTypeUpper

  const enumSectionMatch = normalized.match(/\{([^}]*)\}/)
  if (enumSectionMatch) {
    const entries = enumSectionMatch[1].split(',').map(item => item.trim()).filter(Boolean)
    for (const entry of entries) {
      const enumMatch = entry.match(/^([A-Za-z0-9_-]+)\s*\(\s*(-?\d+)\s*\)$/)
      if (enumMatch) {
        metadata.enums.push({
          name: enumMatch[1],
          value: Number.parseInt(enumMatch[2], 10)
        })
      }
    }
  }

  const rangeMatches = [...normalized.matchAll(/(-?\d+)\s*\.\.\s*(-?\d+)/g)]
  if (rangeMatches.length > 0) {
    metadata.ranges = rangeMatches.map(match => ({
      min: Number.parseInt(match[1], 10),
      max: Number.parseInt(match[2], 10)
    }))
  }

  const sizeMatch = normalized.match(/SIZE\s*\(\s*(\d+)\s*\.\.\s*(\d+)\s*\)/i)
  if (sizeMatch) {
    metadata.size = {
      min: Number.parseInt(sizeMatch[1], 10),
      max: Number.parseInt(sizeMatch[2], 10)
    }
  }

  metadata.isBits = baseTypeUpper.includes('BITS') || baseTypeUpper.includes('BIT STRING')
  metadata.isEnum = baseTypeUpper.includes('ENUMERATED') || (!metadata.isBits && metadata.enums.length > 0)

  if (metadata.isBits && metadata.enums.length) {
    metadata.bits = metadata.enums.map(({ name, value }) => ({ name, value }))
    metadata.enums = []
  }

  const inputKind = detectInputKind(metadata)
  metadata.inputKind = inputKind
  metadata.valueType = mapValueType(metadata, inputKind)

  if (!metadata.size && inputKind === 'text') {
    metadata.size = { min: 0, max: 65535 }
  }

  return metadata
}

function detectInputKind(metadata) {
  const upper = metadata.baseTypeUpper
  if (metadata.isBits) {
    return 'bits'
  }
  if (metadata.isEnum) {
    return 'enum'
  }
  if (upper.includes('IPADDRESS')) {
    return 'ip'
  }
  if (upper.includes('OBJECT IDENTIFIER')) {
    return 'oid'
  }
  if (
    upper.includes('OCTET STRING') ||
    upper.includes('DISPLAYSTRING') ||
    (upper.includes('STRING') && !upper.includes('BIT STRING'))
  ) {
    return 'text'
  }
  if (
    upper.includes('INTEGER') ||
    upper.includes('UNSIGNED') ||
    upper.includes('UINTEGER') ||
    upper.includes('COUNTER') ||
    upper.includes('GAUGE') ||
    upper.includes('TIMETICKS')
  ) {
    return 'number'
  }
  if (upper.includes('OPAQUE')) {
    return 'text'
  }
  return 'text'
}

function mapValueType(metadata, inputKind) {
  const upper = metadata.baseTypeUpper
  if (metadata.isBits) return 'bits'
  if (inputKind === 'enum') return 'integer'

  if (upper.includes('COUNTER64')) return 'counter64'
  if (upper.includes('COUNTER32')) return 'counter32'
  if (upper.includes('GAUGE32')) return 'gauge32'
  if (upper.includes('UNSIGNED32') || upper.includes('UINTEGER32')) return 'unsigned32'
  if (upper.includes('TIMETICKS')) return 'timeticks'
  if (upper.includes('IPADDRESS')) return 'ipaddress'
  if (upper.includes('OBJECT IDENTIFIER')) return 'objectIdentifier'
  if (upper.includes('OPAQUE')) return 'opaque'
  if (upper.includes('INTEGER')) return 'integer'

  if (inputKind === 'number') {
    return 'integer'
  }

  return 'string'
}

function deriveInitialFormValue(metadata, currentValue) {
  if (!currentValue) {
    if (metadata.inputKind === 'enum') {
      return metadata.enums.length > 0 ? String(metadata.enums[0].value) : ''
    }
    return ''
  }

  switch (metadata.inputKind) {
    case 'enum': {
      const raw = currentValue.rawValue ?? currentValue.value ?? ''
      const parsed = Number.parseInt(raw, 10)
      if (!Number.isNaN(parsed) && metadata.enums.some(option => option.value === parsed)) {
        return String(parsed)
      }
      return metadata.enums.length > 0 ? String(metadata.enums[0].value) : ''
    }
    case 'number': {
      const raw = currentValue.rawValue ?? currentValue.value ?? currentValue.displayValue
      const parsed = Number(raw)
      return Number.isFinite(parsed) ? String(parsed) : ''
    }
    case 'ip':
    case 'oid':
    case 'text':
    default: {
      const raw = currentValue.displayValue ?? currentValue.value ?? ''
      return raw == null ? '' : String(raw)
    }
  }
}

function deriveInitialBits(metadata, currentValue) {
  if (!currentValue || !metadata.bits.length) {
    return []
  }

  const raw = currentValue.rawValue ?? currentValue.value ?? ''
  if (typeof raw !== 'string') {
    return []
  }

  const bits = []
  for (const bit of metadata.bits) {
    if (raw.includes(bit.name) || raw.includes(`(${bit.value})`)) {
      bits.push(bit.value)
    }
  }
  return bits
}

function validateFormValue(metadata, inputValue) {
  const trimmed = typeof inputValue === 'string' ? inputValue.trim() : inputValue

  if (metadata.inputKind === 'number') {
    if (trimmed === '' || trimmed === null || trimmed === undefined) {
      return { valid: false, message: 'Value is required.' }
    }
    const parsed = Number(trimmed)
    if (!Number.isFinite(parsed)) {
      return { valid: false, message: 'Enter a valid number.' }
    }
    if (metadata.ranges.length) {
      const withinRange = metadata.ranges.some(({ min, max }) => parsed >= min && parsed <= max)
      if (!withinRange) {
        return { valid: false, message: 'Value is outside the allowed range.' }
      }
    }
    return { valid: true, message: '' }
  }

  if (metadata.inputKind === 'enum') {
    if (trimmed === '' || trimmed === null || trimmed === undefined) {
      return { valid: false, message: 'Select an option.' }
    }
    return { valid: true, message: '' }
  }

  if (metadata.inputKind === 'ip') {
    return validateWithSchema(ipv4Schema, trimmed)
  }

  if (metadata.inputKind === 'oid') {
    return validateWithSchema(oidSchema, trimmed)
  }

  if (metadata.inputKind === 'text' && metadata.size) {
    const length = String(inputValue ?? '').length
    if (length < metadata.size.min || length > metadata.size.max) {
      return { valid: false, message: `Length must be between ${metadata.size.min} and ${metadata.size.max}.` }
    }
  }

  return { valid: true, message: '' }
}

function buildPayload(metadata, inputValue) {
  const result = {
    valueType: metadata.valueType,
    value: null,
    displayValue: ''
  }

  switch (metadata.inputKind) {
    case 'enum': {
      const numericValue = Number.parseInt(inputValue, 10)
      const option = metadata.enums.find(item => item.value === numericValue)
      result.value = numericValue
      result.displayValue = option ? `${option.name} (${option.value})` : String(numericValue)
      break
    }
    case 'number': {
      const numericValue = Number(inputValue)
      result.value = numericValue
      result.displayValue = String(inputValue)
      break
    }
    case 'ip':
    case 'oid':
    case 'text': {
      result.value = String(inputValue ?? '')
      result.displayValue = result.value
      break
    }
    default: {
      result.value = String(inputValue ?? '')
      result.displayValue = result.value
      break
    }
  }

  return result
}

function buildBitsPayload(metadata, bitSet) {
  const sortedBits = Array.from(bitSet).sort((a, b) => a - b)
  const buffer = bitsToBytes(sortedBits)
  const labels = metadata.bits
    .filter(bit => sortedBits.includes(bit.value))
    .map(bit => bit.name)
  return {
    valueType: 'bits',
    value: Array.from(buffer),
    displayValue: labels.length ? labels.join(', ') : '0'
  }
}

function bitsToBytes(selectedBits) {
  if (!selectedBits.length) {
    return new Uint8Array(0)
  }
  const maxBit = Math.max(...selectedBits)
  const length = Math.floor(maxBit / 8) + 1
  const bytes = new Uint8Array(length)
  for (const bit of selectedBits) {
    const byteIndex = Math.floor(bit / 8)
    const bitIndex = bit % 8
    bytes[byteIndex] |= 1 << (7 - bitIndex)
  }
  return bytes
}

const syntaxMetadata = computed(() => parseSyntaxMetadata(props.node?.syntax))

const formValue = ref('')
const bitSelection = ref(new Set())
const touched = ref(false)

const nodeName = computed(() => props.node?.name || props.node?.oid || '')
const nodeOid = computed(() => props.node?.oid || '')
const nodeSyntax = computed(() => props.node?.syntax || 'N/A')
const nodeTypeLabel = computed(() => props.node?.type || 'N/A')

const currentDisplayValue = computed(() => props.currentValue?.displayValue ?? props.currentValue?.value ?? '')

watch(
  () => props.show,
  (visible) => {
    if (visible) {
      initializeForm()
      touched.value = false
    }
  }
)

watch(
  () => props.currentValue,
  () => {
    if (!props.show) {
      return
    }
    initializeForm()
  }
)

watch(
  () => syntaxMetadata.value,
  () => {
    if (!props.show) {
      return
    }
    initializeForm()
  }
)

function initializeForm() {
  const metadata = syntaxMetadata.value
  touched.value = false

  if (metadata.isBits) {
    const initialBits = deriveInitialBits(metadata, props.currentValue)
    bitSelection.value = new Set(initialBits)
    formValue.value = ''
    return
  }

  const initialValue = deriveInitialFormValue(metadata, props.currentValue)
  formValue.value = initialValue
}

const validationState = computed(() => {
  const metadata = syntaxMetadata.value
  if (metadata.isBits) {
    return { valid: true, message: '' }
  }
  return validateFormValue(metadata, formValue.value)
})

const canSubmit = computed(() => {
  if (!props.node) {
    return false
  }
  if (syntaxMetadata.value.isBits) {
    return true
  }
  return validationState.value.valid && formValue.value !== null
})

const dialogError = computed(() => {
  if (!touched.value) return ''
  return validationState.value.valid ? '' : validationState.value.message
})

const handleCancel = () => {
  emit('cancel')
}

const handleKeyDown = (event) => {
  if (event.key === 'Escape') {
    event.preventDefault()
    emit('cancel')
  } else if (event.key === 'Enter' && !event.shiftKey && syntaxMetadata.value.inputKind !== 'text') {
    event.preventDefault()
    submit()
  }
}

const toggleBit = (bit) => {
  const next = new Set(bitSelection.value)
  if (next.has(bit)) {
    next.delete(bit)
  } else {
    next.add(bit)
  }
  bitSelection.value = next
}

const submit = () => {
  touched.value = true
  if (!canSubmit.value) {
    return
  }

  const metadata = syntaxMetadata.value
  const payload = metadata.isBits
    ? buildBitsPayload(metadata, bitSelection.value)
    : buildPayload(metadata, formValue.value)

  emit('confirm', payload)
}
</script>

<template>
  <UiDialog
    :open="show"
    title="SNMP SET"
    class="max-w-xl"
    @update:open="(val) => { if (!val) handleCancel() }"
  >
    <div class="space-y-4" @keydown="handleKeyDown">
      <section class="grid grid-cols-2 gap-3 rounded-xl border border-border bg-surface-container p-3.5">
        <div class="flex flex-col gap-0.5">
          <span class="text-[11px] font-semibold uppercase tracking-wider text-muted">Name</span>
          <span class="break-words text-sm text-surface-foreground">{{ nodeName }}</span>
        </div>
        <div class="flex flex-col gap-0.5">
          <span class="text-[11px] font-semibold uppercase tracking-wider text-muted">OID</span>
          <code class="w-fit rounded bg-surface-highest px-1.5 py-0.5 font-mono text-xs text-surface-foreground">{{ nodeOid }}</code>
        </div>
        <div class="flex flex-col gap-0.5">
          <span class="text-[11px] font-semibold uppercase tracking-wider text-muted">Type</span>
          <span class="break-words text-sm text-surface-foreground">{{ nodeTypeLabel }}</span>
        </div>
        <div class="flex flex-col gap-0.5">
          <span class="text-[11px] font-semibold uppercase tracking-wider text-muted">Syntax</span>
          <span class="break-words text-sm text-surface-foreground">{{ nodeSyntax }}</span>
        </div>
      </section>

      <section class="space-y-1.5">
        <span class="block text-[11px] font-semibold uppercase tracking-wider text-muted">Current value</span>
        <div class="flex min-h-[38px] items-center gap-2 rounded-lg border border-border bg-surface-low px-3 py-1.5">
          <UiIcon v-if="loading" name="progress_activity" :size="18" class="animate-spin text-primary" />
          <span v-else-if="props.loadError" class="text-xs text-danger">{{ props.loadError }}</span>
          <span v-else-if="currentDisplayValue" class="break-words font-mono text-sm text-surface-foreground">{{ currentDisplayValue }}</span>
          <span v-else class="text-xs text-muted">No value available</span>
        </div>
      </section>

      <section class="space-y-2">
        <template v-if="syntaxMetadata.inputKind === 'enum'">
          <UiSelect
            label="New value"
            :model-value="String(formValue)"
            :options="syntaxMetadata.enums.map(opt => ({ value: String(opt.value), label: `${opt.name} (${opt.value})` }))"
            class="w-full"
            @change="(val) => (formValue = val)"
          />
          <p v-if="dialogError" class="text-xs font-medium text-danger">{{ dialogError }}</p>
        </template>

        <template v-else-if="syntaxMetadata.inputKind === 'number'">
          <UiInput
            label="New value"
            type="number"
            mono
            :model-value="String(formValue)"
            @input="formValue = $event.target.value"
          />
          <p v-if="dialogError" class="text-xs font-medium text-danger">{{ dialogError }}</p>
          <p v-if="syntaxMetadata.ranges.length" class="text-xs text-muted">
            Allowed range:
            <span v-for="(range, idx) in syntaxMetadata.ranges" :key="idx">
              {{ range.min }}..{{ range.max }}<span v-if="idx < syntaxMetadata.ranges.length - 1"> or </span>
            </span>
          </p>
        </template>

        <template v-else-if="syntaxMetadata.inputKind === 'ip'">
          <UiInput
            label="IPv4 address"
            mono
            placeholder="192.168.0.1"
            :model-value="String(formValue)"
            @input="formValue = $event.target.value"
          />
          <p v-if="dialogError" class="text-xs font-medium text-danger">{{ dialogError }}</p>
        </template>

        <template v-else-if="syntaxMetadata.inputKind === 'oid'">
          <UiInput
            label="Object Identifier"
            mono
            placeholder="1.3.6.1.2.1.1.5.0"
            :model-value="String(formValue)"
            @input="formValue = $event.target.value"
          />
          <p v-if="dialogError" class="text-xs font-medium text-danger">{{ dialogError }}</p>
          <p class="text-xs text-muted">Use dotted numeric notation, e.g., <code class="font-mono">1.3.6.1.2.1.1.5.0</code>.</p>
        </template>

        <template v-else-if="syntaxMetadata.inputKind === 'bits'">
          <div class="flex max-h-44 flex-col gap-1.5 overflow-y-auto rounded-lg border border-border bg-surface-low p-2">
            <label
              v-for="bit in syntaxMetadata.bits"
              :key="bit.value"
              class="flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1 hover:bg-surface-high"
            >
              <input
                type="checkbox"
                class="h-4 w-4 accent-primary"
                :checked="bitSelection.has(bit.value)"
                @change="toggleBit(bit.value)"
              />
              <span class="text-sm text-surface-foreground">{{ bit.name }} ({{ bit.value }})</span>
            </label>
          </div>
          <p class="text-xs text-muted">Selected flags will be set to 1; others will be cleared.</p>
        </template>

        <template v-else>
          <UiInput
            label="New value"
            :model-value="String(formValue)"
            @input="formValue = $event.target.value"
          />
          <p v-if="dialogError" class="text-xs font-medium text-danger">{{ dialogError }}</p>
          <p v-if="syntaxMetadata.size" class="text-xs text-muted">
            Length between {{ syntaxMetadata.size.min }} and {{ syntaxMetadata.size.max }} characters.
          </p>
        </template>
      </section>
    </div>

    <template #footer>
      <UiButton variant="ghost" size="sm" @click="handleCancel">Cancel</UiButton>
      <UiButton variant="primary" size="sm" :disabled="!canSubmit" @click="submit">Apply</UiButton>
    </template>
  </UiDialog>
</template>
