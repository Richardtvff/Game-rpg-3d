import * as THREE from 'three';
import {
  AVATAR_CATALOG,
  DEFAULT_CUSTOMIZATION,
} from '../assets/CustomizationCatalog';
import {
  GLBAnimationController,
  GLBAssetSystem,
} from '../assets/GLBAssetSystem';
import { TextureBundle } from '../assets/ProceduralTextures';
import { createStylizedHeroCharacter } from '../assets/StylizedCharacterBuilder';
import { SoundEngine } from '../audio/SoundEngine';
import { groundHeightAt, WorldTerrain } from '../core/WorldTerrain';
import { getSkillDef } from '../rpg/SkillsCatalog';
import {
  ActiveSkillId,
  AvatarId,
  EquippedGear,
  InputState,
  PlayerCustomization,
  ProceduralCharacterRig,
  RpgAttributes,
} from '../types';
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

  public hp = 135;
  public maxHp = 135;
  public mana = 65;
  public maxMana = 65;
  public stamina = 100;
  public maxStamina = 100;
  public skillCooldown = 0;
  public readonly skillMaxCooldown = 5.5;
  public skillCooldowns: Record<ActiveSkillId, number> = {
    rune_shockwave: 0,
    meteor_slash: 0,
    solar_aegis: 0,
    arcane_blink: 0,
  };
  public aegisShieldTimer = 0;
  public invulnTimer = 0;
  public isDead = false;

  public attributes: RpgAttributes = {
    maxHp: 135,
    maxMana: 65,
    strength: 14,
    defense: 14,
    agility: 9,
    intelligence: 8,
  };

  public isSprinting = false;
  public modelLabel = 'Guardião Solar';
  public avatarId: AvatarId = 'guardian';
  public customization: PlayerCustomization = { ...DEFAULT_CUSTOMIZATION };
  public equipped: EquippedGear = {
    weapon: 'sword_iron_initiate',
    armor: 'armor_traveler_tunic',
    helmet: null,
    boots: 'boots_leather',
    gloves: null,
    ring: null,
  };

  private textures: TextureBundle;
  private proceduralRig: ProceduralCharacterRig;
  private customModelGroup: THREE.Group | null = null;
  private glbAnimator: GLBAnimationController | null = null;

  private slashArcMesh: THREE.Mesh;
  private slashArcTimer = 0;

  private velocityY = 0;
  private isGrounded = true;
  private facingYaw = Math.PI;
  private walkCycle = 0;
  private lastStepIndex = 0;
  private moveSpeedNorm = 0;

  // Combat & Animation states
  private attackTimer = 0;
  private comboStep = 0;
  private comboResetTimer = 0;
  private dodgeTimer = 0;
  private dodgeDir = new THREE.Vector3(0, 0, -1);
  private hurtFlashTimer = 0;
  private deathProgress = 0;
  private blinkTimer = 2.4;

  constructor(
    textures: TextureBundle,
    customization: PlayerCustomization = DEFAULT_CUSTOMIZATION,
    equipped?: EquippedGear,
  ) {
    this.textures = textures;
    this.customization = { ...customization };
    this.avatarId = customization.avatarId;
    if (equipped) {
      this.equipped = { ...equipped };
    }
    this.root.name = 'PlayerRoot';

    this.proceduralRig = createStylizedHeroCharacter(
      textures,
      this.customization,
      this.equipped,
    );
    this.root.add(this.proceduralRig.group);
    this.updateProceduralLabel();

    const slashGeo = new THREE.PlaneGeometry(3.8, 3.8);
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
    this.slashArcMesh.position.set(0, 1.05, 0.75);
    this.slashArcMesh.visible = false;
    this.root.add(this.slashArcMesh);

    this.placeInLobby();
  }

  private updateProceduralLabel() {
    const found = AVATAR_CATALOG.find((a) => a.id === this.avatarId);
    this.modelLabel = found ? found.name : 'Guardião Solar';
  }

  private disposeGroupResources(group: THREE.Object3D) {
    group.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.geometry?.dispose();
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const m of mats) {
          if (m && 'map' in m && (m as THREE.MeshStandardMaterial).map) {
            // Only dispose dynamic face textures not shared in TextureBundle
            const tex = (m as THREE.MeshStandardMaterial).map!;
            if (
              tex !== this.textures.armorAlbedo &&
              tex !== this.textures.stoneAlbedo &&
              tex !== this.textures.contactShadow
            ) {
              tex.dispose();
            }
          }
          m?.dispose();
        }
      }
    });
  }

  public setAppearance(
    customization: PlayerCustomization,
    equipped: EquippedGear,
    glbSystem?: GLBAssetSystem,
  ) {
    this.customization = { ...customization };
    this.avatarId = customization.avatarId;
    this.equipped = { ...equipped };

    if (customization.avatarId === 'custom_glb' && glbSystem?.getPlayerOverride()) {
      this.applyGLBModel(glbSystem);
      return;
    }

    this.root.remove(this.proceduralRig.group);
    this.disposeGroupResources(this.proceduralRig.group);
    this.proceduralRig = createStylizedHeroCharacter(
      this.textures,
      this.customization,
      this.equipped,
    );
    this.root.add(this.proceduralRig.group);

    if (this.customModelGroup) {
      this.root.remove(this.customModelGroup);
      this.customModelGroup = null;
    }
    this.glbAnimator?.dispose();
    this.glbAnimator = null;
    this.proceduralRig.group.visible = true;
    this.updateProceduralLabel();
  }

  public applyAttributes(attrs: RpgAttributes, refillVitals = false) {
    const prevMaxHp = this.maxHp;
    const prevMaxMana = this.maxMana;
    this.attributes = { ...attrs };
    this.maxHp = Math.max(50, Math.round(attrs.maxHp));
    this.maxMana = Math.max(20, Math.round(attrs.maxMana));

    if (refillVitals) {
      this.hp = this.maxHp;
      this.mana = this.maxMana;
      this.stamina = this.maxStamina;
      this.isDead = false;
      this.deathProgress = 0;
    } else {
      if (this.maxHp > prevMaxHp) {
        this.hp = Math.min(this.maxHp, this.hp + (this.maxHp - prevMaxHp));
      } else {
        this.hp = Math.min(this.maxHp, this.hp);
      }
      if (this.maxMana > prevMaxMana) {
        this.mana = Math.min(this.maxMana, this.mana + (this.maxMana - prevMaxMana));
      } else {
        this.mana = Math.min(this.maxMana, this.mana);
      }
    }
  }

  public placeInLobby() {
    this.facingYaw = 0;
    this.isDead = false;
    this.deathProgress = 0;
    this.root.position.set(0, 0.4, 0);
    this.root.rotation.set(0, 0, 0);
    this.proceduralRig.group.rotation.set(0, 0, 0);
    this.proceduralRig.group.position.set(0, 0, 0);
    this.slashArcMesh.visible = false;
  }

  public updateLobbyIdle(dt: number, elapsed: number, previewYaw: number) {
    this.root.position.set(0, 0.4, 0);
    this.root.rotation.y = previewYaw;

    if (this.glbAnimator) {
      this.glbAnimator.setState('idle');
      this.glbAnimator.update(dt);
    } else if (this.proceduralRig.group.visible) {
      this.moveSpeedNorm = 0;
      this.attackTimer = 0;
      this.dodgeTimer = 0;
      this.hurtFlashTimer = 0;
      this.isDead = false;
      this.isGrounded = true;
      this.animateProceduralRig(dt, elapsed);
    }
  }

  public reset(attrs?: RpgAttributes, spawnPos?: { x: number; z: number } | null) {
    if (attrs) {
      this.applyAttributes(attrs, true);
    } else {
      this.hp = this.maxHp;
      this.mana = this.maxMana;
      this.stamina = this.maxStamina;
    }
    this.isDead = false;
    this.deathProgress = 0;
    this.skillCooldown = 0;
    this.skillCooldowns = {
      rune_shockwave: 0,
      meteor_slash: 0,
      solar_aegis: 0,
      arcane_blink: 0,
    };
    this.aegisShieldTimer = 0;
    this.invulnTimer = 0;
    this.velocityY = 0;
    this.isGrounded = true;
    this.walkCycle = 0;
    this.lastStepIndex = 0;
    this.attackTimer = 0;
    this.comboStep = 0;
    this.comboResetTimer = 0;
    this.dodgeTimer = 0;
    this.hurtFlashTimer = 0;
    this.facingYaw = Math.PI;
    this.proceduralRig.group.rotation.set(0, 0, 0);
    this.proceduralRig.group.position.set(0, 0, 0);

    const spawnX = spawnPos?.x ?? 0;
    const spawnZ = spawnPos?.z ?? 21.5;
    const startY = groundHeightAt(spawnX, spawnZ);
    this.root.position.set(spawnX, startY, spawnZ);
    this.root.rotation.y = this.facingYaw;
  }

  public applyGLBModel(glbSystem: GLBAssetSystem) {
    const custom = glbSystem.getPlayerOverride();
    if (!custom) {
      this.restoreProceduralModel();
      return;
    }

    this.avatarId = 'custom_glb';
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
    if (this.avatarId === 'custom_glb') {
      this.avatarId = 'guardian';
    }
    this.proceduralRig.group.visible = true;
    this.updateProceduralLabel();
  }

  public takeDamage(rawAmount: number, sound: SoundEngine, particles: ParticleSystem): boolean {
    if (this.invulnTimer > 0 || this.hp <= 0 || this.isDead) return false;

    // Defense mitigation formula + Solar Aegis buff
    const mitigation = 100 / (100 + Math.max(0, this.attributes.defense) * 2.1);
    const shieldMult = this.aegisShieldTimer > 0 ? 0.55 : 1.0;
    const dmg = Math.max(2, Math.round(rawAmount * mitigation * shieldMult));

    this.hp = Math.max(0, this.hp - dmg);
    this.invulnTimer = 0.65;
    this.hurtFlashTimer = 0.28;
    sound.playPlayerHurt();
    particles.spawnBurst(
      new THREE.Vector3(this.root.position.x, this.root.position.y + 1.1, this.root.position.z),
      0xef4444,
      10,
      5,
    );

    if (this.hp <= 0) {
      this.isDead = true;
      this.glbAnimator?.setState('die', true);
    } else {
      this.glbAnimator?.setState('hit', true);
    }
    return true;
  }

  public heal(amount: number) {
    this.hp = Math.min(this.maxHp, this.hp + amount);
  }

  public restoreMana(amount: number) {
    this.mana = Math.min(this.maxMana, this.mana + amount);
  }

  public update(
    dt: number,
    elapsed: number,
    input: InputState,
    cameraYaw: number,
    terrain: WorldTerrain,
    sound: SoundEngine,
    particles: ParticleSystem,
    isSafeZone: boolean,
    onAttack: (evt: PlayerAttackEvent) => void,
    skillLevels: Record<ActiveSkillId, number> = {
      rune_shockwave: 1,
      meteor_slash: 0,
      solar_aegis: 0,
      arcane_blink: 0,
    },
  ) {
    if (this.isDead) {
      this.deathProgress = Math.min(1, this.deathProgress + dt * 2.2);
      if (this.glbAnimator) {
        this.glbAnimator.update(dt);
      } else if (this.proceduralRig.group.visible) {
        this.proceduralRig.group.rotation.x = -this.deathProgress * (Math.PI * 0.46);
        this.proceduralRig.group.position.y = this.deathProgress * 0.14;
      }
      return;
    }

    this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    this.aegisShieldTimer = Math.max(0, this.aegisShieldTimer - dt);
    (Object.keys(this.skillCooldowns) as ActiveSkillId[]).forEach((k) => {
      this.skillCooldowns[k] = Math.max(0, this.skillCooldowns[k] - dt);
    });
    this.skillCooldown = this.skillCooldowns.rune_shockwave;
    this.hurtFlashTimer = Math.max(0, this.hurtFlashTimer - dt);

    // Passive Mana & Safe-zone HP regeneration
    const manaRegenRate = (2.8 + this.attributes.intelligence * 0.16) * (isSafeZone ? 2.4 : 1);
    this.mana = Math.min(this.maxMana, this.mana + manaRegenRate * dt);
    if (isSafeZone && this.hp < this.maxHp) {
      this.hp = Math.min(this.maxHp, this.hp + 8 * dt);
    }

    if (this.comboResetTimer > 0) {
      this.comboResetTimer -= dt;
      if (this.comboResetTimer <= 0) this.comboStep = 0;
    }

    _forward.set(-Math.sin(cameraYaw), 0, -Math.cos(cameraYaw)).normalize();
    _right.set(Math.cos(cameraYaw), 0, -Math.sin(cameraYaw)).normalize();

    _moveDir.set(0, 0, 0);
    _moveDir.addScaledVector(_forward, input.moveY);
    _moveDir.addScaledVector(_right, input.moveX);
    const inputMag = Math.min(1, _moveDir.length());
    if (inputMag > 0.001) {
      _moveDir.divideScalar(inputMag);
    }

    // Dodge Roll
    if (input.dodgePressed && this.dodgeTimer <= 0 && this.stamina >= 20) {
      this.stamina -= 20;
      this.dodgeTimer = 0.34;
      this.invulnTimer = Math.max(this.invulnTimer, 0.38);
      if (inputMag > 0.1) {
        this.dodgeDir.copy(_moveDir);
        this.facingYaw = Math.atan2(_moveDir.x, _moveDir.z);
      } else {
        this.dodgeDir.set(Math.sin(this.facingYaw), 0, Math.cos(this.facingYaw));
      }
      sound.playDodge(this.root.position);
      particles.spawnBurst(
        new THREE.Vector3(this.root.position.x, this.root.position.y + 0.15, this.root.position.z),
        0x94a3b8,
        6,
        3.2,
        6,
      );
      this.glbAnimator?.setState('dodge', true);
    }

    // Active Combat Skills (4 skills)
    const requestedSkill: ActiveSkillId | null =
      input.skillSlotPressed ?? (input.skillPressed ? 'rune_shockwave' : null);
    if (requestedSkill) {
      const skLevel = skillLevels[requestedSkill] ?? 0;
      const skDef = getSkillDef(requestedSkill);
      const cdMax = Math.max(2.5, skDef.baseCooldown - Math.max(0, skLevel - 1) * 0.4);
      if (
        skLevel > 0 &&
        this.skillCooldowns[requestedSkill] <= 0 &&
        this.mana >= skDef.manaCost
      ) {
        this.skillCooldowns[requestedSkill] = cdMax;
        this.mana -= skDef.manaCost;
        const levelMult = 1 + (skLevel - 1) * 0.22;
        const fwd = new THREE.Vector3(Math.sin(this.facingYaw), 0, Math.cos(this.facingYaw));

        if (requestedSkill === 'rune_shockwave') {
          this.skillCooldown = cdMax;
          this.attackTimer = 0.34;
          sound.playSkillWave(this.root.position);
          particles.spawnShockwave(this.root.position, skDef.accentHex, 6.8);
          particles.spawnBurst(
            new THREE.Vector3(this.root.position.x, this.root.position.y + 0.8, this.root.position.z),
            skDef.accentHex,
            20,
            8.2,
          );
          onAttack({
            origin: this.root.position.clone(),
            forward: fwd,
            range: 6.4,
            arcDot: -1,
            damage: Math.round((28 + this.attributes.intelligence * 2.1 + this.attributes.strength * 0.75) * levelMult),
            knockback: 12.0,
            isSkill: true,
          });
          this.glbAnimator?.setState('attack', true);
        } else if (requestedSkill === 'meteor_slash') {
          this.attackTimer = 0.38;
          this.slashArcTimer = 0.28;
          this.slashArcMesh.visible = true;
          this.slashArcMesh.scale.setScalar(1.65);
          sound.playSlash(2, this.root.position);
          particles.spawnBurst(
            this.root.position.clone().addScaledVector(fwd, 2.2).add(new THREE.Vector3(0, 1.0, 0)),
            skDef.accentHex,
            24,
            9.0,
          );
          particles.spawnShockwave(
            this.root.position.clone().addScaledVector(fwd, 2.5),
            skDef.accentHex,
            4.6,
          );
          onAttack({
            origin: this.root.position.clone(),
            forward: fwd,
            range: 5.5,
            arcDot: 0.05,
            damage: Math.round((36 + this.attributes.strength * 2.3 + this.attributes.agility * 0.9) * levelMult),
            knockback: 10.5,
            isSkill: true,
          });
          this.glbAnimator?.setState('attack', true);
        } else if (requestedSkill === 'solar_aegis') {
          this.aegisShieldTimer = 4.0 + (skLevel - 1) * 0.6;
          this.heal(Math.round((32 + this.attributes.intelligence * 1.4) * levelMult));
          sound.playShrinePurify(this.root.position);
          particles.spawnShockwave(this.root.position, skDef.accentHex, 4.2);
          particles.spawnBurst(
            new THREE.Vector3(this.root.position.x, this.root.position.y + 1.1, this.root.position.z),
            skDef.accentHex,
            18,
            5.5,
          );
        } else if (requestedSkill === 'arcane_blink') {
          const blinkDir = inputMag > 0.1 ? _moveDir.clone() : fwd;
          this.facingYaw = Math.atan2(blinkDir.x, blinkDir.z);
          this.root.position.addScaledVector(blinkDir, 6.2);
          this.invulnTimer = Math.max(this.invulnTimer, 0.45);
          sound.playSkillWave(this.root.position);
          particles.spawnShockwave(this.root.position, skDef.accentHex, 4.8);
          particles.spawnBurst(
            new THREE.Vector3(this.root.position.x, this.root.position.y + 1.0, this.root.position.z),
            skDef.accentHex,
            18,
            7.5,
          );
          onAttack({
            origin: this.root.position.clone(),
            forward: blinkDir,
            range: 4.5,
            arcDot: -1,
            damage: Math.round((24 + this.attributes.intelligence * 1.8 + this.attributes.agility * 1.1) * levelMult),
            knockback: 7.5,
            isSkill: true,
          });
        }
      }
    }

    // Melee Attack Combo (scales with Strength + Agility)
    if (input.attackPressed && this.attackTimer <= 0.05 && this.dodgeTimer <= 0) {
      this.attackTimer = 0.32;
      this.comboStep = (this.comboStep + 1) % 3;
      this.comboResetTimer = 1.1;

      if (inputMag > 0.15) {
        this.facingYaw = Math.atan2(_moveDir.x, _moveDir.z);
      }

      const fwd = new THREE.Vector3(Math.sin(this.facingYaw), 0, Math.cos(this.facingYaw));
      this.root.position.addScaledVector(fwd, 0.38);

      sound.playSlash(this.comboStep, this.root.position);
      this.slashArcTimer = 0.22;
      this.slashArcMesh.visible = true;
      this.slashArcMesh.rotation.z =
        this.comboStep === 1 ? -0.35 : this.comboStep === 2 ? 0.35 : 0;
      this.slashArcMesh.scale.setScalar(this.comboStep === 2 ? 1.25 : 1.0);

      const baseMelee =
        12 + this.attributes.strength * 1.45 + this.attributes.intelligence * 0.35;
      const comboMult = this.comboStep === 2 ? 1.38 : 1.0;
      const critChance = Math.min(0.45, 0.06 + this.attributes.agility * 0.008);
      const isCrit = Math.random() < critChance;
      const dmg = Math.round(baseMelee * comboMult * (isCrit ? 1.45 : 1));

      onAttack({
        origin: this.root.position.clone(),
        forward: fwd,
        range: 3.45,
        arcDot: 0.12,
        damage: dmg,
        knockback: this.comboStep === 2 ? 7.8 : 4.4,
        isSkill: false,
      });

      this.glbAnimator?.setState('attack', true);
    }

    // Horizontal Velocity (with subtle Agility bonus)
    let speed = 0;
    this.isSprinting = false;
    const agilityBonus = 1 + Math.min(0.28, this.attributes.agility * 0.004);

    if (this.dodgeTimer > 0) {
      this.dodgeTimer -= dt;
      speed = 14.8 * agilityBonus;
      this.root.position.addScaledVector(this.dodgeDir, speed * dt);
    } else {
      const wantsSprint = input.sprint && inputMag > 0.2 && this.stamina > 5;
      if (wantsSprint) {
        this.isSprinting = true;
        this.stamina = Math.max(0, this.stamina - 15 * dt);
        speed = 9.8 * agilityBonus;
      } else {
        this.stamina = Math.min(this.maxStamina, this.stamina + 22 * dt);
        speed = 6.5 * agilityBonus;
      }

      if (this.attackTimer > 0) {
        speed *= 0.45;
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
      this.velocityY = 8.6;
      this.isGrounded = false;
      sound.playDodge(this.root.position);
      this.glbAnimator?.setState('jump', true);
    }

    this.velocityY -= 22.0 * dt;
    this.root.position.y += this.velocityY * dt;

    // Obstacle & World Boundary Collision
    const resolved = terrain.resolveMovementCollision(
      this.root.position.x,
      this.root.position.z,
      this.radius,
    );
    this.root.position.x = resolved.x;
    this.root.position.z = resolved.z;

    // Ground snap & landing / gait footsteps
    const wasGrounded = this.isGrounded;
    const floorY = groundHeightAt(this.root.position.x, this.root.position.z);
    if (this.root.position.y <= floorY) {
      const impactSpeed = Math.abs(this.velocityY);
      this.root.position.y = floorY;
      this.velocityY = 0;
      this.isGrounded = true;
      if (!wasGrounded && impactSpeed > 3.2) {
        sound.playFootstep(this.getSurfaceType(), true, this.root.position, true);
      }
    } else {
      this.isGrounded = false;
    }

    // Advance gait & synchronized footsteps
    const isMovingOnGround =
      this.moveSpeedNorm > 0.08 && this.isGrounded && this.dodgeTimer <= 0;
    if (isMovingOnGround) {
      this.walkCycle += dt * (this.isSprinting ? 14 : 9.5);
      const stepIdx = Math.floor(this.walkCycle / Math.PI);
      if (stepIdx !== this.lastStepIndex) {
        this.lastStepIndex = stepIdx;
        sound.playFootstep(
          this.getSurfaceType(),
          this.isSprinting,
          this.root.position,
          false,
        );
      }
    } else {
      this.lastStepIndex = Math.floor(this.walkCycle / Math.PI);
    }

    this.root.rotation.y = this.facingYaw;

    // Update Slash Arc VFX
    if (this.slashArcTimer > 0) {
      this.slashArcTimer -= dt;
      const t = Math.max(0, this.slashArcTimer / 0.22);
      (this.slashArcMesh.material as THREE.MeshBasicMaterial).opacity = t * 0.92;
      this.slashArcMesh.rotation.y = (1 - t) * (this.comboStep % 2 === 0 ? 1.4 : -1.4);
      if (this.slashArcTimer <= 0) {
        this.slashArcMesh.visible = false;
      }
    }

    if (this.attackTimer > 0) {
      this.attackTimer = Math.max(0, this.attackTimer - dt);
    }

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

    // Natural eye blink in Idle & Gameplay
    if (rig.eyelids && rig.eyelids.length > 0) {
      this.blinkTimer -= dt;
      if (this.blinkTimer <= 0) {
        const blinkPhase = -this.blinkTimer;
        if (blinkPhase < 0.14) {
          const closed = Math.sin((blinkPhase / 0.14) * Math.PI);
          for (const lid of rig.eyelids) {
            lid.visible = closed > 0.08;
            lid.scale.y = Math.max(0.05, closed);
          }
        } else {
          for (const lid of rig.eyelids) lid.visible = false;
          this.blinkTimer = 2.6 + Math.random() * 2.8;
        }
      }
    }

    // Dodge roll
    if (this.dodgeTimer > 0) {
      const p = 1 - this.dodgeTimer / 0.34;
      rig.group.rotation.x = p * Math.PI * 2;
      rig.group.position.y = Math.sin(p * Math.PI) * 0.35;
      return;
    }

    // Hit stagger recoil
    if (this.hurtFlashTimer > 0) {
      const k = this.hurtFlashTimer / 0.28;
      rig.torso.rotation.x = -0.35 * k;
      rig.head.rotation.x = -0.25 * k;
    } else {
      rig.group.rotation.x = THREE.MathUtils.damp(rig.group.rotation.x, 0, 18, dt);
    }
    rig.group.position.y = THREE.MathUtils.damp(rig.group.position.y, 0, 18, dt);

    const moving = this.moveSpeedNorm > 0.05 && this.isGrounded;
    const swingAmp = moving ? 0.65 * Math.min(1, this.moveSpeedNorm * 1.2) : 0;
    const legSwing = Math.sin(this.walkCycle) * swingAmp;

    rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, legSwing, 16, dt);
    rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, -legSwing, 16, dt);

    // Breathing & Heroic Idle Sway
    const breath = Math.sin(elapsed * 2.3);
    const leanTarget = moving ? 0.14 * this.moveSpeedNorm : breath * 0.025;
    if (this.hurtFlashTimer <= 0) {
      rig.torso.rotation.x = THREE.MathUtils.damp(rig.torso.rotation.x, leanTarget, 12, dt);
      rig.head.rotation.x = THREE.MathUtils.damp(rig.head.rotation.x, breath * 0.02, 10, dt);
    }
    rig.torso.position.y =
      0.88 + (moving ? Math.abs(Math.cos(this.walkCycle)) * 0.045 : breath * 0.016);
    rig.head.rotation.y = moving ? 0 : Math.sin(elapsed * 0.9) * 0.06;

    // Cape flutter
    rig.cape.rotation.x =
      0.16 + this.moveSpeedNorm * 0.45 + Math.sin(elapsed * 5.2 + this.walkCycle) * 0.065;

    // Left Arm (shield/ward)
    rig.leftArm.rotation.x = THREE.MathUtils.damp(
      rig.leftArm.rotation.x,
      moving ? -legSwing * 0.7 - 0.25 : -0.22 + breath * 0.04,
      12,
      dt,
    );
    rig.leftArm.rotation.z = THREE.MathUtils.damp(
      rig.leftArm.rotation.z,
      -0.08 - Math.sin(elapsed * 1.8) * 0.02,
      12,
      dt,
    );

    // Right Arm (sword/staff swing or relaxed stance)
    if (this.attackTimer > 0) {
      const p = 1 - this.attackTimer / 0.32;
      const swingDir = this.comboStep % 2 === 0 ? 1 : -1;
      rig.rightArm.rotation.x = -1.6 + p * 2.4;
      rig.rightArm.rotation.z = swingDir * (0.6 - p * 1.3);
      rig.torso.rotation.y = swingDir * (0.45 - p * 0.9);
    } else {
      rig.rightArm.rotation.x = THREE.MathUtils.damp(
        rig.rightArm.rotation.x,
        moving ? legSwing * 0.7 : 0.08 - breath * 0.04,
        14,
        dt,
      );
      rig.rightArm.rotation.z = THREE.MathUtils.damp(
        rig.rightArm.rotation.z,
        0.1 + Math.sin(elapsed * 1.8) * 0.025,
        14,
        dt,
      );
      rig.torso.rotation.y = THREE.MathUtils.damp(rig.torso.rotation.y, 0, 14, dt);
    }
  }

  private getSurfaceType(): 'stone' | 'grass' {
    const px = this.root.position.x;
    const pz = this.root.position.z;
    if (Math.hypot(px, pz) < 12.5) return 'stone';
    if (pz >= 10 && pz <= 42 && Math.abs(px) <= 18) return 'stone';
    return 'grass';
  }
}
