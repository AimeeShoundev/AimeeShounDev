import { DirectionalLight, HemisphereLight, Vector3, WebGLRenderer } from './vendor/three.module.min.js'
import { createLibrary } from './music/library.mjs'
import { MusicManager } from './music/manager.mjs'
import { AudioEnvironment } from './music/environment.mjs'
import { Ride } from './ride.mjs'
import { World, loadMaterials } from './world.mjs'
import { RunScore } from './score.mjs'
import { Targets } from './targets.mjs'
import { Gun, loadModels } from './models.mjs'
import { Obstacles } from './obstacles.mjs'
import { sectors } from './sectors.mjs'
import { loadPuppets } from './puppets.mjs'
import { Clowns } from './clowns.mjs'
import { Particles } from './particles.mjs'

const ui = Object.fromEntries(Array.from(document.querySelectorAll('[id]'), el => [el.id, el]))
if (matchMedia('(pointer: coarse)').matches) ui.controls.textContent = 'Hold either side to steer. Hold the middle to center.'
const keys = new Set()
const pointers = new Map()
let world, targets, clowns, obstacles, gun, renderer, audio, master, soundtrack, environment, music, bank, particles
let escapeTime = 0
let vr
let score = new RunScore()
let lastCombo = 0
const taps = new Map()
let ride = new Ride(Date.now() >>> 0)
let state = 'menu'
let lastFrame = performance.now()
let clock = 0
const tips = [
  { until: 4, text: 'Steer with A / D or arrows' },
  { until: 8, text: 'Shoot clowns and pests with click or Space' },
  { until: 13, text: 'Dodge trash islands — near misses score bonus' },
  { until: 18, text: 'Collect glowing orbs for boosts and shields' },
  { until: 22, text: 'Survive all sectors and defeat the Ringmaster' }
]

function setSound(enabled) {
  ui.sound.ariaPressed = String(enabled)
  ui.sound.textContent = enabled ? 'Sound on' : 'Sound off'
  ui.mute.ariaPressed = String(!enabled)
  ui.mute.textContent = enabled ? '♪' : '♪̸'
  ui.mute.title = enabled ? 'Mute audio' : 'Unmute audio'
  ui.mute.setAttribute('aria-label', ui.mute.title)
  master?.gain.setTargetAtTime(enabled ? .82 : 0, audio.currentTime, .012)
}

function startAudio() {
  if (!window.AudioContext || !bank) return
  if (!audio) {
    audio = new AudioContext()
    master = audio.createGain()
    master.gain.value = ui.sound.ariaPressed === 'true' ? .82 : 0
    const limiter = audio.createDynamicsCompressor()
    limiter.threshold.value = -10
    limiter.ratio.value = 6
    limiter.attack.value = .003
    const ceiling = audio.createWaveShaper()
    ceiling.curve = Float32Array.from({ length: 2049 }, (_, i) => {
      const value = i / 1024 - 1
      const excess = Math.abs(value) - .72
      return excess <= 0 ? value : Math.sign(value) * (.72 + .26 * Math.tanh(excess / .26))
    })
    master.connect(limiter).connect(ceiling).connect(audio.destination)
    soundtrack = audio.createGain()
    soundtrack.gain.value = Number(ui.volume.value) / 100
    soundtrack.connect(master)
    environment = new AudioEnvironment(audio, master)
  if (world) world.environment = environment
  }
  audio.resume()
  if (state === 'paused' || state === 'upgrade') return
  music?.stop()
  music = new MusicManager(audio, bank, soundtrack)
  music.start(ride)
  environment.start(ride)
}

function resize() {
  if (renderer.xr.isPresenting) return
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))
  renderer.setSize(innerWidth, innerHeight, false)
  const camera = world.camera
  camera.aspect = innerWidth / innerHeight
  camera.fov = Number(ui.fov.value)
  camera.updateProjectionMatrix()
  if (state === 'menu' && camera.aspect > 1) {
    camera.projectionMatrix.elements[8] = -.42
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  }
}

