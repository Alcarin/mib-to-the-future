// frontend/src/composables/useNotifications.js
import { ref } from 'vue'
import { toast } from 'vue-sonner'

const notifications = ref([])

/**
 * Vue composable for managing notifications.
 * Mirrors notifications to `vue-sonner` for stacked, dismissible, theme-aware toasts.
 *
 * @returns {{
 *   notifications: import('vue').Ref<Array<Object>>,
 *   addNotification: (notification: Object) => void,
 *   removeNotification: (id: number) => void,
 * }}
 */
export function useNotifications() {
  const addNotification = (notification) => {
    const id = Date.now()
    const entry = { ...notification, id }
    notifications.value.push(entry)

    const message = entry.message ?? ''
    if (entry.type === 'success') {
      toast.success(message, { id })
    } else if (entry.type === 'error') {
      toast.error(message, { id })
    } else if (entry.type === 'warning') {
      toast.warning(message, { id })
    } else {
      toast.info(message, { id })
    }
  }

  const removeNotification = (id) => {
    const index = notifications.value.findIndex((n) => n.id === id)
    if (index !== -1) {
      notifications.value.splice(index, 1)
    }
    toast.dismiss(id)
  }

  return { notifications, addNotification, removeNotification }
}
