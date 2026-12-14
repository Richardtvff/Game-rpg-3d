import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export class LightingRig {
  public readonly sunLight: THREE.DirectionalLight;
  public readonly hemiLight: THREE.HemisphereLight;
  public readonly rimLight: THREE.DirectionalLight;
  private skyMesh: THREE.Mesh;
  private envTexture: THREE.Texture;

  constructor(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    // Mandatory procedural studio environment map for metallic/physical PBR realism
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    this.envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = this.envTexture;
    pmremGenerator.dispose();

    // Horizon-matched atmospheric fog & twilight highland sky
    const horizonColor = new THREE.Color(0x1b2b44);
    scene.background = horizonColor;
    scene.fog = new THREE.FogExp2(0x1b2b44, 0.0115);

    // Procedural gradient sky dome
    const skyGeo = new THREE.SphereGeometry(175, 24, 16);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color(0x0b172a) },
        midColor: { value: new THREE.Color(0x1e3a5f) },
        bottomColor: { value: horizonColor },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 midColor;
        uniform vec3 bottomColor;
        varying vec3 vWorldPos;
        void main() {
          float h = normalize(vWorldPos).y;
          vec3 col = mix(bottomColor, midColor, smoothstep(-0.05, 0.28, h));
          col = mix(col, topColor, smoothstep(0.28, 0.85, h));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.skyMesh = new THREE.Mesh(skyGeo, skyMat);
    scene.add(this.skyMesh);

    // 1. Warm Key Sun Light with tight orthographic shadow frustum
    this.sunLight = new THREE.DirectionalLight(0xffdfb0, 2.35);
    this.sunLight.position.set(24, 34, 18);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 95;
    const d = 26;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.025;
    scene.add(this.sunLight);
    scene.add(this.sunLight.target);

    // 2. Cool Sky / Earth Hemisphere Fill
    this.hemiLight = new THREE.HemisphereLight(0x7dd3fc, 0x263528, 0.82);
    scene.add(this.hemiLight);

    // 3. Cool Rim / Backlight for silhouette separation
    this.rimLight = new THREE.DirectionalLight(0x60a5fa, 0.72);
    this.rimLight.position.set(-22, 16, -24);
    scene.add(this.rimLight);
  }

  /**
   * Keeps shadow frustum centered around the player for crisp shadows everywhere in the world.
   */
  public followTarget(x: number, y: number, z: number) {
    this.sunLight.target.position.set(x, y, z);
    this.sunLight.position.set(x + 24, y + 34, z + 18);
    this.skyMesh.position.set(x, 0, z);
  }

  public dispose() {
    this.envTexture.dispose();
    this.skyMesh.geometry.dispose();
    (this.skyMesh.material as THREE.Material).dispose();
  }
}