function changeState(next) {
  state = next
  const playing = state === 'playing'
  keys.clear()
  pointers.clear()
  taps.clear()
  ui.feedback.replaceChildren()
  world.clearDamage()
  ui.menu.hidden = playing || state === 'upgrade' || state === 'escaping'
  ui.upgrades.hidden = state !== 'upgrade'
  ui.hud.hidden = !playing
  const finished = state === 'finished'
  ui.controls.hidden = ui.description.hidden = ui.title.hidden = ui.settings.hidden = finished
  ui.results.hidden = !finished
  ui.start.textContent = finished ? 'Play Again' : state === 'paused' ? 'Resume' : 'Start run   →'
  if (state === 'paused' || state === 'upgrade') audio?.suspend()
  if (state === 'upgrade') ui.sectorName.textContent = sectors[ride.sector].name
  if (state === 'finished') {
    showResults()
    environment?.stop()
    music?.finish()
  }
  lastFrame = performance.now()
  resize()
}

function start() {
  if (!world || state === 'playing') return
  if (ride.finished) {
    ride = new Ride((ride.seed + 1) >>> 0)
    score = new RunScore()
    escapeTime = 0
    updateHud()
  }
  startAudio()
  ride.addEventListener('enter', rewardTunnel)
  changeState('playing')
}

function rewardTunnel() {
  if (ride.path.route.theme !== 'secret') return
  score.bonus += 500
  feedback(world.camera.getWorldPosition(new Vector3()).add(world.camera.getWorldDirection(new Vector3()).multiplyScalar(8)), 500, 'SECRET TUNNEL!')
}

function pause() {
  if (state === 'playing') changeState('paused')
}

ui.start.onclick = start
for (const button of ui.upgrades.querySelectorAll('button')) {
  button.onclick = () => {
    if (state !== 'upgrade') return
    ride.upgrade(button.dataset.upgrade)
    score.health = score.maxHealth || 100
    score.recoverAt = 0
    ride.wipeoutUntil = 0
    start()
  }
}
ui.pause.onclick = pause
ui.sound.onclick = ui.mute.onclick = () => setSound(ui.sound.ariaPressed !== 'true')
ui.volume.oninput = () => {
  if (soundtrack) soundtrack.gain.setTargetAtTime(Number(ui.volume.value) / 100, audio.currentTime, .02)
}
ui.fov.oninput = () => {
  ui.angle.textContent = ui.fov.value + '°'
  if (world) resize()
}

const directions = new Map([
  ['ArrowLeft', -1], ['KeyA', -1], ['ArrowRight', 1], ['KeyD', 1],
  ['ArrowUp', 0], ['KeyW', 0]
])
window.addEventListener('keydown', event => {
  if (event.repeat) return
  if (state === 'playing' && event.code === 'Space') {
    event.preventDefault()
    shoot(0, 0)
    return
  }
  if (event.code === 'Escape' || event.code === 'KeyP') {
    if (state === 'paused') start()
    else pause()
  }
  if (['Enter', 'Space'].includes(event.code) && event.target === document.body) {
    event.preventDefault()
    start()
  }
  if (state === 'playing' && (directions.has(event.code) || event.code === 'KeyS' || event.code === 'ArrowDown')) {
    event.preventDefault()
    keys.add(event.code)
    if (directions.has(event.code)) ride.choose(directions.get(event.code))
  }
})
window.addEventListener('keyup', event => keys.delete(event.code))
window.addEventListener('blur', () => { if (!vr?.active) pause() })
document.addEventListener('visibilitychange', () => { if (document.hidden && !vr?.active) pause() })

