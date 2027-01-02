import * as THREE from './vendor/three.module.min.js'
import { generator, point, rotation, waterLevel } from './ride.mjs'

const shapes = {
  box: new THREE.BoxGeometry(),
  sphere: new THREE.SphereGeometry(.5, 12, 8),
  tube: new THREE.CylinderGeometry(.5, .5, 1, 16),
  tooth: new THREE.ConeGeometry(.5, 1, 5)
}
const materials = new Map()

function part(parent, shape, color, position, scale) {
  if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color, roughness: .65 }))
  const mesh = new THREE.Mesh(shapes[shape], materials.get(color))
  mesh.position.fromArray(position)
  mesh.scale.fromArray(scale)
  parent.add(mesh)
  return mesh
}

export function thrownTrash(kind) {
  const root = new THREE.Group()
  if (kind === 0) {
    part(root, 'tube', 0xe94823, [0,0,0], [.57,.82,.57])
    for (const y of [-.39,.39]) part(root, 'tube', 0xc9d1c8, [0,y,0], [.6,.08,.6])
    part(root, 'tube', 0xf2da93, [0,0,0], [.59,.18,.59])
  } else if (kind === 1) {
    part(root, 'sphere', 0x253534, [0,0,0], [.88,.76,.79])
    part(root, 'tooth', 0x38453f, [0,.43,0], [.32,.29,.32]).rotation.z = Math.PI
    part(root, 'tube', 0xffbe37, [0,.32,0], [.25,.07,.25])
  } else {
    part(root, 'box', 0xbc7338, [0,0,0], [.84,.68,.68])
    part(root, 'box', 0xffcf6e, [0,0,0], [.18,.72,.71])
    part(root, 'box', 0xece4ca, [.25,.12,.35], [.26,.19,.03])
  }
  return root
}

function alligator() {
  const root = new THREE.Group()
  const body = part(root, 'box', 0x2d4a2a, [0, 0, 0], [1.6, 0.35, 0.55])
  const head = part(root, 'box', 0x3a5c32, [0.95, 0.05, 0], [0.55, 0.28, 0.42])
  part(root, 'sphere', 0x1a2e18, [1.15, 0.12, 0.12], [0.08, 0.08, 0.08])
  part(root, 'sphere', 0x1a2e18, [1.15, 0.12, -0.12], [0.08, 0.08, 0.08])
  const tail = part(root, 'box', 0x2d4a2a, [-1.1, 0.02, 0], [0.9, 0.18, 0.28])
  tail.rotation.z = 0.3
  root.userData.type = 'alligator'
  return root
}

function gem(index) {
  const root = new THREE.Group()
  const colors = [0xff4444, 0x44ff88, 0x4488ff, 0xffdd44, 0xff44dd]
  const color = colors[index % 5]
  if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.5, roughness: 0.2 }))
  const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), materials.get(color))
  root.add(mesh)
  root.userData.type = 'gem'
  root.userData.gemIndex = index
  return root
}

function powerUp(type) {
  const root = new THREE.Group()
  const color = type === 'boost' ? 0x42ffd5 : type === 'multi' ? 0xffd442 : 0x42a5ff
  part(root, 'sphere', color, [0,0,0], [.55,.55,.55])
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.38, .06, 8, 16), materials.get(color) || new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: .4 }))
  root.add(ring)
  root.userData.type = type
  return root
}

