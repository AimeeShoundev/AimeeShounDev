import * as THREE from './vendor/three.module.min.js'
import { GLTFLoader } from './vendor/GLTFLoader.js'
import { clone } from './vendor/SkeletonUtils.js'

export async function loadModels() {
  const loader = new GLTFLoader()
  const names = ['roachanimated', 'gun', 'Spider_Distance', 'Spider_Walking', 'Spider_Running',
    'Spider_Idle', 'Spider_Attack', 'Spider_Killed', 'Spider_Dead', 'mouse']
  const files = await Promise.all(names.map(name => loader.loadAsync('assets/' + name + '.glb')))
  const [roach, pistol, distant, spider] = files
  const clips = Object.fromEntries(files.slice(3, -1).map(file => [file.animations[0].name, file.animations[0]]))
  const mouse = files.at(-1).scene
  mouse.traverse(mesh => {
    if (mesh.isMesh) mesh.material.emissive.copy(mesh.material.color).multiplyScalar(.4)
  })
  // This GLB has a static body and no paws or skeleton.
  const paw = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), mouse.getObjectByName('Nose').material)
  paw.scale.set(.09, .07, .16)
  for (const x of [-.25, .25]) {
    for (const z of [-.59, .35]) {
      const foot = paw.clone()
      foot.name = 'Paw'
      foot.position.set(x, -.1, z)
      mouse.add(foot)
    }
  }

  // Keep the animated mesh hierarchy, dropping the roach export's unused
  // camera and control nodes before cloning it for individual targets.
  const nodes = new Set()
  roach.scene.traverse(mesh => {
    if (!mesh.isMesh) return
    if (mesh.material.color.r > .4) {
      mesh.material.color.setHex(0x512d1d)
      mesh.material.emissive.setHex(0x27190e)
      mesh.material.roughness = .42
    }
    for (let node = mesh; node; node = node.parent) nodes.add(node)
  })
  for (const node of nodes) {
    for (const child of [...node.children]) if (!nodes.has(child)) node.remove(child)
  }
  const clip = roach.animations[0]
  clip.tracks = clip.tracks.filter(track => roach.scene.getObjectByName(track.name.split('.')[0]))
  const bounds = new THREE.Box3().setFromObject(roach.scene, true)
  const center = bounds.getCenter(new THREE.Vector3())
  for (const model of [distant.scene, spider.scene]) {
    model.traverse(mesh => {
      if (!mesh.isSkinnedMesh) return
      mesh.frustumCulled = false
      mesh.material.color.setHex(0x292525)
      mesh.material.emissive.setHex(0x1d1917)
      mesh.material.roughness = .68
    })
  }
  return {
    roach: roach.scene, center, clip,
    spider: spider.scene, distant: distant.scene, clips,
    pistol: pistol.scene, mouse
  }
}

export class AnimatedPest {
  constructor(models, type, distance) {
    this.models = models
    this.type = type
    this.root = new THREE.Group()
    this.root.scale.setScalar(.5)
    if (type === 'cockroach') {
      const model = models.roach.clone()
      model.scale.setScalar(3.7)
      model.position.copy(models.center).multiplyScalar(-3.7)
      this.root.add(model)
      this.mixer = new THREE.AnimationMixer(model)
      const action = this.mixer.clipAction(models.clip).play()
      action.time = 2 + distance % 28
      action.timeScale = 2
    } else if (type === 'mouse') {
      this.mouse = models.mouse.clone()
      this.mouse.scale.setScalar(1.45)
      this.mouse.position.y = -.48
      this.root.add(this.mouse)
      this.paws = this.mouse.children.filter(mesh => mesh.name === 'Paw')
      this.tail = this.mouse.getObjectByName('Long_Pink_Tail')
      this.ears = this.mouse.children.filter(mesh => mesh.name.startsWith('Ear'))
      this.phase = distance
    } else {
      this.setSpider(true)
    }
    // Clone materials so flash only affects this instance
    this.root.traverse(mesh => {
      if (mesh.isMesh && mesh.material) {
        if (Array.isArray(mesh.material)) mesh.material = mesh.material.map(m => m.clone())
        else mesh.material = mesh.material.clone()
      }
    })
  }