function steer(event) {
  if (state !== 'playing') return
  event.preventDefault()
  event.target.setPointerCapture(event.pointerId)
  const x = event.clientX / innerWidth
  const direction = x < .4 ? -1 : x > .6 ? 1 : 0
  pointers.set(event.pointerId, direction)
  ride.choose(direction)
  if (event.pointerType === 'mouse' && event.button === 0) fireAt(event)
  if (event.pointerType !== 'mouse') taps.set(event.pointerId, event.timeStamp)
}
document.querySelector('canvas').onpointerdown = steer
document.querySelector('canvas').onpointermove = event => {
  if (state === 'playing' && event.pointerType === 'mouse') {
    gun.aim.set(2 * event.clientX / innerWidth - 1, 1 - 2 * event.clientY / innerHeight)
  }
}
window.addEventListener('pointerup', event => {
  if (event.timeStamp - taps.get(event.pointerId) < 180) fireAt(event)
})
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  window.addEventListener(type, event => {
    pointers.delete(event.pointerId)
    taps.delete(event.pointerId)
  })
}

function fireAt(event) {
  shoot(2 * event.clientX / innerWidth - 1, 1 - 2 * event.clientY / innerHeight)
}

const hitLabels = new WeakMap()

function shoot(x, y, controller) {
  if (state !== 'playing') return
  gun.fire(x, y)
  environment?.fire(x)
  const hit = targets.shoot(x, y, clowns, controller)
  const enemy = hit?.enemy
  const clown = clowns.active.has(enemy)
  let award = 0
  let isCrit = false
  if (clown) {
    award = clowns.hit(enemy, hit.mesh, ride, score, environment)
  } else if (enemy) {
    isCrit = score.rollCrit()
    award = score.shot(enemy, ride.time, true, isCrit)
    if (isCrit) {
      score.bonus += 40
      environment?.critHit(x)
    } else {
      environment?.pestHit(x)
    }
  }
  updateHud()
  if (!award) return
  const label = isCrit ? 'CRIT!' : ''
  particles?.burst(enemy.position, isCrit ? 'crit' : 'hit', isCrit ? 20 : 10)
  feedback(enemy.position, award, label, enemy.size)
  if (isCrit) {
    const el = hitLabels.get(enemy.position)
    if (el) el.classList.add('crit')
  }
  environment?.rewardHit(score.combo, x)
}

function feedback(origin, award, message = '', size = 0) {
  if (message.endsWith('%')) {
    world.showDamage(origin, size, message, award)
    return
  }
  if (vr?.active) {
    vr.feedback(message, award)
    return
  }
  const position = origin.clone().project(world.camera)
  hitLabels.get(origin)?.remove()
  const label = document.createElement('span')
  hitLabels.set(origin, label)
  label.textContent = [message, award ? '+' + award : ''].filter(Boolean).join(' ')
  label.classList.toggle('bonus', score.combo > 1 && award > 0)
  label.style.left = Math.max(15, Math.min(85, (position.x + 1) * 50)) + '%'
  label.style.top = Math.max(15, Math.min(85, (1 - position.y) * 50)) + '%'
  label.addEventListener('animationend', () => label.remove(), { once: true })
  ui.feedback.append(label)
}

function display(element, value) {
  if (element.textContent !== value) element.textContent = value
}

function updateHud() {
  display(ui.score, String(score.total))
  display(ui.distance, Math.floor(score.distance) + ' m')
  const hp = score.healthPercent
  const bar = '█'.repeat(Math.round(hp / 10)) + '░'.repeat(10 - Math.round(hp / 10))
  display(ui.health, `${hp}% ${bar}` + (ride.shields ? ' ◈' + ride.shields : ''))
  const damaged = ride.shakeUntil > ride.time
  if (ui.damage.hidden === damaged) ui.damage.hidden = !damaged
  if (ui.speedLines.hidden === ride.boosting) ui.speedLines.hidden = !ride.boosting
  const tip = tips.find(t => ride.time < t.until)
  if (tip && ride.inIntro) {
    ui.tips.textContent = tip.text
    ui.tips.classList.remove('fade')
    ui.tips.hidden = false
  } else if (!ui.tips.hidden) {
    ui.tips.classList.add('fade')
    setTimeout(() => { ui.tips.hidden = true }, 400)
  }
  let power = ''
  if (score.boosting) power += 'BOOST '
  if (score.hasMultiplier) power += score.multiplier.toFixed(1) + '× '
  ui.power.textContent = power.trim()
  ui.power.hidden = !power
  if (score.combo === lastCombo) return
  ui.combo.hidden = score.combo < 2
  if (score.combo >= 2) {
    ui.combo.textContent = score.combo + '×'
    ui.combo.classList.remove('pop')
    void ui.combo.offsetWidth
    ui.combo.classList.add('pop')
  }
  lastCombo = score.combo
}

