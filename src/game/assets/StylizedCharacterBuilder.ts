import * as THREE from 'three';
import { getItemById } from '../rpg/ItemCatalog';
import {
  AvatarId,
  CharacterGender,
  EquippedGear,
  HairStyleId,
  PlayerCustomization,
  ProceduralCharacterRig,
} from '../types';
import { DEFAULT_CUSTOMIZATION, getSkinConfig } from './CustomizationCatalog';
import { TextureBundle } from './ProceduralTextures';

function setShadows(obj: THREE.Object3D, cast = true, receive = true) {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
}

function makeContactShadowMesh(textures: TextureBundle, radius: number): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(radius * 2, radius * 2);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    depthWrite: false,
    opacity: 0.68,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.03;
  mesh.renderOrder = 1;
  return mesh;
}

/**
 * Generates an expressive high-resolution stylized anime face CanvasTexture.
 * UV layout matches SphereGeometry where front (+Z) sits around u = 0.25.
 * Note: Three.js SphereGeometry default UV puts +X at u=0.5? Wait: let's map precisely!
 * We rotate head mesh -Math.PI/2 around Y so u=0.5 points directly toward +Z (front)!
 */
function createAnimeFaceTexture(
  skinToneHex: string,
  eyeColorHex: string,
  hairColorHex: string,
  gender: CharacterGender,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = skinToneHex;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle warm forehead/cheek shading across center face (u=0.5 => x=256)
  const cx = 256;
  const cy = 266;

  // Soft cheek blush
  for (const side of [-1, 1]) {
    const blush = ctx.createRadialGradient(cx + side * 48, cy + 28, 4, cx + side * 48, cy + 28, 30);
    blush.addColorStop(0, gender === 'female' ? 'rgba(244, 114, 132, 0.34)' : 'rgba(225, 112, 112, 0.20)');
    blush.addColorStop(1, 'rgba(244, 114, 132, 0)');
    ctx.fillStyle = blush;
    ctx.beginPath();
    ctx.arc(cx + side * 48, cy + 28, 30, 0, Math.PI * 2);
    ctx.fill();
  }

  // Stylized Anime Eyes (left & right around cx)
  for (const side of [-1, 1]) {
    const ex = cx + side * 34;
    const ey = cy - 4;
    const rx = 20;
    const ry = gender === 'female' ? 23 : 19;

    // Sclera
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(ex, ey, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#f8fafc';
    ctx.fill();

    // Soft upper sclera shadow
    ctx.clip();
    const scleraGrad = ctx.createLinearGradient(0, ey - ry, 0, ey + ry);
    scleraGrad.addColorStop(0, 'rgba(148, 163, 184, 0.38)');
    scleraGrad.addColorStop(0.35, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = scleraGrad;
    ctx.fillRect(ex - rx, ey - ry, rx * 2, ry * 2);

    // Iris
    const irisY = ey + 2;
    const irisR = gender === 'female' ? 14.5 : 13;
    const irisGrad = ctx.createRadialGradient(ex, irisY + 4, 2, ex, irisY, irisR);
    irisGrad.addColorStop(0, eyeColorHex);
    irisGrad.addColorStop(0.7, eyeColorHex);
    irisGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.ellipse(ex, irisY, irisR * 0.92, irisR, 0, 0, Math.PI * 2);
    ctx.fill();

    // Deep pupil
    ctx.fillStyle = '#090d16';
    ctx.beginPath();
    ctx.ellipse(ex, irisY + 1, irisR * 0.44, irisR * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();

    // Lower bright iris crescent highlight
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.ellipse(ex, irisY + irisR * 0.52, irisR * 0.55, irisR * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Dual crisp anime specular catchlights
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex - 5, irisY - 5, 4.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ex + 5.5, irisY + 5, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Upper Eyelash Wing
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = gender === 'female' ? 5.2 : 4.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ex - side * (rx + 2), ey - 4);
    ctx.quadraticCurveTo(ex, ey - ry - 5, ex + side * (rx + 4), ey - 3);
    ctx.stroke();

    if (gender === 'female') {
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(ex + side * (rx + 1), ey - 5);
      ctx.lineTo(ex + side * (rx + 8), ey - 10);
      ctx.stroke();
    }

    // Subtle lower lash arc
    ctx.strokeStyle = 'rgba(24, 24, 27, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(ex, ey + 2, rx * 0.72, 0.35, Math.PI - 0.35);
    ctx.stroke();

    // Eyebrow
    ctx.strokeStyle = hairColorHex;
    ctx.lineWidth = gender === 'female' ? 3.2 : 4.4;
    ctx.beginPath();
    ctx.moveTo(ex - side * 16, ey - ry - 11);
    ctx.quadraticCurveTo(
      ex,
      ey - ry - (gender === 'female' ? 16 : 13),
      ex + side * 16,
      ey - ry - (gender === 'female' ? 10 : 14),
    );
    ctx.stroke();
  }

  // Subtle nose shadow dot
  ctx.fillStyle = 'rgba(110, 62, 48, 0.34)';
  ctx.beginPath();
  ctx.ellipse(cx + 2, cy + 28, 3.2, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Expressive Mouth
  ctx.strokeStyle = gender === 'female' ? '#a64d56' : '#7f443d';
  ctx.lineWidth = 2.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 12, cy + 50);
  ctx.quadraticCurveTo(cx, cy + 56, cx + 12, cy + 50);
  ctx.stroke();

  if (gender === 'female') {
    ctx.fillStyle = 'rgba(225, 92, 112, 0.28)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 54, 8, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds sculpted 3D anime hair geometry onto the head group.
 */
function buildHairGroup(
  style: HairStyleId,
  hairMat: THREE.Material,
  ribbonMat: THREE.Material,
): THREE.Group {
  const hair = new THREE.Group();

  // Base cranial hair cap covering back & top
  const capGeo = new THREE.SphereGeometry(0.205, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.68);
  const cap = new THREE.Mesh(capGeo, hairMat);
  cap.position.set(0, 0.245, -0.015);
  cap.rotation.x = -0.28;
  hair.add(cap);

  // Back lower fullness
  const backLower = new THREE.Mesh(
    new THREE.SphereGeometry(0.19, 14, 10),
    hairMat,
  );
  backLower.scale.set(0.95, 1.05, 0.72);
  backLower.position.set(0, 0.16, -0.08);
  hair.add(backLower);

  // Helper for sculpted curved hair locks
  const addLock = (
    x: number,
    y: number,
    z: number,
    rx: number,
    ry: number,
    rz: number,
    radius: number,
    length: number,
  ) => {
    const geo = new THREE.ConeGeometry(radius, length, 8);
    geo.translate(0, -length * 0.45, 0);
    const lock = new THREE.Mesh(geo, hairMat);
    lock.position.set(x, y, z);
    lock.rotation.set(rx, ry, rz);
    hair.add(lock);
    return lock;
  };

  // Side locks framing cheeks (standard across anime styles)
  for (const side of [-1, 1]) {
    addLock(side * 0.165, 0.25, 0.08, 0.15, 0, side * 0.18, 0.048, style === 'wind_bob' ? 0.26 : 0.22);
  }

  if (style === 'spiky_hero') {
    // Swept hero bangs + dynamic spikes on top/back
    for (let i = -2; i <= 2; i++) {
      addLock(i * 0.055, 0.37, 0.14 - Math.abs(i) * 0.02, -0.45, i * 0.22, i * 0.12, 0.045, 0.19);
    }
    for (let i = -2; i <= 2; i++) {
      addLock(i * 0.075, 0.39, -0.04, -2.25 + Math.abs(i) * 0.15, 0, i * 0.35, 0.055, 0.22);
    }
    addLock(0, 0.43, 0.04, -2.55, 0, 0.18, 0.06, 0.22);
  } else if (style === 'noble_swept') {
    // Parted curtain bangs + swept back crown
    for (const side of [-1, 1]) {
      addLock(side * 0.065, 0.36, 0.145, -0.35, side * 0.28, -side * 0.28, 0.052, 0.21);
      addLock(side * 0.12, 0.34, 0.10, -0.25, side * 0.35, -side * 0.22, 0.048, 0.22);
      addLock(side * 0.08, 0.39, -0.06, -2.0, 0, side * 0.25, 0.06, 0.24);
    }
  } else if (style === 'long_ponytail') {
    // Sleek bangs + high tied flowing ponytail
    for (let i = -1; i <= 1; i++) {
      addLock(i * 0.065, 0.37, 0.145, -0.32, i * 0.18, i * 0.12, 0.05, 0.17);
    }
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.018, 6, 12), ribbonMat);
    tie.position.set(0, 0.32, -0.2);
    tie.rotation.x = Math.PI / 3;
    hair.add(tie);

    const ponyMain = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.56, 10), hairMat);
    ponyMain.position.set(0, 0.1, -0.28);
    ponyMain.rotation.x = Math.PI + 0.28;
    hair.add(ponyMain);

    const ponyTip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.34, 8), hairMat);
    ponyTip.position.set(0, -0.14, -0.34);
    ponyTip.rotation.x = Math.PI + 0.14;
    hair.add(ponyTip);
  } else if (style === 'twin_tails') {
    // Cute parted bangs + dual ribboned twin-tails
    for (let i = -1; i <= 1; i++) {
      addLock(i * 0.062, 0.37, 0.15, -0.3, i * 0.2, i * 0.1, 0.048, 0.16);
    }
    for (const side of [-1, 1]) {
      const tie = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.016, 6, 12), ribbonMat);
      tie.position.set(side * 0.2, 0.31, -0.06);
      tie.rotation.y = side * 0.8;
      hair.add(tie);

      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.52, 9), hairMat);
      tail.position.set(side * 0.25, 0.09, -0.11);
      tail.rotation.x = Math.PI + 0.14;
      tail.rotation.z = side * 0.24;
      hair.add(tail);
    }
  } else if (style === 'braided_crown') {
    // Crown braid ring + trailing back braid
    const braidCrown = new THREE.Mesh(
      new THREE.TorusGeometry(0.185, 0.036, 8, 20),
      hairMat,
    );
    braidCrown.position.set(0, 0.34, 0.01);
    braidCrown.rotation.x = Math.PI / 2 - 0.22;
    hair.add(braidCrown);

    for (const side of [-1, 1]) {
      addLock(side * 0.07, 0.35, 0.15, -0.3, side * 0.2, -side * 0.22, 0.046, 0.16);
    }

    for (let b = 0; b < 4; b++) {
      const bead = new THREE.Mesh(new THREE.SphereGeometry(0.052 - b * 0.007, 8, 8), hairMat);
      bead.position.set(0, 0.16 - b * 0.085, -0.2 - b * 0.015);
      hair.add(bead);
    }
  } else {
    // wind_bob: asymmetrical swept fringe + lush bob silhouette
    for (let i = -2; i <= 2; i++) {
      addLock(i * 0.052, 0.36, 0.145, -0.35, i * 0.15, -0.22, 0.05, 0.19);
    }
    for (const side of [-1, 1]) {
      const sideCurl = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.18, 6, 8), hairMat);
      sideCurl.position.set(side * 0.175, 0.14, 0.0);
      sideCurl.rotation.z = -side * 0.15;
      hair.add(sideCurl);
    }
  }

  return hair;
}

