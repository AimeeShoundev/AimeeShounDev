import { generator } from '../ride.mjs'
import { parts } from './library.mjs'
import { themes } from '../sectors.mjs'

// The route's seed determines the candidates. Reserve space for a rhythm
// section and a melodic part, even on a run that skips the first bassline.
export function assignLayers(fork, collected) {
  const random = generator(fork.seed ^ 0x745ec1)
  const active = new Set(collected.map(layer => layer.role))
  const available = Object.keys(parts).filter(role => !active.has(role))
  const pick = list => list.splice(Math.floor(random() * list.length), 1)[0]
  const roles = []
  return fork.exits.map(route => {
    const preferred = themes[route.theme]?.part
    const unused = available.filter(role => !roles.includes(role))
    const alternate = [...active].filter(role => !roles.includes(role) && collected.filter(layer => layer.role === role).length === 1)
    const choices = unused.length ? unused : alternate
    const role = choices.includes(preferred) ? preferred : pick(choices)
    roles.push(role)
    const variations = parts[role]
    const options = variations.filter(name => !collected.some(layer => layer.name === name))
    const name = options[Math.floor(generator(route.seed ^ 0xdac83e)() * options.length)]
    return { route, role, name }
  })
}
