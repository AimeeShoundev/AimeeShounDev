import * as THREE from './vendor/three.module.min.js'
import { generator, point, radius, rotation, waterLevel } from './ride.mjs'
import { Puppet, types } from './puppets.mjs'
import { thrownTrash } from './obstacles.mjs'

const { clamp, smoothstep } = THREE.MathUtils
const regular = types.filter(type => type !== 'ringmaster')
const riders = ['forkhand', 'bucket', 'cart', 'doubleface', 'giggles', 'smiley', 'balloon']
const heavy = new Set(['cart', 'doubleface', 'stretch', 'smiley', 'balloon'])

function durability(type, sector, riding = false, elite = false) {
  if (type === 'ringmaster') return 8 + sector * 2
  let base = 2 + Number(heavy.has(type)) + Number(riding) + Number(sector >= 2) + Math.floor(sector / 2)
  if (elite) base += 2
  return base
}

function laneCenter(ride, distance) {
  if (!ride.path.fork) return 0
  return radius * (2 * ride.lane + 1 - ride.next.length) * smoothstep(distance, 8, 43)
}

function aheadOf(ride, lead) {
  const d = ride.position + lead
  const length = ride.path.route.length
  if (d > length && ride.next.length) return ride.next[ride.lane].sample(d - length)
  const frame = ride.path.sample(d)
  if (ride.path.fork) frame.center = point(frame, laneCenter(ride, d), 0)
  return frame
}

const rim = new THREE.TorusGeometry(1.55, .16, 8, 36)
const hole = new THREE.CircleGeometry(1.53, 36)
const iron = new THREE.MeshStandardMaterial({ color: 0x80472d, roughness: .8 })
const darkness = new THREE.MeshBasicMaterial({ color: 0x020606, side: THREE.DoubleSide })

function drainMouth() {
  const mouth = new THREE.Group()
  mouth.add(new THREE.Mesh(rim, iron), new THREE.Mesh(hole, darkness))
  return mouth
}

class Scraps {
  constructor(scene) {
    const count = 112
    this.fragments = Array.from({ length: count }, () => ({ age: 1, p: new THREE.Vector3(), v: new THREE.Vector3() }))
    this.cursor = 0
    this.matrix = new THREE.Object3D()
    this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(.12, .18),
      new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), count)
    this.mesh.frustumCulled = false
    this.mesh.count = 0
    scene.add(this.mesh)
  }

  scatter(position, water) {
    for (let i = 0; i < 24; i++) {
      const index = this.cursor++ % this.fragments.length
      const part = this.fragments[index]
      part.age = 0
      part.p.copy(position)
      part.v.set(Math.random() * 8 - 4, Math.random() * 6, Math.random() * 6 - 3)
      part.water = water
      this.mesh.setColorAt(index, new THREE.Color([0xffda91, 0xff542d, 0x6dd1f3, 0xffefc8][i % 4]))
    }
    this.mesh.instanceColor.needsUpdate = true
  }

  update(dt, clear) {
    let count = 0
    for (const [i, part] of this.fragments.entries()) {
      if (clear) part.age = 1
      const wasActive = part.age < 1
      if (!wasActive) continue
      part.age += dt
      part.v.y -= 14 * dt
      part.p.addScaledVector(part.v, dt)
      part.p.y = Math.max(part.water, part.p.y)
      this.matrix.position.copy(part.p)
      this.matrix.rotation.set(part.age * 9, i + part.age * 8, part.age * 12)
      this.matrix.scale.setScalar(Math.max(0, 1 - part.age))
      this.matrix.updateMatrix()
      this.mesh.setMatrixAt(i, this.matrix.matrix)
      count = Math.max(count, i + 1)
    }
    this.mesh.count = count
    this.mesh.instanceMatrix.needsUpdate = true
  }
}

export class Clowns {
  constructor(world, art, feedback) {
    this.world = world
    this.art = art
    this.feedback = feedback
    this.pool = new Map()
    this.paths = new WeakMap()
    this.active = new Set()
    this.falling = new Set()
    this.scraps = new Scraps(world.scene)
    this.trash = [0, 1, 2].map(thrownTrash)
    this.rider = null
    this.flight = null
    this.nextChase = 0
  }

