import { generator } from '../ride.mjs'

function buffer(context, seconds, sample) {
  const rate = context.sampleRate
  const audio = context.createBuffer(1, Math.round(rate * seconds), rate)
  const channel = audio.getChannelData(0)
  for (let i = 0; i < channel.length; i++) channel[i] = sample(i / rate)
  return audio
}

export class AudioEnvironment {
  constructor(context, output) {
    this.context = context
    this.bus = context.createGain()
    this.bus.connect(output)
    const random = generator(123)
    const noise = () => random() * 2 - 1
    let filter = 0
    this.water = buffer(context, 4, t => {
      filter += (noise() - filter) * .24
      return filter * (.65 + .12 * Math.sin(t * Math.PI * 2))
    })
    this.rumble = buffer(context, 4, t => {
      const pulse = Math.sin(t * Math.PI * 2 * 42) + .6 * Math.sin(t * Math.PI * 2 * 47.5)
      return pulse * (.7 + .3 * Math.sin(t * Math.PI * .5))
    })
    this.splash = buffer(context, .43, t => noise() * Math.sin(Math.PI * t / .43) * Math.exp(-t * 5))
    this.drip = buffer(context, .21, t => Math.sin(2 * Math.PI * (830 * t + 2100 * t * t)) * Math.exp(-t * 33))
    this.shot = buffer(context, .27, t => {
      const spray = noise() * (.7 + .2 * Math.sin(t * 108))
      return spray * Math.min(1, t * 160) * Math.exp(-t * 11)
    })
    this.reward = buffer(context, .24, t => {
      const tone = Math.sin(2 * Math.PI * 660 * t) + .54 * Math.sin(2 * Math.PI * 990 * t)
      return tone * Math.min(1, t * 500) * Math.exp(-t * 19)
    })
    this.pipe = buffer(context, .65, t => {
      const metal = Math.sin(1560 * t) + .6 * Math.sin(2671 * t) + .28 * Math.sin(4153 * t)
      return metal * Math.exp(-t * 9) * Math.min(1, 500 * t)
    })
    this.rip = buffer(context, .36, t => noise() * (.5 + .45 * Math.sin(t * 105)) * Math.exp(-t * 9))
    this.pop = buffer(context, .16, t => (noise() + Math.sin(850 * t)) * Math.exp(-t * 39))
    this.whisper = buffer(context, .87, t => noise() * Math.sin(t * 64) * Math.sin(t * Math.PI / .87))
    this.laugh = buffer(context, 1.2, t => {
      const pulse = t % .21
      const phase = 2 * Math.PI * (400 * t + 7 * Math.sin(9 * t) + .45 * Math.sin(46 * t))
      return (Math.sin(phase) + .5 * Math.sin(phase * 2) + noise() * .28) * Math.sin(pulse * Math.PI / .21) * (1 - t / 1.2)
    })
    // Extra feedback sounds
    this.pestHit = buffer(context, .18, t => (Math.sin(2 * Math.PI * 420 * t) + noise() * .4) * Math.exp(-t * 22))
    this.crit = buffer(context, .32, t => {
      const tone = Math.sin(2 * Math.PI * 880 * t) + .6 * Math.sin(2 * Math.PI * 1320 * t)
      return tone * Math.min(1, t * 300) * Math.exp(-t * 12)
    })
    this.gem = buffer(context, .28, t => {
      const tone = Math.sin(2 * Math.PI * 1046 * t) + .5 * Math.sin(2 * Math.PI * 1568 * t)
      return tone * Math.min(1, t * 400) * Math.exp(-t * 14)
    })
    this.hurt = buffer(context, .35, t => (noise() * .6 + Math.sin(2 * Math.PI * 180 * t)) * Math.exp(-t * 8))
    // Water impact when things fall in
    this.waterHit = buffer(context, .55, t => {
      const splash = noise() * Math.sin(Math.PI * Math.min(1, t / .15)) * Math.exp(-t * 4)
      const bubble = Math.sin(2 * Math.PI * (120 + 80 * t) * t) * Math.exp(-t * 6) * .4
      return splash + bubble
    })
    // Power-up whoosh
    this.whoosh = buffer(context, .4, t => {
      const sweep = Math.sin(2 * Math.PI * (200 + 600 * t) * t)
      const noisePart = noise() * .3 * Math.exp(-t * 5)
      return (sweep * .6 + noisePart) * Math.min(1, t * 20) * Math.exp(-t * 6)
    })
    // Low health heartbeat
    this.heartbeat = buffer(context, .6, t => {
      const beat = t < .15 ? Math.sin(2 * Math.PI * 60 * t) * Math.exp(-t * 18) : 0
      const second = t > .18 && t < .32 ? Math.sin(2 * Math.PI * 50 * (t - .18)) * Math.exp(-(t - .18) * 22) * .7 : 0
      return beat + second
    })
    const reverb = context.createConvolver()
    reverb.buffer = buffer(context, 1.3, t => noise() * Math.exp(-t * 4.5))
    const wet = context.createGain()
    wet.gain.value = .12
    reverb.connect(wet).connect(this.bus)
    this.reverb = reverb
  }