/**
 * Builds visual 3D Weapon Mesh into the weaponMount slot based on equipped item (or class default).
 */
export function populateWeaponMount(
  mount: THREE.Group,
  weaponItemId: string | null,
  avatarId: AvatarId,
  fallbackGlowHex: number,
  fallbackTrimHex: number,
) {
  while (mount.children.length > 0) {
    const child = mount.children[0];
    mount.remove(child);
    child.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.geometry?.dispose();
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        mats.forEach((mat) => mat?.dispose());
      }
    });
  }

  const item = getItemById(weaponItemId);
  const kind =
    item?.visual?.weaponKind ??
    (avatarId === 'runic_arcanist'
      ? 'staff'
      : avatarId === 'shadow_blade'
        ? 'dagger'
        : 'sword');
  const primaryHex = item?.visual?.primaryHex ?? 0xdbe4ee;
  const accentHex = item?.visual?.accentHex ?? fallbackTrimHex;
  const glowHex = item?.visual?.glowHex ?? fallbackGlowHex;

  const gripMat = new THREE.MeshStandardMaterial({
    color: 0x2c221c,
    roughness: 0.78,
    metalness: 0.1,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    metalness: 0.88,
    roughness: 0.22,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: glowHex,
    emissive: glowHex,
    emissiveIntensity: 1.5,
    metalness: 0.2,
    roughness: 0.15,
  });

  if (kind === 'staff') {
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.032, 1.48, 8),
      new THREE.MeshStandardMaterial({
        color: primaryHex,
        roughness: 0.45,
        metalness: 0.35,
      }),
    );
    shaft.position.y = 0.48;
    mount.add(shaft);

    const cradle = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.02, 8, 18), trimMat);
    cradle.position.y = 1.28;
    mount.add(cradle);

    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), glowMat);
    crystal.scale.set(0.85, 1.4, 0.85);
    crystal.position.y = 1.28;
    mount.add(crystal);

    const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), trimMat);
    pommel.position.y = -0.26;
    mount.add(pommel);
  } else {
    // Sword / Greatsword / Dagger
    const isGreat = kind === 'greatsword';
    const isDagger = kind === 'dagger';
    const bladeLen = isGreat ? 1.18 : isDagger ? 0.78 : 0.98;
    const halfW = isGreat ? 0.056 : isDagger ? 0.034 : 0.044;

    const grip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.026, isGreat ? 0.28 : 0.22, 8),
      gripMat,
    );
    mount.add(grip);

    const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.042, 0), trimMat);
    pommel.position.y = isGreat ? -0.15 : -0.12;
    mount.add(pommel);

    const guard = new THREE.Mesh(
      new THREE.BoxGeometry(isGreat ? 0.34 : 0.26, 0.042, 0.065),
      trimMat,
    );
    guard.position.y = isGreat ? 0.14 : 0.11;
    mount.add(guard);

    const guardGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), glowMat);
    guardGem.position.set(0, guard.position.y, 0.036);
    mount.add(guardGem);

    const shape = new THREE.Shape();
    shape.moveTo(-halfW, 0);
    shape.lineTo(halfW, 0);
    shape.lineTo(halfW * 0.78, bladeLen * 0.8);
    shape.lineTo(0, bladeLen);
    shape.lineTo(-halfW * 0.78, bladeLen * 0.8);
    shape.closePath();

    const bladeGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.018,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.006,
      bevelSegments: 1,
    });
    bladeGeo.translate(0, guard.position.y + 0.02, -0.009);

    const blade = new THREE.Mesh(
      bladeGeo,
      new THREE.MeshPhysicalMaterial({
        color: primaryHex,
        emissive: glowHex,
        emissiveIntensity: 0.55,
        metalness: 0.8,
        roughness: 0.18,
        clearcoat: 0.5,
      }),
    );
    mount.add(blade);
  }

  setShadows(mount, true, true);
}

