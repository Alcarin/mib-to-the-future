<script setup>
/**
 * @vue-component
 * @description A header component with a title, a search input, and a side-profile
 * DeLorean 88 MPH fire trail animation powered by GSAP and Canvas 2D.
 *
 * @vue-prop {String} [search=''] - The current search query.
 *
 * @vue-event {string} update:search - Emitted when the search query is updated. The payload is the new search string.
 */
import { ref, onBeforeUnmount } from 'vue'
import { gsap } from 'gsap'
import { UiInput } from './ui'
import { createDeLoreanFireEngine, isDarkSurface } from '../utils/deloreanFireEngine'

defineProps({
  search: {
    type: String,
    default: ''
  }
})

const emit = defineEmits(['update:search'])

const sidebarHeader = ref(null)
const sidebarTitle = ref(null)
const fxCanvas = ref(null)
const deloreanIcon = ref(null)
const titleTextEl = ref(null)

let deloreanTimeline = null
let fireEngine = null

/**
 * @function updateSearch
 * @description Handles updating the search query.
 * Emits an `update:search` event with the new input value.
 * @param {Event} event - The `input` event triggered by the text field.
 */
const updateSearch = (event) => {
  emit('update:search', event.target.value)
}

/**
 * @function startFireTrail
 * @description Launches the DeLorean 88 MPH side-profile fire trail & time-jump animation.
 * Respects `prefers-reduced-motion` and prevents overlapping runs.
 */
const startFireTrail = () => {
  const headerEl = sidebarHeader.value
  const titleContainer = sidebarTitle.value
  const titleEl = titleTextEl.value
  const canvasEl = fxCanvas.value
  const carEl = deloreanIcon.value

  if (!headerEl || !titleContainer || !titleEl || !canvasEl || !carEl) return
  if (deloreanTimeline && deloreanTimeline.isActive()) return
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    return
  }

  const stageWidth = titleContainer.clientWidth || headerEl.clientWidth || 260
  const stageHeight = titleContainer.clientHeight || 38
  const carWidth = carEl.offsetWidth || 38
  const carStartLeft = 8
  const carCenterY = stageHeight / 2
  const groundY = carCenterY + 6

  const headerBg = getComputedStyle(headerEl).backgroundColor
  const darkMode = isDarkSurface(headerBg)

  if (!fireEngine) {
    fireEngine = createDeLoreanFireEngine(canvasEl, { darkMode })
  }

  const jumpX = Math.max(carWidth + 32, stageWidth - carWidth * 0.72)
  const rearWheelOffset = carWidth * 0.28
  const trailStartX = carStartLeft + rearWheelOffset

  const motion = {
    x: 0,
    burn: 0,
    cool: 0,
    charge: 0
  }
  let prevX = 0
  let prevTime = performance.now()
  let maxTrailEndX = trailStartX

  fireEngine.updateState({
    carX: carStartLeft,
    carY: carCenterY,
    carWidth,
    carVisible: true,
    groundY,
    trailStartX,
    trailEndX: trailStartX,
    trailActive: false,
    burnIntensity: 0,
    coolProgress: 0,
    chargeIntensity: 0,
    carSpeed: 0
  })
  fireEngine.start({ width: stageWidth, height: stageHeight, dark: darkMode })

  const syncEngine = () => {
    const now = performance.now()
    const dt = Math.max(0.008, (now - prevTime) / 1000)
    const speed = Math.max(0, (motion.x - prevX) / dt)
    prevX = motion.x
    prevTime = now

    const currentRearWheelX = carStartLeft + motion.x + rearWheelOffset
    if (motion.x > 6 && currentRearWheelX > maxTrailEndX) {
      maxTrailEndX = Math.min(stageWidth - 2, currentRearWheelX)
    }

    fireEngine.updateState({
      carX: carStartLeft + motion.x,
      trailEndX: maxTrailEndX,
      trailActive: motion.x > 6 && motion.x < jumpX - 4,
      burnIntensity: motion.burn,
      coolProgress: motion.cool,
      chargeIntensity: motion.charge,
      carSpeed: speed
    })
  }

  deloreanTimeline = gsap.timeline({
    onUpdate: syncEngine,
    onComplete: () => {
      deloreanTimeline = null
      fireEngine?.stop()
      gsap.set(carEl, { clearProps: 'transform,opacity' })
      gsap.set(titleEl, { opacity: 1, y: 0 })
    }
  })

  deloreanTimeline.add('launch')
  deloreanTimeline.set(carEl, { transformOrigin: 'center 70%', opacity: 1, x: 0, rotation: 0, scaleX: 1, scaleY: 1 }, 'launch')

  // 1. Fade out title to clear the road
  deloreanTimeline.to(titleEl, {
    opacity: 0,
    y: -5,
    duration: 0.2,
    ease: 'power2.out'
  }, 'launch')

  // 2. Launch squat & acceleration toward 88 MPH
  deloreanTimeline.to(carEl, {
    rotation: -2.2,
    scaleY: 0.96,
    duration: 0.14,
    ease: 'power2.out'
  }, 'launch')

  const launchDuration = 0.88
  deloreanTimeline.to(motion, {
    x: jumpX,
    duration: launchDuration,
    ease: 'power3.in'
  }, 'launch+=0.05')

  deloreanTimeline.to(carEl, {
    x: jumpX,
    rotation: -4.2,
    scaleY: 1,
    duration: launchDuration,
    ease: 'power3.in'
  }, 'launch+=0.05')

  // Ramp fire intensity as tires ignite
  deloreanTimeline.to(motion, {
    burn: 1,
    duration: 0.24,
    ease: 'power2.out'
  }, 'launch+=0.14')

  // Flux capacitor electric charge buildup
  deloreanTimeline.to(motion, {
    charge: 1,
    duration: 0.44,
    ease: 'power2.in'
  }, 'launch+=0.46')

  // 3. 88 MPH Time Jump warp & plasma flash
  const jumpAt = 0.05 + launchDuration
  deloreanTimeline.to(carEl, {
    scaleX: 1.35,
    scaleY: 0.84,
    opacity: 0,
    duration: 0.07,
    ease: 'power2.in'
  }, `launch+=${jumpAt - 0.05}`)

  deloreanTimeline.call(() => {
    motion.charge = 0
    fireEngine?.updateState({
      carVisible: false,
      trailActive: false,
      chargeIntensity: 0,
      carSpeed: 0
    })
    fireEngine?.triggerFlash(Math.min(stageWidth - 10, carStartLeft + jumpX + carWidth * 0.45), carCenterY)
  }, null, `launch+=${jumpAt}`)

  // 4. Burning tire track lingers, then cools progressively from left to right
  deloreanTimeline.to(motion, {
    cool: 1,
    duration: 0.78,
    ease: 'power1.inOut'
  }, `launch+=${jumpAt + 0.34}`)

  deloreanTimeline.to(motion, {
    burn: 0,
    duration: 0.52,
    ease: 'power1.in'
  }, `launch+=${jumpAt + 0.62}`)

  // 5. Re-entry from the left edge
  const returnAt = jumpAt + 0.9
  deloreanTimeline.add('return', `launch+=${returnAt}`)

  deloreanTimeline.set(carEl, {
    x: -(carWidth + 12),
    rotation: 0,
    scaleX: 1,
    scaleY: 1,
    opacity: 1
  }, 'return')

  deloreanTimeline.call(() => {
    fireEngine?.triggerPortal(6, carCenterY)
  }, null, 'return')

  deloreanTimeline.to(carEl, {
    x: 0,
    duration: 0.5,
    ease: 'power3.out'
  }, 'return+=0.04')

  deloreanTimeline.to(titleEl, {
    opacity: 1,
    y: 0,
    duration: 0.28,
    ease: 'power2.out'
  }, 'return+=0.26')
}