  forPath(path) {
    if (this.paths.has(path)) return this.paths.get(path)
    const list = []
    const random = generator(path.route.seed ^ 0x20362)
    const theme = path.route.theme
    const add = (type, d, side, size, extra = {}) => {
      const hanging = ['stretch', 'twin', 'ringmaster'].includes(type)
      const elite = path.sector >= 3 && random() < .22 && type !== 'ringmaster' && type !== 'peekaboo'
      list.push({ type, d, side, size, hanging, phase: random() * 6.28, position: new THREE.Vector3(),
        hp: durability(type, path.sector, false, elite), elite, ...extra })
    }
    if (!path.fork) {
      if (!path.start) {
        add('peekaboo', 48, -1, 3.1)
      } else {
        const chance = theme === 'clown' ? .85 : theme === 'mystery' ? .65 : .32 + path.sector * .07
        const calm = path.route.pace < .9
        const surprise = !calm && theme !== 'boss' && random() < .14 + path.sector * .04
        if (surprise) {
          const d = 28 + random() * (path.route.length - 42)
          add('peekaboo', d, random() < .5 ? -1 : 1, 4.1, { surprise: true })
        }
        const first = theme === 'boss' ? 'ringmaster' : theme === 'treasure' ? 'balloon'
          : theme === 'secret' ? 'smiley' : regular[Math.floor(random() * regular.length)]
        const start = 32 + random() * 24
        for (let d = start; d < path.route.length - 10; d += 78 + random() * (calm ? 110 : 75 - path.sector * 5)) {
          if (list.some(enemy => Math.abs(d - enemy.d) < 75)) continue
          if ((d === start && ['boss', 'treasure', 'secret'].includes(theme)) || random() < chance) {
            const type = d === start ? first : regular[Math.floor(random() * regular.length)]
            const side = random() < .5 ? 1 : -1
            const size = type === 'ringmaster' ? 5.8 : 2.7 + random() * 1.6
            const soggy = type !== 'peekaboo' && random() < .16
            const extra = { soggy, hanging: soggy || type === 'stretch' || random() < .3 }
            if (type === 'twin') {
              const decoy = random() < .5
              add(type, d, side, size, { decoy })
              add(type, d, -side, size, { decoy: !decoy, phase: list.at(-1).phase })
            } else {
              add(type, d, side, size, extra)
            }
          }
        }
      }
    }
    this.paths.set(path, list)
    return list
  }

  spawn(enemy) {
    enemy.maxHp ??= enemy.hp
    const model = this.pool.get(enemy.type)?.pop() ?? new Puppet(this.art, enemy.type)
    model.reset(enemy.size, enemy.hanging)
    if (enemy.elite) model.material.color.setRGB(1.15, 0.85, 0.7)
    if (enemy.riding && !model.tube) {
      model.tube = this.world.tube.clone()
      model.tube.scale.setScalar(.39)
      model.tube.traverse(mesh => { mesh.userData.skipShot = true })
      model.tube.position.y = -.45
      model.root.add(model.tube)
    }
    if (model.tube) model.tube.visible = Boolean(enemy.riding)
    enemy.model = model
    enemy.object = model.root
    this.world.scene.add(model.root)
    if (enemy.type === 'peekaboo') {
      model.drain ??= drainMouth()
      this.world.scene.add(model.drain)
    }
  }

  release(model) {
    model.root.removeFromParent()
    model.drain?.removeFromParent()
    if (!this.pool.has(model.type)) this.pool.set(model.type, [])
    this.pool.get(model.type).push(model)
  }

