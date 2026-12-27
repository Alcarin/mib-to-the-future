/**
 * @file Main entry point for the Vue application.
 * Initializes Vue, global UiIcon component, and Tailwind CSS v4 design tokens.
 */
import { createApp } from 'vue'
import App from './App.vue'
import UiIcon from './components/ui/UiIcon.vue'
import 'vue-sonner/style.css'
import './style.css'

const app = createApp(App)
app.component('UiIcon', UiIcon)
app.mount('#app')
