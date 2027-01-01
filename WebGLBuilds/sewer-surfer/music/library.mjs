import { generator } from '../ride.mjs'
import { writeBeat } from './beats.mjs'

// Four bars of D Dorian, alternating Dm9 and G9. All parts use the same
// 16th-note grid, with the last two bars answering the first two.
export const bpm = 150
export const tick = 15 / bpm
export const duration = 64 * tick
const rate = 24000
const tau = 2 * Math.PI
const frequency = midi => 440 * 2 ** ((midi - 69) / 12)

export const parts = {
  organ: ['calliope', 'circus'],
  strings: ['scratch', 'fiddle'],
  hum: ['hush', 'choir'],
  boss: ['heavy', 'stomp'],
  bass: ['rubber', 'sub'],
  groove: ['clav', 'shaker'],
  lead: ['reed', 'glass'],
  harmony: ['chords', 'pad'],
  metal: ['pipes', 'factory'],
  texture: ['bubbles', 'drain'],
  arpeggio: ['spiral', 'steps']
}

// Mix each voice into a circular buffer. Reverb and release tails wrap
// across the loop boundary, including notes played on the last offbeat.
function synthesize(name, beat) {
  const samples = new Float32Array(rate * duration)
  const random = generator(197)
  const noise = () => random() * 2 - 1

  function voice(step, length, level, sample) {
    const start = Math.round(step * tick * rate)
    const frames = Math.round(length * rate)
    for (let i = 0; i < frames; i++) {
      const t = i / rate
      const envelope = Math.min(1, t * 400, (length - t) * 70)
      samples[(start + i) % samples.length] += sample(t) * envelope * level
    }
  }

  function note(step, midi, length, level, type) {
    const omega = tau * frequency(midi)
    voice(step, length, level, t => {
      const p = omega * t
      if (type === 'bass') {
        const bite = Math.exp(-t * 13)
        const tone = Math.sin(p) + .42 * Math.sin(2 * p) + bite * (.5 * Math.sin(3 * p) + .3 * Math.sin(5 * p))
        return Math.tanh(tone * 1.7) * Math.exp(-t * 3)
      }
      if (type === 'pad') {
        const swell = Math.min(1, t * 2, (length - t) * 2)
        return swell * (Math.sin(p) + .46 * Math.sin(p * 1.003) + .21 * Math.sin(2 * p))
      }
      if (type === 'reed') {
        const bend = .12 * Math.sin(32 * t) * Math.min(1, t * 4)
        return Math.sin(p + bend + .65 * Math.sin(2 * p) * Math.exp(-t * 9)) * Math.exp(-t * 3)
      }
      if (type === 'organ') {
        const tone = Math.sin(p) + .5 * Math.sin(2 * p) + .23 * Math.sin(3 * p)
        return Math.tanh(tone * 1.9) * (.85 + .15 * Math.sin(t * 33))
      }
      if (type === 'strings') return Math.sin(p + .8 * Math.sin(2 * p + t * 12)) * (.5 + .5 * Math.sin(26 * t))
      if (type === 'hum') return Math.sin(p + .12 * Math.sin(28 * t)) * Math.sin(Math.PI * t / length)
      const decay = Math.exp(-t * (type === 'clav' ? 17 : 7))
      return decay * Math.sin(p + Math.sin(p * 2.01) * 1.6 * Math.exp(-t * 14))
    })
  }

  function drum(step, type, level, pitch = 1) {
    let last = 0
    voice(step, .42, level, elapsed => {
      const t = elapsed * pitch
      const n = noise()
      const hiss = n - last
      last = n
      if (type === 'kick') {
        const phase = tau * (48 * t + 2.8 * (1 - Math.exp(-t * 48)))
        return Math.sin(phase) * Math.exp(-t * 12) + .22 * hiss * Math.exp(-t * 125)
      }
      if (type === 'snare') {
        return (.65 * n + .52 * Math.sin(tau * 185 * t)) * Math.exp(-t * 17)
      }
      if (type === 'hat') return hiss * Math.exp(-t * 49)
      if (type === 'tom') return Math.sin(tau * (116 * t + 1.3 * (1 - Math.exp(-t * 36)))) * Math.exp(-t * 14)
      if (type === 'shaker') return hiss * Math.min(1, t * 100) * Math.exp(-t * 30)
      const ring = Math.sin(940 * t) + .51 * Math.sin(2470 * t) + .28 * Math.sin(5131 * t)
      return (ring + hiss * .45) * Math.exp(-t * (type === 'pipe' ? 10 : 24))
    })
  }

  if (beat) writeBeat(drum, beat.seed, beat.stage, beat.order)
  for (let bar = 0; !beat && bar < 4; bar++) {
    const start = 16 * bar
    const root = bar % 2 ? 31 : 38
    const answer = bar >= 2
    const chord = bar % 2 ? [55, 59, 62, 65, 69] : [53, 57, 60, 62, 64]
    const scale = bar % 2 ? [67, 69, 71, 74, 77] : [62, 64, 65, 69, 72]
    if (name === 'calliope' || name === 'circus') {
      const melody = name === 'calliope' ? [0, 2, 4, 1, 3] : [4, 2, 1, 0, 3]
      melody.forEach((n, i) => note(start + [0, 3, 6, 10, 13][i], scale[n], .23, .7, 'organ'))
    } else if (name === 'scratch' || name === 'fiddle') {
      for (const step of [1, 4, 7, 12]) note(start + step, chord[step % 5] + (name === 'scratch' ? 12 : 0), .3, .6, 'strings')
    } else if (name === 'hush' || name === 'choir') {
      note(start, chord[1] + 12, 1.5, .6, 'hum')
      note(start + 5, chord[name === 'hush' ? 2 : 4] + 12, 1.1, .4, 'hum')
    } else if (name === 'heavy' || name === 'stomp') {
      for (const step of name === 'heavy' ? [0, 3, 8, 14] : [0, 4, 7, 11]) drum(start + step, 'tom', 1, .58)
    } else if (name === 'rubber' || name === 'sub') {
      const pattern = name === 'rubber' ? [[0, 0], [3, 12], [6, 7], [8, 0], [11, 10], [14, 12]]
        : [[0, 0], [5, 0], [7, 12], [10, 7], [13, 0]]
      for (const [step, offset] of pattern) {
        const pitch = root + (answer && step >= 13 ? 7 : offset)
        note(start + step, pitch, step === 0 ? .36 : .19, step === 0 ? 1 : .72, 'bass')
      }
    } else if (name === 'pad' || name === 'chords') {
      for (const pitch of chord) {
        if (name === 'chords') {
          for (const step of answer ? [2, 7, 10, 15] : [2, 7, 11]) note(start + step, pitch, .27, .32, 'clav')
        } else {
          note(start, pitch, 2.1, .22, 'pad')
        }
      }
    } else if (name === 'reed' || name === 'glass') {
      const melody = name === 'reed' ? [[1, 2], [4, 3], [7, 4], [11, 3], [14, 1]]
        : [[0, 3], [3, 1], [6, 0], [10, 2], [13, 4]]
      for (const [step, index] of melody) {
        const pitch = scale[answer ? 4 - index : index] + (name === 'glass' ? 12 : 0)
        note(start + step, pitch, .38, .8, name)
        note(start + step + 3, pitch, .32, .22, name)
      }
    } else if (name === 'spiral' || name === 'steps' || name === 'clav') {
      const pattern = name === 'clav' ? [1, 3, 6, 9, 11, 14] : [0, 2, 4, 6, 8, 10, 12, 14]
      pattern.forEach((step, i) => {
        const index = (i * (name === 'spiral' ? 2 : 1) + (answer ? 2 : 0)) % 5
        note(start + step, chord[index] + (name === 'clav' ? 0 : 12), .24, i % 2 ? .4 : .75, name)
      })
    } else if (name === 'shaker') {
      for (let i = 0; i < 16; i++) drum(start + i + (i % 2) * .17, 'hat', i % 4 === 2 ? .7 : .25)
    } else if (name === 'pipes' || name === 'factory') {
      const hits = name === 'pipes' ? [1, 5, 8, 11, 15] : [0, 3, 7, 10, 12, 14]
      for (const step of hits) drum(start + step, name === 'pipes' ? 'pipe' : 'steel', step % 2 ? .48 : .85)
      if (answer) drum(start + 13, 'pipe', .38)
    } else {
      for (const step of [2, 5, 9, 13]) {
        const pitch = frequency(scale[Math.floor(random() * 5)])
        voice(start + step, .5, .8, t => {
          const sweep = name === 'bubbles' ? 1 - Math.exp(-t * 18) : Math.sin(24 * t)
          return Math.sin(tau * pitch * t + sweep * 16) * Math.exp(-t * 9)
        })
      }
    }
  }

  let power = 0
  for (const value of samples) power += value * value
  const gain = .15 / Math.sqrt(power / samples.length)
  for (let i = 0; i < samples.length; i++) {
    const value = samples[i] * gain
    samples[i] = Math.abs(value) <= .72 ? value : Math.sign(value) * (.72 + .28 * Math.tanh((Math.abs(value) - .72) / .28))
  }
  return samples
}

function loopBuffer(samples) {
  const buffer = new AudioBuffer({ length: samples.length, sampleRate: rate, numberOfChannels: 1 })
  buffer.copyToChannel(samples, 0)
  return buffer
}

export function createBeat(seed, stage, order) {
  return loopBuffer(synthesize(null, { seed, stage, order }))
}

export function createLibrary() {
  const bank = new Map()
  // A short struck-metal sound for the entrance fills, tuned to D4.
  const strike = new AudioBuffer({ length: rate * .32, sampleRate: rate, numberOfChannels: 1 })
  const samples = strike.getChannelData(0)
  for (let i = 0; i < samples.length; i++) {
    const t = i / rate
    const phase = tau * frequency(62) * t
    const ring = Math.sin(phase + 1.6 * Math.sin(phase * 2.01) * Math.exp(-t * 24))
    samples[i] = ring * Math.exp(-t * 14) * Math.min(1, t * 500, (.32 - t) * 100)
  }
  bank.set('strike', strike)
  for (const name of Object.values(parts).flat()) {
    bank.set(name, loopBuffer(synthesize(name)))
  }
  return bank
}
