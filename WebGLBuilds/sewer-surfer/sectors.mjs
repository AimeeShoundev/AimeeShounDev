// Each section has its own lighting and pacing.
export const sectors = [
  { name: 'Copper Inlet', light: [1, .55, .24], intro: true },
  { name: 'Floodgate', light: [.12, .66, 1] },
  { name: 'The Midway', light: [1, .13, .28] },
  { name: 'Blackwater', light: [.2, .04, 1] },
  { name: 'Acid Falls', light: [.15, 1, .38] },
  { name: 'Daylight Run', light: [1, .83, .48], finale: true }
]
export const sectionSeconds = 90

export const themes = {
  regular: { part: 'bass' },
  clown: { part: 'organ' },
  spider: { part: 'groove' },
  rat: { part: 'strings' },
  treasure: { part: 'arpeggio' },
  mystery: { part: 'texture' },
  secret: { part: 'hum' },
  boss: { part: 'boss' }
}

export function branchTheme(random, junction) {
  const chance = random()
  if (junction > 2 && chance < .06) return 'boss'
  if (chance < .07) return 'secret'
  if (chance < .16) return 'treasure'
  if (chance < .38) return 'clown'
  if (chance < .54) return 'spider'
  if (chance < .69) return 'rat'
  return chance < .81 ? 'mystery' : 'regular'
}
