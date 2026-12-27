/**
 * @module deloreanFireEngine
 * @description Canvas 2D particle and shader-like procedural effect engine for the
 * side-profile DeLorean 88 MPH fire trail, flux electric arcs, and time-jump flash.
 * Designed to look crisp and vivid in both dark and light UI themes while consuming
 * zero CPU/GPU when idle.
 */

/**
 * Parses a CSS rgb()/rgba() color string and returns whether it is perceptually dark.
 * Falls back to true (dark) if parsing fails or the background is transparent.
 *
 * @param {string} colorStr - Computed CSS backgroundColor string.
 * @returns {boolean} True when the surface is dark.
 */
export function isDarkSurface(colorStr) {
  if (!colorStr || typeof colorStr !== 'string') return true
  const match = colorStr.match(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)(?:[,\s/]+([\d.]+))?\s*\)/i)
  if (!match) return true
  const r = Number(match[1])
  const g = Number(match[2])
  const b = Number(match[3])
  const a = match[4] !== undefined ? Number(match[4]) : 1
  if (a < 0.15) return true
  const luminance = 0.299 * r + 0.587 * g + 0.114 * b
  return luminance < 140
}

/**
 * Generates a jagged polyline between two points using midpoint displacement.
 *
 * @param {number} x1
 * @param {number} y1
 * @param {number} x2
 * @param {number} y2
 * @param {number} jitter
 * @param {number} segments
 * @returns {Array<{x: number, y: number}>}
 */
function buildLightningPoints(x1, y1, x2, y2, jitter, segments = 5) {
  const pts = [{ x: x1, y: y1 }]
  for (let i = 1; i < segments; i++) {
    const t = i / segments
    const bx = x1 + (x2 - x1) * t
    const by = y1 + (y2 - y1) * t
    const envelope = Math.sin(t * Math.PI)
    pts.push({
      x: bx + (Math.random() - 0.5) * jitter * envelope,
      y: by + (Math.random() - 0.5) * jitter * envelope
    })
  }
  pts.push({ x: x2, y: y2 })
  return pts
}

/**
 * Creates a Canvas 2D engine instance bound to a canvas element.
 *
 * @param {HTMLCanvasElement} canvas
 * @param {Object} [options]
 * @param {boolean} [options.darkMode=true]
 * @returns {Object} Engine controller with start, stop, triggerFlash, triggerPortal, updateState.
 */