function showResults() {
  const { best, record } = score.finish()
  ui.record.hidden = !record
  ui.finalScore.textContent = score.total
  ui.best.textContent = best
  ui.finalDistance.textContent = Math.floor(score.distance) + ' m'
  ui.accuracy.textContent = score.accuracy + '%'
  ui.highest.textContent = score.highest ? score.highest + '×' : '—'
  const defeated = Object.values(score.kills).reduce((sum, count) => sum + count, 0)
  let pests = 0
  for (const type of ['spider', 'mouse', 'cockroach']) {
    ui[type].textContent = score.kills[type]
    pests += score.kills[type]
  }
  ui.hits.textContent = defeated
  ui.clowns.textContent = defeated - pests
  ui.nearMisses.textContent = score.nearMisses
  if (ui.crits) ui.crits.textContent = score.crits || 0
}

function frame(now) {
  const input = vr?.active ? vr.input() : null
  const dt = Math.max(0, Math.min(.25, (now - lastFrame) / 1000))
  lastFrame = now
  if (state === 'playing') {
    let direction
    for (const key of keys) if (directions.has(key)) direction = directions.get(key)
    for (const value of pointers.values()) direction = value
    if (input?.direction !== undefined) direction = input.direction
    const brake = input?.brake || keys.has('KeyS') || keys.has('ArrowDown')
    const sector = ride.sector
    ride.advance(dt, direction ?? 0, direction === 0, brake)
    score.routeMult = ride.path.route.scoreMult || 1
    score.update(ride.distance, ride.time)
    obstacles.update(ride, score)
    clowns.update(ride, score, dt, environment)
    targets.update(ride, dt)
    particles?.update(dt)
    if (score.musicReset) {
      music?.restart()
      score.musicReset = false
    }
    updateHud()
    environment?.update(ride)
    if (score.healthPercent < 30 && Math.random() < 0.02) environment?.heartbeatPulse()
    if (ride.finished) changeState('escaping')
    else if (sector !== ride.sector) changeState('upgrade')
  } else if (state === 'escaping') {
    escapeTime += dt
    if (escapeTime >= 1.6) changeState('finished')
  }
  if (state !== 'paused' && state !== 'upgrade') clock += dt
  world.update(ride, clock, state === 'menu', escapeTime)
  gun.update(dt, state === 'playing')
  if (vr?.active) vr.draw()
  renderer.render(world.scene, world.camera)
}

try {
  renderer = new WebGLRenderer({ canvas: document.querySelector('canvas'), antialias: true })
  const [materials, models, puppets] = await Promise.all([loadMaterials(), loadModels(), loadPuppets()])
  world = new World(materials)
  particles = new Particles(world.scene)
  world.particles = particles
  world.environment = environment
  targets = new Targets(world, models)
  obstacles = new Obstacles(world, feedback)
  clowns = new Clowns(world, puppets, feedback)
  gun = new Gun(world.camera, models.pistol)
  if (navigator.xr?.isSessionSupported) {
    vr = new VRMode(renderer, world, gun, ui, { state: () => state, start, pause, shoot, resize })
  }
  const keyLight = new DirectionalLight(0xffdfb6, 2.2)
  keyLight.position.set(-1, 2, 1)
  world.camera.add(keyLight, keyLight.target, new HemisphereLight(0xe1faff, 0x829aa9, 1.4))
  if (window.AudioContext) bank = createLibrary()
  window.addEventListener('resize', resize)
  changeState('menu')
  ui.start.disabled = false
  renderer.setAnimationLoop(frame)
} catch (error) {
  console.error(error)
  ui.start.textContent = 'Unable to load game'
  ui.description.textContent = 'Open this page through a local web server with WebGL 2 enabled.'
}
