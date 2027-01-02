import * as THREE from './vendor/three.module.min.js'

export const types = ['peekaboo', 'giggles', 'balloon', 'twin', 'stretch', 'scribbles', 'smiley', 'ringmaster',
  'forkhand', 'bucket', 'cart', 'doubleface']

// Each figure has its own cuts. The inner edge of the sleeve follows the
// actual shoulder, coat and wrist instead of splitting the torso vertically.
// Neck, hips, wrist, hand end, shoulder, coat edge, wrist center, hand edge.
const seams = [
  [.34,.55,.62,.82,.42,.4,.27,.37],
  [.39,.66,.61,.81,.36,.35,.21,.27],
  [.39,.76,.65,.86,.39,.31,.22,.28],
  [.41,.7,.63,.81,.35,.32,.19,.26],
  [.31,.56,.66,.82,.37,.35,.2,.29],
  [.35,.69,.59,.8,.33,.29,.19,.26],
  [.37,.68,.64,.84,.35,.3,.19,.26],
  [.36,.66,.61,.83,.35,.29,.2,.26],
  [.335,.556,.64,.78,.31,.29,.15,.244],
  [.35,.635,.595,.78,.41,.34,.25,.34],
  [.455,.69,.635,.84,.34,.29,.18,.28],
  [.37,.61,.585,.79,.32,.296,.19,.266]
]

// A continuous strip with adjustable edges lets the joints overlap slightly
// while the UVs remain registered to the same drawing.
function strip(cell, rows, px, py) {
  const { material, column, row, columns, rowsCount, aspect } = cell
  const vertices = [], uv = [], indices = []
  for (const [i, [y, left, right]] of rows.entries()) {
    for (const x of [left, right]) {
      vertices.push((x - px) * aspect, py - y, 0)
      uv.push((column + x) / columns, 1 - (row + y) / rowsCount)
    }
    const a = i * 2
    if (i) indices.push(a - 2, a, a - 1, a - 1, a, a + 1)
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  return { geometry, material, x: (px - .5) * aspect, y: .5 - py }
}

function cutFigure(cell, index) {
  const [neck, hips, wrist, end, shoulder, coat, palm, edge] = seams[index]
  const head = strip(cell, [[0,0,1], [neck + .014,0,1]], .5, neck)
  const torso = strip(cell, [
    [neck - .012, shoulder, 1 - shoulder], [neck + .06, coat, 1 - coat],
    [hips + .012, coat, 1 - coat]
  ], .5, neck)
  const arms = [], hands = [], legs = []
  for (const side of [-1, 1]) {
    const mirror = x => side < 0 ? x : 1 - x
    const half = (y, inner, outer = 0) => side < 0 ? [y, outer, inner] : [y, 1 - inner, 1 - outer]
    arms.push(strip(cell, [
      half(neck, shoulder + .015), half(neck + .06, coat + .012), half(wrist + .015, edge)
    ], mirror(shoulder), neck + .045))
    hands.push(strip(cell, [
      half(wrist - .012, edge), half(end, edge)
    ], mirror(palm), wrist))
    legs.push(strip(cell, [
      half(hips - .012, .5, coat), half(end, .5, edge), half(end + .02, .5), half(1, .5)
    ], mirror(.43), hips))
  }
  return [head, torso, ...arms, ...legs, ...hands]
}

async function loadSheet(name, columns, rowsCount, first) {
  const atlas = await new THREE.TextureLoader().loadAsync('assets/' + name + '.png')
  atlas.colorSpace = THREE.SRGBColorSpace
  const material = new THREE.MeshBasicMaterial({ map: atlas, side: THREE.DoubleSide, alphaTest: .48 })
  const mask = document.createElement('canvas')
  mask.width = atlas.image.width
  mask.height = atlas.image.height
  const ctx = mask.getContext('2d')
  ctx.drawImage(atlas.image, 0, 0)
  const image = ctx.getImageData(0, 0, mask.width, mask.height)
  const pixels = image.data
  // The original sheet has pale paper around the silhouettes. Key it out
  // once so both the renderer and the hit mask use the same edges.
  if (first === 0) {
    for (let i = 0; i < pixels.length; i += 4) {
      const brightness = Math.min(pixels[i], pixels[i + 1], pixels[i + 2])
      if (brightness > 215) pixels[i + 3] *= Math.max(0, (242 - brightness) / 27)
    }
    ctx.putImageData(image, 0, 0)
    material.map = new THREE.CanvasTexture(mask)
    material.map.colorSpace = THREE.SRGBColorSpace
    atlas.dispose()
  }
  material.userData.contains = uv => {
    const x = Math.min(mask.width - 1, Math.floor(uv.x * mask.width))
    const y = Math.min(mask.height - 1, Math.floor((1 - uv.y) * mask.height))
    return pixels[(y * mask.width + x) * 4 + 3] >= material.alphaTest * 255
  }
  const aspect = mask.width * rowsCount / (mask.height * columns)
  return Array.from({ length: columns * rowsCount }, (_, i) => cutFigure({
    material, columns, rowsCount, aspect, column: i % columns, row: Math.floor(i / columns)
  }, first + i))
}

export async function loadPuppets() {
  const sheets = await Promise.all([
    loadSheet('puppets', 4, 2, 0),
    loadSheet('fork-clown', 1, 1, 8),
    loadSheet('trash-clowns', 3, 1, 9)
  ])
  const pieces = sheets.flat()
  const balloon = new THREE.CircleGeometry(.115, 20)
  balloon.scale(.8, 1.2, 1)
  const colors = [0xff4848, 0xffdd2b, 0x63c5ff].map(color => new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }))
  const string = new THREE.LineBasicMaterial({ color: 0xeac792 })
  return { pieces, balloon, colors, string }
}