  chase(ride, score, dt, audio) {
    if (ride.finished) {
      this.rider = null
      this.nextChase = 0
      this.flight = null
      for (const junk of this.trash) junk.removeFromParent()
      return
    }
    if (this.rider?.defeated) this.rider = null
    const canChase = ride.path.start && !ride.path.fork && !ride.path.terminal && ride.path.route.theme !== 'boss' && !ride.inIntro
    if (canChase && !this.rider && !this.active.size && ride.time >= this.nextChase) {
      const random = generator(ride.path.route.seed ^ 0x1b732)
      const type = !this.nextChase ? 'forkhand' : riders[Math.floor(random() * riders.length)]
      this.rider = {
        type, riding: true, size: 3.35, hp: durability(type, ride.sector, true), age: 0, side: random() < .5 ? -1 : 1,
        phase: random() * 6.28, position: new THREE.Vector3(), throws: 0,
        interval: 4.2 - ride.sector * .18, nextThrow: 2.4
      }
      this.spawn(this.rider)
      audio?.clownSound(type, this.rider.side)
      this.nextChase = ride.time + 26 + random() * 16 - ride.sector * 1.4
    }
    const enemy = this.rider
    if (!enemy) return
    enemy.age += dt
    const t = enemy.age
    const lead = 10 + 26 * (1 - smoothstep(t, 0, 2.5)) - 9 * Math.max(0, t - 15.5)
    if (lead < -2 || (ride.path.terminal && ride.position + lead > ride.path.route.length - 5)) {
      if (enemy.throws < 3) this.trash[enemy.throws].removeFromParent()
      this.rider = null
      return
    }
    const frame = aheadOf(ride, lead)
    const sway = Math.sin(t * (1.5 + ride.sector * .14) + enemy.phase)
    const x = enemy.side * .7 + sway * 1.5
    const distance = ride.distance + lead
    const wave = .29 * Math.sin(distance * .33 - ride.time * 4) + .13 * Math.sin(distance * .7 - ride.time * 6)
    enemy.y = waterLevel + 1.55 + wave
    enemy.position.copy(point(frame, x, enemy.y))
    const model = enemy.model
    model.root.position.copy(enemy.position)
    model.root.rotation.copy(rotation(frame))
    model.root.rotateZ(sway * .065)
    const offset = ride.offset - laneCenter(ride, ride.position)
    model.pose(t, enemy.phase, 0, Math.atan2(offset - x, Math.max(1, lead)), enemy.y)
    const untilThrow = enemy.nextThrow - t
    if (enemy.throws && t - enemy.lastThrow < .5) {
      model.throwPose(enemy.throws % 2 ? 1 : -1, enemy.lastThrow - t)
    }
    if (enemy.throws < 3 && untilThrow < 1) {
      const tip = model.throwPose(enemy.throws % 2 ? -1 : 1, untilThrow)
      const junk = this.trash[enemy.throws]
      this.world.scene.add(junk)
      tip.getWorldPosition(junk.position)
      junk.scale.setScalar(1 - smoothstep(untilThrow, .78, 1))
      junk.rotation.copy(model.root.rotation)
      if (untilThrow <= 0) {
        const prediction = ride.path.fork ? 0 : clamp(ride.velocity * ride.sector * .035, -1.3, 1.3)
        this.flight = { junk, lead, x, target: clamp(offset + prediction, -3, 3), age: 0, origin: junk.position.clone() }
        enemy.lastThrow = t
        enemy.nextThrow += enemy.interval
        enemy.throws++
      }
    }
    if (lead <= 1 && !enemy.passed) {
      enemy.passed = true
      if (Math.abs(offset - x) < 1.75 && score.crash(ride, -enemy.side)) {
        this.feedback(enemy.position, 0, 'HIT!')
      }
    }
  }

  updateFlight(ride, score, dt) {
    const shot = this.flight
    if (!shot) return
    shot.age += dt
    const t = Math.min(1, shot.age / (.88 - ride.sector * .05))
    const lead = shot.lead * (1 - t)
    const x = THREE.MathUtils.lerp(shot.x, shot.target, t)
    const height = 1.05 + 5 * t * (1 - t)
    const position = point(aheadOf(ride, lead), x, waterLevel + height)
    shot.junk.position.copy(shot.origin).lerp(position, smoothstep(t, 0, .21))
    shot.junk.rotation.set(t * 9, t * 6, t * 4)
    if (t < 1) return
    const offset = ride.offset - laneCenter(ride, ride.position)
    const gap = Math.abs(offset - shot.target) - 1.05
    if (gap <= 0 && score.crash(ride, Math.sign(offset - shot.x))) {
      this.feedback(shot.junk.position, 0, 'HIT!')
    } else if (gap > 0 && gap < .55) {
      score.nearMisses++
      score.bonus += 75
      this.feedback(shot.junk.position, 75, 'NEAR MISS!')
    }
    shot.junk.removeFromParent()
    this.flight = null
  }

