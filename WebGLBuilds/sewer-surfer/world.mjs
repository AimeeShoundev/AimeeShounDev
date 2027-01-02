import * as THREE from './vendor/three.module.min.js'
import { generator, radius, waterLevel, point, rotation } from './ride.mjs'
import { sectors } from './sectors.mjs'
import { crayonArt, drawFaces } from './drawings.mjs'

const tau = Math.PI * 2
const size = 24
const ringPalette = [0x00f8ff, 0x2462ff, 0xffef14, 0xff260a].map(value => new THREE.Color(value))
const fixedRings = [0xff190d, 0x9834ff, 0x164fff, 0x00ef5c, 0x00efff, 0xffc414, 0xff2385]
  .map(value => new THREE.Color(value))
const uniforms = {
  ringColors: { value: ringPalette.map(color => color.clone()) },
  flow: { value: 0 },
  rush: { value: 0 },
  clock: { value: 0 }
}

const vertexShader = `
  varying vec3 world, normalWS;
  attribute vec3 bakedLight;
  attribute vec4 ringLight;
  uniform vec3 ringColors[4];
  varying vec3 illumination;
  varying vec2 coords;
  #if defined(WALL) || defined(WATER)
    attribute vec2 detailUV;
    varying vec2 detail;
  #endif
  uniform float clock;
  void main() {
    vec3 p = position;
    #ifdef WATER
      p.y += .045 * sin(uv.y * 3. + clock * 5. + sin(uv.x * 6.))
        + .29 * sin(uv.y * .33 - clock * 4.) + .13 * sin(uv.y * .7 - clock * 6.);
    #endif
    world = (modelMatrix * vec4(p, 1.)).xyz;
    normalWS = mat3(modelMatrix) * normal;
    illumination = bakedLight + ringColors[0] * ringLight.x + ringColors[1] * ringLight.y
      + ringColors[2] * ringLight.z + ringColors[3] * ringLight.w;
    coords = uv;
    #if defined(WALL) || defined(WATER)
      detail = detailUV;
    #endif
    gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.);
  }`

const fragmentShader = `
  varying vec3 world, normalWS;
  varying vec2 coords;
  varying vec3 illumination;
  uniform sampler2D map;
  uniform vec3 tint;
  uniform float clock, flow, glow, rush;
  #if defined(WALL) || defined(WATER)
    varying vec2 detail;
  #endif
  #ifdef WALL
    uniform sampler2D graffiti;
  #endif
  void main() {
    vec3 eye = cameraPosition - world;
    float fog = 1. - exp(-dot(eye, eye) * .00072);
    #ifdef WATER
      vec2 p = coords - vec2(0., flow);
      float roll = texture2D(map, p * vec2(.05,.022)).r;
      p.x += .3 * roll + .14 * sin(coords.y * .55 + clock * 1.6);
      float ripples = texture2D(map, p * vec2(.19,.048)).r;
      float grain = texture2D(map, p * vec2(.58,.17)).r;
      float waves = roll * .35 + ripples * .45 + grain * .2;
      float foam = smoothstep(.68,.85,waves + .48 * exp(-detail.x * 1.6) + .075 * rush);
      float streaks = texture2D(map, vec2(p.x * .55, p.y * .025 - clock * .11)).r;
      foam += smoothstep(.69,.89,streaks) * (.25 + .38 * rush);
      float muck = texture2D(map, p * vec2(.11,.034) + vec2(roll * .09, grain * .035)).r;
      vec3 color = mix(vec3(.033,.024,.006), vec3(.105,.119,.018), waves);
      color = mix(color, vec3(.14,.077,.021), smoothstep(.35,.84,muck));
      float scum = smoothstep(.62,.79, .48 * muck + .33 * roll + .19 * grain + .18 * exp(-detail.x));
      color += scum * vec3(.12,.16,.026);
      color += illumination * (.018 + .14 * waves);
      color += pow(ripples, 7.) * (illumination * 1.55 + vec3(.07,.059,.025));
      color += min(1., foam) * (vec3(.12,.108,.04) + illumination * .48);
      color += pow(streaks, 7.) * illumination * 1.15;
    #else
      vec3 n = normalize(normalWS);
      vec3 color = tint * (illumination + glow);
      #ifdef TUBE
        float facing = abs(dot(n, normalize(eye)));
        float shine = pow(max(0., reflect(-normalize(eye), n).y), 16.);
        color *= .42 + .58 * facing;
        color += vec3(.18,.21,.24) * shine + vec3(.05,.09,.11) * pow(1. - facing, 3.);
      #endif
      #ifdef TEXTURED
        vec3 concrete = texture2D(map, coords).rgb;
        #ifdef WALL
          vec4 tag = texture2D(graffiti, detail);
          vec3 pigment = tag.rgb * (.6 + concrete * 2.);
          color *= mix(concrete, pigment, tag.a) * vec3(.76,.84,.81);
          vec3 reflected = reflect(-normalize(eye), n);
          float sheen = pow(max(0., reflected.y), 12.);
          color += illumination * sheen * .14;
          #ifdef BLACKLIGHT
            color += tag.rgb * tag.a * vec3(.37,.32,.78);
          #endif
        #else
          color *= concrete;
        #endif
      #endif
    #endif
    gl_FragColor = vec4(mix(color, vec3(.001,.006,.009), fog), 1.);
    #include <colorspace_fragment>
  }`