  setSpider(distant) {
    this.mixer?.stopAllAction()
    this.root.traverse(mesh => mesh.skeleton?.dispose())
    this.root.clear()
    this.distant = distant
    const model = clone(distant ? this.models.distant : this.models.spider)
    model.scale.setScalar(1.55)
    model.position.y = -.65
    model.rotation.y = Math.PI
    this.root.add(model)
    this.mixer = new THREE.AnimationMixer(model)
    this.action = null
    // Unique materials for flash
    model.traverse(mesh => {
      if (mesh.isMesh && mesh.material) {
        if (Array.isArray(mesh.material)) mesh.material = mesh.material.map(m => m.clone())
        else mesh.material = mesh.material.clone()
      }
    })
  }

  play(name) {
    if (this.action?.getClip().name === name) return
    const next = this.mixer.clipAction(this.models.clips[name]).reset().play()
    if (this.action) this.action.crossFadeTo(next, .075, false)
    this.action = next
  }

  update(ahead, dt) {
    if (this.flashUntil && performance.now() > this.flashUntil) {
      this.flashUntil = 0
      this.root.traverse(mesh => {
        if (!mesh.isMesh) return
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
        for (const mat of mats) {
          if (!mat) continue
          if (mat.userData.originalColor && mat.color) mat.color.copy(mat.userData.originalColor)
          if (mat.userData.originalEmissive && mat.emissive) {
            mat.emissive.copy(mat.userData.originalEmissive)
            mat.emissiveIntensity = 0.4
          }
        }
      })
    }
    // Attack lunge when close
    const attacking = ahead < 12 && ahead > 1
    if (attacking) {
      this.attackPhase = (this.attackPhase || 0) + dt * 8
      const lunge = Math.sin(this.attackPhase) * 0.35
      this.root.position.z += lunge * 0.15
      this.root.rotation.x = Math.sin(this.attackPhase * 1.5) * 0.25
    } else {
      this.attackPhase = 0
    }
    if (this.mouse) {
      this.phase += dt * 11
      const swing = Math.sin(this.phase)
      this.mouse.position.y = -.48 + .022 * Math.cos(this.phase * 2)
      this.mouse.rotation.z = .05 * swing + (attacking ? Math.sin(this.attackPhase) * 0.2 : 0)
      this.tail.rotation.y = .22 * Math.sin(this.phase * .5)
      for (const ear of this.ears) ear.rotation.z = .12 * swing
      this.paws.forEach((foot, i) => {
        const stride = (i === 0 || i === 3 ? 1 : -1) * swing
        foot.position.z = (i % 2 ? .35 : -.59) + stride * .14
        foot.position.y = -.1 + .09 * Math.max(0, stride)
      })
      return
    }
    if (this.type === 'spider') {
      if (this.distant && ahead < 26) this.setSpider(false)
      if (attacking) this.play('Attack')
      else this.play(ahead > 27 ? 'Walking' : ahead > 8 ? 'Running' : 'Attack')
    }
    if (this.type === 'cockroach' && attacking) {
      this.root.rotation.z = Math.sin(this.attackPhase) * 0.4
    }
    this.mixer.update(dt * (attacking ? 1.2 : .65))
  }

  defeat() {
    this.age = 0
    // Flash red briefly, then fall (don't stay red)
    this.flash()
    if (this.type === 'spider') {
      if (this.distant) this.setSpider(false)
      this.play('Killed')
      this.action.setLoop(THREE.LoopOnce, 1)
      this.action.clampWhenFinished = true
      this.action.timeScale = 4
    }
  }

  // Brief red flash on any hit
  flash() {
    this.flashUntil = performance.now() + 280
    this.root.traverse(mesh => {
      if (!mesh.isMesh) return
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
      for (const mat of mats) {
        if (!mat) continue
        if (!mat.userData.originalColor) {
          mat.userData.originalColor = mat.color ? mat.color.clone() : new THREE.Color(0x888888)
          mat.userData.originalEmissive = mat.emissive ? mat.emissive.clone() : new THREE.Color(0x000000)
        }
        if (mat.color) mat.color.setHex(0xff1111)
        if (mat.emissive) {
          mat.emissive.setHex(0xff0000)
          mat.emissiveIntensity = 1.5
        }
      }
    })
  }

  fall(dt) {
    this.age += dt
    if (this.type === 'spider') {
      if (this.age >= .375) this.play('Dead')
      this.mixer.update(dt)
      this.root.position.y -= 6 * this.age * dt
    } else {
      this.root.rotateZ(dt * 9)
      this.root.position.y -= 9 * this.age * dt
    }
    // Keep falling until well into the water
    return this.age >= 1.1
  }

  dispose() {
    this.root.removeFromParent()
    this.mixer?.stopAllAction()
    this.root.traverse(mesh => mesh.skeleton?.dispose())
  }
}

