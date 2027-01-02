import * as THREE from './vendor/three.module.min.js'

export class Particles {
  constructor(scene) {
    this.scene = scene
    this.particles = []
    this.pool = []
    const geo = new THREE.SphereGeometry(0.06, 6, 4)
    this.materials = {
      hit: new THREE.MeshBasicMaterial({ color: 0xff4444, transparent: true }),
      splash: new THREE.MeshBasicMaterial({ color: 0x66ccff, transparent: true }),
      gem: new THREE.MeshBasicMaterial({ color: 0xffdd44, transparent: true }),
      crit: new THREE.MeshBasicMaterial({ color: 0xff2222, transparent: true }),
      spark: new THREE.MeshBasicMaterial({ color: 0xffffaa, transparent: true })
    }
    this.geo = geo
  }

  burst(position, type = 'hit', count = 12) {
    const mat = this.materials[type] || this.materials.hit
    for (let i = 0; i < count; i++) {
      const mesh = this.pool.pop() || new THREE.Mesh(this.geo, mat.clone())
      mesh.material = mat.clone()
      mesh.position.copy(position)
      mesh.scale.setScalar(0.4 + Math.random() * 0.8)
      const speed = 2 + Math.random() * 4
      const angle = Math.random() * Math.PI * 2
      const elev = (Math.random() - 0.3) * Math.PI
      mesh.userData.vel = new THREE.Vector3(
        Math.cos(angle) * Math.cos(elev) * speed,
        Math.sin(elev) * speed + 1,
        Math.sin(angle) * Math.cos(elev) * speed
      )
      mesh.userData.life = 0.4 + Math.random() * 0.4
      mesh.userData.age = 0
      mesh.material.opacity = 1
      this.scene.add(mesh)
      this.particles.push(mesh)
    }
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i]
      p.userData.age += dt
      if (p.userData.age > p.userData.life) {
        this.scene.remove(p)
        this.particles.splice(i, 1)
        this.pool.push(p)
        continue
      }
      p.userData.vel.y -= 8 * dt
      p.position.addScaledVector(p.userData.vel, dt)
      const t = p.userData.age / p.userData.life
      p.material.opacity = 1 - t
      p.scale.setScalar(0.6 * (1 - t * 0.5))
    }
  }
}
