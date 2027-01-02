export const points = {
  cockroach: 20, spider: 20, mouse: 20,
  peekaboo: 100, giggles: 150, balloon: 200, twin: 250,
  stretch: 300, scribbles: 350, smiley: 400, ringmaster: 1500,
  forkhand: 200, bucket: 250, cart: 350, doubleface: 300,
  elite: 450
}
const bestKey = 'sewer-surfer.personal-best'

export class RunScore {
  constructor() {
    this.kills = Object.fromEntries(Object.keys(points).map(type => [type, 0]))
    this.health = 3
    this.bonus = this.nearMisses = 0
    this.recoverAt = 0
    this.lastDefeat = -Infinity
    this.defeated = new WeakSet()
    this.hits = this.shots = this.combo = this.highest = 0
    this.distance = this.hitPoints = 0
    this.lastHit = -Infinity
    this.boostUntil = 0
    this.multiplier = 1
    this.multiplierUntil = 0
  }

  get total() { return Math.floor((this.hitPoints + this.bonus) * Math.max(1, this.multiplier)) + Math.floor(this.distance / 10) }
  get accuracy() { return this.shots ? Math.round(100 * this.hits / this.shots) : 0 }
  get boosting() { return this.boostUntil > 0 }
  get hasMultiplier() { return this.multiplier > 1 && this.multiplierUntil > 0 }

  update(distance, time) {
    if (this.result) return
    this.distance = distance
    if (time - this.lastHit > 5) this.combo = 0
    if (!this.health && time >= this.recoverAt) this.health = 3
    if (time >= this.boostUntil) this.boostUntil = 0
    if (time >= this.multiplierUntil) {
      this.multiplier = 1
      this.multiplierUntil = 0
    }
  }

  addPowerUp(type, time) {
    if (type === 'boost') this.boostUntil = time + 6
    if (type === 'multi') {
      this.multiplier = Math.min(3, this.multiplier + 0.5)
      this.multiplierUntil = time + 8
    }
    if (type === 'shield') return 'shield'
    this.bonus += 50
    return type
  }

  crash(ride, direction = 0) {
    if (ride.time < this.recoverAt) return false
    this.combo = 0
    if (ride.shields) {
      ride.shields--
      this.recoverAt = ride.time + .6
      return false
    }
    this.health--
    this.recoverAt = ride.time + (this.health ? .75 : 2.5)
    if (!this.health) ride.wipeoutUntil = this.recoverAt
    ride.shakeUntil = ride.time + .26
    ride.shove = direction * 12
    // Signal that music should restart on a real hit
    this.musicReset = true
    return true
  }

  shot(enemy, time, defeated = true) {
    if (this.result || (enemy && this.defeated.has(enemy))) return 0
    this.shots++
    if (!enemy || !Object.hasOwn(points, enemy.type)) {
      this.combo = 0
      return 0
    }
    this.hits++
    if (time - this.lastHit > 5) this.combo = 0
    this.lastHit = time
    this.combo = Math.min(5, this.combo + 1)
    this.highest = Math.max(this.highest, this.combo)
    if (!defeated) return 0
    this.defeated.add(enemy)
    this.kills[enemy.type]++
    if (time - this.lastDefeat < 1.2) this.bonus += 50
    this.lastDefeat = time
    const base = points[enemy.type] || points.elite
    const award = Math.round(base * this.combo * Math.max(1, this.multiplier))
    this.hitPoints += award
    return award
  }

  finish() {
    if (this.result) return this.result
    let best = 0
    try {
      const saved = Number(localStorage.getItem(bestKey))
      if (Number.isSafeInteger(saved) && saved > 0) best = saved
    } catch {}
    const record = this.total > best
    if (record) {
      best = this.total
      try { localStorage.setItem(bestKey, String(best)) } catch {}
    }
    this.result = { best, record }
    return this.result
  }
}
