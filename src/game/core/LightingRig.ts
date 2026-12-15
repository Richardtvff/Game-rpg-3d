import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { BiomeId, ShadowQuality } from '../types';

interface BiomeAtmospherePalette {
  horizonHex: number;
  skyTopHex: number;
  skyMidHex: number;
  fogDensity: number;
  sunHex: number;
  sunIntensity: number;
  hemiSkyHex: number;
  hemiGroundHex: number;
}

const BIOME_PALETTES: Record<BiomeId, BiomeAtmospherePalette> = {
  pradaria: {
    horizonHex: 0x3b6088,
    skyTopHex: 0x10284c,
    skyMidHex: 0x285384,
    fogDensity: 0.0046,
    sunHex: 0xffe4b8,
    sunIntensity: 2.45,
    hemiSkyHex: 0x8ad8ff,
    hemiGroundHex: 0x334832,
  },
  floresta: {
    horizonHex: 0x264844,
    skyTopHex: 0x0b222a,
    skyMidHex: 0x1e4a4c,
    fogDensity: 0.0058,
    sunHex: 0xf4dfb4,
    sunIntensity: 2.15,
    hemiSkyHex: 0x6ee7b7,
    hemiGroundHex: 0x1e3628,
  },
  ruinas: {
    horizonHex: 0x243352,
    skyTopHex: 0x0d162c,
    skyMidHex: 0x1e2f54,
    fogDensity: 0.0062,
    sunHex: 0xd7e3ff,
    sunIntensity: 2.0,
    hemiSkyHex: 0x7dd3fc,
    hemiGroundHex: 0x24283c,
  },
  neve: {
    horizonHex: 0x82a7c9,
    skyTopHex: 0x1e3a63,
    skyMidHex: 0x5680ad,
    fogDensity: 0.0055,
    sunHex: 0xf5f9ff,
    sunIntensity: 2.55,
    hemiSkyHex: 0xdbeafe,
    hemiGroundHex: 0x4b637c,
  },
  pantano: {
    horizonHex: 0x22382b,
    skyTopHex: 0x0b1914,
    skyMidHex: 0x1b3326,
    fogDensity: 0.0075,
    sunHex: 0xb7df9c,
    sunIntensity: 1.75,
    hemiSkyHex: 0x65a37e,
    hemiGroundHex: 0x1a281c,
  },
  vulcao: {
    horizonHex: 0x45211b,
    skyTopHex: 0x17090b,
    skyMidHex: 0x3a1612,
    fogDensity: 0.0066,
    sunHex: 0xffad7a,
    sunIntensity: 2.25,
    hemiSkyHex: 0xfb923c,
    hemiGroundHex: 0x2a1410,
  },
};

export class LightingRig {
  public readonly sunLight: THREE.DirectionalLight;
  public readonly hemiLight: THREE.HemisphereLight;
  public readonly rimLight: THREE.DirectionalLight;
  private skyMesh: THREE.Mesh;
  private skyMat: THREE.ShaderMaterial;
  private envTexture: THREE.Texture;
  private scene: THREE.Scene;

  private tmpTop = new THREE.Color();
  private tmpMid = new THREE.Color();
  private tmpHorizon = new THREE.Color();
  private tmpSun = new THREE.Color();
  private tmpHemiSky = new THREE.Color();
  private tmpHemiGround = new THREE.Color();

  constructor(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    this.scene = scene;

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    this.envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = this.envTexture;
    pmremGenerator.dispose();

    const start = BIOME_PALETTES.pradaria;
    const horizonColor = new THREE.Color(start.horizonHex);
    scene.background = horizonColor.clone();
    scene.fog = new THREE.FogExp2(start.horizonHex, start.fogDensity);

    const skyGeo = new THREE.SphereGeometry(280, 24, 16);
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color(start.skyTopHex) },
        midColor: { value: new THREE.Color(start.skyMidHex) },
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
    this.skyMesh = new THREE.Mesh(skyGeo, this.skyMat);
    scene.add(this.skyMesh);

    this.sunLight = new THREE.DirectionalLight(start.sunHex, start.sunIntensity);
    this.sunLight.position.set(24, 34, 18);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 95;
    const d = 28;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.025;
    scene.add(this.sunLight);
    scene.add(this.sunLight.target);

    this.hemiLight = new THREE.HemisphereLight(start.hemiSkyHex, start.hemiGroundHex, 0.86);
    scene.add(this.hemiLight);

    this.rimLight = new THREE.DirectionalLight(0x60a5fa, 0.68);
    this.rimLight.position.set(-22, 16, -24);
    scene.add(this.rimLight);
  }

  public setShadowQuality(quality: ShadowQuality, isSoftwareGl: boolean) {
    if (isSoftwareGl || quality === 'off') {
      this.sunLight.castShadow = false;
      return;
    }
    this.sunLight.castShadow = true;
    const targetSize = quality === 'high' ? 2048 : 1024;
    if (this.sunLight.shadow.mapSize.x !== targetSize) {
      this.sunLight.shadow.mapSize.set(targetSize, targetSize);
      if (this.sunLight.shadow.map) {
        this.sunLight.shadow.map.dispose();
        this.sunLight.shadow.map = null;
      }
    }
  }

  public applyBiomeAtmosphere(biome: BiomeId, dt: number) {
    const pal = BIOME_PALETTES[biome];
    const alpha = Math.min(1, dt * 1.4);

    this.tmpTop.setHex(pal.skyTopHex);
    this.tmpMid.setHex(pal.skyMidHex);
    this.tmpHorizon.setHex(pal.horizonHex);
    this.tmpSun.setHex(pal.sunHex);
    this.tmpHemiSky.setHex(pal.hemiSkyHex);
    this.tmpHemiGround.setHex(pal.hemiGroundHex);

    (this.skyMat.uniforms.topColor.value as THREE.Color).lerp(this.tmpTop, alpha);
    (this.skyMat.uniforms.midColor.value as THREE.Color).lerp(this.tmpMid, alpha);
    (this.skyMat.uniforms.bottomColor.value as THREE.Color).lerp(this.tmpHorizon, alpha);

    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.lerp(this.tmpHorizon, alpha);
    }
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.lerp(this.tmpHorizon, alpha);
      this.scene.fog.density = THREE.MathUtils.lerp(this.scene.fog.density, pal.fogDensity, alpha);
    }

    this.sunLight.color.lerp(this.tmpSun, alpha);
    this.sunLight.intensity = THREE.MathUtils.lerp(this.sunLight.intensity, pal.sunIntensity, alpha);
    this.hemiLight.color.lerp(this.tmpHemiSky, alpha);
    this.hemiLight.groundColor.lerp(this.tmpHemiGround, alpha);
  }

  public followTarget(x: number, y: number, z: number) {
    this.sunLight.target.position.set(x, y, z);
    this.sunLight.position.set(x + 24, y + 34, z + 18);
    this.skyMesh.position.set(x, 0, z);
  }

  public dispose() {
    this.envTexture.dispose();
    this.skyMesh.geometry.dispose();
    this.skyMat.dispose();
  }
}
