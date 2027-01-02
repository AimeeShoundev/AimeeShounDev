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
    this.maxHealth = 100
    this.health = 100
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
    this.crits = 0
    this.critChance = 0.18
  }

  get total() { return Math.floor((this.hitPoints + this.bonus) * Math.max(1, this.multiplier)) + Math.floor(this.distance / 10) }
  get accuracy() { return this.shots ? Math.round(100 * this.hits / this.shots) : 0 }
  get boosting() { return this.boostUntil > 0 }
  get hasMultiplier() { return this.multiplier > 1 && this.multiplierUntil > 0 }
  get healthPercent() { return Math.max(0, Math.round(100 * this.health / this.maxHealth)) }

  update(distance, time) {
    if (this.result) return
    const mult = this.routeMult || 1
    this.distance = distance * mult
    if (time - this.lastHit > 5) this.combo = 0
    if (this.health < this.maxHealth && time >= this.recoverAt + 3) {
      this.health = Math.min(this.maxHealth, this.health + 2)
    }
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
    if (type === 'heal') {
      this.health = Math.min(this.maxHealth, this.health + 30)
      return 'heal'
    }
    this.bonus += 50
    return type
  }

  // Damage amounts by source
  takeDamage(amount, ride, direction = 0) {
    if (ride.time < this.recoverAt) return 0
    this.combo = 0
    if (ride.shields) {
      ride.shields--
      this.recoverAt = ride.time + .5
      this.lastDamage = 0
      return 0
    }
    const dmg = Math.min(this.health, amount)
    this.health -= dmg
    this.lastDamage = dmg
    this.recoverAt = ride.time + (this.health > 0 ? .55 : 2.2)
    if (this.health <= 0) {
      this.health = 0
      ride.wipeoutUntil = this.recoverAt
    }
    ride.shakeUntil = ride.time + .28
    ride.shove = direction * 14
    this.musicReset = true
    if (this.world?.environment) this.world.environment.hurt(direction * .5)
    return dmg
  }

  // Convenience wrappers
  crash(ride, direction = 0) { return this.takeDamage(25, ride, direction) }
  hitByClown(ride, direction = 0) { return this.takeDamage(35, ride, direction) }
  hitByPest(ride, direction = 0) { return this.takeDamage(15, ride, direction) }
  waterfall(ride) { return this.takeDamage(20, ride, 0) }

  rollCrit() {
    return Math.random() < this.critChance
  }

  shot(enemy, time, defeated = true, crit = false) {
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
    if (crit) this.crits++
    if (!defeated) return 0
    this.defeated.add(enemy)
    this.kills[enemy.type]++
    if (time - this.lastDefeat < 1.2) this.bonus += 50
    this.lastDefeat = time
    const base = points[enemy.type] || points.elite
    const mult = (crit ? 2.5 : 1) * this.combo * Math.max(1, this.multiplier)
    const award = Math.round(base * mult)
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
