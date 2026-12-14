import * as THREE from 'three';
import {
  GLBAnimationController,
  GLBAssetSystem,
} from '../assets/GLBAssetSystem';
import { createHeroCharacter } from '../assets/ProceduralModels';
import { TextureBundle } from '../assets/ProceduralTextures';
import { SoundEngine } from '../audio/SoundEngine';
import { groundHeightAt, WorldTerrain } from '../core/WorldTerrain';
import { InputState, ProceduralCharacterRig } from '../types';
import { ParticleSystem } from './ParticleSystem';

const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _moveDir = new THREE.Vector3();

function lerpAngle(current: number, target: number, alpha: number): number {
  let diff = target - current;
  while (diff < -Math.PI) diff += Math.PI * 2;
  while (diff > Math.PI) diff -= Math.PI * 2;
  return current + diff * alpha;
}

export interface PlayerAttackEvent {
  origin: THREE.Vector3;
  forward: THREE.Vector3;
  range: number;
  arcDot: number;
  damage: number;
  knockback: number;
  isSkill: boolean;
}

export class PlayerController {
  public readonly root = new THREE.Group();
  public readonly radius = 0.55;

  public hp = 100;
  public maxHp = 100;
  public stamina = 100;
  public maxStamina = 100;
  public skillCooldown = 0;
  public readonly skillMaxCooldown = 5.5;
  public invulnTimer = 0;

  public isSprinting = false;
  public modelLabel = 'Guardião Procedural';

  private proceduralRig: ProceduralCharacterRig;
  private customModelGroup: THREE.Group | null = null;
  private glbAnimator: GLBAnimationController | null = null;

  private slashArcMesh: THREE.Mesh;
  private slashArcTimer = 0;

  private velocityY = 0;
  private isGrounded = true;
  private facingYaw = Math.PI; // Faces -Z initially
  private walkCycle = 0;
  private moveSpeedNorm = 0;

  // Combat states
  private attackTimer = 0;
  private comboStep = 0;
  private comboResetTimer = 0;
  private dodgeTimer = 0;
  private dodgeDir = new THREE.Vector3(0, 0, -1);
  private hurtFlashTimer = 0;