function surface(tint, glow = 0, map = null, water = false) {
  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, vertexShader, fragmentShader,
    defines: water ? { WATER: 1 } : map ? { TEXTURED: 1 } : {},
    uniforms: { ...uniforms, tint: { value: new THREE.Color(tint) }, glow: { value: glow }, map: { value: map } }
  })
  material.defaultAttributeValues.ringLight = [0, 0, 0, 0]
  return material
}

// Eight wall treatments share one texture. Each panel spans 24 m along the
// tunnel and roughly 10 m around its circumference.
function graffitiAtlas() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 2048
  const ctx = canvas.getContext('2d')
  const random = generator(4281)
  const pick = list => list[Math.floor(random() * list.length)]
  const colors = ['#ff8240', '#efcc51', '#77dbcc', '#eb4679', '#b9ec54', '#e1dfcc', '#a3a1ff', '#ff5e5e', '#5effa1', '#ff9f40']
  const words = ['FLOW', 'RUSH', 'DRAIN', 'WAVE', 'SPLASH', 'SLIME', 'WET', 'SINK', 'DEEP', 'VORTEX', 'EXIT', 'SURF', 'PIPE', 'RAT', 'GLOW']
  const symbols = ['✕', '☠', '★', '⚡', '☻', '✦', '♛', '☮', '♡', '◎', '▲', '■']
  const tags = ['KNOX', 'Vex', 'moss', 'Sly', 'Zed', 'RAT', 'BONE', 'SK8', 'RIP', 'FLO', 'SEW', 'TUBE', 'CLOWN', 'ACID', 'MID']
  for (let panel = 0; panel < 8; panel++) {
    ctx.save()
    ctx.translate(panel % 2 * 1024, Math.floor(panel / 2) * 512)
    ctx.beginPath()
    ctx.rect(12, 12, 1000, 488)
    ctx.clip()
    // Much denser graffiti on every panel
    const count = [18, 24, 28, 32, 36, 40, 44, 48][panel]
    for (let i = 0; i < count; i++) {
      const large = i < Math.ceil(count / 5)
      const symbol = !large && random() < .28
      const text = pick(large ? words : symbol ? symbols : tags)
      const color = pick(colors)
      const scale = large ? 100 + random() * 90 : 28 + random() * 70
      ctx.save()
      ctx.translate(40 + random() * 920, 60 + random() * 360)
      ctx.rotate((random() - .5) * (large ? .7 : 1.4))
      ctx.transform(1, 0, -.15 - random() * .4, 1, 0, 0)
      ctx.font = large ? '900 100px Arial Black, Arial' : 'italic bold 100px Segoe Print, cursive'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      const width = ctx.measureText(text).width
      ctx.scale(Math.min(scale / 100, 520 / width), scale / 100)
      ctx.globalAlpha = .55 + random() * .45
      ctx.lineJoin = 'round'
      ctx.shadowColor = color
      ctx.shadowBlur = 8
      if (large) {
        ctx.lineWidth = 22
        ctx.strokeStyle = '#101918'
        ctx.strokeText(text, 6, 9)
        ctx.strokeText(text, 0, 0)
        ctx.lineWidth = 6
        ctx.strokeStyle = '#eee5ca'
        ctx.strokeText(text, 0, 0)
      }
      ctx.fillStyle = color
      ctx.fillText(text, 0, 0)
      ctx.shadowBlur = 0
      if (!symbol) {
        ctx.beginPath()
        ctx.moveTo(-width * .55, 52)
        ctx.quadraticCurveTo(0, 38, width * .62, 32)
        ctx.lineTo(-width * .48, 65)
        ctx.fill()
      }
      for (let j = 0; j < 8; j++) {
        const x = (random() - .5) * width
        const length = random() * 60
        ctx.fillRect(x, 36, 2, length)
        ctx.fillRect(x - 1, 36 + length, 4, 4)
      }
      for (let j = 0; j < 110; j++) {
        const x = (random() - .5) * (width + 80)
        const y = (random() - .5) * 160
        ctx.fillRect(x, y, random() * 3.5, random() * 3.5)
      }
      ctx.restore()
    }
    ctx.restore()
  }
  const atlas = new THREE.CanvasTexture(canvas)
  atlas.colorSpace = THREE.SRGBColorSpace
  atlas.anisotropy = 4
  return atlas
}

