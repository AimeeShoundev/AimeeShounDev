import { Vector3, Euler, MathUtils } from './vendor/three.module.min.js'
import { branchTheme, sectionSeconds, sectors } from './sectors.mjs'

export const radius = 4.6
export const waterLevel = -2.6
export const speedMultiplier = 1.48
export const runDuration = sectionSeconds * sectors.length
const { clamp, lerp, smoothstep } = MathUtils

function setCurrent(route, sector, fall) {
  const random = generator(route.seed ^ 0x5a8ce)
  const roll = random()
  const calm = route.theme === 'treasure' || route.theme === 'secret' || roll < .18
  const rough = !calm && roll > .75 - sector * .05
  route.fall = fall || (!calm && random() < .25 + sector * .03)
  route.sludge = route.fall && (fall || random() < .65)
  // Ring tunnels = fast + high score. Slow tunnels = alligators + low score.
  const rings = !calm && (random() < .48 + sector * .05)
  route.rings = rings
  if (rings) {
    route.pace = 1.42 + sector * .05
    route.scoreMult = 1.7 + sector * .1
  } else if (calm) {
    route.pace = 0.52
    route.scoreMult = 0.5
    route.alligators = true
  } else {
    route.pace = rough ? 1.08 : 0.72
    route.scoreMult = rough ? 1.05 : 0.65
    route.alligators = route.pace < 0.8
  }
  if (!route.fall && rough && route.length > 110) route.rapids = 32
}

