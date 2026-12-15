import * as THREE from 'three';

export interface TextureBundle {
  terrainAlbedo: THREE.CanvasTexture;
  terrainBump: THREE.CanvasTexture;
  stoneAlbedo: THREE.CanvasTexture;
  stoneRoughness: THREE.CanvasTexture;
  barkAlbedo: THREE.CanvasTexture;
  armorAlbedo: THREE.CanvasTexture;
  woodPlankAlbedo: THREE.CanvasTexture;
  roofTileAlbedo: THREE.CanvasTexture;
  plasterAlbedo: THREE.CanvasTexture;
  cobbleAlbedo: THREE.CanvasTexture;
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

function hash2d(x: number, y: number, seed = 42): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

export function createProceduralTextures(
  maxAnisotropy: number,
  textureQuality: 'low' | 'high' = 'high',
): TextureBundle {
  const aniso = Math.min(Math.max(maxAnisotropy, 1), textureQuality === 'low' ? 2 : 8);
  const hiSize = textureQuality === 'low' ? 256 : 512;
  const midSize = textureQuality === 'low' ? 128 : 256;
  const hiScale = hiSize / 512;
  const midScale = midSize / 256;

  // 1. Highland Grass & Mossy Earth Albedo + Bump
  const [tCanvas, tCtx] = makeCanvas(hiSize, hiSize);
  const [tbCanvas, tbCtx] = makeCanvas(hiSize, hiSize);

  tCtx.fillStyle = '#334d36';
  tCtx.fillRect(0, 0, hiSize, hiSize);
  tbCtx.fillStyle = '#808080';
  tbCtx.fillRect(0, 0, hiSize, hiSize);

  const patchCount = textureQuality === 'low' ? 220 : 420;
  for (let i = 0; i < patchCount; i++) {
    const x = hash2d(i, 1, 7) * hiSize;
    const y = hash2d(i, 2, 13) * hiSize;
    const r = (10 + hash2d(i, 3, 19) * 34) * hiScale;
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

  const bladeCount = textureQuality === 'low' ? 1400 : 3200;
  for (let i = 0; i < bladeCount; i++) {
    const x = hash2d(i, 5, 31) * hiSize;
    const y = hash2d(i, 6, 37) * hiSize;
    const h = (3 + hash2d(i, 7, 41) * 6) * hiScale;
    const lean = (hash2d(i, 8, 43) - 0.5) * 4 * hiScale;
    tCtx.strokeStyle =
      hash2d(i, 9, 47) > 0.5 ? 'rgba(95, 132, 74, 0.36)' : 'rgba(28, 44, 30, 0.35)';
    tCtx.lineWidth = Math.max(0.8, 1.2 * hiScale);
    tCtx.beginPath();
    tCtx.moveTo(x, y);
    tCtx.lineTo(x + lean, y - h);
    tCtx.stroke();

    tbCtx.strokeStyle = 'rgba(220,220,220,0.22)';
    tbCtx.lineWidth = Math.max(0.7, hiScale);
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
  const [sCanvas, sCtx] = makeCanvas(hiSize, hiSize);
  const [srCanvas, srCtx] = makeCanvas(hiSize, hiSize);

  sCtx.fillStyle = '#5b636e';
  sCtx.fillRect(0, 0, hiSize, hiSize);
  srCtx.fillStyle = '#c8c8c8';
  srCtx.fillRect(0, 0, hiSize, hiSize);

  const rows = 4;
  const rowH = hiSize / rows;
  const pad = Math.max(1.5, 3 * hiScale);
  for (let r = 0; r < rows; r++) {
    const cols = r % 2 === 0 ? 4 : 3;
    const colW = hiSize / cols;
    const offset = r % 2 === 0 ? 0 : colW * 0.45;
    for (let c = -1; c <= cols; c++) {
      const bx = c * colW + offset;
      const by = r * rowH;
      const tone = 78 + Math.floor(hash2d(r, c, 91) * 26);
      sCtx.fillStyle = `rgb(${tone}, ${tone + 5}, ${tone + 12})`;
      sCtx.fillRect(bx + pad, by + pad, colW - pad * 2, rowH - pad * 2);

      const roughTone = 175 + Math.floor(hash2d(r, c, 101) * 55);
      srCtx.fillStyle = `rgb(${roughTone},${roughTone},${roughTone})`;
      srCtx.fillRect(bx + pad, by + pad, colW - pad * 2, rowH - pad * 2);
    }
  }

  const speckCount = textureQuality === 'low' ? 750 : 1600;
  for (let i = 0; i < speckCount; i++) {
    const x = hash2d(i, 1, 55) * hiSize;
    const y = hash2d(i, 2, 59) * hiSize;
    const sz = (1 + hash2d(i, 3, 61) * 3.5) * hiScale;
    const isMoss = hash2d(i, 4, 67) > 0.86;
    sCtx.fillStyle = isMoss
      ? 'rgba(65, 98, 62, 0.35)'
      : hash2d(i, 5, 71) > 0.5
        ? 'rgba(255,255,255,0.06)'
        : 'rgba(15,20,28,0.12)';
    sCtx.fillRect(x, y, sz, sz);
  }

  sCtx.strokeStyle = 'rgba(25, 30, 38, 0.65)';
  sCtx.lineWidth = Math.max(2, 4 * hiScale);
  for (let r = 0; r <= rows; r++) {
    sCtx.beginPath();
    sCtx.moveTo(0, r * rowH);
    sCtx.lineTo(hiSize, r * rowH);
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
  const [bCanvas, bCtx] = makeCanvas(midSize, midSize);
  bCtx.fillStyle = '#4a3525';
  bCtx.fillRect(0, 0, midSize, midSize);
  const barkLines = textureQuality === 'low' ? 220 : 420;
  for (let i = 0; i < barkLines; i++) {
    const x = hash2d(i, 1, 111) * midSize;
    const y = hash2d(i, 2, 113) * midSize;
    const h = (14 + hash2d(i, 3, 127) * 40) * midScale;
    const w = (1.5 + hash2d(i, 4, 131) * 3.5) * midScale;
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
  const [aCanvas, aCtx] = makeCanvas(midSize, midSize);
  aCtx.fillStyle = '#9aa7b8';
  aCtx.fillRect(0, 0, midSize, midSize);
  for (let y = 0; y < midSize; y += 2) {
    const alpha = 0.05 + hash2d(y, 1, 201) * 0.14;
    aCtx.fillStyle =
      hash2d(y, 2, 211) > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(20,30,45,${alpha})`;
    aCtx.fillRect(0, y, midSize, 1.5);
  }
  const armorAlbedo = new THREE.CanvasTexture(aCanvas);
  armorAlbedo.colorSpace = THREE.SRGBColorSpace;
  armorAlbedo.wrapS = THREE.RepeatWrapping;
  armorAlbedo.wrapT = THREE.RepeatWrapping;
  armorAlbedo.anisotropy = aniso;

  // 5. Medieval Wood Planks Albedo (for buildings, stalls, bridges, props)
  const [wCanvas, wCtx] = makeCanvas(midSize, midSize);
  wCtx.fillStyle = '#6d4c33';
  wCtx.fillRect(0, 0, midSize, midSize);
  const plankCount = 6;
  const plankH = midSize / plankCount;
  for (let p = 0; p < plankCount; p++) {
    const shade = Math.floor((hash2d(p, 3, 307) - 0.5) * 26);
    wCtx.fillStyle = `rgb(${108 + shade}, ${76 + Math.floor(shade * 0.7)}, ${50 + Math.floor(shade * 0.5)})`;
    wCtx.fillRect(0, p * plankH + 1, midSize, plankH - 2);
    // Wood grain streaks
    for (let g = 0; g < 18; g++) {
      const gy = p * plankH + hash2d(p, g, 311) * (plankH - 3);
      wCtx.fillStyle = g % 2 === 0 ? 'rgba(38, 22, 12, 0.24)' : 'rgba(155, 114, 78, 0.16)';
      wCtx.fillRect(0, gy, midSize, Math.max(1, 1.5 * midScale));
    }
    // Seam + nails
    wCtx.fillStyle = 'rgba(26, 16, 10, 0.7)';
    wCtx.fillRect(0, p * plankH, midSize, Math.max(1.5, 2.2 * midScale));
    const nailX = ((p % 2) * 0.4 + 0.18) * midSize;
    wCtx.fillStyle = '#2b2f38';
    wCtx.beginPath();
    wCtx.arc(nailX, p * plankH + plankH * 0.5, 2.2 * midScale, 0, Math.PI * 2);
    wCtx.fill();
  }
  const woodPlankAlbedo = new THREE.CanvasTexture(wCanvas);
  woodPlankAlbedo.colorSpace = THREE.SRGBColorSpace;
  woodPlankAlbedo.wrapS = THREE.RepeatWrapping;
  woodPlankAlbedo.wrapT = THREE.RepeatWrapping;
  woodPlankAlbedo.anisotropy = aniso;

  // 6. Terracotta / Slate Roof Shingles Albedo
  const [rCanvas, rCtx] = makeCanvas(midSize, midSize);
  rCtx.fillStyle = '#7c342b';
  rCtx.fillRect(0, 0, midSize, midSize);
  const tileRows = 6;
  const tileCols = 6;
  const tH = midSize / tileRows;
  const tW = midSize / tileCols;
  for (let tr = 0; tr < tileRows; tr++) {
    const off = (tr % 2) * (tW * 0.5);
    for (let tc = -1; tc <= tileCols; tc++) {
      const tx = tc * tW + off;
      const ty = tr * tH;
      const tone = Math.floor((hash2d(tr, tc, 401) - 0.5) * 28);
      rCtx.fillStyle = `rgb(${132 + tone}, ${56 + Math.floor(tone * 0.45)}, ${46 + Math.floor(tone * 0.35)})`;
      rCtx.fillRect(tx + 1.5, ty + 1.5, tW - 3, tH - 3);
      rCtx.fillStyle = 'rgba(30, 12, 10, 0.45)';
      rCtx.fillRect(tx, ty + tH - 2.5 * midScale, tW, 2.5 * midScale);
    }
  }
  const roofTileAlbedo = new THREE.CanvasTexture(rCanvas);
  roofTileAlbedo.colorSpace = THREE.SRGBColorSpace;
  roofTileAlbedo.wrapS = THREE.RepeatWrapping;
  roofTileAlbedo.wrapT = THREE.RepeatWrapping;
  roofTileAlbedo.anisotropy = aniso;

  // 7. Warm Medieval Lime Plaster Albedo
  const [pCanvas, pCtx] = makeCanvas(midSize, midSize);
  pCtx.fillStyle = '#e7dec9';
  pCtx.fillRect(0, 0, midSize, midSize);
  for (let i = 0; i < 320; i++) {
    const x = hash2d(i, 1, 503) * midSize;
    const y = hash2d(i, 2, 509) * midSize;
    const rad = (6 + hash2d(i, 3, 521) * 18) * midScale;
    pCtx.fillStyle =
      hash2d(i, 4, 523) > 0.5 ? 'rgba(255, 250, 238, 0.16)' : 'rgba(176, 158, 128, 0.14)';
    pCtx.beginPath();
    pCtx.arc(x, y, rad, 0, Math.PI * 2);
    pCtx.fill();
  }
  const plasterAlbedo = new THREE.CanvasTexture(pCanvas);
  plasterAlbedo.colorSpace = THREE.SRGBColorSpace;
  plasterAlbedo.wrapS = THREE.RepeatWrapping;
  plasterAlbedo.wrapT = THREE.RepeatWrapping;
  plasterAlbedo.anisotropy = aniso;

  // 8. Village Cobblestone Plaza Albedo
  const [cbCanvas, cbCtx] = makeCanvas(midSize, midSize);
  cbCtx.fillStyle = '#474f5c';
  cbCtx.fillRect(0, 0, midSize, midSize);
  const cRows = 6;
  const cCols = 6;
  const cH = midSize / cRows;
  const cW = midSize / cCols;
  for (let cr = 0; cr < cRows; cr++) {
    const off = (cr % 2) * (cW * 0.45);
    for (let cc = -1; cc <= cCols; cc++) {
      const cx = cc * cW + off + cW * 0.5;
      const cy = cr * cH + cH * 0.5;
      const tone = 92 + Math.floor(hash2d(cr, cc, 607) * 32);
      cbCtx.fillStyle = `rgb(${tone}, ${tone + 3}, ${tone + 9})`;
      cbCtx.beginPath();
      cbCtx.ellipse(cx, cy, cW * 0.42, cH * 0.4, 0, 0, Math.PI * 2);
      cbCtx.fill();
    }
  }
  const cobbleAlbedo = new THREE.CanvasTexture(cbCanvas);
  cobbleAlbedo.colorSpace = THREE.SRGBColorSpace;
  cobbleAlbedo.wrapS = THREE.RepeatWrapping;
  cobbleAlbedo.wrapT = THREE.RepeatWrapping;
  cobbleAlbedo.anisotropy = aniso;

  // 9. Soft Radial Contact Shadow Texture
  const [cCanvas, cCtx] = makeCanvas(128, 128);
  const grad = cCtx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, 'rgba(5, 8, 15, 0.65)');
  grad.addColorStop(0.55, 'rgba(5, 8, 15, 0.28)');
  grad.addColorStop(1, 'rgba(5, 8, 15, 0)');
  cCtx.fillStyle = grad;
  cCtx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(cCanvas);
  contactShadow.colorSpace = THREE.SRGBColorSpace;

  // 10. Sword Slash Arc Texture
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
    woodPlankAlbedo,
    roofTileAlbedo,
    plasterAlbedo,
    cobbleAlbedo,
    contactShadow,
    slashArc,
    dispose: () => {
      terrainAlbedo.dispose();
      terrainBump.dispose();
      stoneAlbedo.dispose();
      stoneRoughness.dispose();
      barkAlbedo.dispose();
      armorAlbedo.dispose();
      woodPlankAlbedo.dispose();
      roofTileAlbedo.dispose();
      plasterAlbedo.dispose();
      cobbleAlbedo.dispose();
      contactShadow.dispose();
      slashArc.dispose();
    },
  };
}