/**
 * Populates optional 3D Helmet/Crown/Diadem onto the head's helmetMount.
 */
export function populateHelmetMount(
  mount: THREE.Group,
  helmetItemId: string | null,
  fallbackTrimHex: number,
  fallbackGlowHex: number,
) {
  while (mount.children.length > 0) {
    const child = mount.children[0];
    mount.remove(child);
    child.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.geometry?.dispose();
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        mats.forEach((mat) => mat?.dispose());
      }
    });
  }

  const item = getItemById(helmetItemId);
  if (!item) return;

  const primaryHex = item.visual?.primaryHex ?? 0xcbd5e1;
  const accentHex = item.visual?.accentHex ?? fallbackTrimHex;
  const glowHex = item.visual?.glowHex ?? fallbackGlowHex;

  const metalMat = new THREE.MeshPhysicalMaterial({
    color: primaryHex,
    metalness: 0.85,
    roughness: 0.22,
    clearcoat: 0.4,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    metalness: 0.9,
    roughness: 0.2,
  });
  const gemMat = new THREE.MeshStandardMaterial({
    color: glowHex,
    emissive: glowHex,
    emissiveIntensity: 1.6,
  });

  if (item.id === 'helm_arcane_crown') {
    const crown = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.018, 6, 18), trimMat);
    crown.rotation.x = Math.PI / 2 - 0.1;
    crown.position.set(0, 0.35, 0.02);
    mount.add(crown);

    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.042, 0), gemMat);
    gem.position.set(0, 0.38, 0.21);
    mount.add(gem);
  } else if (item.id === 'helm_knight_crest') {
    // Open-face knight brow guard + crest so anime eyes remain visible!
    const brow = new THREE.Mesh(
      new THREE.TorusGeometry(0.205, 0.028, 8, 20, Math.PI * 1.15),
      metalMat,
    );
    brow.rotation.x = Math.PI / 2 + 0.15;
    brow.rotation.z = -Math.PI * 0.075;
    brow.position.set(0, 0.33, 0.02);
    mount.add(brow);

    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.18, 5), trimMat);
      wing.position.set(side * 0.2, 0.38, 0.01);
      wing.rotation.z = -side * 0.45;
      mount.add(wing);
    }

    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.11, 0.26), trimMat);
    crest.position.set(0, 0.45, -0.02);
    mount.add(crest);
  } else {
    // Circlet / headband
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.016, 6, 18), metalMat);
    band.rotation.x = Math.PI / 2 - 0.12;
    band.position.set(0, 0.335, 0.02);
    mount.add(band);

    const emblem = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.036, 0.02), trimMat);
    emblem.position.set(0, 0.355, 0.2);
    mount.add(emblem);
  }

  setShadows(mount, true, true);
}

