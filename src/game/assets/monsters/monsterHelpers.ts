import * as THREE from 'three';
import { TextureBundle } from '../ProceduralTextures';

export function setMonsterShadows(obj: THREE.Object3D, cast = true, receive = true) {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
}

export function makeContactShadowMesh(textures: TextureBundle, radius: number): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(radius * 2, radius * 2);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    depthWrite: false,
    opacity: 0.7,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.03;
  mesh.renderOrder = 1;
  return mesh;
}

export function makeBipedLeg(
  x: number,
  hipY: number,
  topR: number,
  botR: number,
  len: number,
  legMat: THREE.Material,
  bootMat: THREE.Material,
): THREE.Group {
  const leg = new THREE.Group();
  leg.position.set(x, hipY, 0);
  const limb = new THREE.Mesh(new THREE.CylinderGeometry(topR, botR, len, 7), legMat);
  limb.position.y = -len * 0.5;
  leg.add(limb);

  const boot = new THREE.Mesh(
    new THREE.BoxGeometry(topR * 2.1, len * 0.22, topR * 3.1),
    bootMat,
  );
  boot.position.set(0, -len + len * 0.1, topR * 0.55);
  leg.add(boot);
  return leg;
}

export function makeQuadrupedLeg(
  x: number,
  z: number,
  hipY: number,
  radius: number,
  len: number,
  legMat: THREE.Material,
  pawMat: THREE.Material,
): THREE.Group {
  const leg = new THREE.Group();
  leg.position.set(x, hipY, z);
  const upper = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius * 0.78, len, 7),
    legMat,
  );
  upper.position.y = -len * 0.5;
  leg.add(upper);

  const paw = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.12, 7, 7), pawMat);
  paw.scale.set(0.95, 0.65, 1.35);
  paw.position.set(0, -len, radius * 0.45);
  leg.add(paw);
  return leg;
}

export function makeWingArm(
  side: -1 | 1,
  shoulderX: number,
  shoulderY: number,
  span: number,
  height: number,
  membraneMat: THREE.Material,
  boneMat: THREE.Material,
): THREE.Group {
  const arm = new THREE.Group();
  arm.position.set(side * shoulderX, shoulderY, -0.06);

  const spar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.025, span, 6), boneMat);
  spar.rotation.z = side * (Math.PI * 0.44);
  spar.position.set(side * span * 0.46, 0.16, 0);
  arm.add(spar);

  const membrane = new THREE.Mesh(
    new THREE.PlaneGeometry(span * 0.95, height, 2, 1),
    membraneMat,
  );
  membrane.position.set(side * span * 0.48, -height * 0.12, -0.03);
  membrane.rotation.y = side * 0.18;
  arm.add(membrane);

  return arm;
}
