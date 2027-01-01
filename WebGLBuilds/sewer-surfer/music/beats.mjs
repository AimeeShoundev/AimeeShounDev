import { generator } from '../ride.mjs'

// Each tunnel contributes one rhythmic part. The first sets the pulse;
// later parts fill gaps in the groove instead of doubling the kick.
const patterns = [
  ['kick', [[0, 4, 8, 12], [0, 6, 10, 14], [0, 3, 7, 10, 12], [0, 5, 8, 11]]],
  ['snare', [[4, 12], [4, 10, 12], [3, 8, 12], [4, 12, 15]]],
  ['hat', [[2, 6, 10, 14], [2, 5, 7, 10, 14], [1, 3, 6, 9, 11, 14], [2, 7, 9, 12, 15]]],
  ['tom', [[1, 7, 11], [3, 6, 10, 13], [2, 5, 8, 15], [1, 4, 7, 13]]],
  ['pipe', [[3, 9, 14], [1, 5, 10, 13], [0, 7, 11, 15], [2, 6, 9, 13]]],
  ['shaker', [[1, 3, 7, 9, 11, 15], [0, 3, 5, 8, 10, 13], [2, 5, 6, 10, 13, 14]]],
  ['steel', [[3, 7, 8, 13], [1, 5, 12, 14], [0, 6, 11, 15]]]
]

export function writeBeat(drum, seed, stage, order) {
  const random = generator(seed ^ 0x2ee12)
  const [sound, options] = patterns[order[stage]]
  const pattern = options[Math.floor(random() * options.length)]
  const swing = .05 + random() * .19
  const pitch = .84 + random() * .31
  for (let bar = 0; bar < 4; bar++) {
    for (const step of pattern) {
      const offset = step % 2 ? swing : 0
      const accent = step % 4 === 0 ? 1 : .55 + random() * .38
      drum(bar * 16 + step + offset, sound, accent, pitch)
    }
    if (bar % 2 === 1) {
      const pickup = bar * 16 + (bar === 3 ? 15 : 13)
      drum(pickup, sound, .38, pitch * 1.15)
      if (bar === 3 && stage > 0) drum(pickup - 1, sound, .26, pitch * .9)
    }
  }
}

export function nextSong(seed, previousRate) {
  const random = generator(seed ^ 0xac7d)
  const rates = [.88, .94, 1, 1.06, 1.12].filter(rate => rate !== previousRate)
  const length = 5 + Math.floor(random() * 3)
  const rate = rates[Math.floor(random() * rates.length)]
  const order = [0, 1]
  const accents = [2, 3, 4, 5, 6]
  while (order.length < length) order.push(accents.splice(Math.floor(random() * accents.length), 1)[0])
  return { length, rate, order }
}
