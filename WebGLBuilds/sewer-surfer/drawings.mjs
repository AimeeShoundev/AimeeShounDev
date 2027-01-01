import * as THREE from './vendor/three.module.min.js'
import { generator, point } from './ride.mjs'

// Draw with uneven, repeated strokes so the drawings sit on the concrete like wax.
export function crayonArt() {
  const random = generator(1303)
  const faces = new Map()
  for (const text of ['eyes', 'face']) {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 256
    const ctx = canvas.getContext('2d')
    ctx.lineCap = ctx.lineJoin = 'round'
    function stroke(points, color, width) {
      ctx.strokeStyle = color
      for (let n = 0; n < 5; n++) {
        ctx.lineWidth = width * (.4 + random() * .6)
        ctx.beginPath()
        for (const [x, y] of points) ctx.lineTo(x + random() * 6, y + random() * 6)
        ctx.stroke()
      }
    }
    for (const x of [150, 350]) {
      stroke([[x-78,100],[x,45],[x+78,100],[x,149],[x-78,100]], '#ffeabb', 6)
      stroke([[x,68],[x+8,120],[x-12,111],[x,68]], '#ed343d', 17)
    }
    if (text === 'face') {
      stroke([[95,146],[164,223],[335,225],[408,140],[252,195],[95,146]], '#ff5359', 10)
      for (let i = 0; i < 9; i++) stroke([[155+i*23,174],[165+i*23,213],[178+i*23,178]], '#f3df9b', 4)
    }
    ctx.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 2500; i++) ctx.fillRect(random() * 512, random() * 256, random() * 5, 1)
    const map = new THREE.CanvasTexture(canvas)
    map.colorSpace = THREE.SRGBColorSpace
    faces.set(text, new THREE.MeshBasicMaterial({ map, transparent: true, side: THREE.DoubleSide, depthWrite: false }))
  }
  return faces
}

export function drawFaces(section, path, start, faces) {
  const random = generator(path.route.seed ^ 0x7801)
  if (!path.fork && path.stage > 0 && random() < .12 + .1 * path.sector && start === 24) {
    const side = random() > .5 ? 1 : -1
    const material = faces.get(path.sector < 2 ? 'eyes' : 'face')
    section.grid(material, 10, 12, (r, c) => {
      const frame = path.sample(start + 5 + (side < 0 ? c : 12 - c) * .4)
      const angle = .25 + (r - 5) * .055
      return point(frame, side * 4.53 * Math.cos(angle), 4.53 * Math.sin(angle))
    })
  }
}
