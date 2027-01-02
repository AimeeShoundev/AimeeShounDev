import { createBeat, tick, duration } from './library.mjs'
import { nextSong } from './beats.mjs'
import { assignLayers } from './tunnels.mjs'

const levels = { bass: .82, lead: .56, harmony: .47, arpeggio: .44, groove: .42, metal: .4, texture: .36,
  organ: .5, strings: .44, hum: .54, boss: .6 }
const beatLevels = [.72, .55, .44, .44, .39, .36, .34]
const lift = [1, 1.02, 1.04, 1.07, 1.1, 1.12, 1.14]
const fills = [[0], [0, 3], [0, 3, 7], [0, 2, 5, 7], [0, 2, 3, 7, 10], [0, 2, 3, 7, 10, 12]]

function fade(param, target, start, length) {
  if (param.cancelAndHoldAtTime) param.cancelAndHoldAtTime(start)
  else {
    param.cancelScheduledValues(start)
    param.setValueAtTime(param.value, start)
  }
  param.linearRampToValueAtTime(target, start + length)
}

export class MusicManager {
  constructor(context, bank, destination) {
    this.context = context
    this.bank = bank
    this.mix = context.createGain()
    this.mix.connect(destination)
    this.voices = new Set()
    this.collected = []
    this.previews = []
  }

  start(ride) {
    this.ride = ride
    this.song = nextSong(ride.seed)
    this.events = new AbortController()
    const options = { signal: this.events.signal }
    ride.addEventListener('approach', () => this.preview(), options)
    ride.addEventListener('commit', () => this.commit(), options)
    ride.addEventListener('enter', () => this.enter(), options)
  }

  // Use the audio clock for both the launch time and the offset into each
  // loop. A late frame can delay an entrance but cannot shift its phase.
  nextTick() {
    const elapsed = this.context.currentTime + .008 - this.epoch
    return Math.max(0, Math.ceil(elapsed * this.song.rate / tick))
  }

  play(buffer, pan, volume, index = this.nextTick()) {
    const start = this.epoch + index * tick / this.song.rate
    const source = this.context.createBufferSource()
    source.buffer = buffer
    source.playbackRate.value = this.song.rate
    source.loop = true
    const gain = this.context.createGain()
    const stereo = this.context.createStereoPanner()
    stereo.pan.value = pan
    gain.gain.setValueAtTime(0, start)
    gain.gain.linearRampToValueAtTime(volume, start + .012)
    source.connect(gain).connect(stereo).connect(this.mix)
    const voice = { source, gain, stereo }
    this.voices.add(voice)
    source.onended = () => {
      source.disconnect()
      gain.disconnect()
      stereo.disconnect()
      this.voices.delete(voice)
      if (!this.voices.size) this.mix.disconnect()
    }
    source.start(start, index * tick % duration)
    return voice
  }

  preview() {
    const fork = this.ride.next[0].route
    const options = this.collected.length === this.song.length ? [] : this.collected
    this.previews = assignLayers(fork, options).map((layer, index) => {
      // The opening stretch and first fork have only environmental sound.
      if (!this.collected.length) return layer
      const pan = .88 * (2 * index / (fork.exits.length - 1) - 1)
      const voice = this.play(this.bank.get(layer.name), pan, .065)
      return Object.assign(voice, layer)
    })
  }

  commit() {
    const now = this.context.currentTime
    for (const [index, voice] of this.previews.entries()) {
      if (index === this.ride.committed) {
        this.selected = voice
        if (voice.gain) fade(voice.gain.gain, 0, now, .045)
      } else if (voice.source) {
        fade(voice.gain.gain, 0, now, .055)
        voice.source.stop(now + .065)
        voice.rejected = true
      }
    }
    this.previews = []
  }

  enter() {
    let voice = this.selected
    if (!voice || voice.route !== this.ride.path.route) return
    this.selected = null
    const reset = this.collected.length === this.song.length
    const song = reset ? nextSong(voice.route.seed, this.song.rate) : this.song
    const stage = reset ? 0 : this.collected.length
    const beat = createBeat(voice.route.seed, stage, song.order)
    const index = this.collected.length ? this.nextTick() : 0
    const start = this.collected.length
      ? this.epoch + index * tick / this.song.rate
      : this.context.currentTime + .012
    if (reset) {
      // Start the next song on the old grid, with a clean downbeat and
      // a short tail from the previous arrangement.
      for (const layer of this.collected) {
        for (const old of [layer, layer.beat]) {
          fade(old.gain.gain, 0, start, .32)
          old.source.stop(start + .34)
          old.rejected = true
        }
      }
      voice.source.stop(start)
      voice.rejected = true
      this.collected = []
      this.song = song
    }
    if (!stage) {
      this.epoch = start
      const { name, role } = voice
      voice = this.play(this.bank.get(name), 0, levels[role], 0)
      Object.assign(voice, { name, role })
    } else {
      fade(voice.stereo.pan, 0, start, .08)
      fade(voice.gain.gain, levels[voice.role], start, .035)
    }
    // The new beat lands on the same tick as the instrument, even when
    // the first tunnel starts the song or the previous song fades out.
    voice.beat = this.play(beat, 0, beatLevels[stage], stage ? index : 0)
    this.collected.push(voice)
    fade(this.mix.gain, lift[stage], start, .14)
    this.fill(Math.min(stage, fills.length - 1), start)
  }

  fill(stage, start) {
    // The rising figure grows from a single strike into a full octave.
    const pitches = fills[stage]
    for (const [index, semitones] of pitches.entries()) {
      const hit = this.context.createBufferSource()
      hit.buffer = this.bank.get('strike')
      hit.playbackRate.value = this.song.rate * 2 ** (semitones / 12)
      const gain = this.context.createGain()
      gain.gain.value = index === pitches.length - 1 ? .15 : .095
      hit.connect(gain).connect(this.mix)
      hit.start(start + index * tick / this.song.rate)
    }
  }

  finish() {
    // Let the last choice play through the next two bars on the exit screen.
    const end = this.epoch + (this.nextTick() + 32) * tick / this.song.rate
    this.stop(end - .55, .55)
  }

  // Drop back to a clean first layer after a hit.
  restart() {
    if (!this.collected.length) return
    const now = this.context.currentTime
    for (const layer of this.collected) {
      for (const old of [layer, layer.beat]) {
        if (old?.gain && !old.rejected) {
          fade(old.gain.gain, 0, now, .18)
          old.source.stop(now + .2)
          old.rejected = true
        }
      }
    }
    this.collected = []
    this.selected = null
    this.song = nextSong(this.ride.seed ^ (Date.now() >>> 0))
    this.epoch = now + .22
  }

  stop(start = this.context.currentTime, length = .05) {
    this.events?.abort()
    fade(this.mix.gain, 0, start, length)
    for (const voice of this.voices) {
      if (!voice.rejected) voice.source.stop(start + length)
    }
  }
}
