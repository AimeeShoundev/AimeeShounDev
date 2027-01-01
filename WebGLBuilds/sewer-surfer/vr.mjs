import * as THREE from './vendor/three.module.min.js'

// WebXR controllers usually put the thumbstick on axes 2 and 3. A
// single-stick controller can expose only the first two axes.
export function readStick(gamepad) {
  const axes = gamepad?.axes ?? []
  const index = axes.length >= 4 ? 2 : 0
  const x = axes[index] ?? 0
  const y = axes[index + 1] ?? 0
  const direction = Math.abs(x) > .23 ? Math.sign(x) : y < -.5 ? 0 : undefined
  return { direction, brake: y > .5, pause: Boolean(gamepad?.buttons?.[4]?.pressed) }
}

function panel() {
  const canvas = document.createElement('canvas')
  canvas.width = 768
  canvas.height = 320
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.generateMipmaps = false
  map.minFilter = THREE.LinearFilter
  const material = new THREE.MeshBasicMaterial({ map, transparent: true, depthTest: false, depthWrite: false })
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.2, .5), material)
  mesh.renderOrder = 10
  return mesh
}

export class VRMode {
  constructor(renderer, world, gun, ui, actions) {
    this.xr = renderer.xr
    this.world = world
    this.gun = gun
    this.ui = ui
    this.actions = actions
    this.rig = new THREE.Group()
    this.sources = new Map()
    this.active = false
    this.choice = 1
    this.pauseHeld = false
    this.panel = panel()
    this.panel.visible = false
    world.camera.add(this.panel)
    this.xr.enabled = true
    this.xr.setReferenceSpaceType('local')
    this.xr.addEventListener('sessionstart', () => this.enter())
    this.xr.addEventListener('sessionend', () => this.leave())
    for (let i = 0; i < 2; i++) {
      const controller = this.xr.getController(i)
      this.rig.add(controller)
      controller.addEventListener('connected', ({ data }) => {
        this.sources.set(controller, data)
        if (!this.held || data.handedness === 'right') this.hold(controller)
      })
      controller.addEventListener('disconnected', () => {
        this.sources.delete(controller)
        if (this.held === controller) this.hold(this.sources.keys().next().value)
      })
      controller.addEventListener('selectstart', () => this.select(controller))
    }
    ui.vr.onclick = () => this.request()
    navigator.xr.isSessionSupported('immersive-vr').then(supported => {
      ui.vr.hidden = !supported
    }).catch(() => { ui.vr.hidden = true })
  }

  async request() {
    this.ui.vr.disabled = true
    let session
    try {
      session = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local'] })
      session.addEventListener('visibilitychange', () => {
        if (session.visibilityState !== 'visible') this.actions.pause()
      })
      await this.xr.setSession(session)
    } catch (error) {
      console.error(error)
      await session?.end().catch(() => {})
      this.ui.vr.textContent = 'Retry VR'
    } finally {
      this.ui.vr.disabled = false
    }
  }

  enter() {
    this.active = true
    const { camera, tube, bubble } = this.world
    this.world.vrRig = this.rig
    this.rig.position.copy(camera.position)
    this.rig.quaternion.copy(camera.quaternion)
    this.world.scene.add(this.rig)
    this.rig.add(camera, tube, bubble)
    camera.position.set(0, 0, 0)
    camera.quaternion.identity()
    this.panel.visible = true
    this.ui.vr.textContent = 'Enter VR'
    this.actions.start()
  }

  leave() {
    this.active = false
    this.world.vrRig = null
    const { camera, tube, bubble } = this.world
    this.world.scene.add(camera)
    camera.position.copy(this.rig.position)
    camera.quaternion.copy(this.rig.quaternion)
    camera.add(tube, bubble)
    this.rig.removeFromParent()
    this.hold(null)
    this.sources.clear()
    this.panel.visible = false
    this.pauseHeld = false
    this.actions.pause()
    this.actions.resize()
  }

  hold(controller) {
    this.held = controller
    this.gun.hold(controller)
  }

  select(controller) {
    if (!this.active) return
    const state = this.actions.state()
    if (state === 'playing') {
      if (controller !== this.held) this.hold(controller)
      this.actions.shoot(0, 0, controller)
    } else if (state === 'upgrade') {
      this.ui.upgrades.querySelectorAll('button')[this.choice].click()
    } else if (state === 'paused' || state === 'finished') this.actions.start()
  }

  input() {
    const state = this.actions.state()
    let direction, brake = false, pause = false
    for (const source of this.sources.values()) {
      const stick = readStick(source.gamepad)
      if (stick.direction !== undefined) direction = stick.direction
      brake ||= stick.brake
      pause ||= stick.pause
    }
    if (pause && !this.pauseHeld) {
      if (state === 'playing') this.actions.pause()
      else if (state === 'paused') this.actions.start()
    }
    this.pauseHeld = pause
    if (state === 'upgrade' && direction !== undefined) this.choice = direction + 1
    return { direction, brake }
  }

  feedback(message, award) {
    this.message = [message, award ? '+' + award : ''].filter(Boolean).join(' ')
    this.messageUntil = performance.now() + 720
  }

  draw() {
    const state = this.actions.state()
    const playing = state === 'playing'
    const ui = this.ui
    const message = performance.now() < this.messageUntil ? this.message : ''
    const lines = playing
      ? [ui.score.textContent + '    ' + ui.health.textContent, ui.distance.textContent + '   ' + (ui.combo.hidden ? '' : ui.combo.textContent), message]
      : state === 'upgrade'
        ? [ui.sectorName.textContent, ['Faster board', 'Sharper steering', 'Extra shield'][this.choice], 'Stick to choose · Trigger to confirm']
        : state === 'finished'
          ? ['Score ' + ui.finalScore.textContent + '    Best ' + ui.best.textContent, ui.finalDistance.textContent + '    ' + ui.accuracy.textContent + ' accuracy', 'Trigger to play again']
          : ['Paused', 'Trigger to resume']
    this.panel.visible = state !== 'escaping'
    this.panel.position.set(playing ? .34 : 0, playing ? .44 : 0, -1.35)
    this.panel.scale.setScalar(playing ? .64 : 1)
    const key = lines.join('|')
    if (this.lastPanel === key) return
    this.lastPanel = key
    const map = this.panel.material.map
    const ctx = map.image.getContext('2d')
    ctx.clearRect(0, 0, 768, 320)
    if (!playing) {
      ctx.fillStyle = '#061817ee'
      ctx.fillRect(0, 0, 768, 320)
    }
    ctx.textAlign = 'center'
    ctx.shadowColor = '#000'
    ctx.shadowBlur = 9
    lines.forEach((line, i) => {
      ctx.fillStyle = line.includes('%') && playing ? '#ff3939' : i === 0 ? '#d5ff42' : '#fff'
      ctx.font = 'bold ' + (i === 0 ? 62 : 43) + 'px Arial'
      ctx.fillText(line, 384, 85 + 88 * i, 720)
    })
    map.needsUpdate = true
  }
}
