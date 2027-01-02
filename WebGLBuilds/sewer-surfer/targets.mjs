import * as THREE from './vendor/three.module.min.js'
import { AnimatedPest } from './models.mjs'
import { generator, point, radius, rotation } from './ride.mjs'

const crawlers = ['cockroach', 'spider', 'mouse']
const depths = { spider: .68, cockroach: 1.03, mouse: .76 }
const maxArc = 1.98

// Measure the route around the wall from the crown. At a fork the crown
// stretches into a flat strip between the two curved sides.
function crawl(enemy, path, dt) {
  enemy.age += dt
  const phase = enemy.phase + enemy.age * enemy.rate
  const distance = Math.max(2, enemy.origin - enemy.speed * enemy.age)
  const frame = path.sample(distance)
  const depth = depths[enemy.type] * enemy.object.scale.y
  const r = radius - depth
  const crown = radius * (frame.width - 1)
  const span = crown + r * maxArc
  const across = span * Math.sin(phase)
  const flat = THREE.MathUtils.clamp(across, -crown, crown)
  const angle = (across - flat) / r
  enemy.distance = path.start + distance
  enemy.position.copy(point(frame, flat + r * Math.sin(angle), r * Math.cos(angle)))
  enemy.object.position.copy(enemy.position)
  enemy.object.rotation.copy(rotation(frame))
  enemy.object.rotateZ(Math.PI - angle)
  const sideways = -span * enemy.rate * Math.cos(phase)
  enemy.object.rotateY(Math.atan2(sideways, enemy.speed))
}

export class Targets {
  constructor(world, models) {
    this.world = world
    this.models = models
    this.falling = new Set()
    this.ray = new THREE.Raycaster()
    this.active = new Set()
    this.paths = new WeakMap()
  }

  // Passage-local seeds keep spawns stable when the world streams sections.
  forPath(path) {
    if (this.paths.has(path)) return this.paths.get(path)
    const random = generator(path.route.seed ^ 0x65339)
    const enemies = []
    const add = (type, d, phase) => {
      enemies.push({
        type, position: new THREE.Vector3(), origin: d, phase, age: 0,
        speed: .95 + random() * 1.05, rate: .32 + random() * .28,
        distance: path.start + d, defeated: false
      })
    }
    // A tunnel can be nearly empty, or have several pockets of activity.
    const abundance = random()
    const density = (.35 + abundance * 1.55) * (1 + path.sector * .16 + path.stage / 550)
    const limit = path.route.length - 5
    let d = 7 + random() * 15
    if (!path.start) {
      // Introduce all three species in a loose group near the first drain.
      d = 15 + random() * 8
      const phase = random() * 6.28
      for (const type of crawlers) {
        add(type, d, phase + (random() - .5) * .9)
        d += 1.5 + random() * 3
      }
      d += 12 + random() * 32
    }
    while (d < limit) {
      const swarm = random() < .28 + abundance * .38
      const count = swarm ? 3 + Math.floor(random() * 5) : 1
      const type = path.route.theme === 'rat' && random() < .7 ? 'mouse'
        : path.route.theme === 'spider' && random() < .7 ? 'spider'
        : crawlers[Math.floor(random() * crawlers.length)]
      const phase = random() * Math.PI * 2
      for (let i = 0; i < count && d < limit; i++) {
        const kind = random() < .8 ? type : crawlers[Math.floor(random() * crawlers.length)]
        add(kind, d, phase + (random() - .5) * .67)
        d += 1.3 + random() * 2.3
      }
      d += (9 + random() * 42) / density
    }
    this.paths.set(path, enemies)
    return enemies
  }

  spawn(enemy) {
    enemy.model = new AnimatedPest(this.models, enemy.type, enemy.distance)
    enemy.object = enemy.model.root
    this.world.scene.add(enemy.object)
  }

  update(ride, dt) {
    for (const model of this.falling) {
      model.update(0, dt)
      if (ride.finished || model.fall(dt)) {
        if (this.world.environment) this.world.environment.waterImpact(0)
        model.dispose()
        this.falling.delete(model)
      }
    }
    const visible = new Set()
    if (!ride.finished) {
      for (const path of [ride.path, ...ride.next]) {
        for (const enemy of this.forPath(path)) {
          const ahead = enemy.distance - ride.distance
          if (enemy.defeated || ahead < 1 || ahead > 48 || visible.size >= 24) continue
          visible.add(enemy)
          if (!this.active.has(enemy)) this.spawn(enemy)
          crawl(enemy, path, dt)
          enemy.model.update(enemy.distance - ride.distance, dt)
        }
      }
    }
    for (const enemy of this.active) {
      if (visible.has(enemy)) continue
      enemy.model.dispose()
      enemy.model = enemy.object = null
    }
    this.active = visible
  }

  shoot(x, y, clowns, controller) {
    const { camera, sections } = this.world
    if (controller) {
      controller.updateWorldMatrix(true, false)
      this.ray.camera = camera
      this.ray.ray.origin.setFromMatrixPosition(controller.matrixWorld)
      this.ray.ray.direction.set(0, 0, -1).transformDirection(controller.matrixWorld)
    } else this.ray.setFromCamera({ x, y }, camera)
    let nearest = null
    let distance = Infinity
    let mesh
    for (const enemy of [...this.active, ...clowns.active]) {
      if (!enemy.object.visible) continue
      const hit = this.ray.intersectObject(enemy.object).find(item => {
        const object = item.object
        if (!object.isMesh || !object.visible || !object.parent.visible || object.userData.skipShot) return false
        return !object.material.userData.contains || object.material.userData.contains(item.uv)
      })
      if (!hit || hit.distance >= distance) continue
      nearest = enemy
      mesh = hit.object
      distance = hit.distance
    }
    if (!nearest) return null
    // Reject shots through pipework, concrete and the fork dividers.
    this.ray.far = distance
    const blocked = this.ray.intersectObjects([...sections.values()]).some(item => !item.object.material.transparent)
    this.ray.far = Infinity
    if (blocked) return null
    if (clowns.active.has(nearest)) return { enemy: nearest, mesh }
    // Flash pests red on hit, then defeat them (one hit)
    nearest.model.flash()
    nearest.defeated = true
    nearest.model.defeat()
    this.falling.add(nearest.model)
    this.active.delete(nearest)
    return { enemy: nearest, mesh }
  }
}