export function generator(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

function nextFork(seed, junction) {
  seed >>>= 0
  const random = generator(seed)
  const themes = generator(seed ^ 0x3c1589)
  const lengths = [55 + Math.floor(random() * 45), 140 + Math.floor(random() * 120)]
  if (junction > 0 && random() < .35) lengths.push(75 + Math.floor(random() * 70))
  const exits = []
  while (lengths.length) {
    const index = Math.floor(random() * lengths.length)
    exits.push({
      length: lengths.splice(index, 1)[0], seed: Math.floor(random() * 4294967296),
      theme: branchTheme(themes, junction), exits: []
    })
  }
  return { length: 42, seed, exits }
}

export function rotation(frame) {
  return new Euler(-frame.pitch, -frame.yaw, 0, 'YXZ')
}

export function point(frame, x, y, forward = 0) {
  return new Vector3(x, y, -forward).applyEuler(rotation(frame)).add(frame.center)
}

class Passage {
  constructor(route, origin, start = 0, turn = 0, branch = false) {
    this.route = route
    this.sector = 0
    this.stage = 0
    this.start = start
    this.fork = route.exits.length > 1
    this.frames = [origin]
    const random = generator(route.seed)
    const openingAngle = Math.sign(turn) * MathUtils.degToRad(40 + 20 * generator(route.seed ^ 0x362db1)())
    let curve, slope, kink
    for (let i = 1; i <= route.length; i++) {
      const phase = (i - 1) % 32
      if (!phase) {
        curve = (random() - .5) * .061
        if (random() < .14) curve = 0
        slope = .015 + random() ** 3 * .49
        kink = random() < .24 ? Math.sign(curve) * .042 : 0
      }
      const previous = this.frames[i - 1]
      const straight = this.fork || (!start && i < 22)
      const opening = branch && i <= 22
      const bend = curve + (phase < 8 ? kink : 0)
      const yaw = opening
        ? origin.yaw + openingAngle * smoothstep(i, 0, 22)
        : clamp(previous.yaw + (straight ? 0 : bend), origin.yaw - 1.22, origin.yaw + 1.22)
      const frame = {
        yaw,
        pitch: lerp(previous.pitch, straight ? .015 : opening ? .04 : slope, .16),
        width: this.fork ? lerp(1, route.exits.length, smoothstep(i, 4, 32)) : 1,
        center: previous.center
      }
      if (route.fall) {
        const drop = smoothstep(i, 15, 23) * (1 - smoothstep(i, 35, 45))
        frame.pitch = lerp(frame.pitch, .91, drop)
      }
      frame.center = point(frame, 0, 0, 1)
      this.frames.push(frame)
    }
  }

  sample(distance) {
    const d = clamp(distance, 0, this.route.length)
    const index = Math.min(Math.floor(d), this.route.length - 1)
    const t = d - index
    const a = this.frames[index], b = this.frames[index + 1]
    return {
      center: a.center.clone().lerp(b.center, t),
      yaw: lerp(a.yaw, b.yaw, t),
      pitch: lerp(a.pitch, b.pitch, t),
      width: lerp(a.width, b.width, t)
    }
  }

  successors() {
    const end = this.frames.at(-1)
    return this.route.exits.map((route, index, exits) => {
      const turn = index - (exits.length - 1) / 2
      const origin = { ...end, center: point(end, turn * 2 * radius, 0), width: 1 }
      return new Passage(route, origin, this.start + this.route.length, turn, this.fork)
    })
  }
}

export class Ride extends EventTarget {
  constructor(seed) {
    super()
    this.seed = seed
    const opening = { length: 80, seed, exits: [nextFork(seed ^ 0xc0954, 0)] }
    this.path = new Passage(opening, { center: new Vector3(), yaw: 0, pitch: 0, width: 1 })
    this.next = this.path.successors()
    this.position = this.offset = this.velocity = this.time = this.junctions = 0
    this.flowSpeed = 15
    this.choice = -1
    this.committed = -1
    this.finished = false
    this.approaching = false
    this.sector = 0
    this.board = 0
    this.grip = 0
    this.shields = 0
    this.shove = 0
    this.shakeUntil = 0
    this.wipeoutUntil = 0
    this.introUntil = 22
  }

  get distance() { return this.path.start + this.position }
  get rapids() {
    const start = this.path.route.rapids
    return !this.path.fork && this.position >= start && this.position < start + 38
  }
  get boosting() { return this.rapids }
  get speed() {
    const surge = this.boosting ? Math.min(36, this.flowSpeed * 2.1) : this.flowSpeed
    const recovery = 1 - .4 * smoothstep(this.wipeoutUntil - this.time, 0, 1)
    return surge * speedMultiplier * (1 + this.board * .08) * recovery
  }
  get inIntro() { return this.time < this.introUntil }

  upgrade(name) {
    if (name === 'board') this.board++
    if (name === 'grip') this.grip++
    if (name === 'shield') this.shields++
  }

  get lane() {
    if (!this.path.fork) return 0
    if (this.committed >= 0) return this.committed
    if (this.choice >= 0) return this.choice
    return clamp(Math.floor(this.offset / (2 * radius) + this.next.length / 2), 0, this.next.length - 1)
  }

  choose(direction) {
    if (this.committed >= 0) return
    if (!this.path.fork && this.path.route.length - this.position > 70) return
    const count = this.path.fork ? this.next.length : this.next[0]?.route.exits.length
    if (!count) return
    if (direction < 0) this.choice = 0
    else if (direction > 0) this.choice = count - 1
    else if (count === 3) this.choice = 1
    else this.choice = this.offset < 0 ? 0 : 1
  }

  advance(dt, steer, center = false, brake = false) {
    const steps = Math.ceil(dt * speedMultiplier / .025)
    for (let i = 0; i < steps && !this.finished; i++) {
      this.step(dt / steps, steer, center, brake)
    }
  }

  step(dt, steer, center, brake) {
    const frame = this.path.sample(this.position)
    const fork = this.path.fork
    const limit = radius * frame.width - 1.55
    if (steer || center) this.choose(center ? 0 : steer)
    const target = fork ? radius * (2 * this.lane + 1 - this.next.length) : 0
    const lateral = fork ? clamp((target - this.offset) * 4, -15, 15)
      : center ? -this.offset * 5 : steer * 8 * (1 + this.grip * .1)
    const lateralTime = dt * 2
    this.velocity = lerp(this.velocity, lateral, 1 - Math.exp(-lateralTime * 6))
    this.offset = clamp(this.offset + this.velocity * lateralTime + this.shove * dt, -limit, limit)
    this.shove *= Math.exp(-dt * 5)
    const pace = this.path.route.pace ?? 1
    const swell = 1.8 * Math.sin(this.distance * .09) + 1.2 * Math.sin(this.distance * .035)
    const current = (15 + swell + 29 * Math.sin(frame.pitch)) * pace
    const desired = (fork ? 12.5 : current) * (brake ? .8 : 1)
    const response = brake ? 3 : desired > this.flowSpeed ? 1.5 : .95
    this.flowSpeed = lerp(this.flowSpeed, desired, 1 - Math.exp(-dt * speedMultiplier * response))
    const remaining = this.path.route.length - this.position
    const step = this.next.length ? this.speed * dt : Math.min(remaining, this.speed * dt)
    this.time += step / this.speed
    this.position += step

    if (this.time >= runDuration && !fork && !this.approaching && this.next.length) {
      this.path.route.exits = []
      this.path.terminal = true
      this.next = []
    }
    if (!fork && !this.approaching && this.next[0]?.fork && this.path.route.length - this.position <= 70) {
      this.approaching = true
      this.dispatchEvent(new Event('approach'))
    }
    if (fork && this.position >= 32 && this.committed < 0) {
      this.committed = this.lane
      this.entry = this.offset
      this.dispatchEvent(new Event('commit'))
    }
    if (this.committed >= 0) {
      this.offset = lerp(this.entry, target, smoothstep(this.position, 32, 42))
      this.velocity = 0
    }
    if (this.position < this.path.route.length) return
    if (!this.next.length) {
      this.finished = true
      return
    }
    this.previous = this.path
    this.position -= this.path.route.length
    this.path = this.next[this.lane]
    if (this.path.fork) {
      const sector = Math.min(sectors.length - 1, Math.floor(this.time / sectionSeconds))
      const fall = sector !== this.sector
      this.sector = sector
      for (const route of this.path.route.exits) setCurrent(route, sector, fall)
    }
    if (fork && this.time < runDuration) {
      this.path.route.exits = [nextFork(this.path.route.seed ^ 0x41a7c, this.junctions)]
    }
    this.path.terminal = !this.path.route.exits.length
    this.next = this.path.successors()
    if (fork) this.offset = 0
    this.committed = -1
    if (fork) {
      this.choice = -1
      this.approaching = false
      this.dispatchEvent(new Event('enter'))
    }
    if (this.path.fork) this.junctions++
    this.path.stage = this.junctions
    for (const path of [this.path, ...this.next]) {
      path.sector = this.sector
      path.stage = this.junctions + (path !== this.path && path.fork ? 1 : 0)
    }
  }
}