  constructor(textures: TextureBundle) {
    this.root.name = 'PlayerRoot';
    this.proceduralRig = createHeroCharacter(textures);
    this.root.add(this.proceduralRig.group);

    // Sword slash arc VFX mesh attached to player root
    const slashGeo = new THREE.PlaneGeometry(3.4, 3.4);
    slashGeo.rotateX(-Math.PI / 2);
    const slashMat = new THREE.MeshBasicMaterial({
      map: textures.slashArc,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    this.slashArcMesh = new THREE.Mesh(slashGeo, slashMat);
    this.slashArcMesh.position.set(0, 1.05, 0.7);
    this.slashArcMesh.visible = false;
    this.root.add(this.slashArcMesh);

    this.reset();
  }

  public reset() {
    this.hp = this.maxHp;
    this.stamina = this.maxStamina;
    this.skillCooldown = 0;
    this.invulnTimer = 0;
    this.velocityY = 0;
    this.isGrounded = true;
    this.attackTimer = 0;
    this.comboStep = 0;
    this.comboResetTimer = 0;
    this.dodgeTimer = 0;
    this.hurtFlashTimer = 0;
    this.facingYaw = Math.PI;

    const startY = groundHeightAt(0, 2);
    this.root.position.set(0, startY, 2);
    this.root.rotation.y = this.facingYaw;
  }

  public applyGLBModel(glbSystem: GLBAssetSystem) {
    const custom = glbSystem.getPlayerOverride();
    if (!custom) {
      this.restoreProceduralModel();
      return;
    }

    this.proceduralRig.group.visible = false;
    if (this.customModelGroup) {
      this.root.remove(this.customModelGroup);
      this.glbAnimator?.dispose();
    }

    const inst = glbSystem.instantiate(custom);
    this.customModelGroup = inst.group;
    this.glbAnimator = inst.animator;
    this.root.add(this.customModelGroup);
    this.modelLabel = `${custom.name} (GLB)`;
  }

  public restoreProceduralModel() {
    if (this.customModelGroup) {
      this.root.remove(this.customModelGroup);
      this.customModelGroup = null;
    }
    this.glbAnimator?.dispose();
    this.glbAnimator = null;
    this.proceduralRig.group.visible = true;
    this.modelLabel = 'Guardião Procedural';
  }

  public takeDamage(amount: number, sound: SoundEngine, particles: ParticleSystem): boolean {
    if (this.invulnTimer > 0 || this.hp <= 0) return false;
    this.hp = Math.max(0, this.hp - amount);
    this.invulnTimer = 0.65;
    this.hurtFlashTimer = 0.25;
    sound.playPlayerHurt();
    particles.spawnBurst(
      new THREE.Vector3(this.root.position.x, this.root.position.y + 1.1, this.root.position.z),
      0xef4444,
      10,
      5,
    );
    this.glbAnimator?.setState('hit', true);
    return true;
  }

  public heal(amount: number) {
    this.hp = Math.min(this.maxHp, this.hp + amount);
  }

  public update(
    dt: number,
    elapsed: number,
    input: InputState,
    cameraYaw: number,
    terrain: WorldTerrain,
    sound: SoundEngine,
    particles: ParticleSystem,
    onAttack: (evt: PlayerAttackEvent) => void,
  ) {
    this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    this.skillCooldown = Math.max(0, this.skillCooldown - dt);
    this.hurtFlashTimer = Math.max(0, this.hurtFlashTimer - dt);

    if (this.comboResetTimer > 0) {
      this.comboResetTimer -= dt;
      if (this.comboResetTimer <= 0) this.comboStep = 0;
    }

    // Camera-relative horizontal basis vectors
    _forward.set(-Math.sin(cameraYaw), 0, -Math.cos(cameraYaw)).normalize();
    _right.set(Math.cos(cameraYaw), 0, -Math.sin(cameraYaw)).normalize();

    _moveDir.set(0, 0, 0);
    _moveDir.addScaledVector(_forward, input.moveY);
    _moveDir.addScaledVector(_right, input.moveX);
    const inputMag = Math.min(1, _moveDir.length());
    if (inputMag > 0.001) {
      _moveDir.divideScalar(inputMag);
    }

    // Dodge Roll trigger
    if (input.dodgePressed && this.dodgeTimer <= 0 && this.stamina >= 22) {
      this.stamina -= 22;
      this.dodgeTimer = 0.34;
      this.invulnTimer = Math.max(this.invulnTimer, 0.38);
      if (inputMag > 0.1) {
        this.dodgeDir.copy(_moveDir);
        this.facingYaw = Math.atan2(_moveDir.x, _moveDir.z);
      } else {
        this.dodgeDir.set(Math.sin(this.facingYaw), 0, Math.cos(this.facingYaw));
      }
      sound.playDodge();
      particles.spawnBurst(
        new THREE.Vector3(this.root.position.x, this.root.position.y + 0.15, this.root.position.z),
        0x94a3b8,
        6,
        3.2,
        6,
      );
      this.glbAnimator?.setState('dodge', true);
    }

    // Rune Shockwave AoE Skill
    if (input.skillPressed && this.skillCooldown <= 0 && this.stamina >= 25) {
      this.skillCooldown = this.skillMaxCooldown;
      this.stamina -= 25;
      this.attackTimer = 0.32;
      sound.playSkillWave();
      particles.spawnShockwave(this.root.position, 0x38bdf8, 6.2);
      particles.spawnBurst(
        new THREE.Vector3(this.root.position.x, this.root.position.y + 0.8, this.root.position.z),
        0x38bdf8,
        16,
        7.5,
      );
      onAttack({
        origin: this.root.position.clone(),
        forward: new THREE.Vector3(Math.sin(this.facingYaw), 0, Math.cos(this.facingYaw)),
        range: 5.8,
        arcDot: -1, // Full 360 AoE
        damage: 46,
        knockback: 11.5,
        isSkill: true,
      });
      this.glbAnimator?.setState('attack', true);
    }

    // Melee Attack Combo trigger
    if (input.attackPressed && this.attackTimer <= 0.05 && this.dodgeTimer <= 0) {
      this.attackTimer = 0.32;
      this.comboStep = (this.comboStep + 1) % 3;
      this.comboResetTimer = 1.1;

      if (inputMag > 0.15) {
        this.facingYaw = Math.atan2(_moveDir.x, _moveDir.z);
      }

      const fwd = new THREE.Vector3(Math.sin(this.facingYaw), 0, Math.cos(this.facingYaw));
      // Slight forward attack lunge
      this.root.position.addScaledVector(fwd, 0.38);

      sound.playSlash(this.comboStep);
      this.slashArcTimer = 0.22;
      this.slashArcMesh.visible = true;
      this.slashArcMesh.rotation.z =
        this.comboStep === 1 ? -0.35 : this.comboStep === 2 ? 0.35 : 0;
      this.slashArcMesh.scale.setScalar(this.comboStep === 2 ? 1.2 : 1.0);

      onAttack({
        origin: this.root.position.clone(),
        forward: fwd,
        range: 3.3,
        arcDot: 0.15, // Wide ~160 deg forward sweep
        damage: this.comboStep === 2 ? 34 : 24,
        knockback: this.comboStep === 2 ? 7.5 : 4.2,
        isSkill: false,
      });

      this.glbAnimator?.setState('attack', true);
    }

    // Horizontal Velocity & Stamina
    let speed = 0;
    this.isSprinting = false;

    if (this.dodgeTimer > 0) {
      this.dodgeTimer -= dt;
      speed = 14.5;
      this.root.position.addScaledVector(this.dodgeDir, speed * dt);
    } else {
      const wantsSprint = input.sprint && inputMag > 0.2 && this.stamina > 5;
      if (wantsSprint) {
        this.isSprinting = true;
        this.stamina = Math.max(0, this.stamina - 16 * dt);
        speed = 9.4;
      } else {
        this.stamina = Math.min(this.maxStamina, this.stamina + 20 * dt);
        speed = 6.2;
      }

      if (this.attackTimer > 0) {
        speed *= 0.45; // Focused footing during swing
      }

      if (inputMag > 0.01) {
        const stepSpeed = speed * inputMag;
        this.root.position.addScaledVector(_moveDir, stepSpeed * dt);

        const targetYaw = Math.atan2(_moveDir.x, _moveDir.z);
        this.facingYaw = lerpAngle(this.facingYaw, targetYaw, 1 - Math.exp(-15 * dt));
      }
    }

    this.moveSpeedNorm =
      this.dodgeTimer > 0 ? 1.2 : inputMag * (this.isSprinting ? 1.0 : 0.65);

    // Jump & Gravity
    if (input.jumpPressed && this.isGrounded && this.dodgeTimer <= 0) {
      this.velocityY = 8.4;
      this.isGrounded = false;
      sound.playDodge();
      this.glbAnimator?.setState('jump', true);
    }

    this.velocityY -= 22.0 * dt;
    this.root.position.y += this.velocityY * dt;

    // Obstacle & Boundary Collision
    const resolved = terrain.resolveMovementCollision(
      this.root.position.x,
      this.root.position.z,
      this.radius,
    );
    this.root.position.x = resolved.x;
    this.root.position.z = resolved.z;

    // Ground snap
    const floorY = groundHeightAt(this.root.position.x, this.root.position.z);
    if (this.root.position.y <= floorY) {
      this.root.position.y = floorY;
      this.velocityY = 0;
      this.isGrounded = true;
    } else {
      this.isGrounded = false;
    }

    this.root.rotation.y = this.facingYaw;

    // Update Slash Arc VFX
    if (this.slashArcTimer > 0) {
      this.slashArcTimer -= dt;
      const t = Math.max(0, this.slashArcTimer / 0.22);
      (this.slashArcMesh.material as THREE.MeshBasicMaterial).opacity = t * 0.9;
      this.slashArcMesh.rotation.y = (1 - t) * (this.comboStep % 2 === 0 ? 1.4 : -1.4);
      if (this.slashArcTimer <= 0) {
        this.slashArcMesh.visible = false;
      }
    }

    if (this.attackTimer > 0) {
      this.attackTimer = Math.max(0, this.attackTimer - dt);
    }

    // Animate either GLB AnimationMixer or Procedural Articulated Rig
    if (this.glbAnimator) {
      if (!this.isGrounded) {
        this.glbAnimator.setState('jump');
      } else if (this.moveSpeedNorm > 0.8) {
        this.glbAnimator.setState('run');
      } else if (this.moveSpeedNorm > 0.08) {
        this.glbAnimator.setState('walk');
      } else {
        this.glbAnimator.setState('idle');
      }
      this.glbAnimator.update(dt);
    } else if (this.proceduralRig.group.visible) {
      this.animateProceduralRig(dt, elapsed);
    }
  }

  private animateProceduralRig(dt: number, elapsed: number) {
    const rig = this.proceduralRig;

    // Dodge roll tuck & spin
    if (this.dodgeTimer > 0) {
      const p = 1 - this.dodgeTimer / 0.34;
      rig.group.rotation.x = p * Math.PI * 2;
      rig.group.position.y = Math.sin(p * Math.PI) * 0.35;
      return;
    }
    rig.group.rotation.x = THREE.MathUtils.damp(rig.group.rotation.x, 0, 18, dt);
    rig.group.position.y = THREE.MathUtils.damp(rig.group.position.y, 0, 18, dt);

    // Run / Walk gait
    const moving = this.moveSpeedNorm > 0.05 && this.isGrounded;
    if (moving) {
      this.walkCycle += dt * (this.isSprinting ? 14 : 9.5);
    }
    const swingAmp = moving ? 0.65 * Math.min(1, this.moveSpeedNorm * 1.2) : 0;
    const legSwing = Math.sin(this.walkCycle) * swingAmp;

    rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, legSwing, 16, dt);
    rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, -legSwing, 16, dt);

    // Torso lean & idle breathing
    const leanTarget = moving ? 0.14 * this.moveSpeedNorm : 0;
    rig.torso.rotation.x = THREE.MathUtils.damp(rig.torso.rotation.x, leanTarget, 12, dt);
    rig.torso.position.y =
      0.88 + (moving ? Math.abs(Math.cos(this.walkCycle)) * 0.05 : Math.sin(elapsed * 2.4) * 0.018);

    // Cape flutter
    rig.cape.rotation.x =
      0.16 + this.moveSpeedNorm * 0.45 + Math.sin(elapsed * 7 + this.walkCycle) * 0.08;

    // Left Arm (shield)
    rig.leftArm.rotation.x = THREE.MathUtils.damp(
      rig.leftArm.rotation.x,
      moving ? -legSwing * 0.7 - 0.25 : -0.35,
      12,
      dt,
    );

    // Right Arm (sword swing or run balance)
    if (this.attackTimer > 0) {
      const p = 1 - this.attackTimer / 0.32;
      const swingDir = this.comboStep % 2 === 0 ? 1 : -1;
      rig.rightArm.rotation.x = -1.6 + p * 2.4;
      rig.rightArm.rotation.z = swingDir * (0.6 - p * 1.3);
      rig.torso.rotation.y = swingDir * (0.45 - p * 0.9);
    } else {
      rig.rightArm.rotation.x = THREE.MathUtils.damp(
        rig.rightArm.rotation.x,
        moving ? legSwing * 0.7 : 0.12,
        14,
        dt,
      );
      rig.rightArm.rotation.z = THREE.MathUtils.damp(rig.rightArm.rotation.z, 0.1, 14, dt);
      rig.torso.rotation.y = THREE.MathUtils.damp(rig.torso.rotation.y, 0, 14, dt);
    }
  }
}