export async function loadMaterials() {
  const loader = new THREE.TextureLoader()
  const textures = await Promise.all(['Concrete87', 'Concrete124', 'Concrete605', 'Noise']
    .map(name => loader.loadAsync('assets/' + name + '.png')))
  for (const texture of textures) {
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping
    texture.anisotropy = 4
    if (texture !== textures[3]) texture.colorSpace = THREE.SRGBColorSpace
  }
  const graffiti = { value: graffitiAtlas() }
  const walls = textures.slice(0, 3).map(texture => {
    const wall = surface(0xffffff, 0, texture)
    wall.defines.WALL = 1
    wall.uniforms.graffiti = graffiti
    return wall
  })
  const blackWalls = walls.map(wall => {
    const uvWall = surface(0xffffff, 0, wall.uniforms.map.value)
    uvWall.defines.WALL = uvWall.defines.BLACKLIGHT = 1
    uvWall.uniforms.graffiti = graffiti
    return uvWall
  })
  return {
    walls, blackWalls, faces: crayonArt(),
    glow: lampGlow(),
    rings: [...fixedRings, ...uniforms.ringColors.value].map(color => {
      const ring = surface(0xffffff, 3.6)
      ring.uniforms.tint.value = color
      return ring
    }),
    water: surface(0xffffff, 0, textures[3], true),
    sludge: sludgeMaterial(textures[3]),
    rust: surface(0xa9532e), steel: surface(0x737d77), dark: surface(0x15201e),
    lamp: surface(0xffce86, 4), ultraviolet: surface(0x843eff, 3),
    lime: surface(0xcaff42, 2), rim: surface(0x80a988, .4),
    tube: surface(0xff5313, .24), stripe: surface(0xffedbf, .32)
  }
}

// Fixtures belong to a passage so adjacent sections bake against the same lights.
const fixtures = new WeakMap()
const palettes = [
  [1, .55, .24], [ .14, .65, 1], [1, .16, .09], [.25, 1, .52], [.65, .19, 1]
]

function lighting(path) {
  if (!path.start) return { color: palettes[0], rings: false }
  const random = generator(path.route.seed ^ 0xaff32)
  const intensity = path.sector / (sectors.length - 1)
  const rings = path.route.rings || (!path.fork && (path.stage === 1 || (path.stage !== 2 && random() < .42 + intensity * .36)))
  const blacklight = !path.fork && !rings && (path.stage === 2 || random() < .2)
  const color = blacklight ? [.15, .02, .72] : sectors[path.sector].light
  const spacing = rings && intensity > .65 ? 3 : rings && intensity > .32 ? 4 : 6
  const order = []
  if (rings) {
    const count = [1, 1, 2, 2, 3, 4][Math.floor(random() * 6)]
    if (count === 4) {
      for (let i = 0; i < 4; i++) order.push(fixedRings.length + i)
    } else {
      const available = fixedRings.map((_, index) => index)
      while (order.length < count) order.push(available.splice(Math.floor(random() * available.length), 1)[0])
    }
  }
  return { color, rings, blacklight, spacing, order }
}

function passageLights(path) {
  if (fixtures.has(path)) return fixtures.get(path)
  const random = generator(path.route.seed ^ 0x5197)
  const style = lighting(path)
  const lights = []
  for (let i = 12; !style.rings && i <= path.route.length; i += 12) {
    if (i > 24 && random() < .12) continue
    lights.push({ distance: i, position: point(path.frames[i], 0, 3.35) })
  }
  const setup = { ...style, lights }
  fixtures.set(path, setup)
  return setup
}

// Store the static irradiance on the generated mesh. The wall UVs locate
// the pipe and ring contact shadows even on curved stretches.
function bakeLighting(geometry, material, lights, style) {
  const { position, normal, uv } = geometry.attributes
  const baked = new Float32Array(position.count * 3)
  const ringLight = style?.order?.length === 4 && new Float32Array(position.count * 4)
  const wall = material.defines.WALL
  const water = material.defines.WATER
  const color = style?.color ?? palettes[0]
  for (let i = 0; i < position.count; i++) {
    let energy = 0
    for (const light of lights) {
      const x = light.position.x - position.getX(i)
      const y = light.position.y - position.getY(i)
      const z = light.position.z - position.getZ(i)
      const d2 = x * x + y * y + z * z
      if (d2 > 144) continue
      const cosine = Math.abs(x * normal.getX(i) + y * normal.getY(i) + z * normal.getZ(i))
      const falloff = Math.max(0, 1 - d2 / 144)
      energy += (1 + 4 * cosine / Math.sqrt(d2 + .01)) * falloff ** 3 / (1 + d2 * .23)
    }
    let shade = 1
    if (wall) {
      const height = -radius * Math.cos(uv.getX(i) * tau)
      const pipe = Math.exp(-((height - 1.12) ** 2) * 5)
      const ring = Math.cos(uv.getY(i) * tau * 4)
      shade = (1 - .78 * pipe) * (1 - .48 * Math.max(0, ring) ** 8)
    }
    if (style?.rings) {
      const distance = water ? uv.getY(i) - style.start : uv.getY(i) * 24
      const ring = Math.round(distance / style.spacing)
      const offset = distance - ring * style.spacing
      const strength = Math.exp(-offset * offset * .34) * (water ? 1.1 : .23)
      const index = style.order[ring % style.order.length]
      const tint = fixedRings[index]
      if (ringLight) ringLight[i * 4 + index - fixedRings.length] = strength
      baked[i * 3] = .002 + (tint?.r ?? 0) * strength
      baked[i * 3 + 1] = .003 + (tint?.g ?? 0) * strength
      baked[i * 3 + 2] = .008 + (tint?.b ?? 0) * strength
    } else {
      baked[i * 3] = (.012 + energy * color[0]) * shade
      baked[i * 3 + 1] = (.033 + energy * color[1]) * shade
      baked[i * 3 + 2] = (.047 + energy * color[2]) * shade
    }
  }
  geometry.setAttribute('bakedLight', new THREE.BufferAttribute(baked, 3))
  if (ringLight) geometry.setAttribute('ringLight', new THREE.BufferAttribute(ringLight, 4))
}