export function createDeLoreanFireEngine(canvas, options = {}) {
  const ctx = canvas && typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null

  let darkMode = options.darkMode ?? true
  let width = 0
  let height = 0
  let dpr = 1
  let rafId = null
  let lastTime = 0
  let elapsed = 0
  let running = false

  // Shared animation state driven by GSAP timeline
  const state = {
    carX: 8,
    carY: 19,
    carWidth: 38,
    carVisible: true,
    groundY: 25,
    trailStartX: 16,
    trailEndX: 16,
    trailActive: false,
    /** 0..1 overall burn intensity */
    burnIntensity: 0,
    /** 0..1 left-to-right cooling sweep (0 = all hot, 1 = fully cooled) */
    coolProgress: 0,
    /** 0..1 flux capacitor electric charge around the car */
    chargeIntensity: 0,
    /** Current horizontal speed proxy (px/s) for slipstream push */
    carSpeed: 0
  }

  // Particle pools
  const flames = []
  const sparks = []
  const cyanSparks = []
  const flashes = []
  const portals = []

  let lightningCache = []
  let lightningTimer = 0

  const resize = (w, h) => {
    width = Math.max(1, Math.round(w))
    height = Math.max(1, Math.round(h))
    dpr = Math.min(window.devicePixelRatio || 1, 2)
    if (canvas) {
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
    }
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
  }

  /**
   * Computes the local heat (0..1) at horizontal coordinate x along the fire trail.
   */
  const getLocalHeat = (x) => {
    if (state.burnIntensity <= 0.001) return 0
    const span = Math.max(1, state.trailEndX - state.trailStartX)
    const normX = Math.max(0, Math.min(1, (x - state.trailStartX) / span))
    // Left-to-right cooling wave: earlier track cools first
    const coolFront = state.coolProgress * 1.35
    const wave = Math.max(0, Math.min(1, 1 - (coolFront - normX) * 2.6))
    return state.burnIntensity * wave
  }

  const spawnFlame = (x, heat, layer, slipstream = 0) => {
    const isBack = layer === 'back'
    const baseRadius = isBack
      ? 3.8 + Math.random() * 4.2
      : 3.2 + Math.random() * 4.6
    flames.push({
      x: x + (Math.random() - 0.5) * 4,
      y: state.groundY + (isBack ? -1.5 : 0.4) + (Math.random() - 0.5) * 1.2,
      vx: -slipstream * (0.04 + Math.random() * 0.05) + (Math.random() - 0.5) * 14,
      vy: -(18 + Math.random() * 34) * (0.55 + 0.45 * heat),
      radius: baseRadius * (0.65 + 0.45 * heat),
      life: 0,
      maxLife: (isBack ? 0.28 : 0.24) + Math.random() * 0.22,
      seed: Math.random() * Math.PI * 2,
      layer,
      heat
    })
  }

  const spawnWheelSpark = (x, y, speedFactor = 1) => {
    sparks.push({
      x: x + (Math.random() - 0.5) * 3,
      y: y - Math.random() * 2,
      vx: -(55 + Math.random() * 140) * speedFactor,
      vy: -(22 + Math.random() * 68),
      life: 0,
      maxLife: 0.22 + Math.random() * 0.34,
      size: 1.1 + Math.random() * 1.4,
      gravity: 155 + Math.random() * 70
    })
  }

  const spawnEmberSpark = (x, y) => {
    sparks.push({
      x: x + (Math.random() - 0.5) * 6,
      y: y - 1,
      vx: (Math.random() - 0.5) * 22,
      vy: -(24 + Math.random() * 38),
      life: 0,
      maxLife: 0.35 + Math.random() * 0.4,
      size: 0.9 + Math.random() * 1.1,
      gravity: 18
    })
  }

  const triggerFlash = (x, y) => {
    flashes.push({
      x,
      y,
      life: 0,
      maxLife: 0.34
    })
    for (let i = 0; i < 16; i++) {
      const angle = (Math.PI * 2 * i) / 16 + (Math.random() - 0.5) * 0.3
      const speed = 55 + Math.random() * 130
      cyanSparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed * 0.65,
        life: 0,
        maxLife: 0.22 + Math.random() * 0.22,
        size: 1.1 + Math.random() * 1.3
      })
    }
  }

  const triggerPortal = (x, y) => {
    portals.push({
      x,
      y,
      life: 0,
      maxLife: 0.28
    })
  }

  const drawGroundRibbon = () => {
    const startX = state.trailStartX
    const endX = state.trailEndX
    if (endX - startX < 2 || state.burnIntensity <= 0.01) return

    const steps = Math.max(8, Math.min(36, Math.floor((endX - startX) / 8)))
    const segLen = (endX - startX) / steps
    const gy = state.groundY

    ctx.save()

    // 1. Subtle scorch / road glow base (ensures strong contrast in Light Mode)
    ctx.globalCompositeOperation = 'source-over'
    for (let i = 0; i < steps; i++) {
      const sx = startX + i * segLen
      const heat = getLocalHeat(sx + segLen * 0.5)
      if (heat <= 0.02) continue

      const flicker = 0.85 + 0.15 * Math.sin(elapsed * 26 + i * 1.3)
      const h = heat * flicker

      if (!darkMode) {
        // Warm dark-crimson road scorch under-layer for light backgrounds
        ctx.fillStyle = `rgba(110, 22, 0, ${(0.34 * h).toFixed(3)})`
        ctx.fillRect(sx, gy - 1.5, segLen + 1, 5)
      } else {
        // Soft floor glow for dark backgrounds
        ctx.fillStyle = `rgba(255, 72, 0, ${(0.28 * h).toFixed(3)})`
        ctx.fillRect(sx, gy - 2, segLen + 1, 6)
      }
    }

    // 2. Incandescent burning tire core
    ctx.globalCompositeOperation = darkMode ? 'lighter' : 'source-over'
    for (let i = 0; i < steps; i++) {
      const sx = startX + i * segLen
      const heat = getLocalHeat(sx + segLen * 0.5)
      if (heat <= 0.02) continue

      const flicker = 0.82 + 0.18 * Math.sin(elapsed * 34 + i * 1.9)
      const h = heat * flicker

      // Outer orange-red ribbon
      const r = 255
      const g = Math.round(55 + 145 * h)
      const b = Math.round(10 + 75 * Math.pow(h, 2))
      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${(0.88 * Math.min(1, h * 1.15)).toFixed(3)})`
      ctx.fillRect(sx, gy - 1.4, segLen + 1, 2.8)

      // White-hot filament when actively blazing
      if (h > 0.35) {
        ctx.fillStyle = `rgba(255, 250, 214, ${((h - 0.35) * 1.1).toFixed(3)})`
        ctx.fillRect(sx, gy - 0.6, segLen + 1, 1.2)
      }
    }

    // 3. Continuous organic flame-tongue silhouette along the trail
    const grad = ctx.createLinearGradient(0, gy - 16, 0, gy + 2)
    if (darkMode) {
      grad.addColorStop(0, 'rgba(255, 60, 0, 0)')
      grad.addColorStop(0.45, 'rgba(255, 110, 10, 0.55)')
      grad.addColorStop(0.8, 'rgba(255, 200, 45, 0.85)')
      grad.addColorStop(1, 'rgba(255, 250, 210, 0.95)')
    } else {
      grad.addColorStop(0, 'rgba(215, 38, 0, 0)')
      grad.addColorStop(0.42, 'rgba(235, 72, 0, 0.62)')
      grad.addColorStop(0.78, 'rgba(255, 155, 15, 0.88)')
      grad.addColorStop(1, 'rgba(255, 240, 170, 0.95)')
    }

    ctx.beginPath()
    ctx.moveTo(startX, gy + 1)
    const sampleStep = 4
    for (let x = startX; x <= endX; x += sampleStep) {
      const heat = getLocalHeat(x)
      const edgeFade = Math.min(1, (x - startX) / 14, (endX - x) / 10)
      const wave1 = Math.sin(x * 0.19 - elapsed * 18) * 0.5 + 0.5
      const wave2 = Math.sin(x * 0.37 + elapsed * 25) * 0.5 + 0.5
      const wave3 = Math.sin(x * 0.09 - elapsed * 11) * 0.5 + 0.5
      const tongueH = (3.5 + (wave1 * 5.5 + wave2 * 4.2 + wave3 * 3.0)) * heat * Math.max(0.25, edgeFade)
      ctx.lineTo(x, gy - tongueH)
    }
    ctx.lineTo(endX, gy + 1)
    ctx.closePath()
    ctx.fillStyle = grad
    ctx.fill()

    ctx.restore()
  }

  const updateAndDrawFlames = (dt) => {
    ctx.save()
    ctx.globalCompositeOperation = darkMode ? 'lighter' : 'source-over'

    // Draw back layer first, then front layer
    for (const pass of ['back', 'front']) {
      for (let i = flames.length - 1; i >= 0; i--) {
        const p = flames[i]
        if (p.layer !== pass) continue

        p.life += dt
        if (p.life >= p.maxLife) {
          flames.splice(i, 1)
          continue
        }

        const t = p.life / p.maxLife
        // Buoyant rise + gentle sinusoidal curl
        p.vx *= 1 - Math.min(1, dt * 3.8)
        p.x += (p.vx + Math.sin(elapsed * 14 + p.seed) * 14) * dt
        p.y += p.vy * dt
        p.vy -= 18 * dt

        const radius = p.radius * (1 - t * 0.52)
        if (radius <= 0.4) continue

        let r, g, b, alpha
        if (p.layer === 'back') {
          r = darkMode ? 245 : 195
          g = Math.round(95 * (1 - t * 0.7))
          b = 8
          alpha = (1 - t) * (darkMode ? 0.34 : 0.42) * p.heat
        } else if (t < 0.28) {
          // White-yellow core
          r = 255
          g = Math.round(248 - t * 140)
          b = Math.round(190 * (1 - t / 0.28))
          alpha = (0.78 - t * 0.4) * p.heat
        } else if (t < 0.65) {
          // Bright orange
          const k = (t - 0.28) / 0.37
          r = 255
          g = Math.round(180 - k * 115)
          b = Math.round(20 * (1 - k))
          alpha = (0.64 * (1 - k * 0.35)) * p.heat
        } else {
          // Deep crimson fade
          const k = (t - 0.65) / 0.35
          r = darkMode ? Math.round(235 - k * 75) : Math.round(190 - k * 70)
          g = Math.round(52 * (1 - k))
          b = 5
          alpha = 0.38 * (1 - k) * p.heat
        }

        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, radius)
        grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`)
        grad.addColorStop(0.55, `rgba(${r}, ${Math.round(g * 0.65)}, ${b}, ${(alpha * 0.45).toFixed(3)})`)
        grad.addColorStop(1, `rgba(${r}, ${Math.round(g * 0.3)}, 0, 0)`)

        ctx.fillStyle = grad
        ctx.beginPath()
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    ctx.restore()
  }

  const updateAndDrawSparks = (dt) => {
    ctx.save()
    ctx.globalCompositeOperation = darkMode ? 'lighter' : 'source-over'
    ctx.lineCap = 'round'

    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i]
      s.life += dt
      if (s.life >= s.maxLife) {
        sparks.splice(i, 1)
        continue
      }

      const prevX = s.x
      const prevY = s.y
      s.vy += s.gravity * dt
      s.vx *= 1 - Math.min(1, dt * 1.8)
      s.x += s.vx * dt
      s.y += s.vy * dt

      // Soft bounce off ground line
      if (s.y > state.groundY + 2 && s.vy > 0) {
        s.y = state.groundY + 2
        s.vy *= -0.35
        s.vx *= 0.72
      }

      const t = s.life / s.maxLife
      const alpha = Math.pow(1 - t, 1.3)

      // Outer orange glow streak
      ctx.strokeStyle = darkMode
        ? `rgba(255, 145, 25, ${(alpha * 0.85).toFixed(3)})`
        : `rgba(220, 75, 0, ${(alpha * 0.9).toFixed(3)})`
      ctx.lineWidth = s.size * 1.7
      ctx.beginPath()
      ctx.moveTo(prevX, prevY)
      ctx.lineTo(s.x, s.y)
      ctx.stroke()

      // White-hot core
      ctx.strokeStyle = `rgba(255, 252, 225, ${(alpha * 0.95).toFixed(3)})`
      ctx.lineWidth = Math.max(0.7, s.size * 0.75)
      ctx.beginPath()
      ctx.moveTo(prevX, prevY)
      ctx.lineTo(s.x, s.y)
      ctx.stroke()
    }

    ctx.restore()
  }

  const drawElectricArcs = (dt) => {
    if (!state.carVisible || state.chargeIntensity <= 0.02) return

    lightningTimer -= dt
    if (lightningTimer <= 0) {
      lightningTimer = 0.038 + Math.random() * 0.024
      lightningCache = []

      const carLeft = state.carX
      const carRight = state.carX + state.carWidth
      const cy = state.carY
      const intensity = state.chargeIntensity
      const arcCount = intensity > 0.65 ? 3 : 2

      for (let i = 0; i < arcCount; i++) {
        // Arcs crackle across the front bumper and flux bands
        const x1 = carLeft + state.carWidth * (0.32 + Math.random() * 0.25)
        const y1 = cy + (Math.random() - 0.5) * 10
        const x2 = carRight + 3 + Math.random() * (8 * intensity)
        const y2 = cy + (Math.random() - 0.5) * 14
        lightningCache.push(buildLightningPoints(x1, y1, x2, y2, 6 + 6 * intensity, 5))
      }
    }

    ctx.save()
    ctx.globalCompositeOperation = darkMode ? 'lighter' : 'source-over'
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'

    const alpha = Math.min(1, state.chargeIntensity * 1.15)

    for (const pts of lightningCache) {
      if (pts.length < 2) continue

      // Cyan outer glow
      ctx.strokeStyle = darkMode
        ? `rgba(56, 189, 248, ${(alpha * 0.75).toFixed(3)})`
        : `rgba(2, 132, 199, ${(alpha * 0.85).toFixed(3)})`
      ctx.lineWidth = 2.6
      ctx.beginPath()
      ctx.moveTo(pts[0].x, pts[0].y)
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y)
      ctx.stroke()

      // Crisp white-cyan core
      ctx.strokeStyle = `rgba(240, 253, 255, ${(alpha * 0.95).toFixed(3)})`
      ctx.lineWidth = 1.05
      ctx.beginPath()
      ctx.moveTo(pts[0].x, pts[0].y)
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y)
      ctx.stroke()
    }

    // Subtle flux glow around nose
    const noseX = state.carX + state.carWidth - 3
    const glowR = 10 + 10 * state.chargeIntensity
    const noseGrad = ctx.createRadialGradient(noseX, state.carY, 0, noseX, state.carY, glowR)
    noseGrad.addColorStop(0, `rgba(224, 249, 255, ${(0.55 * alpha).toFixed(3)})`)
    noseGrad.addColorStop(0.5, `rgba(56, 189, 248, ${(0.28 * alpha).toFixed(3)})`)
    noseGrad.addColorStop(1, 'rgba(56, 189, 248, 0)')
    ctx.fillStyle = noseGrad
    ctx.beginPath()
    ctx.arc(noseX, state.carY, glowR, 0, Math.PI * 2)
    ctx.fill()

    ctx.restore()
  }

  const updateAndDrawFlashes = (dt) => {
    ctx.save()
    ctx.globalCompositeOperation = darkMode ? 'lighter' : 'source-over'

    // Time-jump 88 MPH plasma flash
    for (let i = flashes.length - 1; i >= 0; i--) {
      const f = flashes[i]
      f.life += dt
      if (f.life >= f.maxLife) {
        flashes.splice(i, 1)
        continue
      }

      const t = f.life / f.maxLife
      const easeOut = 1 - Math.pow(1 - t, 3)
      const alpha = Math.pow(1 - t, 1.6)

      // Horizontal anamorphic lens flare
      const flareW = 28 + easeOut * 75
      const flareH = (1 - t * 0.65) * 14
      const flareGrad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, flareW)
      flareGrad.addColorStop(0, `rgba(255, 255, 255, ${(alpha * 0.95).toFixed(3)})`)
      flareGrad.addColorStop(0.32, `rgba(103, 232, 249, ${(alpha * 0.72).toFixed(3)})`)
      flareGrad.addColorStop(0.7, `rgba(14, 165, 233, ${(alpha * 0.25).toFixed(3)})`)
      flareGrad.addColorStop(1, 'rgba(14, 165, 233, 0)')

      ctx.save()
      ctx.translate(f.x, f.y)
      ctx.scale(1, Math.max(0.15, flareH / flareW))
      ctx.fillStyle = flareGrad
      ctx.beginPath()
      ctx.arc(0, 0, flareW, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()

      // Expanding thin shockwave ring
      const ringRx = 6 + easeOut * 26
      const ringRy = 4 + easeOut * 16
      ctx.strokeStyle = darkMode
        ? `rgba(165, 243, 252, ${(alpha * 0.75).toFixed(3)})`
        : `rgba(2, 132, 199, ${(alpha * 0.8).toFixed(3)})`
      ctx.lineWidth = Math.max(0.8, 2.2 * (1 - t))
      ctx.beginPath()
      ctx.ellipse(f.x, f.y, ringRx, ringRy, 0, 0, Math.PI * 2)
      ctx.stroke()
    }

    // Cyan sparks from time-jump flash
    for (let i = cyanSparks.length - 1; i >= 0; i--) {
      const s = cyanSparks[i]
      s.life += dt
      if (s.life >= s.maxLife) {
        cyanSparks.splice(i, 1)
        continue
      }
      const prevX = s.x
      const prevY = s.y
      s.vx *= 1 - Math.min(1, dt * 4.2)
      s.vy *= 1 - Math.min(1, dt * 4.2)
      s.x += s.vx * dt
      s.y += s.vy * dt

      const alpha = 1 - s.life / s.maxLife
      ctx.strokeStyle = darkMode
        ? `rgba(125, 249, 255, ${(alpha * 0.95).toFixed(3)})`
        : `rgba(2, 132, 199, ${(alpha * 0.95).toFixed(3)})`
      ctx.lineWidth = s.size
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(prevX, prevY)
      ctx.lineTo(s.x, s.y)
      ctx.stroke()
    }

    // Left-edge re-entry portal shimmer
    for (let i = portals.length - 1; i >= 0; i--) {
      const p = portals[i]
      p.life += dt
      if (p.life >= p.maxLife) {
        portals.splice(i, 1)
        continue
      }
      const t = p.life / p.maxLife
      const alpha = Math.sin(t * Math.PI) * 0.85
      const r = 10 + t * 18
      const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r)
      grad.addColorStop(0, `rgba(240, 253, 255, ${(alpha * 0.9).toFixed(3)})`)
      grad.addColorStop(0.45, `rgba(56, 189, 248, ${(alpha * 0.5).toFixed(3)})`)
      grad.addColorStop(1, 'rgba(56, 189, 248, 0)')
      ctx.fillStyle = grad
      ctx.beginPath()
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2)
      ctx.fill()
    }

    ctx.restore()
  }

  const emitParticles = (dt) => {
    const span = state.trailEndX - state.trailStartX
    if (span < 2 || state.burnIntensity <= 0.02) return

    // Emit flame puffs distributed along the active burning trail
    const density = Math.min(220, span * 0.85)
    const count = Math.ceil(density * dt * state.burnIntensity)

    for (let i = 0; i < count; i++) {
      const x = state.trailStartX + Math.random() * span
      const heat = getLocalHeat(x)
      if (heat <= 0.08) continue

      const nearCar = state.carVisible && Math.abs(x - state.trailEndX) < 32
      const slipstream = nearCar ? state.carSpeed : 0
      spawnFlame(x, heat, Math.random() < 0.35 ? 'back' : 'front', slipstream)
    }

    // Extra dense burst right behind the rear tire while accelerating
    if (state.carVisible && state.carSpeed > 35 && state.trailActive) {
      const wheelSparkCount = Math.ceil((18 + state.carSpeed * 0.07) * dt)
      for (let i = 0; i < wheelSparkCount; i++) {
        spawnWheelSpark(state.trailEndX, state.groundY, Math.min(1.8, 0.7 + state.carSpeed / 320))
      }
      spawnFlame(state.trailEndX - 2, 1, 'front', state.carSpeed)
    } else if (state.burnIntensity > 0.15) {
      // Gentle rising embers while the track lingers and cools
      if (Math.random() < dt * 16 * state.burnIntensity) {
        const x = state.trailStartX + Math.random() * span
        if (getLocalHeat(x) > 0.2) {
          spawnEmberSpark(x, state.groundY)
        }
      }
    }
  }

  const tick = (now) => {
    if (!running || !ctx) return

    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000))
    lastTime = now
    elapsed += dt

    ctx.clearRect(0, 0, width, height)

    emitParticles(dt)
    drawGroundRibbon()
    updateAndDrawFlames(dt)
    updateAndDrawSparks(dt)
    drawElectricArcs(dt)
    updateAndDrawFlashes(dt)

    rafId = requestAnimationFrame(tick)
  }

  const start = ({ width: w, height: h, dark = darkMode }) => {
    darkMode = dark
    resize(w, h)
    flames.length = 0
    sparks.length = 0
    cyanSparks.length = 0
    flashes.length = 0
    portals.length = 0
    lightningCache = []
    lightningTimer = 0
    elapsed = 0

    if (!ctx) return
    running = true
    lastTime = performance.now()
    if (rafId !== null) cancelAnimationFrame(rafId)
    rafId = requestAnimationFrame(tick)
  }

  const stop = () => {
    running = false
    if (rafId !== null) {
      cancelAnimationFrame(rafId)
      rafId = null
    }
    flames.length = 0
    sparks.length = 0
    cyanSparks.length = 0
    flashes.length = 0
    portals.length = 0
    if (ctx && width > 0 && height > 0) {
      ctx.clearRect(0, 0, width, height)
    }
  }

  const updateState = (patch) => {
    Object.assign(state, patch)
  }

  return {
    start,
    stop,
    resize,
    updateState,
    triggerFlash,
    triggerPortal
  }
}