  pose(enemy, path, ride, ahead) {
    const { type, side, phase, model } = enemy
    const frame = path.sample(enemy.d)
    const t = ride.time + phase
    const close = 1 - smoothstep(ahead, 2, 30)
    const swing = Math.sin(t * 2.5)
    let x = side * 2.3
    let y = -.35
    let roll = 0
    let turn = 0
    let strength = 0
    if (type === 'peekaboo') {
      const drain = path.sample(enemy.d - (enemy.drift ?? 0))
      model.drain.position.copy(point(drain, side * 3.98, -.66))
      model.drain.rotation.copy(rotation(drain))
      model.drain.rotateY(-side * 1.17)
      const pop = enemy.surprise
        ? 1 - smoothstep(ahead, enemy.reveal - 5, enemy.reveal)
        : smoothstep(ahead, 1, 6) * (1 - smoothstep(ahead, 40, 55))
      x = side * (4.1 - pop * 2.55)
      y = -.66 + pop * .5 * swing
      turn = -side * (1 - pop) * 1.17
      model.root.scale.setScalar(enemy.size * (.72 + .28 * pop))
      model.root.visible = pop > .06
      if (enemy.surprise) {
        x -= side * pop * .98
        roll = pop * .21 * swing
      }
    } else if (type === 'giggles' || type === 'scribbles') {
      const fast = type === 'scribbles'
      const angle = 1.72 * Math.sin(t * (fast ? 1.7 : .94) + .22 * Math.sin(t * 2.5)) * side
      x = 3.4 * Math.sin(angle)
      y = 3.4 * Math.cos(angle)
      roll = Math.PI - angle
      if (fast) y -= .6 * (1 + swing)
    } else if (type === 'balloon') {
      y = -.15 + .48 * swing
      x += .68 * Math.sin(t * 1.3)
    } else if (type === 'smiley') {
      x = side * (4.25 - close * 3.35)
      turn = -side * (1 - close) * 1.35
      y = 1.1 - close
    } else if (type === 'ringmaster') {
      x = 0
      y = enemy.final ? 2.85 : 1.4
      strength = enemy.final ? 1.05 + .22 * swing : .6 + .35 * swing + .08 * (enemy.maxHp - enemy.hp)
    } else if (type === 'stretch') {
      strength = close * .75 + .32 + .14 * swing
      y = .25
    }
    if (enemy.hanging && type !== 'ringmaster') {
      x += close * swing * 1.7
      y += .38 * Math.sin(t * 3) - close * .8
      roll += swing * .28
    }
    if (enemy.soggy && type !== 'ringmaster') {
      y = waterLevel + .7
      roll = swing * .12
    }
    enemy.x = x
    enemy.y = y
    const lunge = type === 'smiley' || enemy.hanging ? 1.2 * close : 0
    enemy.position.copy(point(frame, x, y, -lunge))
    model.root.position.copy(enemy.position)
    model.root.rotation.copy(rotation(frame))
    model.root.rotateZ(roll)
    model.root.rotateY(turn)
    const look = Math.atan2(ride.offset - x, Math.max(1, ahead))
    const reach = enemy.final ? 1 : 1 - smoothstep(ahead, 2, 20)
    // Stronger attack pose when very close
    const attackStrength = ahead < 8 ? Math.sin(ride.time * 6 + phase) * 0.6 + 0.4 : 0
    model.pose(ride.time, phase, strength + attackStrength, look, y, Math.max(reach, attackStrength), (ride.offset - x) / 2.2, enemy.final)
    if (type === 'smiley' && close < .01) model.paper.rotation.set(0, 0, 0)
  }