function lampGlow() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const ctx = canvas.getContext('2d')
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  gradient.addColorStop(0, '#ffba63aa')
  gradient.addColorStop(.3, '#ff8b322e')
  gradient.addColorStop(1, '#ff852000')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 128, 128)
  return new THREE.SpriteMaterial({
    map: new THREE.CanvasTexture(canvas), blending: THREE.AdditiveBlending, depthWrite: false
  })
}

// Batch the pipework, rings and tunnel surfaces by material within each section.
class Section extends THREE.Group {
  batches = new Map()
  portals = []

  grid(material, rows, columns, vertex, uv, detailUV) {
    if (!this.batches.has(material)) this.batches.set(material, { positions: [], indices: [], coords: [], detail: [] })
    const { positions, indices, coords, detail } = this.batches.get(material)
    for (let r = 0; r <= rows; r++) {
      for (let c = 0; c <= columns; c++) {
        const index = positions.length / 3
        const v = vertex(r, c)
        positions.push(v.x, v.y, v.z)
        coords.push(...(uv ? uv(r, c) : [c / columns, r / rows]))
        if (detailUV) detail.push(...detailUV(r, c))
        if (r && c) {
          const a = index - columns - 2
          indices.push(a, a + 1, index, a, index, index - 1)
        }
      }
    }
  }

  pipe(material, a, b, thickness) {
    const axis = b.clone().sub(a).normalize()
    const u = axis.clone().cross(new THREE.Vector3(0, 1, 0)).normalize()
    const v = axis.clone().cross(u)
    this.grid(material, 1, 10, (r, c) => {
      const angle = c * tau / 10
      return (r ? b : a).clone().addScaledVector(u, thickness * Math.cos(angle))
        .addScaledVector(v, thickness * Math.sin(angle))
    })
  }

  build(lights = [], style) {
    for (const [material, batch] of this.batches) {
      const geometry = new THREE.BufferGeometry()
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(batch.positions, 3))
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute(batch.coords, 2))
      if (batch.detail.length) geometry.setAttribute('detailUV', new THREE.Float32BufferAttribute(batch.detail, 2))
      geometry.setIndex(batch.indices)
      geometry.computeVertexNormals()
      if (material.isShaderMaterial) bakeLighting(geometry, material, lights, style)
      this.add(new THREE.Mesh(geometry, material))
    }
    this.batches.clear()
    return this
  }

  release() {
    this.removeFromParent()
    this.traverse(mesh => { if (mesh.isMesh) mesh.geometry.dispose() })
  }
}

function sludgeMaterial(noise) {
  return new THREE.ShaderMaterial({
    uniforms: { clock: uniforms.clock, noiseMap: { value: noise } },
    side: THREE.DoubleSide,
    vertexShader: `
      varying vec2 flowUV;
      void main() {
        flowUV = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec2 flowUV;
      uniform float clock;
      uniform sampler2D noiseMap;
      void main() {
        vec2 p = flowUV;
        float flow = texture2D(noiseMap, vec2(p.x * 1.6, p.y * .48 - clock * .8)).r;
        float streak = texture2D(noiseMap, vec2(p.x * 4. + flow * .22, p.y * .27 - clock * 1.1)).r;
        float edge = min(p.x, 1. - p.x);
        if (edge < .12 * (1. - flow) || streak < .22) discard;
        vec3 color = mix(vec3(.09,.045,.012), vec3(.24,.34,.035), flow);
        color += vec3(.36,.33,.09) * smoothstep(.6,.98,streak);
        color += vec3(.4,.39,.18) * smoothstep(.75,1.,p.y) * flow;
        gl_FragColor = vec4(color, 1.);
        #include <colorspace_fragment>
      }`
  })
}

function sludgeFall(section, frame, side, m) {
  const lip = point(frame, side * 2.95, 2.45)
  section.pipe(m.rust, point(frame, side * 4.35, 2.45), lip, .76)
  section.grid(m.sludge, 12, 16, (r, c) => {
    const t = r / 12
    const across = c / 8 - 1
    const x = side * (2.95 - .85 * (1 - (1 - t) ** 3) + .17 * across ** 2)
    return point(frame, x, 2.45 - t * 5.35, across * (.65 + t * .55))
  }, (r, c) => [c / 16, r / 12])
}