function trash(root) {
  const random = generator(702)
  part(root, 'sphere', 0x423a23, [0, -.07, 0], [2.8, .45, 3.7])
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3
    const x = Math.cos(a) * .89
    const z = Math.sin(a) * 1.26
    const bag = part(root, 'sphere', i % 2 ? 0x1c2721 : 0x282326, [x, .24, z], [.85, .64, .95])
    bag.rotation.z = random() - .5
    part(root, 'tooth', 0x282326, [x, .59, z], [.21, .21, .2]).rotation.z = Math.PI
  }
  for (let i = 0; i < 5; i++) {
    const cardboard = part(root, 'box', 0xaa7953, [random() - .5, .28 + i * .044, random() * 2 - 1], [1.2, .065, .85])
    cardboard.rotation.set(.22, random() * 3, random() * .25)
  }
  for (let i = 0; i < 12; i++) {
    const angle = i * Math.PI / 6
    const x = Math.cos(angle) * 1.27
    const z = Math.sin(angle) * 1.65
    const color = [0x9e3822, 0x97a09b, 0x56764a, 0xb7ad86][i % 4]
    const can = part(root, 'tube', color, [x,.22,z], [.26,.46,.26])
    can.rotation.set(random() * 2, angle, random() * 2)
    part(can, 'tube', 0xc2b796, [0,.48,0], [1,.08,1])
  }
  const tire = new THREE.Mesh(new THREE.TorusGeometry(.53,.13,8,18), materials.get(0x282326))
  tire.position.set(0,.55,.38)
  tire.rotation.set(1.18, .12, .45)
  root.add(tire)
}

export class Obstacles {
  constructor(world, feedback) {
    this.world = world
    this.feedback = feedback
    this.paths = new WeakMap()
    this.pool = []
    this.powerPool = []
    this.active = new Set()
  }

  forPath(path) {
    if (this.paths.has(path)) return this.paths.get(path)
    const items = []
    const random = generator(path.route.seed ^ 0x2aa91b)
    if (!path.fork && !path.terminal) {
      const { sector, route } = path
      const calm = route.pace < .9
      const spacing = (calm ? 115 : 82) - sector * 7
      const first = !path.start ? 62 : route.fall || route.rapids ? 88 : 38 + random() * 16
      for (let d = first; d < route.length - 16; d += spacing + random() * 28) {
        const side = random() < .5 ? -1 : 1
        const size = .88 + random() * .28
        const x = side * (path.start ? 2.05 - sector * .1 + random() * .45 : 1.75)
        items.push({ type: 'trash', hazard: true, d, x, size, phase: random() * Math.PI * 2, passed: false })
      }
      // Alligators in slow tunnels
      if (route.alligators) {
        for (let d = 55 + random() * 20; d < route.length - 20; d += 48 + random() * 24) {
          const x = (random() - 0.5) * 2.4
          items.push({ type: 'alligator', hazard: true, d, x, size: 1.1, phase: random() * 6, passed: false })
        }
      }
      // Gems (valuables) — more in fast ring tunnels
      const gemCount = route.rings ? 3 + Math.floor(random() * 3) : 1
      for (let i = 0; i < gemCount; i++) {
        const d = 30 + random() * (route.length - 50)
        const gemIndex = Math.floor(random() * 5)
        items.push({ type: 'gem', hazard: false, d, x: (random() - 0.5) * 2.0, size: 1, phase: gemIndex, passed: false, gemIndex })
      }
      if (sector < 5 && random() < .55) {
        const d = 45 + random() * (route.length - 70)
        const type = random() < .4 ? 'boost' : random() < .7 ? 'multi' : 'shield'
        items.push({ type, hazard: false, d, x: (random() - .5) * 2.2, size: 1, phase: 0, passed: false })
      }
    }
    this.paths.set(path, items)
    return items
  }

  spawn(item) {
    if (item.type === 'trash') {
      item.root = this.pool.pop() ?? new THREE.Group()
      if (!item.root.children.length) trash(item.root)
    } else if (item.type === 'alligator') {
      item.root = alligator()
    } else if (item.type === 'gem') {
      item.root = gem(item.gemIndex || 0)
    } else {
      item.root = this.powerPool.pop() ?? powerUp(item.type)
    }
    item.root.scale.setScalar(item.size)
    this.world.scene.add(item.root)
  }

  release(item) {
    item.root.removeFromParent()
    if (item.type === 'trash') this.pool.push(item.root)
    else this.powerPool.push(item.root)
    item.root = null
  }