/**
 * Full High-Craft Stylized 3D Anime/RPG Character Builder.
 * Supports Male & Female anatomy, modeled hair styles, detailed facial textures,
 * proportional hands & boots, and live equipped 3D gear!
 */
export function createStylizedHeroCharacter(
  textures: TextureBundle,
  customization: PlayerCustomization = DEFAULT_CUSTOMIZATION,
  equipped?: EquippedGear,
): ProceduralCharacterRig {
  const skin = getSkinConfig(customization.skinId);
  const resolvedAvatar =
    customization.avatarId === 'custom_glb' ? 'guardian' : customization.avatarId;
  const gender = customization.gender;

  // Equipped item visual overrides
  const eqArmor = getItemById(equipped?.armor);
  const eqBoots = getItemById(equipped?.boots);
  const eqGloves = getItemById(equipped?.gloves);
  const eqRing = getItemById(equipped?.ring);

  const armorHex = eqArmor?.visual?.primaryHex ?? skin.armorHex;
  const trimHex = eqArmor?.visual?.accentHex ?? new THREE.Color(customization.accessoryAccentHex).getHex();
  const glowHex = eqArmor?.visual?.glowHex ?? skin.glowHex;
  const capeHex = new THREE.Color(customization.capeColorHex).getHex();
  const bootHex = eqBoots?.visual?.primaryHex ?? skin.leatherHex;
  const gloveHex = eqGloves?.visual?.primaryHex ?? armorHex;

  const group = new THREE.Group();
  group.name = `StylizedHero_${resolvedAvatar}_${gender}`;

  const skinMat = new THREE.MeshStandardMaterial({
    color: customization.skinToneHex,
    roughness: 0.65,
    metalness: 0.02,
  });

  const armorMat = new THREE.MeshPhysicalMaterial({
    color: armorHex,
    map: textures.armorAlbedo,
    metalness: skin.metalness * 0.88,
    roughness: skin.roughness,
    clearcoat: 0.32,
  });

  const tunicMat = new THREE.MeshStandardMaterial({
    color: skin.tunicHex,
    roughness: 0.82,
    metalness: 0.05,
  });

  const trimMat = new THREE.MeshStandardMaterial({
    color: trimHex,
    metalness: 0.88,
    roughness: 0.22,
  });

  const leatherMat = new THREE.MeshStandardMaterial({
    color: bootHex,
    roughness: 0.74,
    metalness: 0.1,
  });

  const gloveMat = new THREE.MeshStandardMaterial({
    color: gloveHex,
    roughness: 0.45,
    metalness: 0.55,
  });

  const capeMat = new THREE.MeshStandardMaterial({
    color: capeHex,
    roughness: 0.86,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });

  const hairMat = new THREE.MeshPhysicalMaterial({
    color: customization.hairColorHex,
    roughness: 0.4,
    metalness: 0.06,
    clearcoat: 0.36,
    clearcoatRoughness: 0.38,
    sheen: 0.45,
    sheenRoughness: 0.5,
  });

  const glowMat = new THREE.MeshStandardMaterial({
    color: glowHex,
    emissive: glowHex,
    emissiveIntensity: 1.75,
    roughness: 0.15,
  });

  group.add(makeContactShadowMesh(textures, 0.65));

  // ================= LEGS & SCULPTED BOOTS (hip y = 0.86) =================
  const isFemale = gender === 'female';
  const legSpread = isFemale ? 0.125 : 0.145;

  const makeLeg = (xOffset: number): THREE.Group => {
    const leg = new THREE.Group();
    leg.position.set(xOffset, 0.86, 0);

    const thigh = new THREE.Mesh(
      new THREE.CapsuleGeometry(isFemale ? 0.078 : 0.088, 0.25, 6, 10),
      isFemale ? skinMat : tunicMat,
    );
    thigh.position.y = -0.21;
    leg.add(thigh);

    // Knee pad
    const knee = new THREE.Mesh(
      new THREE.SphereGeometry(isFemale ? 0.072 : 0.082, 8, 8),
      armorMat,
    );
    knee.position.set(0, -0.39, 0.025);
    knee.scale.set(1, 0.85, 0.85);
    leg.add(knee);

    // Boot shaft / shin greave
    const shin = new THREE.Mesh(
      new THREE.CylinderGeometry(isFemale ? 0.076 : 0.086, 0.066, 0.34, 10),
      resolvedAvatar === 'runic_arcanist' ? leatherMat : armorMat,
    );
    shin.position.y = -0.57;
    leg.add(shin);

    const bootCuff = new THREE.Mesh(
      new THREE.TorusGeometry(isFemale ? 0.078 : 0.088, 0.015, 6, 14),
      trimMat,
    );
    bootCuff.rotation.x = Math.PI / 2;
    bootCuff.position.y = -0.43;
    leg.add(bootCuff);

    // Sculpted Boot Foot (arch + toe cap + sole)
    const footBody = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.062, 0.12, 6, 10),
      leatherMat,
    );
    footBody.rotation.x = Math.PI / 2;
    footBody.position.set(0, -0.785, 0.055);
    footBody.scale.set(1.05, 1, 0.85);
    leg.add(footBody);

    const sole = new THREE.Mesh(
      new THREE.BoxGeometry(0.125, 0.032, 0.24),
      new THREE.MeshStandardMaterial({ color: 0x161922, roughness: 0.9 }),
    );
    sole.position.set(0, -0.84, 0.05);
    leg.add(sole);

    return leg;
  };

  const leftLeg = makeLeg(-legSpread);
  const rightLeg = makeLeg(legSpread);
  group.add(leftLeg, rightLeg);

  // ================= SCULPTED TORSO (y = 0.88) =================
  const torso = new THREE.Group();
  torso.position.set(0, 0.88, 0);
  group.add(torso);

  // Waist & sculpted pelvis/belt
  const waist = new THREE.Mesh(
    new THREE.CylinderGeometry(isFemale ? 0.15 : 0.19, isFemale ? 0.18 : 0.2, 0.16, 12),
    tunicMat,
  );
  waist.scale.set(1.08, 1, 0.78);
  waist.position.y = 0.08;
  torso.add(waist);

  const belt = new THREE.Mesh(
    new THREE.CylinderGeometry(isFemale ? 0.168 : 0.205, isFemale ? 0.175 : 0.21, 0.075, 14),
    leatherMat,
  );
  belt.scale.set(1.1, 1, 0.82);
  belt.position.y = 0.05;
  torso.add(belt);

  const buckle = new THREE.Mesh(new THREE.OctahedronGeometry(0.048, 0), trimMat);
  buckle.scale.set(1.1, 1, 0.55);
  buckle.position.set(0, 0.055, isFemale ? 0.15 : 0.175);
  torso.add(buckle);

  // Belt adventurer pouch & side scabbard accent
  const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.085, 0.055), leatherMat);
  pouch.position.set(isFemale ? 0.175 : 0.21, 0.03, 0.05);
  pouch.rotation.z = -0.1;
  torso.add(pouch);

  const pouchClasp = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.022, 0.015), trimMat);
  pouchClasp.position.set(isFemale ? 0.18 : 0.215, 0.045, 0.08);
  torso.add(pouchClasp);

  // Chest / Armor silhouette
  const chestProfile = new THREE.Shape();
  const halfShoulder = isFemale ? 0.205 : 0.25;
  const halfWaist = isFemale ? 0.145 : 0.185;
  chestProfile.moveTo(-halfWaist, 0);
  chestProfile.lineTo(halfWaist, 0);
  chestProfile.lineTo(halfShoulder, 0.33);
  chestProfile.lineTo(halfShoulder * 0.62, 0.44);
  chestProfile.lineTo(-halfShoulder * 0.62, 0.44);
  chestProfile.lineTo(-halfShoulder, 0.33);
  chestProfile.closePath();

  const chestGeo = new THREE.ExtrudeGeometry(chestProfile, {
    depth: isFemale ? 0.18 : 0.22,
    bevelEnabled: true,
    bevelThickness: 0.036,
    bevelSize: 0.032,
    bevelSegments: 2,
  });
  chestGeo.center();

  const chestMesh = new THREE.Mesh(
    chestGeo,
    resolvedAvatar === 'runic_arcanist' ? tunicMat : armorMat,
  );
  chestMesh.position.set(0, 0.31, 0);
  torso.add(chestMesh);

  // Sculpted armor collar rim around base of neck
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(isFemale ? 0.11 : 0.125, 0.022, 6, 16),
    trimMat,
  );
  collar.rotation.x = Math.PI / 2 + 0.18;
  collar.position.set(0, 0.54, 0.01);
  torso.add(collar);

  // Chest Rune Core / Sash Crest
  const chestCrest = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), glowMat);
  chestCrest.scale.set(0.85, 1.2, 0.5);
  chestCrest.position.set(0, 0.34, isFemale ? 0.13 : 0.15);
  torso.add(chestCrest);

  // Battle Skirt / Coat Tail
  const skirt = new THREE.Mesh(
    new THREE.CylinderGeometry(
      isFemale ? 0.185 : 0.21,
      isFemale ? 0.33 : 0.29,
      resolvedAvatar === 'runic_arcanist' ? 0.42 : isFemale ? 0.29 : 0.26,
      14,
      1,
      true,
    ),
    tunicMat,
  );
  skirt.position.set(0, resolvedAvatar === 'runic_arcanist' ? -0.15 : -0.09, 0);
  torso.add(skirt);

  // Flowing Cape
  const capeGeo =
    resolvedAvatar === 'shadow_blade'
      ? new THREE.PlaneGeometry(0.38, 0.9, 4, 6)
      : new THREE.PlaneGeometry(0.56, 0.88, 5, 6);
  capeGeo.translate(0, -0.44, 0);
  const cape = new THREE.Mesh(capeGeo, capeMat);
  cape.position.set(0, 0.51, -0.145);
  cape.rotation.x = 0.16;
  torso.add(cape);

  // ================= SCULPTED ANIME HEAD & FACE =================
  const head = new THREE.Group();
  head.position.set(0, 0.56, 0);
  torso.add(head);

  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.064, 0.076, 0.12, 10),
    skinMat,
  );
  neck.position.y = 0.04;
  head.add(neck);

  // Sculpted anime face cranium with V-tapered chin
  const faceGeo = new THREE.SphereGeometry(0.188, 24, 20);
  const posAttr = faceGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vy = posAttr.getY(i);
    const vz = posAttr.getZ(i);
    // Taper lower jawline slightly for anime silhouette
    if (vy < 0) {
      const t = Math.min(1, -vy / 0.188);
      posAttr.setX(i, vx * (1 - t * 0.24));
      posAttr.setZ(i, vz * (1 - t * 0.16));
      posAttr.setY(i, vy * 1.06);
    }
  }
  faceGeo.computeVertexNormals();

  const faceTex = createAnimeFaceTexture(
    customization.skinToneHex,
    customization.eyeColorHex,
    customization.hairColorHex,
    gender,
  );
  const faceMat = new THREE.MeshStandardMaterial({
    map: faceTex,
    roughness: 0.62,
    metalness: 0.02,
  });

  const headMesh = new THREE.Mesh(faceGeo, faceMat);
  headMesh.position.y = 0.24;
  // Rotate -PI/2 around Y so SphereGeometry UV u=0.5 (the painted face) points to +Z!
  headMesh.rotation.y = -Math.PI / 2;
  head.add(headMesh);

  // Ears & subtle sculpted nose bridge
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), skinMat);
    ear.scale.set(0.48, 1.15, 0.72);
    ear.position.set(side * 0.182, 0.22, -0.01);
    head.add(ear);
  }
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.042, 4), skinMat);
  nose.rotation.x = Math.PI * 0.35;
  nose.position.set(0, 0.215, 0.185);
  head.add(nose);

  // Blinking eyelid strips (scaled Y from 0.01 -> 1.0 briefly during idle blink)
  const eyelids: THREE.Mesh[] = [];
  for (const side of [-1, 1]) {
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.045, 0.02), skinMat);
    lid.position.set(side * 0.06, 0.245, 0.175);
    lid.scale.y = 0.02;
    lid.visible = false;
    head.add(lid);
    eyelids.push(lid);
  }

  // Modeled 3D Anime Hair Style
  const hairGroup = buildHairGroup(customization.hairStyle, hairMat, capeMat);
  head.add(hairGroup);

  // Helmet / Crown Mount
  const helmetMount = new THREE.Group();
  head.add(helmetMount);
  populateHelmetMount(helmetMount, equipped?.helmet ?? null, trimHex, glowHex);

  // ================= ARMS, GAUNTLETS & HANDS =================
  const shoulderX = isFemale ? 0.285 : 0.335;

  const makeArm = (side: -1 | 1): THREE.Group => {
    const arm = new THREE.Group();
    arm.position.set(side * shoulderX, 0.47, 0);

    // Sculpted Pauldron / Shoulder Guard + Trim Rim
    if (resolvedAvatar === 'guardian') {
      const pauldron = new THREE.Mesh(
        new THREE.SphereGeometry(isFemale ? 0.115 : 0.135, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6),
        armorMat,
      );
      pauldron.rotation.z = -side * 0.32;
      pauldron.position.y = 0.02;
      arm.add(pauldron);

      const pauldronTrim = new THREE.Mesh(
        new THREE.TorusGeometry(isFemale ? 0.112 : 0.132, 0.014, 6, 14),
        trimMat,
      );
      pauldronTrim.rotation.x = Math.PI / 2;
      pauldronTrim.rotation.y = side * 0.32;
      pauldronTrim.position.set(side * 0.015, -0.02, 0);
      arm.add(pauldronTrim);
    } else {
      const capPad = new THREE.Mesh(
        new THREE.SphereGeometry(0.088, 10, 8),
        resolvedAvatar === 'runic_arcanist' ? tunicMat : armorMat,
      );
      capPad.scale.set(1.1, 0.78, 0.95);
      arm.add(capPad);
    }

    const upperArm = new THREE.Mesh(
      new THREE.CapsuleGeometry(isFemale ? 0.056 : 0.066, 0.19, 6, 8),
      tunicMat,
    );
    upperArm.position.y = -0.15;
    arm.add(upperArm);

    const forearm = new THREE.Mesh(
      new THREE.CylinderGeometry(isFemale ? 0.058 : 0.068, 0.048, 0.22, 8),
      gloveMat,
    );
    forearm.position.y = -0.35;
    arm.add(forearm);

    // Sculpted 3D Hand (palm + thumb + fingers)
    const hand = new THREE.Group();
    hand.position.set(0, -0.49, 0.01);
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.046, 8, 8), gloveMat);
    palm.scale.set(0.85, 1.15, 0.72);
    hand.add(palm);

    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.032, 4, 6), gloveMat);
    thumb.position.set(-side * 0.036, -0.01, 0.024);
    thumb.rotation.z = side * 0.45;
    hand.add(thumb);
    arm.add(hand);

    if (side === 1 && eqRing) {
      const auraRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.064, 0.01, 6, 14),
        glowMat,
      );
      auraRing.rotation.x = Math.PI / 2;
      auraRing.position.set(0, -0.44, 0);
      arm.add(auraRing);
    }

    return arm;
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  torso.add(leftArm, rightArm);

  // Offhand Shield / Buckler / Arcane Ward attached to Left Forearm
  const shieldGroup = new THREE.Group();
  shieldGroup.position.set(-0.075, -0.36, 0.05);
  shieldGroup.rotation.y = -Math.PI / 2;
  leftArm.add(shieldGroup);

  if (resolvedAvatar === 'guardian') {
    const shieldBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.22, 0.045, 6),
      armorMat,
    );
    shieldBase.rotation.x = Math.PI / 2;
    shieldGroup.add(shieldBase);

    const shieldBoss = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), trimMat);
    shieldBoss.position.z = 0.028;
    shieldGroup.add(shieldBoss);
  } else if (resolvedAvatar === 'shadow_blade') {
    const buckler = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.13, 0.036, 8),
      armorMat,
    );
    buckler.rotation.x = Math.PI / 2;
    shieldGroup.add(buckler);
  } else {
    const wardRing = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.02, 6, 18), glowMat);
    shieldGroup.add(wardRing);
  }

  // Right-Hand Weapon Mount
  const weaponMount = new THREE.Group();
  weaponMount.position.set(0, -0.5, 0.04);
  weaponMount.rotation.x = Math.PI / 2.15;
  rightArm.add(weaponMount);

  populateWeaponMount(
    weaponMount,
    equipped?.weapon ?? null,
    resolvedAvatar,
    glowHex,
    trimHex,
  );

  // Placeholder dummy reference for legacy swordBlade field
  const dummyBlade = new THREE.Mesh(
    new THREE.BoxGeometry(0.01, 0.01, 0.01),
    glowMat,
  );
  dummyBlade.visible = false;
  weaponMount.add(dummyBlade);

  setShadows(group, true, true);

  return {
    group,
    torso,
    head,
    cape,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    swordGroup: weaponMount,
    swordBlade: dummyBlade,
    shieldGroup,
    weaponMount,
    helmetMount,
    eyelids,
  };
}