function decorate(section, path, start, end, m) {
  const random = generator(path.route.seed + start)
  const style = passageLights(path)
  for (let i = start + 1; i <= end; i++) {
    const frame = path.frames[i], previous = path.frames[i - 1]
    if (path.route.sludge && (i === 17 || i === 31)) {
      const side = path.route.seed % 2 ? 1 : -1
      sludgeFall(section, frame, i === 17 ? side : -side, m)
    }
    for (const side of [-1, 1]) {
      const a = point(previous, side * (radius * previous.width - .44), 1.36)
      const b = point(frame, side * (radius * frame.width - .44), 1.36)
      section.pipe(m.rust, a, b, .23)
      if (i % 4 === 0) {
        section.pipe(m.steel, a.clone().lerp(b, .72), b, .29)
        section.pipe(m.rust, b, point(frame, side * radius * frame.width, 1.36), .12)
      }
      if (frame.width !== 1) continue
      if (i % 12 === 5 && random() < .42) {
        const mouth = point(frame, side * 4.05, -1.16)
        section.pipe(m.rust, mouth, point(frame, side * 4.6, -1.16), .64)
        section.grid(m.dark, 1, 18, (r, c) =>
          point(frame, side * 4.03, -1.16 + r * .52 * Math.cos(c * tau / 18), r * .52 * Math.sin(c * tau / 18)))
      }
      if (i % 24 === 17 && random() < .3) {
        section.grid(m.dark, 1, 1, (r, c) => point(frame, side * 3.72, r * 3.7 - 2.2, c * 2.5 - 1.25))
        for (let j = -4; j <= 4; j++) {
          const y = j * .4 - .35
          section.pipe(m.steel, point(frame, side * 3.58, y, -1.25), point(frame, side * 3.58, y, 1.25), .075)
        }
      }
    }
    if (i % style.spacing === 0 && frame.width === 1) {
      const band = style.rings ? m.rings[style.order[(i / style.spacing) % style.order.length]] : m.steel
      section.grid(band, 6, 64, (r, c) => {
        const ring = r * tau / 6, angle = c * tau / 64
        const thickness = style.rings ? .19 : .11
        const width = radius - .07 + thickness * Math.cos(ring)
        return point(frame, width * Math.sin(angle), width * Math.cos(angle), thickness * Math.sin(ring))
      })
    }
    if (i % 12 === 0 && !style.rings) {
      const broken = !style.lights.some(light => light.distance === i)
      const lamp = style.blacklight ? m.ultraviolet : m.lamp
      section.grid(broken ? m.dark : lamp, 1, 1, (r, c) => point(frame, c * 1.35 - .675, 4.26, r * .32 - .16))
      if (!broken && !style.blacklight) {
        const glow = new THREE.Sprite(m.glow)
        glow.position.copy(point(frame, 0, 4.1))
        glow.scale.set(6, 4, 1)
        section.add(glow)
      }
    }
  }
}

function portal(section, path, m, wall) {
  const frame = path.frames.at(-1)
  const count = path.route.exits.length
  for (let lane = 0; lane < count; lane++) {
    const center = radius * (2 * lane + 1 - count)
    const ring = new Section()
    ring.grid(m.rim, 1, 64, (r, c) => {
      const angle = c * tau / 64, width = radius - r * .17
      return point(frame, center + Math.sin(angle) * width, Math.cos(angle) * width)
    })
    section.add(ring.build())
    section.portals.push(ring.children[0])
    if (lane) {
      section.grid(wall, 1, 32, (r, c) => {
        const angle = (c / 32 - .5) * Math.PI
        return point(frame, center - radius + (2 * r - 1) * radius * (1 - Math.cos(angle)), radius * Math.sin(angle))
      }, undefined, () => [0, 0])
    }
  }
}

