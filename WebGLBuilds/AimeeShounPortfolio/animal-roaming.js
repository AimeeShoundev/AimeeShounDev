// Local, autonomous wandering: no service, network requests, or fixed travel loop.
export function createRoamer({x, z, yaw = 0, radius = 12, speed = .7, canStep, random = Math.random}) {
  const home = {x, z};
  const r = {x, z, yaw, state: 'idle', wait: .5 + random() * 5, target: null, moving: false};
  function rest() { r.state = 'idle'; r.wait = 1.5 + random() * 6; r.target = null; r.moving = false; }
  function choose() {
    // Choose short, reachable destinations, biased back toward the home area.
    for (let i = 0; i < 24; i++) {
      const angle = random() * Math.PI * 2, length = 1.5 + random() * 5;
      const target = {x: r.x + Math.sin(angle) * length, z: r.z + Math.cos(angle) * length};
      if (Math.hypot(target.x - home.x, target.z - home.z) > radius) continue;
      let valid = true, previous = {x: r.x, z: r.z};
      const steps = Math.ceil(length / .25);
      for (let k = 1; k <= steps; k++) {
        const next = {x: r.x + (target.x - r.x) * k / steps, z: r.z + (target.z - r.z) * k / steps};
        if (!canStep(previous.x, previous.z, next.x, next.z)) {valid = false; break;}
        previous = next;
      }
      if (valid) {r.target = target; r.state = 'walk'; return;}
    }
    rest();
  }
  r.update = dt => {
    dt = Math.max(0, Math.min(dt, .05)); r.moving = false;
    if (r.state === 'idle') {r.wait -= dt; if (r.wait <= 0) choose(); return r;}
    const dx = r.target.x - r.x, dz = r.target.z - r.z, distance = Math.hypot(dx, dz);
    if (distance < .12) {rest(); return r;}
    const desired = Math.atan2(dx, dz);
    const error = Math.atan2(Math.sin(desired - r.yaw), Math.cos(desired - r.yaw));
    r.yaw += Math.max(-dt * 2.4, Math.min(dt * 2.4, error));
    // Turn before walking; animals never slide sideways or walk backwards.
    if (Math.abs(error) > .12) return r;
    const step = Math.min(distance, speed * dt);
    const x = r.x + dx / distance * step, z = r.z + dz / distance * step;
    if (!canStep(r.x, r.z, x, z)) {rest(); return r;}
    r.x = x; r.z = z; r.moving = true;
    return r;
  };
  return r;
}