/**
 * Stylized Village NPC mesh builder using the same anime face/hair/clothing system.
 */
export function createStylizedNpcCharacter(
  textures: TextureBundle,
  options: {
    robeHex: number;
    accentHex: number;
    hairHex: number;
    gender: CharacterGender;
    hairStyle: HairStyleId;
    marker: 'none' | 'available' | 'turnin';
    role: 'quest' | 'merchant' | 'mentor';
  },
): {
  group: THREE.Group;
  markerMesh: THREE.Group;
  setMarker: (marker: 'none' | 'available' | 'turnin') => void;
} {
  const npcCustom: PlayerCustomization = {
    ...DEFAULT_CUSTOMIZATION,
    gender: options.gender,
    hairStyle: options.hairStyle,
    hairColorHex: `#${options.hairHex.toString(16).padStart(6, '0')}`,
    capeColorHex: `#${options.robeHex.toString(16).padStart(6, '0')}`,
    accessoryAccentHex: `#${options.accentHex.toString(16).padStart(6, '0')}`,
    avatarId: options.role === 'mentor' ? 'runic_arcanist' : 'guardian',
  };

  const rig = createStylizedHeroCharacter(textures, npcCustom);
  rig.weaponMount.visible = false;
  rig.shieldGroup.visible = false;

  // Floating 3D Quest / Shop Beacon above NPC head
  const markerMesh = new THREE.Group();
  markerMesh.position.y = 2.42;

  const markerMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.8,
    roughness: 0.2,
  });

  const bar = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), markerMat);
  bar.scale.set(0.75, 1.55, 0.75);
  bar.position.y = 0.14;
  markerMesh.add(bar);

  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), markerMat);
  dot.position.y = -0.08;
  markerMesh.add(dot);

  rig.group.add(markerMesh);

  const setMarker = (m: 'none' | 'available' | 'turnin') => {
    if (m === 'none') {
      markerMesh.visible = options.role === 'merchant';
      if (options.role === 'merchant') {
        markerMat.color.setHex(0x34d399);
        markerMat.emissive.setHex(0x10b981);
      }
      return;
    }
    markerMesh.visible = true;
    if (m === 'turnin') {
      markerMat.color.setHex(0x38bdf8);
      markerMat.emissive.setHex(0x0284c7);
    } else {
      markerMat.color.setHex(0xfbbf24);
      markerMat.emissive.setHex(0xf59e0b);
    }
  };

  setMarker(options.marker);

  return { group: rig.group, markerMesh, setMarker };
}