function tunnel(path, start, end, m) {
  const section = new Section()
  const style = passageLights(path)
  const wall = (style.blacklight ? m.blackWalls : m.walls)[path.route.seed % 3]
  const random = generator(path.route.seed ^ (start + 394))
  const rows = end - start
  // Keep the two semicircles intact as a fork widens. Flat strips close
  // the crown and floor, meeting the divider at the branch mouths.
  for (const side of [-1, 1]) {
    const panel = Math.floor(random() * 8)
    const longitudinal = [0]
    const center = frame => point(frame, side * radius * frame.width, 0)
    for (let r = 1; r <= rows; r++) {
      const length = center(path.frames[start + r]).distanceTo(center(path.frames[start + r - 1]))
      longitudinal.push(longitudinal[r - 1] + length)
    }
    section.grid(wall, rows, 32, (r, c) => {
      const frame = path.frames[start + r], angle = c * Math.PI / 32
      return point(frame, side * radius * (Math.sin(angle) + frame.width - 1), -radius * Math.cos(angle))
    }, (r, c) => [side < 0 ? c / 64 : 1 - c / 64, (start + r) / 24], (r, c) => {
      const x = Math.min(1, longitudinal[r] / 24)
      const y = THREE.MathUtils.clamp(.5 + (c - 16) * .045, 0, 1)
      return [(panel % 2 + (side < 0 ? x : 1 - x)) / 2, (3 - Math.floor(panel / 2) + y) / 4]
    })
  }
  if (path.fork) {
    for (const side of [-1, 1]) {
      section.grid(wall, rows, 8, (r, c) => {
        const frame = path.frames[start + r]
        return point(frame, (c / 4 - 1) * radius * (frame.width - 1), side * radius)
      }, (r, c) => [c / 8, (start + r) / 24], () => [0, 0])
    }
  }
  const waterX = (r, c) => (c / 24 - 1) * (3.96 + radius * (path.frames[start + r].width - 1))
  const waterEdge = (r, c) => {
    const x = waterX(r, c)
    let edge = waterX(r, 48) - Math.abs(x)
    if (path.fork) {
      const count = path.route.exits.length
      for (let lane = 1; lane < count; lane++) {
        const divider = radius * (2 * lane - count)
        edge = Math.min(edge, Math.abs(x - divider) + Math.max(0, 46 - start - r) * .45)
      }
    }
    return [edge, 0]
  }
  section.grid(m.water, end - start, 48, (r, c) => point(path.frames[start + r], waterX(r, c), waterLevel),
    (r, c) => [waterX(r, c), path.start + start + r], waterEdge)
  decorate(section, path, start, end, m)
  drawFaces(section, path, start, m.faces)
  if (end === path.route.length && path.fork) portal(section, path, m, wall)
  const lights = style.lights.filter(light => light.distance >= start - 12 && light.distance <= end + 12)
  return section.build(lights, {
    ...style, start: path.start
  })
}

function inflatable(m) {
  const tube = new Section()
  m.tube.defines.TUBE = 1
  m.stripe.defines.TUBE = 1
  for (let i = 0; i < 96; i++) {
    const stripe = (i + 1) % 12
    const material = stripe === 1 ? m.stripe : stripe === 0 || stripe === 2 ? m.dark : m.tube
    tube.grid(material, 24, 1, (r, c) => {
      const angle = (i + c) * tau / 96, cross = r * tau / 24
      const width = .86 + .25 * Math.cos(cross)
      return new THREE.Vector3(width * Math.sin(angle), .25 * Math.sin(cross), -width * Math.cos(angle))
    })
  }
  tube.build()
  // The colored bands use separate vertices. Derive a continuous normal
  // from the tube's centerline so reflections cross the seams smoothly.
  for (const mesh of tube.children) {
    const { position, normal } = mesh.geometry.attributes
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i), z = position.getZ(i)
      const radial = 1 - .86 / Math.hypot(x, z)
      normal.setXYZ(i, x * radial, position.getY(i), z * radial)
    }
    mesh.geometry.normalizeNormals()
  }
  return tube
}

function spray() {
  const geometry = new THREE.BufferGeometry()
  const positions = new THREE.BufferAttribute(new Float32Array(320 * 3), 3)
  geometry.setAttribute('position', positions.setUsage(THREE.DynamicDrawUsage))
  const material = new THREE.PointsMaterial({
    color: 0xd1eee0, size: .04, opacity: .6, transparent: true, depthWrite: false
  })
  const droplets = new THREE.Points(geometry, material)
  droplets.frustumCulled = false
  return droplets
}

function updateSpray(droplets, ride, time) {
  const positions = droplets.geometry.attributes.position
  let count = 0
  for (let i = 0; i < positions.count; i++) {
    const distance = ride.position + (i * 7.381 + 30 - ride.distance % 30) % 30
    if (distance > ride.path.route.length) continue
    const frame = ride.path.sample(distance)
    const drip = i % 7 === 0
    const phase = i * .763 % 1
    const t = (time * (drip ? .85 : 2.6) + phase) % 1
    const x = drip ? phase * 1.2 : radius * (frame.width - 1) + 3.72 - t * phase * .94
    const height = drip ? 6.9 * (1 - t * t) : t * (1 - t) * (1.2 + ride.flowSpeed * .09)
    const position = point(frame, i % 2 ? -x : x, waterLevel + height)
    positions.setXYZ(count++, position.x, position.y, position.z)
  }
  droplets.geometry.setDrawRange(0, count)
  positions.needsUpdate = true
}

