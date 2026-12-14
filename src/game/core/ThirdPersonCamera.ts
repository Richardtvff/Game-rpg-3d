import * as THREE from 'three';
import { groundHeightAt } from './WorldTerrain';

const _pivot = new THREE.Vector3();
const _desiredPos = new THREE.Vector3();
const _rayDir = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();

/**
 * Smooth third-person orbit & chase camera with exponential damping,
 * terrain/obstacle collision pull-in, dynamic sprint FOV, and impact shake.
 */
export class ThirdPersonCamera {
  public readonly camera: THREE.PerspectiveCamera;
  public yaw = 0; // Radians around Y (0 = behind -Z player facing)
  public pitch = 0.38; // Elevation angle above horizon
  public distance = 7.4;

  private smoothPivot = new THREE.Vector3(0, 1.5, 0);
  private smoothCamPos = new THREE.Vector3(0, 4, 8);
  private currentDistance = 7.4;
  private shakeIntensity = 0;

  private raycaster = new THREE.Raycaster();
  private baseFov = 58;

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(this.baseFov, aspect, 0.2, 260);
    this.camera.position.set(0, 4.2, 7.8);
  }

  public addInput(lookDeltaX: number, lookDeltaY: number, zoomDelta: number) {
    this.yaw -= lookDeltaX;
    this.pitch = THREE.MathUtils.clamp(this.pitch + lookDeltaY, -0.18, 1.18);
    this.distance = THREE.MathUtils.clamp(this.distance + zoomDelta, 4.2, 12.5);
  }

  public triggerShake(amount: number) {
    this.shakeIntensity = Math.min(0.65, Math.max(this.shakeIntensity, amount));
  }

  public snapTo(targetPos: THREE.Vector3) {
    this.smoothPivot.set(targetPos.x, targetPos.y + 1.45, targetPos.z);
    const cosP = Math.cos(this.pitch);
    this.smoothCamPos.set(
      this.smoothPivot.x + Math.sin(this.yaw) * cosP * this.distance,
      this.smoothPivot.y + Math.sin(this.pitch) * this.distance,
      this.smoothPivot.z + Math.cos(this.yaw) * cosP * this.distance,
    );
    this.camera.position.copy(this.smoothCamPos);
    this.camera.lookAt(this.smoothPivot);
  }

  public update(
    dt: number,
    targetPos: THREE.Vector3,
    isSprinting: boolean,
    colliders: THREE.Object3D[],
  ) {
    _pivot.set(targetPos.x, targetPos.y + 1.45, targetPos.z);

    // Frame-rate independent exponential damping for pivot
    const pivotAlpha = 1 - Math.exp(-16 * dt);
    this.smoothPivot.lerp(_pivot, pivotAlpha);

    // Compute desired orbital camera point
    const cosP = Math.cos(this.pitch);
    const offsetX = Math.sin(this.yaw) * cosP;
    const offsetY = Math.sin(this.pitch);
    const offsetZ = Math.cos(this.yaw) * cosP;

    // Obstacle raycast pull-in to prevent camera clipping behind pillars/hills
    let targetDist = this.distance;
    _rayDir.set(offsetX, offsetY, offsetZ).normalize();
    this.raycaster.set(this.smoothPivot, _rayDir);
    this.raycaster.near = 0.5;
    this.raycaster.far = this.distance;

    const hits = this.raycaster.intersectObjects(colliders, true);
    if (hits.length > 0) {
      targetDist = Math.max(2.2, hits[0].distance - 0.35);
    }

    this.currentDistance = THREE.MathUtils.damp(
      this.currentDistance,
      targetDist,
      14,
      dt,
    );

    _desiredPos.set(
      this.smoothPivot.x + offsetX * this.currentDistance,
      this.smoothPivot.y + offsetY * this.currentDistance,
      this.smoothPivot.z + offsetZ * this.currentDistance,
    );

    // Never clip below terrain elevation
    const terrainFloor = groundHeightAt(_desiredPos.x, _desiredPos.z) + 0.55;
    if (_desiredPos.y < terrainFloor) {
      _desiredPos.y = terrainFloor;
    }

    const camAlpha = 1 - Math.exp(-20 * dt);
    this.smoothCamPos.lerp(_desiredPos, camAlpha);

    // Dynamic FOV widening on sprint
    const desiredFov = isSprinting ? 65 : this.baseFov;
    if (Math.abs(this.camera.fov - desiredFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, desiredFov, 8, dt);
      this.camera.updateProjectionMatrix();
    }

    // Apply impact screen shake
    this.camera.position.copy(this.smoothCamPos);
    if (this.shakeIntensity > 0.002) {
      this.camera.position.x += (Math.random() - 0.5) * this.shakeIntensity;
      this.camera.position.y += (Math.random() - 0.5) * this.shakeIntensity * 0.7;
      this.shakeIntensity = THREE.MathUtils.damp(this.shakeIntensity, 0, 12, dt);
    }

    _lookTarget.copy(this.smoothPivot);
    this.camera.lookAt(_lookTarget);
  }

  public setAspect(aspect: number) {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }
}