  loop(buffer, level) {
    const source = this.context.createBufferSource()
    source.buffer = buffer
    source.loop = true
    const gain = this.context.createGain()
    gain.gain.setValueAtTime(level, this.context.currentTime)
    source.connect(gain).connect(this.bus)
    source.start(this.context.currentTime)
    return { source, gain }
  }

  start(ride) {
    this.bus.gain.setTargetAtTime(1, this.context.currentTime, .02)
    this.current = this.loop(this.water, .24)
    this.low = this.loop(this.rumble, .023)
    this.nextDrip = .35
    this.nextSplash = 0
    this.nextPipe = 1.15
    this.random = generator(ride.seed)
  }

  effect(buffer, volume, pan, pitch = 1) {
    const source = this.context.createBufferSource()
    source.buffer = buffer
    source.playbackRate.value = pitch
    const stereo = this.context.createStereoPanner()
    stereo.pan.value = pan
    const gain = this.context.createGain()
    gain.gain.value = volume
    source.connect(stereo).connect(gain)
    gain.connect(this.bus)
    gain.connect(this.reverb)
    source.start(this.context.currentTime)
  }

  rewardHit(combo, pan) {
    this.effect(this.reward, .24, pan, 2 ** ((combo - 1) / 12))
  }

  fire(pan) {
    this.effect(this.shot, .35, pan * .5)
  }

  pestHit(pan) {
    this.effect(this.pestHit, .4, pan, .9 + Math.random() * .2)
  }

  critHit(pan) {
    this.effect(this.crit, .5, pan, 1.1)
  }

  gemPickup(pan) {
    this.effect(this.gem, .35, pan, 1)
  }

  hurt(pan) {
    this.effect(this.hurt, .45, pan, .85)
  }

  clownSound(type, side) {
    if (type === 'pipe' || type === 'surprise') {
      this.effect(type === 'pipe' ? this.pipe : this.laugh, type === 'pipe' ? .21 : .37, side * .8, 1.3)
      return
    }
    const sound = type === 'pop' ? this.pop : type === 'rip' ? this.rip
      : type === 'smiley' ? this.whisper : type === 'giggles' || type === 'ringmaster' ? this.laugh : this.rip
    this.effect(sound, type === 'pop' || type === 'rip' ? .45 : .14, side * .8, .78 + this.random() * .5)
  }

  update(ride) {
    const now = this.context.currentTime
    const speed = ride.flowSpeed / 18
    this.current.source.playbackRate.setTargetAtTime(.85 + .36 * speed, now, .06)
    this.current.gain.gain.setTargetAtTime(.12 + .12 * speed, now, .06)
    this.low.gain.gain.setTargetAtTime(ride.path.fork ? .04 : .018, now, .12)
    if (ride.time >= this.nextDrip) {
      this.effect(this.drip, .07, this.random() * 1.6 - .8)
      this.nextDrip = ride.time + 1.3 + this.random() * 2.2
    }
    if (ride.time >= this.nextSplash) {
      this.effect(this.splash, .28, Math.max(-.85, Math.min(.85, ride.offset / 5)))
      this.nextSplash = ride.time + (ride.path.fork ? .3 : .65) + this.random() * .6
    }
    if (ride.time >= this.nextPipe) {
      this.effect(this.pipe, .048, this.random() < .5 ? -.85 : .85)
      this.nextPipe = ride.time + 1.6 + this.random() * 2.1
    }
  }

  stop() {
    const now = this.context.currentTime
    this.bus.gain.setTargetAtTime(0, now, .04)
    this.current.source.stop(now + .25)
    this.low.source.stop(now + .25)
  }
}