// The last tunnel opens onto a sunlit river. Keep the scenery in the
// exit's local frame so it lines up with the water on every route.
function daylight() {
  const river = new THREE.Group()
  const sky = new THREE.Mesh(new THREE.SphereGeometry(78, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: `
      varying vec3 direction;
      void main() {
        direction = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec3 direction;
      void main() {
        vec3 ray = normalize(direction);
        vec3 sky = mix(vec3(1., .91, .72), vec3(.12, .56, .94), smoothstep(0., .48, ray.y));
        float sun = max(0., dot(ray, normalize(vec3(.28, .28, -1.))));
        sky += vec3(1., .74, .31) * (pow(sun, 60.) + smoothstep(.997, .998, sun));
        gl_FragColor = vec4(sky, 1.);
      }`
  }))
  sky.position.z = -12
  river.add(sky)
  const water = new THREE.Mesh(new THREE.PlaneGeometry(100, 90), new THREE.ShaderMaterial({
    uniforms: { clock: uniforms.clock },
    vertexShader: `
      varying vec2 p;
      void main() {
        p = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec2 p;
      uniform float clock;
      void main() {
        float ripple = sin(p.y * 9. + clock * 4. + sin(p.x * 3. + p.y)) + sin(p.y * 24. - clock * 6. + p.x * 4.);
        vec3 color = mix(vec3(.06, .37, .35), vec3(.52, .83, .91), smoothstep(-43., 20., -p.y));
        float glare = exp(-abs(p.x - (45. - p.y) * .28) * .22);
        gl_FragColor = vec4(color + ripple * .055 + glare * smoothstep(.8, 1.9, ripple), 1.);
      }`
  }))
  water.rotation.x = -Math.PI / 2
  water.position.set(0, waterLevel, -45)
  river.add(water)
  const random = generator(23)
  const hill = new THREE.DodecahedronGeometry(1)
  const tree = new THREE.ConeGeometry(1, 1, 7)
  const grass = new THREE.MeshLambertMaterial({ color: 0x8bb44b })
  const pine = new THREE.MeshLambertMaterial({ color: 0x397c49 })
  const sun = new THREE.DirectionalLight(0xffe6c1, 2.2)
  sun.position.set(4, 6, -2)
  river.add(sun, new THREE.HemisphereLight(0xc2e6ff, 0xa3b69b, 1.7))
  for (const side of [-1, 1]) {
    for (let i = 0; i < 12; i++) {
      const bank = new THREE.Mesh(hill, grass)
      bank.position.set(side * (14 + random() * 4), waterLevel - 2, -5 - i * 6)
      bank.scale.set(9, 4 + random() * 5, 10)
      river.add(bank)
      const fir = new THREE.Mesh(tree, pine)
      fir.position.copy(bank.position)
      fir.position.y += bank.scale.y + 1
      fir.scale.set(2.5, 6 + random() * 6, 2.5)
      river.add(fir)
    }
  }
  return river
}

function damageSprite() {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 128
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthWrite: false }))
  sprite.renderOrder = 5
  return sprite
}

export class World {
  sections = new Map()
  damage = new Map()
  damagePool = []
  scene = new THREE.Scene()
  camera = new THREE.PerspectiveCamera(84, 1, .035, 115)

  constructor(materials) {
    this.materials = materials
    this.scene.background = new THREE.Color(0x030f13)
    this.tube = inflatable(materials)
    this.bubble = new THREE.Mesh(new THREE.SphereGeometry(1.45, 24, 16),
      new THREE.MeshBasicMaterial({ color: 0x76eaff, transparent: true, opacity: .14, side: THREE.BackSide, depthWrite: false }))
    this.camera.add(this.bubble)
    this.droplets = spray()
    this.scene.add(this.droplets)
    this.camera.add(this.tube)
    this.scene.add(this.camera)
  }

  showDamage(origin, size, percent, award) {
    const sprite = this.damage.get(origin)?.sprite ?? this.damagePool.pop() ?? damageSprite()
    const map = sprite.material.map
    const ctx = map.image.getContext('2d')
    ctx.clearRect(0, 0, 256, 128)
    ctx.textAlign = 'center'
    ctx.lineJoin = 'round'
    ctx.lineWidth = 9
    ctx.strokeStyle = '#160808'
    ctx.fillStyle = '#ff3434'
    ctx.font = '900 78px Arial'
    ctx.strokeText(percent, 128, 79)
    ctx.fillText(percent, 128, 79)
    if (award) {
      ctx.fillStyle = '#ffde72'
      ctx.font = 'bold 38px Arial'
      ctx.strokeText('+' + award, 128, 119)
      ctx.fillText('+' + award, 128, 119)
    }
    map.needsUpdate = true
    this.damage.set(origin, { sprite, size, age: 0 })
    this.scene.add(sprite)
    this.updateDamage(0)
  }

  clearDamage() {
    for (const { sprite } of this.damage.values()) {
      sprite.removeFromParent()
      this.damagePool.push(sprite)
    }
    this.damage.clear()
  }