export class Puppet {
  constructor(art, type) {
    this.type = type
    this.root = new THREE.Group()
    this.paper = new THREE.Group()
    this.root.add(this.paper)
    const pieces = art.pieces[types.indexOf(type)]
    // Keep the atlas and hit mask shared, but tint only this puppet.
    const source = pieces[0].material
    this.material = source.clone()
    this.material.userData.contains = source.userData.contains
    this.parts = pieces.map(({ geometry, x, y }, index) => {
      const mesh = new THREE.Mesh(geometry, this.material)
      mesh.position.set(x, y, index * .001)
      this.paper.add(mesh)
      return mesh
    })
    this.hands = this.parts.slice(6)
    this.tips = this.hands.map((hand, i) => {
      const arm = this.parts[2 + i]
      hand.position.sub(arm.position)
      arm.add(hand)
      const tip = new THREE.Object3D()
      tip.position.set(0, -.085, .018)
      hand.add(tip)
      return tip
    })
    this.strings = new THREE.Group()
    this.root.add(this.strings)
    this.balloons = []
    if (type === 'balloon') {
      for (let i = 0; i < 3; i++) {
        const balloon = new THREE.Mesh(art.balloon, art.colors[i])
        balloon.position.set((i - 1) * .2, .66 + (i % 2) * .12, 0)
        balloon.userData.balloon = true
        const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(0, .22, 0), balloon.position
        ]), art.string)
        balloon.add(line)
        line.position.copy(balloon.position).negate()
        this.paper.add(balloon)
        this.balloons.push(balloon)
      }
    }
    this.lines = []
    for (const side of [-1, 1]) {
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(side * .14, .12, 0), new THREE.Vector3(side * .24, 1.4, 0)
      ]), art.string)
      this.strings.add(line)
      this.lines.push(line)
    }
  }

  reset(size, hanging) {
    this.root.visible = true
    this.root.scale.setScalar(size)
    this.paper.scale.setScalar(1)
    this.paper.rotation.set(0, 0, 0)
    this.strings.visible = Boolean(hanging)
    for (const balloon of this.balloons) balloon.visible = true
    for (const part of this.parts) {
      part.scale.setScalar(1)
      part.rotation.set(0, 0, 0)
    }
    this.age = 0
    this.impactTime = -Infinity
    this.material.color.setRGB(1, 1, 1)
  }

  recoil() {
    this.impactTime = this.poseTime
    this.flash(1)
  }

  flash(amount) {
    // Stronger, more obvious red flash
    const red = 1 + amount * 2.2
    const green = 1 - amount * 1.1
    const blue = 1 - amount * 1.1
    this.material.color.setRGB(Math.min(2.4, red), Math.max(0, green), Math.max(0, blue))
  }

  pose(t, phase, strength, look, height, reach = 0, target = 0, final = false) {
    this.poseTime = t
    const [head, , left, right, legL, legR] = this.parts
    const swing = Math.sin(t * 3.5 + phase)
    const twitch = Math.sin(t * 7 + phase) * Math.sin(t * 2 + phase)
    const dance = 1 - reach
    head.rotation.z = .12 * swing + .055 * twitch
    head.rotation.y = THREE.MathUtils.clamp(look, -.45, .45) + .17 * Math.sin(t * 2.4 + phase) * dance
    const wave = Math.sin(t * 3.1 + phase)
    left.rotation.z = (-.36 - .48 * wave - strength) * dance
    right.rotation.z = (.36 - .48 * wave + strength) * dance
    legL.rotation.z = .13 * swing
    legR.rotation.z = -.13 * swing
    this.paper.rotation.y = this.type === 'scribbles' ? .65 * Math.sin(t * 2 + phase) : .07 * twitch
    const impact = 1 - THREE.MathUtils.smoothstep(t - this.impactTime, 0, .22)
    this.flash(impact)
    this.paper.rotation.z = .045 * swing + .19 * impact
    this.paper.rotation.x = -.24 * impact
    const extension = this.type === 'stretch' || this.type === 'ringmaster' ? 1 + .9 * strength : 1
    left.scale.y = right.scale.y = extension
    legL.scale.y = legR.scale.y = this.type === 'stretch' ? extension : 1
    for (const [i, hand] of this.hands.entries()) {
      const side = i ? 1 : -1
      const arm = i ? right : left
      hand.rotation.z = side * (.21 * Math.sin(t * 5 + phase + i) * dance - .24 * reach)
      hand.rotation.y = .14 * Math.sin(t * 4 + i) * dance
      arm.rotation.x = -reach * (final ? .14 : .48)
      arm.rotation.z += reach * (final ? side * (.35 + .15 * swing) : THREE.MathUtils.clamp(target + side * .16, -.75, .75))
      arm.scale.y *= 1 + reach * .18
    }
    for (const line of this.lines) {
      line.scale.y = Math.max(.1, (4.6 - height) / (1.4 * this.root.scale.y))
    }
  }

  grabGap(frame, offset) {
    const inverse = new THREE.Quaternion().setFromEuler(new THREE.Euler(-frame.pitch, -frame.yaw, 0, 'YXZ')).invert()
    let gap = Infinity
    for (const tip of this.tips) {
      const p = tip.getWorldPosition(new THREE.Vector3()).sub(frame.center)
      p.applyQuaternion(inverse)
      gap = Math.min(gap, Math.hypot(p.x - offset, p.y + 1.2) - 1.05)
    }
    if (this.strings.visible) {
      for (const line of this.lines) {
        const p = line.localToWorld(new THREE.Vector3().fromBufferAttribute(line.geometry.attributes.position, 0))
        p.sub(frame.center).applyQuaternion(inverse)
        if (p.y < -.6) gap = Math.min(gap, Math.abs(p.x - offset) - .55)
      }
    }
    return gap
  }

  throwPose(side, untilThrow) {
    const index = side < 0 ? 0 : 1
    const arm = this.parts[2 + index]
    const hand = this.hands[index]
    const { smoothstep, lerp } = THREE.MathUtils
    const windup = 1 - smoothstep(untilThrow, .22, 1)
    const release = 1 - smoothstep(untilThrow, 0, .22)
    const weight = windup * smoothstep(untilThrow, -.5, 0)
    arm.rotation.z = lerp(arm.rotation.z, side * lerp(1.82, .14, release), weight)
    arm.rotation.x = -.86 * release * weight
    hand.rotation.z = lerp(hand.rotation.z, side * (.17 - .34 * release), weight)
    this.paper.rotation.z -= side * (.1 - .19 * release) * weight
    return this.tips[index]
  }

  defeat() {
    this.strings.visible = false
    this.age = 0
  }

  fall(dt) {
    this.age += dt
    this.flash(1 - THREE.MathUtils.smoothstep(this.age, 0, .22))
    this.root.position.y -= (1 + this.age * 9) * dt
    this.paper.rotation.z += dt * 3
    this.paper.scale.x = Math.max(.05, 1 - this.age * 1.7)
    this.paper.scale.y = Math.max(.1, 1 - this.age * 1.25)
    return this.age > .65
  }
}
