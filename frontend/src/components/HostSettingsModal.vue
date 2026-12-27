<script setup>
/**
 * @vue-component
 * @description A modal dialog for configuring SNMP host settings.
 *
 * @vue-prop {Object} host - The host configuration object.
 * @vue-prop {Boolean} show - Controls the visibility of the modal.
 * @vue-prop {Array} snmpVersions - An array of available SNMP versions.
 *
 * @vue-event {Object} update:host - Emitted when the host configuration is updated.
 * @vue-event {boolean} update:show - Emitted to update the visibility of the modal.
 */
import { computed } from 'vue'
import { UiDialog, UiInput, UiSelect, UiButton } from './ui'

const props = defineProps({
  host: Object,
  show: Boolean,
  snmpVersions: Array
})

const emit = defineEmits(['update:host', 'update:show'])

const hostModel = computed(() => props.host ?? {})

const isV3 = computed(() => hostModel.value?.version === 'v3')

const securityLevels = [
  { value: 'noAuthNoPriv', label: 'NoAuthNoPriv' },
  { value: 'authNoPriv', label: 'AuthNoPriv' },
  { value: 'authPriv', label: 'AuthPriv' }
]

const authProtocols = [
  { value: 'MD5', label: 'MD5' },
  { value: 'SHA', label: 'SHA' },
  { value: 'SHA224', label: 'SHA-224' },
  { value: 'SHA256', label: 'SHA-256' },
  { value: 'SHA384', label: 'SHA-384' },
  { value: 'SHA512', label: 'SHA-512' }
]

const privProtocols = [
  { value: 'DES', label: 'DES' },
  { value: 'AES', label: 'AES' },
  { value: 'AES192', label: 'AES-192' },
  { value: 'AES192C', label: 'AES-192-C' },
  { value: 'AES256', label: 'AES-256' },
  { value: 'AES256C', label: 'AES-256-C' }
]

function updateHostField(field, value) {
  emit('update:host', { ...(props.host ?? {}), [field]: value })
}

function closeModal() {
  emit('update:show', false)
}
</script>

<template>
  <UiDialog
    :open="show"
    title="Host Settings"
    description="Configure SNMP port, protocol version, and credentials."
    class="max-w-xl"
    @update:open="(val) => emit('update:show', val)"
  >
    <div class="space-y-4">
      <!-- Core SNMP Configuration -->
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-12">
        <div class="sm:col-span-3">
          <UiInput
            data-testid="host-port-input"
            label="Port"
            type="number"
            mono
            :model-value="hostModel?.port ?? ''"
            @input="(e) => updateHostField('port', Number(e.target.value))"
          />
        </div>

        <div class="sm:col-span-4">
          <UiSelect
            data-testid="host-version-select"
            label="Version"
            :model-value="hostModel?.version ?? ''"
            :options="snmpVersions || []"
            class="w-full"
            @change="(val) => updateHostField('version', val)"
          />
        </div>

        <template v-if="!isV3">
          <div class="sm:col-span-5">
            <UiInput
              data-testid="host-community-input"
              label="Community"
              :model-value="hostModel?.community ?? ''"
              @input="(e) => updateHostField('community', e.target.value)"
            />
          </div>
          <div class="sm:col-span-12">
            <UiInput
              data-testid="host-write-community-input"
              label="Write Community"
              :model-value="hostModel?.writeCommunity ?? ''"
              @input="(e) => updateHostField('writeCommunity', e.target.value)"
            />
          </div>
        </template>
      </div>

      <!-- SNMPv3 Configuration -->
      <div v-if="isV3" class="v3-controls space-y-4 border-t border-border pt-4">
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <UiSelect
            label="Security Level"
            :model-value="hostModel?.securityLevel ?? ''"
            :options="securityLevels"
            class="w-full"
            @change="(val) => updateHostField('securityLevel', val)"
          />
          <UiInput
            label="Security Username"
            :model-value="hostModel?.securityUsername ?? ''"
            @input="(e) => updateHostField('securityUsername', e.target.value)"
          />
        </div>

        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <UiSelect
            label="Auth Protocol"
            :model-value="hostModel?.authProtocol ?? ''"
            :options="authProtocols"
            class="w-full"
            @change="(val) => updateHostField('authProtocol', val)"
          />
          <UiInput
            label="Auth Password"
            type="password"
            :model-value="hostModel?.authPassword ?? ''"
            @input="(e) => updateHostField('authPassword', e.target.value)"
          />
        </div>

        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <UiSelect
            label="Privacy Protocol"
            :model-value="hostModel?.privProtocol ?? ''"
            :options="privProtocols"
            class="w-full"
            @change="(val) => updateHostField('privProtocol', val)"
          />
          <UiInput
            label="Privacy Password"
            type="password"
            :model-value="hostModel?.privPassword ?? ''"
            @input="(e) => updateHostField('privPassword', e.target.value)"
          />
        </div>

        <UiInput
          label="Context Name"
          :model-value="hostModel?.contextName ?? ''"
          @input="(e) => updateHostField('contextName', e.target.value)"
        />
      </div>
    </div>

    <template #footer>
      <UiButton variant="ghost" size="sm" @click="closeModal">Cancel</UiButton>
      <UiButton variant="primary" size="sm" @click="closeModal">Done</UiButton>
    </template>
  </UiDialog>
</template>