  update(ride, score, dt, audio) {
    this.scraps.update(dt, ride.finished)
    for (const model of this.falling) {
      if (ride.finished || model.fall(dt)) {
        this.release(model)
        this.falling.delete(model)
      }
    }
    const visible = new Set()
    if (!ride.finished) this.updateFlight(ride, score, dt)
    this.chase(ride, score, dt, audio)
    if (this.rider) visible.add(this.rider)
    if (!ride.finished) for (const path of [ride.path, ...ride.next]) {
      const list = this.forPath(path)
      if (path.terminal && !list.some(e => e.final)) {
        list.push({ type: 'ringmaster', final: true, d: path.route.length - 5, side: 1,
          phase: 0, size: 6.4, hp: 12 + ride.sector * 2, hanging: true, position: new THREE.Vector3() })
      }
      for (const enemy of list) {
        let ahead = path.start + enemy.d - ride.distance
        if (enemy.defeated || ahead < -3 || ahead > 92 || visible.size >= 14) continue
        if (!enemy.model && enemy.type !== 'ringmaster' && (this.rider || ahead < 18)) continue
        const emerged = enemy.type !== 'peekaboo' || (enemy.surprise ? enemy.revealed : ahead <= 40)
        if (path === ride.path && !enemy.final && emerged && ahead > 5) {
          const drift = Math.min(ride.speed * dt * .73, path.route.length - enemy.d - 10, 95 - (enemy.drift ?? 0))
          enemy.d += drift
          enemy.drift = (enemy.drift ?? 0) + drift
          ahead += drift
        }
        if (!enemy.model) {
          this.spawn(enemy)
          if (enemy.surprise) enemy.reveal = clamp(ride.speed * .85, 24, 48)
          else audio?.clownSound(enemy.type, enemy.side)
        }
        if (enemy.surprise && !enemy.warned && ahead <= enemy.reveal + 8) {
          enemy.warned = true
          audio?.clownSound('pipe', enemy.side)
        }
        if (enemy.surprise && !enemy.revealed && ahead <= enemy.reveal) {
          enemy.revealed = true
          audio?.clownSound('surprise', enemy.side)
        }
        enemy.age = (enemy.age ?? 0) + dt
        this.pose(enemy, path, ride, ahead)
        visible.add(enemy)
        if (path === ride.path && !enemy.passed && ahead < 3 && enemy.object.visible) {
          enemy.passed = true
          const gap = enemy.model.grabGap(path.sample(enemy.d), ride.offset)
          if (gap < 0) {
            if (score.crash(ride, -enemy.side)) this.feedback(enemy.position, 0, 'HIT!')
          } else if (gap >= 0 && gap < .65) {
            score.bonus += 75
            score.nearMisses++
            this.feedback(enemy.position, 75, 'PERFECT DODGE!')
          }
        }
      }
    }
    for (const enemy of this.active) {
      if (visible.has(enemy)) continue
      this.release(enemy.model)
      enemy.model = enemy.object = null
    }
    this.active = visible
  }

  hit(enemy, mesh, ride, score, audio) {
    if (enemy.defeated) return 0
    if (enemy.decoy) {
      score.shot(null, ride.time)
      this.feedback(enemy.position, 0, 'DECOY!')
      return 0
    }
    if (mesh.userData.balloon) {
      if (!mesh.visible) return 0
      mesh.visible = false
      audio?.clownSound('pop', enemy.side)
      score.bonus += 25
      this.feedback(mesh.getWorldPosition(new THREE.Vector3()), 25, 'BALLOON BUSTER!')
    }
    enemy.model.recoil()
    const crit = score.rollCrit()
    const dmg = crit ? 2 : 1
    enemy.hp -= dmg
    if (enemy.hp > 0) {
      const damage = Math.round(100 * (1 - enemy.hp / enemy.maxHp))
      this.feedback(enemy.position, 0, (crit ? 'CRIT! ' : '') + damage + '%', enemy.size)
      return score.shot(enemy, ride.time, false, crit)
    }
    const award = score.shot(enemy, ride.time, true, crit)
    enemy.defeated = true
    if (enemy.riding && enemy.throws < 3) this.trash[enemy.throws].removeFromParent()
    this.active.delete(enemy)
    this.scraps.scatter(enemy.position, enemy.position.y - enemy.y + waterLevel)
    audio?.clownSound('rip', enemy.side)
    enemy.model.defeat()
    this.falling.add(enemy.model)
    if (enemy.type === 'ringmaster') score.bonus += 750
    if (crit) score.bonus += 100
    return award
  }
}