onBeforeUnmount(() => {
  if (deloreanTimeline) {
    deloreanTimeline.kill()
    deloreanTimeline = null
  }
  if (fireEngine) {
    fireEngine.stop()
    fireEngine = null
  }
})
</script>

<template>
  <div class="sidebar-header" ref="sidebarHeader">
    <h2 class="sidebar-title" ref="sidebarTitle" @mouseenter="startFireTrail">
      <canvas ref="fxCanvas" class="fx-canvas" aria-hidden="true"></canvas>
      <img
        ref="deloreanIcon"
        src="../assets/images/delorean.png"
        alt="DeLorean"
        class="delorean-icon"
      />
      <span ref="titleTextEl" class="title-text">MIB to the Future</span>
    </h2>
    <UiInput
      data-testid="mib-search-input"
      type="text"
      :model-value="search"
      @input="updateSearch"
      placeholder="Search MIBs, OIDs, or nodes..."
      class="search-input"
    >
      <template #prefix>
        <UiIcon name="search" class="text-[18px]" />
      </template>
    </UiInput>
  </div>
</template>

<style scoped>
.sidebar-header {
  padding: var(--spacing-md);
  border-bottom: 1px solid var(--md-sys-color-outline-variant);
  background-color: var(--md-sys-color-surface-container);
}

.sidebar-title {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  min-height: 38px;
  font-size: var(--md-sys-typescale-title-medium-size);
  font-weight: 500;
  color: var(--md-sys-color-on-surface);
  margin: 0 0 var(--spacing-md) 0;
  cursor: pointer;
  position: relative;
  overflow: hidden;
}

.search-input {
  width: 100%;
}

.fx-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 6;
}

.delorean-icon {
  width: 38px;
  height: 38px;
  object-fit: contain;
  position: absolute;
  left: 8px;
  top: 50%;
  transform: translateY(-50%);
  pointer-events: none;
  z-index: 5;
  will-change: transform, opacity;
}

.title-text {
  display: inline-flex;
  align-items: center;
  margin-left: 56px;
  font-weight: 600;
  letter-spacing: 0.01em;
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.sidebar-title .material-symbols-outlined {
  color: var(--md-sys-color-primary);
}
</style>