  animate(item, path, ride) {
    const { root, phase } = item
    const time = ride.time + phase
    const frame = path.sample(item.d)
    const wave = .29 * Math.sin((path.start + item.d) * .33 - ride.time * 4)
      + .13 * Math.sin((path.start + item.d) * .7 - ride.time * 6)
    root.position.copy(point(frame, item.x, waterLevel + .12 + wave))
    root.rotation.copy(rotation(frame))
    if (item.type !== 'trash' && item.type !== 'alligator') {
      root.rotation.y += time * 2.2
      root.position.y += .15 * Math.sin(time * 3)
    } else if (item.type === 'alligator') {
      root.position.y = waterLevel + .05
      root.rotation.y += Math.sin(time * 1.5) * 0.3
    } else {
      root.rotateZ(.1 * Math.sin(time * 2))
      root.rotateX(.07 * Math.cos(time * 4))
      root.rotateY(.35 * Math.sin(time * .7))
    }
  }

  cross(item, ride, score, ahead) {
    if (!item.hazard) {
      if (ahead < 1.2 && Math.abs(ride.offset - item.x) < 1.4 && !item.collected) {
        item.collected = true
        if (item.type === 'gem') {
          const value = [100, 150, 200, 250, 300][item.gemIndex || 0]
          score.bonus += value
          this.feedback(item.root.position, value, 'GEM!')
          if (this.world.particles) this.world.particles.burst(item.root.position, 'gem', 16)
          if (this.world.environment) this.world.environment.gemPickup(0)
        } else {
          const kind = score.addPowerUp(item.type, ride.time)
          if (kind === 'shield') ride.shields++
          this.feedback(item.root.position, 50, kind === 'boost' ? 'BOOST!' : kind === 'multi' ? 'MULTI!' : 'SHIELD!')
          if (this.world.environment) this.world.environment.powerWhoosh(0)
        }
      }
      return
    }
    const width = item.type === 'alligator' ? 1.8 : 1.4 * item.size + 1.11
    const length = item.type === 'alligator' ? 2.2 : 1.85 * item.size + 1.11
    const x = (ride.offset - item.x) / width
    const z = ahead / length
    const dx = x - (item.lastX ?? x)
    const dz = z - (item.lastZ ?? z)
    const movement = dx * dx + dz * dz
    const t = movement ? THREE.MathUtils.clamp((x * dx + z * dz) / movement, 0, 1) : 0
    const gap = (Math.hypot(x - t * dx, z - t * dz) - 1) * width
    item.lastX = x
    item.lastZ = z
    item.closest = Math.min(item.closest ?? Infinity, gap)
    if (gap <= 0) {
      item.passed = true
      const shielded = ride.shields > 0
      const hit = score.crash(ride, Math.sign(x) || -Math.sign(item.x))
      if (hit) this.feedback(item.root.position, 0, '−1 ♥')
      else if (shielded && !ride.shields) this.feedback(item.root.position, 0, 'SHIELD!')
    } else if (ahead <= -length) {
      item.passed = true
      if (item.closest >= .55) return
      score.nearMisses++
      score.bonus += 75
      this.feedback(item.root.position, 75, 'NEAR MISS!')
    }
  }

  update(ride, score) {
    const visible = new Set()
    if (!ride.finished) for (const path of [ride.path, ...ride.next]) {
      for (const item of this.forPath(path)) {
        const ahead = path.start + item.d - ride.distance
        if (ahead > 90 || ahead < -15 || (item.passed && ahead < -4)) continue
        if (!item.root) this.spawn(item)
        this.animate(item, path, ride)
        if (!item.passed && path === ride.path) this.cross(item, ride, score, ahead)
        visible.add(item)
      }
    }
    for (const item of this.active) if (!visible.has(item)) this.release(item)
    this.active = visible
  }
}
