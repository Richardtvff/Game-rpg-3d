import * as THREE from 'three';

export interface TextureBundle {
  terrainAlbedo: THREE.CanvasTexture;
  terrainBump: THREE.CanvasTexture;
  stoneAlbedo: THREE.CanvasTexture;
  stoneRoughness: THREE.CanvasTexture;
  barkAlbedo: THREE.CanvasTexture;
  armorAlbedo: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  slashArc: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('2D canvas context unavailable');
  }
  return [canvas, ctx];
}

// Deterministic pseudo-random helper for crisp procedural surface grain
function hash2d(x: number, y: number, seed = 42): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

export function createProceduralTextures(maxAnisotropy: number): TextureBundle {
  const aniso = Math.min(Math.max(maxAnisotropy, 1), 8);

  // 1. Highland Grass & Mossy Earth Albedo + Bump
  const [tCanvas, tCtx] = makeCanvas(512, 512);
  const [tbCanvas, tbCtx] = makeCanvas(512, 512);

  tCtx.fillStyle = '#334d36';
  tCtx.fillRect(0, 0, 512, 512);
  tbCtx.fillStyle = '#808080';
  tbCtx.fillRect(0, 0, 512, 512);

  // Soft mossy patches
  for (let i = 0; i < 420; i++) {
    const x = hash2d(i, 1, 7) * 512;
    const y = hash2d(i, 2, 13) * 512;
    const r = 10 + hash2d(i, 3, 19) * 34;
    const shade = hash2d(i, 4, 29);
    tCtx.fillStyle =
      shade > 0.65
        ? 'rgba(72, 107, 62, 0.28)'
        : shade > 0.3
          ? 'rgba(42, 68, 45, 0.25)'
          : 'rgba(66, 61, 47, 0.22)';
    tCtx.beginPath();
    tCtx.arc(x, y, r, 0, Math.PI * 2);
    tCtx.fill();

    const bumpVal = Math.floor(110 + shade * 55);
    tbCtx.fillStyle = `rgba(${bumpVal},${bumpVal},${bumpVal},0.3)`;
    tbCtx.beginPath();
    tbCtx.arc(x, y, r * 0.85, 0, Math.PI * 2);
    tbCtx.fill();
  }

  // Fine grass blade strokes
  for (let i = 0; i < 3200; i++) {
    const x = hash2d(i, 5, 31) * 512;
    const y = hash2d(i, 6, 37) * 512;
    const h = 3 + hash2d(i, 7, 41) * 6;
    const lean = (hash2d(i, 8, 43) - 0.5) * 4;
    tCtx.strokeStyle =
      hash2d(i, 9, 47) > 0.5 ? 'rgba(95, 132, 74, 0.36)' : 'rgba(28, 44, 30, 0.35)';
    tCtx.lineWidth = 1.2;
    tCtx.beginPath();
    tCtx.moveTo(x, y);
    tCtx.lineTo(x + lean, y - h);
    tCtx.stroke();

    tbCtx.strokeStyle = 'rgba(220,220,220,0.22)';
    tbCtx.lineWidth = 1;
    tbCtx.beginPath();
    tbCtx.moveTo(x, y);
    tbCtx.lineTo(x + lean, y - h);
    tbCtx.stroke();
  }

  const terrainAlbedo = new THREE.CanvasTexture(tCanvas);
  terrainAlbedo.colorSpace = THREE.SRGBColorSpace;
  terrainAlbedo.wrapS = THREE.RepeatWrapping;
  terrainAlbedo.wrapT = THREE.RepeatWrapping;
  terrainAlbedo.repeat.set(18, 18);
  terrainAlbedo.anisotropy = aniso;

  const terrainBump = new THREE.CanvasTexture(tbCanvas);
  terrainBump.wrapS = THREE.RepeatWrapping;
  terrainBump.wrapT = THREE.RepeatWrapping;
  terrainBump.repeat.set(18, 18);
  terrainBump.anisotropy = aniso;

  // 2. Ancient Carved Stone & Rune Masonry Albedo + Roughness
  const [sCanvas, sCtx] = makeCanvas(512, 512);
  const [srCanvas, srCtx] = makeCanvas(512, 512);

  sCtx.fillStyle = '#5b636e';
  sCtx.fillRect(0, 0, 512, 512);
  srCtx.fillStyle = '#c8c8c8';
  srCtx.fillRect(0, 0, 512, 512);

  // Masonry blocks
  const rows = 4;
  const rowH = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const cols = r % 2 === 0 ? 4 : 3;
    const colW = 512 / cols;
    const offset = r % 2 === 0 ? 0 : colW * 0.45;
    for (let c = -1; c <= cols; c++) {
      const bx = c * colW + offset;
      const by = r * rowH;
      const tone = 78 + Math.floor(hash2d(r, c, 91) * 26);
      sCtx.fillStyle = `rgb(${tone}, ${tone + 5}, ${tone + 12})`;
      sCtx.fillRect(bx + 3, by + 3, colW - 6, rowH - 6);

      const roughTone = 175 + Math.floor(hash2d(r, c, 101) * 55);
      srCtx.fillStyle = `rgb(${roughTone},${roughTone},${roughTone})`;
      srCtx.fillRect(bx + 3, by + 3, colW - 6, rowH - 6);
    }
  }

  // Weathering & moss speckles on stone
  for (let i = 0; i < 1600; i++) {
    const x = hash2d(i, 1, 55) * 512;
    const y = hash2d(i, 2, 59) * 512;
    const sz = 1 + hash2d(i, 3, 61) * 3.5;
    const isMoss = hash2d(i, 4, 67) > 0.86;
    sCtx.fillStyle = isMoss
      ? 'rgba(65, 98, 62, 0.35)'
      : hash2d(i, 5, 71) > 0.5
        ? 'rgba(255,255,255,0.06)'
        : 'rgba(15,20,28,0.12)';
    sCtx.fillRect(x, y, sz, sz);
  }

  // Mortar lines
  sCtx.strokeStyle = 'rgba(25, 30, 38, 0.65)';
  sCtx.lineWidth = 4;
  for (let r = 0; r <= rows; r++) {
    sCtx.beginPath();
    sCtx.moveTo(0, r * rowH);
    sCtx.lineTo(512, r * rowH);
    sCtx.stroke();
  }

  const stoneAlbedo = new THREE.CanvasTexture(sCanvas);
  stoneAlbedo.colorSpace = THREE.SRGBColorSpace;
  stoneAlbedo.wrapS = THREE.RepeatWrapping;
  stoneAlbedo.wrapT = THREE.RepeatWrapping;
  stoneAlbedo.anisotropy = aniso;

  const stoneRoughness = new THREE.CanvasTexture(srCanvas);
  stoneRoughness.wrapS = THREE.RepeatWrapping;
  stoneRoughness.wrapT = THREE.RepeatWrapping;
  stoneRoughness.anisotropy = aniso;

  // 3. Tree Bark Texture
  const [bCanvas, bCtx] = makeCanvas(256, 256);
  bCtx.fillStyle = '#4a3525';
  bCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i++) {
    const x = hash2d(i, 1, 111) * 256;
    const y = hash2d(i, 2, 113) * 256;
    const h = 14 + hash2d(i, 3, 127) * 40;
    const w = 1.5 + hash2d(i, 4, 131) * 3.5;
    bCtx.fillStyle =
      hash2d(i, 5, 137) > 0.45 ? 'rgba(34, 22, 14, 0.55)' : 'rgba(98, 72, 52, 0.35)';
    bCtx.fillRect(x, y, w, h);
  }
  const barkAlbedo = new THREE.CanvasTexture(bCanvas);
  barkAlbedo.colorSpace = THREE.SRGBColorSpace;
  barkAlbedo.wrapS = THREE.RepeatWrapping;
  barkAlbedo.wrapT = THREE.RepeatWrapping;
  barkAlbedo.anisotropy = aniso;

  // 4. Brushed Steel / Armor Texture
  const [aCanvas, aCtx] = makeCanvas(256, 256);
  aCtx.fillStyle = '#9aa7b8';
  aCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    const alpha = 0.05 + hash2d(y, 1, 201) * 0.14;
    aCtx.fillStyle =
      hash2d(y, 2, 211) > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(20,30,45,${alpha})`;
    aCtx.fillRect(0, y, 256, 1.5);
  }
  const armorAlbedo = new THREE.CanvasTexture(aCanvas);
  armorAlbedo.colorSpace = THREE.SRGBColorSpace;
  armorAlbedo.wrapS = THREE.RepeatWrapping;
  armorAlbedo.wrapT = THREE.RepeatWrapping;
  armorAlbedo.anisotropy = aniso;

  // 5. Soft Radial Contact Shadow Texture
  const [cCanvas, cCtx] = makeCanvas(128, 128);
  const grad = cCtx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, 'rgba(5, 8, 15, 0.65)');
  grad.addColorStop(0.55, 'rgba(5, 8, 15, 0.28)');
  grad.addColorStop(1, 'rgba(5, 8, 15, 0)');
  cCtx.fillStyle = grad;
  cCtx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(cCanvas);
  contactShadow.colorSpace = THREE.SRGBColorSpace;

  // 6. Sword Slash Arc Texture
  const [slCanvas, slCtx] = makeCanvas(256, 256);
  slCtx.clearRect(0, 0, 256, 256);
  slCtx.save();
  slCtx.translate(128, 128);
  const arcGrad = slCtx.createRadialGradient(0, 0, 56, 0, 0, 120);
  arcGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
  arcGrad.addColorStop(0.55, 'rgba(56, 189, 248, 0.55)');
  arcGrad.addColorStop(0.85, 'rgba(224, 242, 254, 0.95)');
  arcGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
  slCtx.fillStyle = arcGrad;
  slCtx.beginPath();
  slCtx.arc(0, 0, 120, -Math.PI * 0.65, Math.PI * 0.55);
  slCtx.arc(0, 0, 58, Math.PI * 0.55, -Math.PI * 0.65, true);
  slCtx.closePath();
  slCtx.fill();
  slCtx.restore();
  const slashArc = new THREE.CanvasTexture(slCanvas);
  slashArc.colorSpace = THREE.SRGBColorSpace;

  return {
    terrainAlbedo,
    terrainBump,
    stoneAlbedo,
    stoneRoughness,
    barkAlbedo,
    armorAlbedo,
    contactShadow,
    slashArc,
    dispose: () => {
      terrainAlbedo.dispose();
      terrainBump.dispose();
      stoneAlbedo.dispose();
      stoneRoughness.dispose();
      barkAlbedo.dispose();
      armorAlbedo.dispose();
      contactShadow.dispose();
      slashArc.dispose();
    },
  };
}