  updateDamage(dt) {
    if (!this.damage.size) return
    const eye = this.camera.getWorldPosition(new THREE.Vector3())
    const facing = this.camera.getWorldQuaternion(new THREE.Quaternion())
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(facing)
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(facing)
    for (const [origin, label] of this.damage) {
      const { sprite, size } = label
      label.age += dt
      if (label.age >= .85) {
        sprite.removeFromParent()
        this.damage.delete(origin)
        this.damagePool.push(sprite)
        continue
      }
      const distance = origin.distanceTo(eye)
      const width = THREE.MathUtils.clamp(distance * .2, 1.15, 8)
      const side = right.dot(origin) < right.dot(eye) ? 1 : -1
      sprite.position.copy(origin).addScaledVector(right, side * (size * .35 + width * .48))
      sprite.position.addScaledVector(up, size * .18 + label.age * width * .45)
      sprite.scale.set(width, width * .5, 1)
      sprite.material.opacity = 1 - THREE.MathUtils.smoothstep(label.age, .55, .85)
    }
  }

  update(ride, time, menu, escapeTime = 0) {
    const viewRig = this.vrRig ?? this.camera
    const position = ride.position - (ride.finished ? 8 : 0)
    const frame = ride.path.sample(position)
    const showExit = ride.path.terminal && ride.path.route.length - position < 60
    if (showExit) {
      if (!this.river) {
        this.river = daylight()
        this.scene.add(this.river)
      }
      const exit = ride.path.frames.at(-1)
      this.river.position.copy(exit.center)
      this.river.rotation.copy(rotation(exit))
    }
    if (this.river) this.river.visible = showExit
    const ahead = position + 5
    const target = ahead > ride.path.route.length && ride.next.length
      ? ride.next[ride.lane].sample(ahead - ride.path.route.length) : ride.path.sample(ahead)
    const turn = target.yaw - frame.yaw
    const behind = position - 5
    const previous = behind < 0 && ride.previous
      ? ride.previous.sample(ride.previous.route.length + behind) : ride.path.sample(behind)
    const bank = THREE.MathUtils.clamp((target.yaw - previous.yaw) * .2 - ride.velocity * .003, -.12, .12)
    const bob = .29 * Math.sin(ride.distance * .33 - time * 4) + .13 * Math.sin(ride.distance * .7 - time * 6)
    const shake = Math.max(0, ride.shakeUntil - ride.time)
    const height = 1.42
    viewRig.position.copy(point(frame, ride.offset + shake * .48 * Math.cos(time * 62), waterLevel + height + bob))
    if (ride.finished) {
      viewRig.position.copy(point(ride.path.frames.at(-1), ride.offset, waterLevel + 1.42, escapeTime * 14 - 8))
      this.scene.background.set(0xa6ddff)
    } else this.scene.background.set(0x030f13)
    const view = rotation(frame)
    view.x -= this.vrRig ? 0 : .16 + (target.pitch - frame.pitch) * .35
    if (ride.finished) view.x = -ride.path.frames.at(-1).pitch + .07
    view.y -= turn * .46 + ride.velocity * .004
    view.z = this.vrRig ? 0 : bank + shake * .23 * Math.sin(time * 55)
    const dt = time - (this.lastTime ?? time)
    this.lastTime = time
    const follow = ride.time === 0 || ride.finished ? 1 : 1 - Math.exp(-dt * 34)
    viewRig.quaternion.slerp(new THREE.Quaternion().setFromEuler(view), follow)
    this.updateDamage(dt)
    this.tube.position.set(0, -1.02, -.17)
    this.tube.rotation.set(this.vrRig ? 0 : .157, 0, -bank * .45 + .018 * Math.sin(time * 2.8))
    this.tube.visible = !menu
    this.bubble.visible = !menu && !ride.finished && ride.shields > 0
    this.bubble.position.set(0, -.7, -.2)
    updateSpray(this.droplets, ride, time)

    const visible = new Set()
    for (const path of [ride.previous, ride.path, ...ride.next]) {
      if (!path) continue
      const offset = path.start - ride.path.start - position
      for (let start = 0; start < path.route.length; start += size) {
        const end = Math.min(start + size, path.route.length)
        if (offset + end < -8 || offset + start > 100) continue
        const key = path.start + '/' + path.route.seed + '/' + start + '/' + Boolean(path.terminal)
        visible.add(key)
        if (!this.sections.has(key)) {
          const section = tunnel(path, start, end, this.materials)
          this.scene.add(section)
          this.sections.set(key, section)
        }
        const section = this.sections.get(key)
        section.portals.forEach((ring, lane) => {
          const selected = path === ride.path ? ride.lane : ride.choice
          ring.material = lane === selected ? this.materials.lime : this.materials.rim
        })
      }
    }
    for (const [key, section] of this.sections) {
      if (visible.has(key)) continue
      section.release()
      this.sections.delete(key)
    }
    uniforms.clock.value = time
    // Shift the light and its reflections together. The rate accelerates
    // with active play time and freezes when the rider pauses.
    const phase = ride.time * (.065 + .00005 * ride.time)
    for (const [index, color] of uniforms.ringColors.value.entries()) {
      color.copy(ringPalette[index]).offsetHSL(phase % 1, 0, 0)
    }
    uniforms.flow.value = time * 5 + ride.distance * .48
    uniforms.rush.value = ride.flowSpeed / 18 * (ride.boosting ? 2 : 1)
  }
}
