import * as THREE from 'three';

const MAX_PARTICLES = 140;
const MAX_RINGS = 20;

interface Particle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  gravity: number;
  startScale: number;
}

interface RingWave {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
  maxRadius: number;
}

export class ParticleSystem {
  public readonly group = new THREE.Group();
  private particles: Particle[] = [];
  private rings: RingWave[] = [];
  private sparkGeo = new THREE.OctahedronGeometry(0.12, 0);
  private ringGeo = new THREE.RingGeometry(0.6, 0.95, 28);

  constructor() {
    this.ringGeo.rotateX(-Math.PI / 2);
  }

  public spawnBurst(
    pos: THREE.Vector3,
    colorHex: number,
    count = 10,
    speed = 5.5,
    gravity = 9.5,
  ) {
    const allowed = Math.min(count, Math.max(2, MAX_PARTICLES - this.particles.length));
    if (allowed <= 0) return;

    const baseMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.95,
    });

    for (let i = 0; i < allowed; i++) {
      const mesh = new THREE.Mesh(this.sparkGeo, baseMat.clone());
      mesh.position.copy(pos);
      const angle = Math.random() * Math.PI * 2;
      const elev = (Math.random() - 0.15) * speed;
      const horiz = (0.35 + Math.random() * 0.75) * speed;

      const vel = new THREE.Vector3(
        Math.cos(angle) * horiz,
        Math.max(1.2, elev),
        Math.sin(angle) * horiz,
      );

      const startScale = 0.65 + Math.random() * 0.8;
      mesh.scale.setScalar(startScale);
      this.group.add(mesh);

      this.particles.push({
        mesh,
        vel,
        life: 0,
        maxLife: 0.35 + Math.random() * 0.3,
        gravity,
        startScale,
      });
    }
    baseMat.dispose();
  }

  public spawnShockwave(pos: THREE.Vector3, colorHex: number, maxRadius = 5.5) {
    if (this.rings.length >= MAX_RINGS) {
      const oldest = this.rings.shift();
      if (oldest) {
        this.group.remove(oldest.mesh);
        (oldest.mesh.material as THREE.Material).dispose();
      }
    }

    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(this.ringGeo, mat);
    mesh.position.set(pos.x, pos.y + 0.12, pos.z);
    mesh.scale.setScalar(0.2);
    this.group.add(mesh);

    this.rings.push({
      mesh,
      life: 0,
      maxLife: 0.42,
      maxRadius,
    });
  }

  public update(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.group.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        this.particles.splice(i, 1);
        continue;
      }

      p.vel.y -= p.gravity * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.x += dt * 7;
      p.mesh.rotation.y += dt * 5;

      const t = p.life / p.maxLife;
      const sc = p.startScale * (1 - t);
      p.mesh.scale.setScalar(Math.max(0.01, sc));
      (p.mesh.material as THREE.MeshBasicMaterial).opacity = 1 - t;
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life += dt;
      if (r.life >= r.maxLife) {
        this.group.remove(r.mesh);
        (r.mesh.material as THREE.Material).dispose();
        this.rings.splice(i, 1);
        continue;
      }

      const t = r.life / r.maxLife;
      const eased = 1 - Math.pow(1 - t, 3);
      r.mesh.scale.setScalar(0.3 + eased * r.maxRadius);
      (r.mesh.material as THREE.MeshBasicMaterial).opacity = 0.85 * (1 - t);
    }
  }

  public clear() {
    for (const p of this.particles) {
      this.group.remove(p.mesh);
      (p.mesh.material as THREE.Material).dispose();
    }
    this.particles.length = 0;

    for (const r of this.rings) {
      this.group.remove(r.mesh);
      (r.mesh.material as THREE.Material).dispose();
    }
    this.rings.length = 0;
  }

  public dispose() {
    this.clear();
    this.sparkGeo.dispose();
    this.ringGeo.dispose();
  }
}
