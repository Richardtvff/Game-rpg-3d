import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { PhotoModeSettings } from '../types';
import { groundHeightAt } from './WorldTerrain';

export const DEFAULT_PHOTO_SETTINGS: PhotoModeSettings = {
  focusDistance: 6.5,
  aperture: 38,
  fov: 52,
  exposure: 1.08,
  autoFocusHero: true,
};

export class PhotoModeController {
  public readonly controls: OrbitControls;
  public settings: PhotoModeSettings = { ...DEFAULT_PHOTO_SETTINGS };

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;

  private composer: EffectComposer | null = null;
  private bokehPass: BokehPass | null = null;
  private outputPass: OutputPass | null = null;

  private raycaster = new THREE.Raycaster();
  private ndc = new THREE.Vector2();
  private heroFocusPoint = new THREE.Vector3(0, 1.3, 0);
  private active = false;

  private pointerDownPos = { x: 0, y: 0 };
  private onFocusPicked: ((distance: number) => void) | null = null;

  constructor(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    isSoftwareGl: boolean,
  ) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
    this.isSoftwareGl = isSoftwareGl;

    this.controls = new OrbitControls(camera, renderer.domElement);
    this.controls.enabled = false;
    this.controls.enableDamping = !isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.enablePan = true;
    this.controls.enableZoom = true;
    this.controls.minDistance = 1.4;
    this.controls.maxDistance = 42;
    this.controls.maxPolarAngle = Math.PI * 0.495;
    this.controls.rotateSpeed = 0.78;
    this.controls.panSpeed = 0.75;

    if (!isSoftwareGl) {
      const size = new THREE.Vector2();
      renderer.getSize(size);
      this.composer = new EffectComposer(renderer);
      this.composer.setPixelRatio(renderer.getPixelRatio());
      this.composer.setSize(size.x, size.y);

      const renderPass = new RenderPass(scene, camera);
      this.composer.addPass(renderPass);

      this.bokehPass = new BokehPass(scene, camera, {
        focus: this.settings.focusDistance,
        aperture: 0.0006,
        maxblur: 0.012,
      });
      this.composer.addPass(this.bokehPass);

      this.outputPass = new OutputPass();
      this.composer.addPass(this.outputPass);
    }

    renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);
    renderer.domElement.addEventListener('pointerup', this.handlePointerUp);
  }

  public activate(
    heroPos: THREE.Vector3,
    onFocusPicked: (distance: number) => void,
  ) {
    this.active = true;
    this.onFocusPicked = onFocusPicked;
    this.heroFocusPoint.set(heroPos.x, heroPos.y + 1.28, heroPos.z);

    this.controls.target.copy(this.heroFocusPoint);
    this.controls.enabled = true;
    this.controls.update();

    const dist = this.camera.position.distanceTo(this.heroFocusPoint);
    this.settings = {
      ...this.settings,
      focusDistance: Number(THREE.MathUtils.clamp(dist, 1.5, 36).toFixed(1)),
      fov: Math.round(this.camera.fov),
      exposure: Number(this.renderer.toneMappingExposure.toFixed(2)),
    };
    this.applySettings(this.settings);
  }

  public deactivate(restoreFov = 58, restoreExposure = 1.08) {
    this.active = false;
    this.onFocusPicked = null;
    this.controls.enabled = false;

    this.camera.fov = restoreFov;
    this.camera.updateProjectionMatrix();
    this.renderer.toneMappingExposure = restoreExposure;
  }

  public applySettings(next: PhotoModeSettings) {
    this.settings = { ...next };

    if (this.active) {
      if (Math.abs(this.camera.fov - next.fov) > 0.05) {
        this.camera.fov = next.fov;
        this.camera.updateProjectionMatrix();
      }
      this.renderer.toneMappingExposure = next.exposure;
    }

    const uniforms = this.getBokehUniforms();
    if (uniforms) {
      uniforms['focus'].value = next.focusDistance;
      uniforms['aspect'].value = this.camera.aspect;
      // Calibrated aperture & maxblur for 1.5m - 35m world scale
      const norm = THREE.MathUtils.clamp(next.aperture / 100, 0, 1);
      uniforms['aperture'].value = norm * 0.0017;
      uniforms['maxblur'].value = norm * 0.015;
    }
  }

  private getBokehUniforms(): Record<string, THREE.IUniform> | null {
    if (!this.bokehPass) return null;
    return this.bokehPass.uniforms as Record<string, THREE.IUniform>;
  }

  public focusOnHero(heroPos: THREE.Vector3): number {
    this.heroFocusPoint.set(heroPos.x, heroPos.y + 1.28, heroPos.z);
    this.controls.target.copy(this.heroFocusPoint);
    this.controls.update();
    const dist = Number(
      THREE.MathUtils.clamp(
        this.camera.position.distanceTo(this.heroFocusPoint),
        1.5,
        36,
      ).toFixed(1),
    );
    this.settings = { ...this.settings, focusDistance: dist, autoFocusHero: true };
    this.applySettings(this.settings);
    return dist;
  }

  private handlePointerDown = (e: PointerEvent) => {
    if (!this.active) return;
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  private handlePointerUp = (e: PointerEvent) => {
    if (!this.active) return;
    const moveDist = Math.hypot(
      e.clientX - this.pointerDownPos.x,
      e.clientY - this.pointerDownPos.y,
    );
    // Tap / Click (< 6px drag) picks 3D depth focus point
    if (moveDist > 6) return;

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.ndc, this.camera);
    const hits = this.raycaster.intersectObjects(this.scene.children, true);
    if (hits.length > 0) {
      const hitDist = Number(
        THREE.MathUtils.clamp(hits[0].distance, 1.5, 36).toFixed(1),
      );
      this.settings = {
        ...this.settings,
        focusDistance: hitDist,
        autoFocusHero: false,
      };
      this.applySettings(this.settings);
      this.onFocusPicked?.(hitDist);
    }
  };

  public update() {
    if (!this.active) return;
    this.controls.update();

    // Prevent camera from dipping under highland terrain
    const floor = groundHeightAt(this.camera.position.x, this.camera.position.z) + 0.45;
    if (this.camera.position.y < floor) {
      this.camera.position.y = floor;
    }

    if (this.settings.autoFocusHero) {
      const dist = Number(
        THREE.MathUtils.clamp(
          this.camera.position.distanceTo(this.heroFocusPoint),
          1.5,
          36,
        ).toFixed(1),
      );
      if (Math.abs(dist - this.settings.focusDistance) >= 0.1) {
        this.settings.focusDistance = dist;
        const uniforms = this.getBokehUniforms();
        if (uniforms) {
          uniforms['focus'].value = dist;
        }
      }
    }
  }

  public renderScene() {
    if (
      this.active &&
      !this.isSoftwareGl &&
      this.composer &&
      this.settings.aperture > 0
    ) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  public captureScreenshotDataURL(): string {
    // Mandatory immediate render right before reading drawing buffer
    this.renderScene();
    return this.renderer.domElement.toDataURL('image/png');
  }

  public setSize(width: number, height: number) {
    if (this.composer) {
      this.composer.setPixelRatio(this.renderer.getPixelRatio());
      this.composer.setSize(width, height);
    }
    const uniforms = this.getBokehUniforms();
    if (uniforms) {
      uniforms['aspect'].value = width / Math.max(height, 1);
    }
  }

  public dispose() {
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.removeEventListener('pointerup', this.handlePointerUp);
    this.controls.dispose();
    this.bokehPass?.dispose();
    this.outputPass?.dispose();
    this.composer?.dispose();
  }
}