// An open stream with a moving front and tail. The ripples travel down the
// jet in camera space, so the nozzle stays connected during recoil.
function waterJet() {
  const geometry = new THREE.CylinderGeometry(.13, .024, 1, 12, 48, true)
  geometry.rotateX(-Math.PI / 2)
  geometry.translate(0, 0, -.5)
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { age: { value: 0 } },
    vertexShader: `
      uniform float age;
      varying vec2 flow;
      void main() {
        flow = uv;
        vec3 p = position;
        float wave = sin(uv.y * 48. - age * 95. + uv.x * 6.283);
        p.xy *= 1. + .22 * wave + .1 * sin(uv.y * 83. - age * 170.);
        p.y -= .055 * uv.y * uv.y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
      }`,
    fragmentShader: `
      uniform float age;
      varying vec2 flow;
      void main() {
        float s = flow.y;
        float wave = s * 72. - age * 200.;
        float ripples = sin(wave + 6.283 * flow.x) * .5 + .5;
        float glint = pow(max(0., sin(flow.x * 31.416 + sin(wave * .34))), 5.);
        float tip = smoothstep(-.1, .04, age * 10. - s);
        float tail = smoothstep(-.08, .04, s - (age - .15) * 8.);
        float opacity = tip * tail * (.52 + .4 * glint) * (1. - .55 * s);
        vec3 color = mix(vec3(.04, .58, .82), vec3(.87, 1., 1.), glint + .28 * ripples);
        gl_FragColor = vec4(color, opacity);
        #include <colorspace_fragment>
      }`
  })
  const jet = new THREE.Mesh(geometry, material)
  jet.visible = false
  return jet
}

export class Gun {
  constructor(camera, asset) {
    this.camera = camera
    this.root = new THREE.Group()
    camera.add(this.root)
    // The pistol points down its local -X axis. Pivot it around the grip.
    const pistol = asset.getObjectByName('Pistol1_C_1')
    const grip = new THREE.Vector3(2.04, -1.02, .04626)
    const scale = .052
    pistol.scale.setScalar(scale)
    pistol.rotation.set(0, -Math.PI / 2, 0)
    pistol.position.copy(grip).multiplyScalar(-scale).applyQuaternion(pistol.quaternion)
    this.root.add(pistol)
    this.muzzle = new THREE.Vector3(-3.71, 1.34, .04626).sub(grip).multiplyScalar(scale).applyQuaternion(pistol.quaternion)
    this.jet = waterJet()
    camera.add(this.jet)
    this.aim = new THREE.Vector2()
    this.recoil = 0
    this.forward = new THREE.Vector3(0, 0, -1)
    this.direction = new THREE.Vector3()
  }

  hold(controller) {
    const parent = controller ?? this.camera
    parent.add(this.root, this.jet)
    this.jet.visible = false
    this.root.quaternion.identity()
    this.aim.set(0, 0)
  }

  fire(x, y) {
    this.aim.set(x, y)
    this.recoil = 1
    this.justFired = true
    this.jet.material.uniforms.age.value = 0
    this.jet.visible = true
  }

  update(dt, visible) {
    this.root.visible = visible
    if (!visible) {
      this.jet.visible = false
      return
    }
    if (!this.justFired) this.recoil = Math.max(0, this.recoil - dt * 6)
    this.justFired = false
    const held = this.root.parent !== this.camera
    if (held) {
      this.root.position.set(0, -.11, .08)
      this.root.quaternion.identity()
    } else {
      const height = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2))
      const width = height * this.camera.aspect
      this.root.position.set(Math.min(.24, width * .28), -.38 * height, -.47 + .055 * this.recoil)
      this.direction.set(this.aim.x, this.aim.y, .98).applyMatrix4(this.camera.projectionMatrixInverse)
      this.direction.sub(this.root.position).normalize()
      this.root.quaternion.setFromUnitVectors(this.forward, this.direction)
    }
    this.root.rotateX(.045 * this.recoil)
    if (this.jet.visible) {
      const age = this.jet.material.uniforms.age
      this.jet.position.copy(this.muzzle).applyQuaternion(this.root.quaternion).add(this.root.position)
      if (held) this.direction.copy(this.forward)
      else this.direction.set(this.aim.x, this.aim.y, .98).applyMatrix4(this.camera.projectionMatrixInverse)
      this.direction.normalize().multiplyScalar(14).sub(this.jet.position)
      this.jet.scale.z = this.direction.length()
      this.jet.quaternion.setFromUnitVectors(this.forward, this.direction.normalize())
      age.value += dt
      this.jet.visible = age.value < .29
    }
  }
}
