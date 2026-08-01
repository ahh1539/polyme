'use client';

import { useRef, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group, Mesh, MeshStandardMaterial } from 'three';
import { avatarToMeshParams } from '@/lib/avatar';
import type { BodyType, HairStyle, MeshParams, QuickStats } from '@/lib/avatar';

/** Minecraft-style red overlay — drives emissive on every body part. */
function applyHurtFlash(
  root: Group | null,
  amount: number,
  lastOn: MutableRefObject<boolean>,
) {
  if (!root) return;
  const on = amount > 0.01;
  // Track applied on/off — a decay step landing in (0.01, 0.02) must still
  // clear the emissive when the next frame hits 0 (magnitude-delta skip can't).
  if (!on && !lastOn.current) return;
  lastOn.current = on;
  root.traverse((obj) => {
    const mesh = obj as Mesh;
    if (!mesh.isMesh) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const raw of mats) {
      const mat = raw as MeshStandardMaterial | undefined;
      if (!mat || !('emissive' in mat) || !mat.emissive) continue;
      if (on) {
        mat.emissive.setRGB(1, 0.08, 0.08);
        mat.emissiveIntensity = 0.55 + amount * 2.4;
      } else if (mesh.userData?.polyCrown) {
        mat.emissive.setHex(0xf4c430);
        mat.emissiveIntensity = 0.75;
      } else {
        mat.emissive.setRGB(0, 0, 0);
        mat.emissiveIntensity = 0;
      }
    }
  });
}

function hurtFlashAmount(hit: number) {
  // Minecraft-style: brief red on the hit only — not while lying dead.
  return Math.min(1, Math.max(0, hit));
}

export type VoxelMiniFigColors = {
  skin: string;
  outfit: string;
  hair: string;
  /** Optional team tint overlay on outfit (multiply-ish via darker mix). */
  teamTint?: string;
};

/** Live motion sample for battle units (read in useFrame, no React churn). */
export type VoxelMotionSample = {
  moving: boolean;
  vx: number;
  vz: number;
};

/** Attack / hit / KO pulses — battle path updates this ref only (no setState). */
export type VoxelJuiceSample = {
  attack: number;
  hit: number;
  ko: number;
};

/** Optional animation drive — prefer `moving`/`motionRef` for battle units. */
export type VoxelAnimProps = {
  walkPhase?: number;
  attack?: number;
  hit?: number;
  moveYaw?: number;
};

type SharedProps = {
  mesh?: MeshParams;
  /** Explicit hair override — used by battle when `quick` is not passed. */
  hairStyle?: HairStyle;
  /** 0–1 attack squash pulse */
  attackPulse?: number;
  /** 0–1 hit emissive flash */
  hitFlash?: number;
  /** 0–1 KO fall (rotates onto back) */
  koFall?: number;
  /** Crown / outline emphasis (battle + creator highlight). */
  highlight?: boolean;
  showCrown?: boolean;
  scale?: number;
  /** True while unit is translating (walk cycle). */
  moving?: boolean;
  /** Velocity hint for lean / facing (world XZ). */
  vx?: number;
  vz?: number;
  /** Per-frame motion from BattleUnits (preferred over vx/vz props). */
  motionRef?: MutableRefObject<VoxelMotionSample>;
  /** Per-frame attack/hit/ko from BattleUnits (preferred over pulse props). */
  juiceRef?: MutableRefObject<VoxelJuiceSample>;
  /** Written every frame with the rendered facing (rotation.y), for FP camera use. */
  headingRef?: MutableRefObject<number>;
  /** Shadow casting — disable in battle for army-scale perf. */
  castShadow?: boolean;
  /** Explicit anim overrides (creator / tests). */
  anim?: VoxelAnimProps;
};

type FromQuick = SharedProps & {
  quick: QuickStats;
  colors?: never;
};

type FromColors = SharedProps & {
  colors: VoxelMiniFigColors;
  quick?: never;
  /** Required when not deriving from quick (battle path). */
  mesh: MeshParams;
};

export type VoxelMiniFigProps = FromQuick | FromColors;

const DEFAULT_MESH: MeshParams = {
  bodyType: 'brick',
  build: 'average',
  legsY: 1,
  torsoY: 1,
  torsoXZ: 1,
  limbThickness: 1,
  headScale: 1,
  postureLean: 0,
  idleBobAmp: 0.04,
};

const BODY_PROFILES: Record<
  BodyType,
  {
    shoulder: number;
    waist: number;
    hip: number;
    legSpacing: number;
    upperTorso: number;
  }
> = {
  bean: {
    shoulder: 1.02,
    waist: 1.1,
    hip: 1.08,
    legSpacing: 0.29,
    upperTorso: 0.56,
  },
  brick: {
    shoulder: 1.04,
    waist: 1,
    hip: 1.02,
    legSpacing: 0.28,
    upperTorso: 0.55,
  },
  lanky: {
    shoulder: 1.03,
    waist: 0.84,
    hip: 0.88,
    legSpacing: 0.25,
    upperTorso: 0.6,
  },
  tank: {
    shoulder: 1.18,
    waist: 1.04,
    hip: 1.12,
    legSpacing: 0.34,
    upperTorso: 0.58,
  },
};

function shade(hex: string, amount: number): string {
  const n = hex.replace('#', '');
  const full = n.length === 3 ? n.split('').map((c) => c + c).join('') : n;
  const num = Number.parseInt(full, 16);
  if (Number.isNaN(num)) return hex;
  const r = Math.min(255, Math.max(0, ((num >> 16) & 0xff) + amount));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0xff) + amount));
  const b = Math.min(255, Math.max(0, (num & 0xff) + amount));
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

/**
 * Chunky parametric voxel mini-fig — creator preview + army-scale clones.
 * Walk / attack / hit / idle driven via refs in useFrame (cheap for dozens of units).
 */
export function VoxelMiniFig(props: VoxelMiniFigProps) {
  const {
    attackPulse = 0,
    hitFlash = 0,
    koFall = 0,
    highlight = false,
    showCrown = false,
    scale = 1,
    moving = false,
    vx = 0,
    vz = 0,
    motionRef,
    juiceRef,
    headingRef,
    castShadow = true,
    anim,
  } = props;

  const mesh =
    props.mesh ??
    (props.quick ? avatarToMeshParams(props.quick) : DEFAULT_MESH);

  const colors: VoxelMiniFigColors = props.colors
    ? props.colors
    : {
        skin: props.quick!.skinTone,
        outfit: props.quick!.outfitColor,
        hair: props.quick!.hairColor,
      };

  const hairStyle: HairStyle =
    props.hairStyle ?? props.quick?.hairStyle ?? 'short';
  const crown = highlight || showCrown;

  const root = useRef<Group>(null);
  const body = useRef<Group>(null);
  const leftLeg = useRef<Group>(null);
  const rightLeg = useRef<Group>(null);
  const leftArm = useRef<Group>(null);
  const rightArm = useRef<Group>(null);
  const phase = useRef(0);
  const yaw = useRef(anim?.moveYaw ?? 0);
  const lastHurt = useRef(false);

  useFrame((_, dt) => {
    const juice = juiceRef?.current;
    const attack = anim?.attack ?? juice?.attack ?? attackPulse;
    const hit = anim?.hit ?? juice?.hit ?? hitFlash;
    const ko = juice?.ko ?? koFall;

    const sample = motionRef?.current;
    const liveMoving = sample?.moving ?? moving;
    const liveVx = sample?.vx ?? vx;
    const liveVz = sample?.vz ?? vz;
    const isMoving =
      liveMoving || (anim?.walkPhase != null && anim.walkPhase > 0);
    if (isMoving) {
      phase.current += dt * 11;
    } else if (anim?.walkPhase != null) {
      phase.current = anim.walkPhase;
    } else {
      phase.current += dt * 0.15;
    }

    const walk = isMoving ? 1 : 0;
    const swing = Math.sin(phase.current) * walk;
    const bobAmp = isMoving ? 0.045 : mesh.idleBobAmp * (1 - ko);
    const bob =
      Math.sin(phase.current * (isMoving ? 1 : 0.35)) * bobAmp;

    const speed = Math.hypot(liveVx, liveVz);
    if (speed > 0.0004) {
      yaw.current = Math.atan2(liveVx, liveVz);
    } else if (anim?.moveYaw != null) {
      yaw.current = anim.moveYaw;
    }

    if (root.current) {
      root.current.rotation.y = lerp(
        root.current.rotation.y,
        yaw.current,
        Math.min(1, dt * 10),
      );
      if (headingRef) headingRef.current = root.current.rotation.y;
      const hitRecoil = hit * 0.35;
      root.current.rotation.x =
        ko * Math.PI * 0.5 - hitRecoil + mesh.postureLean * 0.15;
      root.current.rotation.z = mesh.postureLean * 0.4;
    }

    if (body.current) {
      const lunge = attack * 0.22;
      const hitNudge = -hit * 0.12;
      body.current.position.y = bob - hit * 0.04;
      body.current.position.z = lunge + hitNudge;
      const squash = 1 - attack * 0.28;
      const stretch = 1 + attack * 0.12;
      const hitSquash = 1 - hit * 0.08;
      body.current.scale.set(stretch * hitSquash, squash, stretch);
      body.current.rotation.x =
        walk * Math.min(0.2, speed * 0.04 + 0.08) + attack * 0.25;
    }

    const legSwing = swing * 0.55;
    const armSwing = swing * 0.7;
    if (leftLeg.current) {
      leftLeg.current.rotation.x = legSwing;
      leftLeg.current.position.y = Math.max(
        0,
        -Math.sin(Math.max(0, swing)) * 0.02,
      );
    }
    if (rightLeg.current) {
      rightLeg.current.rotation.x = -legSwing;
      rightLeg.current.position.y = Math.max(
        0,
        -Math.sin(Math.max(0, -swing)) * 0.02,
      );
    }
    if (leftArm.current) {
      leftArm.current.rotation.x = -armSwing - attack * 1.1;
    }
    if (rightArm.current) {
      rightArm.current.rotation.x = armSwing + attack * 0.85;
    }

    applyHurtFlash(root.current, hurtFlashAmount(hit), lastHurt);
  });

  const outfit = colors.teamTint ?? colors.outfit;
  const pants = shade(outfit, -40);
  const shoe = shade(pants, -24);
  const bodyProfile = BODY_PROFILES[mesh.bodyType ?? 'brick'];

  const legH = 0.38 * mesh.legsY;
  const torsoH = 0.42 * mesh.torsoY;
  const torsoW = 0.36 * mesh.torsoXZ;
  const torsoD = 0.22 * Math.min(1.15, mesh.torsoXZ);
  const limb = 0.12 * mesh.limbThickness;
  const headS = 0.28 * mesh.headScale;
  const lowerTorsoH = torsoH * (1 - bodyProfile.upperTorso);
  const upperTorsoH = torsoH - lowerTorsoH;
  const shoulderW = torsoW * bodyProfile.shoulder;
  const waistW = torsoW * bodyProfile.waist;
  const hipW = torsoW * bodyProfile.hip;
  const legX = Math.max(limb * bodyProfile.legSpacing, hipW * 0.28);
  const torsoTop = legH + torsoH;
  const headY = torsoTop + headS * 0.53;
  const armY = torsoTop - upperTorsoH * 0.28;
  const sleeveH = Math.max(0.1, upperTorsoH * 0.38);
  const forearmH = Math.max(0.12, torsoH * 0.34);
  const handH = Math.max(0.07, torsoH * 0.18);
  const armX = shoulderW * 0.5 + limb * 0.48;
  const handY = -sleeveH - forearmH - handH * 0.5;
  const shoeH = Math.min(0.1, legH * 0.2);

  return (
    <group scale={scale}>
      <group ref={root}>
        <group ref={body}>
          {/* Legs */}
          <group ref={leftLeg} position={[-legX, 0, 0]}>
            <mesh position={[0, legH * 0.5, 0]} castShadow={castShadow}>
              <boxGeometry args={[limb * 1.05, legH, limb * 1.1]} />
              <meshStandardMaterial color={pants} roughness={0.55} />
            </mesh>
            <mesh position={[0, shoeH * 0.5, 0.055]} castShadow={castShadow}>
              <boxGeometry args={[limb * 1.22, shoeH, limb * 1.55]} />
              <meshStandardMaterial color={shoe} roughness={0.72} />
            </mesh>
          </group>
          <group ref={rightLeg} position={[legX, 0, 0]}>
            <mesh position={[0, legH * 0.5, 0]} castShadow={castShadow}>
              <boxGeometry args={[limb * 1.05, legH, limb * 1.1]} />
              <meshStandardMaterial color={pants} roughness={0.55} />
            </mesh>
            <mesh position={[0, shoeH * 0.5, 0.055]} castShadow={castShadow}>
              <boxGeometry args={[limb * 1.22, shoeH, limb * 1.55]} />
              <meshStandardMaterial color={shoe} roughness={0.72} />
            </mesh>
          </group>

          {/* Torso — stepped shoulders, waist, and hips keep the four profiles readable. */}
          <mesh position={[0, legH + lowerTorsoH * 0.5, 0]} castShadow={castShadow}>
            <boxGeometry args={[waistW, lowerTorsoH, torsoD]} />
            <meshStandardMaterial color={shade(outfit, -5)} roughness={0.5} />
          </mesh>
          <mesh position={[0, legH + lowerTorsoH + upperTorsoH * 0.5, 0]} castShadow={castShadow}>
            <boxGeometry args={[shoulderW, upperTorsoH, torsoD]} />
            <meshStandardMaterial color={outfit} roughness={0.5} />
          </mesh>

          {/* Arms — a colored sleeve into a skin forearm and small hand. */}
          <group ref={leftArm} position={[-armX, armY, 0]}>
            <mesh position={[0, -sleeveH * 0.5, 0]} castShadow={castShadow}>
              <boxGeometry args={[limb * 1.08, sleeveH, limb * 1.05]} />
              <meshStandardMaterial color={shade(outfit, -12)} />
            </mesh>
            <mesh
              position={[0, -sleeveH - forearmH * 0.5, 0]}
              castShadow={castShadow}
            >
              <boxGeometry args={[limb * 0.94, forearmH, limb * 0.98]} />
              <meshStandardMaterial color={colors.skin} />
            </mesh>
            <mesh position={[0, handY, 0.015]} castShadow={castShadow}>
              <boxGeometry args={[limb * 1.02, handH, limb * 1.08]} />
              <meshStandardMaterial color={shade(colors.skin, 8)} />
            </mesh>
          </group>
          <group ref={rightArm} position={[armX, armY, 0]}>
            <mesh position={[0, -sleeveH * 0.5, 0]} castShadow={castShadow}>
              <boxGeometry args={[limb * 1.08, sleeveH, limb * 1.05]} />
              <meshStandardMaterial color={shade(outfit, -12)} />
            </mesh>
            <mesh
              position={[0, -sleeveH - forearmH * 0.5, 0]}
              castShadow={castShadow}
            >
              <boxGeometry args={[limb * 0.94, forearmH, limb * 0.98]} />
              <meshStandardMaterial color={colors.skin} />
            </mesh>
            <mesh position={[0, handY, 0.015]} castShadow={castShadow}>
              <boxGeometry args={[limb * 1.02, handH, limb * 1.08]} />
              <meshStandardMaterial color={shade(colors.skin, 8)} />
            </mesh>
          </group>

          {/* Small neck, oversized head, and a readable voxel face. */}
          <mesh position={[0, torsoTop + headS * 0.08, 0]} castShadow={castShadow}>
            <boxGeometry args={[headS * 0.42, headS * 0.18, headS * 0.42]} />
            <meshStandardMaterial color={colors.skin} />
          </mesh>
          <mesh position={[0, headY, 0]} castShadow={castShadow}>
            <boxGeometry args={[headS, headS, headS * 0.9]} />
            <meshStandardMaterial color={colors.skin} roughness={0.62} />
          </mesh>

          <mesh position={[-headS * 0.51, headY, 0]} castShadow={castShadow}>
            <boxGeometry args={[headS * 0.12, headS * 0.22, headS * 0.34]} />
            <meshStandardMaterial color={colors.skin} />
          </mesh>
          <mesh position={[headS * 0.51, headY, 0]} castShadow={castShadow}>
            <boxGeometry args={[headS * 0.12, headS * 0.22, headS * 0.34]} />
            <meshStandardMaterial color={colors.skin} />
          </mesh>

          {/* Eyes */}
          <mesh position={[-headS * 0.2, headY + headS * 0.08, headS * 0.48]}>
            <boxGeometry args={[headS * 0.14, headS * 0.14, 0.04]} />
            <meshStandardMaterial color="#1a1a1a" />
          </mesh>

          <mesh position={[0, headY - headS * 0.1, headS * 0.49]}>
            <boxGeometry args={[headS * 0.1, headS * 0.1, 0.05]} />
            <meshStandardMaterial color={shade(colors.skin, 14)} />
          </mesh>
          <mesh position={[0, headY - headS * 0.22, headS * 0.47]}>
            <boxGeometry args={[headS * 0.18, headS * 0.035, 0.025]} />
            <meshStandardMaterial color="#4a2520" />
          </mesh>
          <mesh position={[headS * 0.2, headY + headS * 0.08, headS * 0.48]}>
            <boxGeometry args={[headS * 0.14, headS * 0.14, 0.04]} />
            <meshStandardMaterial color="#1a1a1a" />
          </mesh>

          <HairBlocks
            style={hairStyle}
            color={colors.hair}
            headS={headS}
            headY={headY}
            castShadow={castShadow}
          />

          {crown ? (
            <Crown y={legH + torsoH + headS * 1.35} castShadow={castShadow} />
          ) : null}
        </group>
      </group>
    </group>
  );
}

function HairBlocks({
  style,
  color,
  headS,
  headY,
  castShadow = true,
}: {
  style: HairStyle;
  color: string;
  headS: number;
  headY: number;
  castShadow?: boolean;
}) {
  if (style === 'bald') return null;

  const top = headY + headS * 0.5;

  switch (style) {
    case 'messy':
      return (
        <group>
          <HairCap
            color={color}
            headS={headS}
            headY={headY}
            castShadow={castShadow}
            lowProfile
          />
          <HairBlock
            position={[-headS * 0.42, top + headS * 0.15, headS * 0.14]}
            size={[headS * 0.3, headS * 0.32, headS * 0.4]}
            color={color}
            shadeAmount={6}
            castShadow={castShadow}
          />
          <HairBlock
            position={[-headS * 0.08, top + headS * 0.32, headS * 0.12]}
            size={[headS * 0.28, headS * 0.5, headS * 0.38]}
            color={color}
            shadeAmount={-2}
            castShadow={castShadow}
          />
          <HairBlock
            position={[headS * 0.26, top + headS * 0.16, headS * 0.14]}
            size={[headS * 0.32, headS * 0.36, headS * 0.4]}
            color={color}
            shadeAmount={10}
            castShadow={castShadow}
          />
          <HairBlock
            position={[headS * 0.5, top + headS * 0.04, headS * 0.08]}
            size={[headS * 0.18, headS * 0.24, headS * 0.26]}
            rotation={[0, 0, -0.22]}
            color={color}
            shadeAmount={8}
            castShadow={castShadow}
          />
          <HairBlock
            position={[-headS * 0.34, headY + headS * 0.4, headS * 0.46]}
            size={[headS * 0.28, headS * 0.16, headS * 0.14]}
            color={color}
            shadeAmount={8}
            castShadow={castShadow}
          />
          <HairBlock
            position={[-headS * 0.04, headY + headS * 0.44, headS * 0.46]}
            size={[headS * 0.2, headS * 0.12, headS * 0.14]}
            color={color}
            shadeAmount={-4}
            castShadow={castShadow}
          />
          <HairBlock
            position={[headS * 0.32, headY + headS * 0.39, headS * 0.46]}
            size={[headS * 0.26, headS * 0.15, headS * 0.14]}
            color={color}
            shadeAmount={-8}
            castShadow={castShadow}
          />
        </group>
      );
    case 'ponytail':
      return (
        <group>
          <HairCap
            color={color}
            headS={headS}
            headY={headY}
            castShadow={castShadow}
          />
          <HairBlock
            position={[0, top - headS * 0.06, -headS * 0.48]}
            size={[headS * 0.24, headS * 0.24, headS * 0.22]}
            color={color}
            shadeAmount={4}
            castShadow={castShadow}
          />
          <HairBlock
            position={[0, top + headS * 0.05, -headS * 0.82]}
            size={[headS * 0.38, headS * 0.22, headS * 0.42]}
            color={color}
            shadeAmount={12}
            castShadow={castShadow}
          />
          <HairPuff
            position={[0, top - headS * 0.02, -headS * 0.86]}
            size={[headS * 0.36, headS * 0.34, headS * 0.4]}
            color={color}
            shadeAmount={4}
            castShadow={castShadow}
          />
          <HairBlock
            position={[0, top - headS * 0.16, -headS * 0.86]}
            size={[headS * 0.34, headS * 0.1, headS * 0.14]}
            color={color}
            shadeAmount={45}
            castShadow={castShadow}
          />
          <HairBlock
            position={[0, top - headS * 0.3, -headS * 0.94]}
            size={[headS * 0.26, headS * 0.42, headS * 0.34]}
            color={color}
            castShadow={castShadow}
          />
          <HairBlock
            position={[0, top - headS * 0.6, -headS * 1.02]}
            size={[headS * 0.23, headS * 0.38, headS * 0.3]}
            color={color}
            shadeAmount={-8}
            castShadow={castShadow}
          />
          <HairBlock
            position={[0, top - headS * 0.86, -headS * 1.1]}
            size={[headS * 0.2, headS * 0.28, headS * 0.24]}
            color={color}
            shadeAmount={8}
            castShadow={castShadow}
          />
        </group>
      );
    case 'afro':
      return (
        <group>
          {/* Filled crown keeps the halo connected across the top of the head. */}
          <HairBlock
            position={[0, top - headS * 0.03, 0]}
            size={[headS * 1.02, headS * 0.28, headS * 0.96]}
            color={color}
            shadeAmount={-4}
            castShadow={castShadow}
          />
          <HairBlock
            position={[0, headY + headS * 0.24, -headS * 0.4]}
            size={[headS * 1.1, headS * 0.44, headS * 0.24]}
            color={color}
            shadeAmount={-8}
            castShadow={castShadow}
          />
          <HairBlock
            position={[0, headY - headS * 0.02, -headS * 0.46]}
            size={[headS * 0.96, headS * 0.36, headS * 0.2]}
            color={color}
            shadeAmount={-4}
            castShadow={castShadow}
          />
          <HairBlock
            position={[-headS * 0.6, headY + headS * 0.08, -headS * 0.08]}
            size={[headS * 0.44, headS * 0.72, headS * 0.62]}
            color={color}
            shadeAmount={6}
            castShadow={castShadow}
          />
          <HairBlock
            position={[headS * 0.6, headY + headS * 0.08, -headS * 0.08]}
            size={[headS * 0.44, headS * 0.72, headS * 0.62]}
            color={color}
            shadeAmount={-10}
            castShadow={castShadow}
          />
          <HairBlock
            position={[-headS * 0.35, top + headS * 0.1, -headS * 0.22]}
            size={[headS * 0.5, headS * 0.42, headS * 0.5]}
            color={color}
            shadeAmount={2}
            castShadow={castShadow}
          />
          <HairBlock
            position={[headS * 0.35, top + headS * 0.1, -headS * 0.22]}
            size={[headS * 0.5, headS * 0.42, headS * 0.5]}
            color={color}
            shadeAmount={10}
            castShadow={castShadow}
          />
          <HairBlock
            position={[0, top + headS * 0.22, -headS * 0.22]}
            size={[headS * 0.52, headS * 0.5, headS * 0.54]}
            color={color}
            shadeAmount={-2}
            castShadow={castShadow}
          />
          <HairBlock
            position={[-headS * 0.52, headY - headS * 0.2, -headS * 0.08]}
            size={[headS * 0.34, headS * 0.36, headS * 0.48]}
            color={color}
            shadeAmount={-2}
            castShadow={castShadow}
          />
          <HairBlock
            position={[headS * 0.52, headY - headS * 0.2, -headS * 0.08]}
            size={[headS * 0.34, headS * 0.36, headS * 0.48]}
            color={color}
            shadeAmount={4}
            castShadow={castShadow}
          />
          <HairBlock
            position={[0, headY - headS * 0.18, -headS * 0.48]}
            size={[headS * 0.9, headS * 0.34, headS * 0.2]}
            color={color}
            shadeAmount={-14}
            castShadow={castShadow}
          />
        </group>
      );
    case 'mohawk':
      return (
        <group>
          <HairCap
            color={color}
            headS={headS}
            headY={headY}
            castShadow={castShadow}
            lowProfile
          />
          <HairBlock
            position={[0, top + headS * 0.04, 0]}
            size={[headS * 0.36, headS * 0.2, headS * 0.96]}
            color={color}
            shadeAmount={-4}
            castShadow={castShadow}
          />
          <HairBlock
            position={[0, top + headS * 0.18, headS * 0.36]}
            size={[headS * 0.34, headS * 0.34, headS * 0.22]}
            color={color}
            shadeAmount={8}
            castShadow={castShadow}
          />
          <HairBlock
            position={[0, top + headS * 0.3, headS * 0.18]}
            size={[headS * 0.38, headS * 0.48, headS * 0.22]}
            color={color}
            shadeAmount={-1}
            castShadow={castShadow}
          />
          <HairBlock
            position={[0, top + headS * 0.4, -headS * 0.02]}
            size={[headS * 0.4, headS * 0.66, headS * 0.24]}
            color={color}
            shadeAmount={10}
            castShadow={castShadow}
          />
          <HairBlock
            position={[0, top + headS * 0.3, -headS * 0.2]}
            size={[headS * 0.38, headS * 0.48, headS * 0.22]}
            color={color}
            shadeAmount={-3}
            castShadow={castShadow}
          />
          <HairBlock
            position={[0, top + headS * 0.17, -headS * 0.38]}
            size={[headS * 0.34, headS * 0.32, headS * 0.2]}
            color={color}
            shadeAmount={-10}
            castShadow={castShadow}
          />
        </group>
      );
    case 'bun':
      return (
        <group>
          <HairCap
            color={color}
            headS={headS}
            headY={headY}
            castShadow={castShadow}
          />
          <HairBlock
            position={[-headS * 0.44, headY + headS * 0.18, -headS * 0.36]}
            size={[headS * 0.14, headS * 0.3, headS * 0.24]}
            color={color}
            shadeAmount={-7}
            castShadow={castShadow}
          />
          <HairBlock
            position={[headS * 0.44, headY + headS * 0.18, -headS * 0.36]}
            size={[headS * 0.14, headS * 0.3, headS * 0.24]}
            color={color}
            shadeAmount={-12}
            castShadow={castShadow}
          />
          <HairBlock
            position={[0, top + headS * 0.06, -headS * 0.08]}
            size={[headS * 0.34, headS * 0.2, headS * 0.3]}
            color={color}
            shadeAmount={45}
            castShadow={castShadow}
          />
          <HairBlock
            position={[headS * 0.04, top + headS * 0.24, -headS * 0.12]}
            size={[headS * 0.58, headS * 0.4, headS * 0.5]}
            color={color}
            shadeAmount={5}
            castShadow={castShadow}
          />
          <HairBlock
            position={[headS * 0.06, top + headS * 0.47, -headS * 0.14]}
            size={[headS * 0.36, headS * 0.2, headS * 0.34]}
            color={color}
            shadeAmount={12}
            castShadow={castShadow}
          />
        </group>
      );
    case 'long':
      return (
        <group>
          <HairCap
            color={color}
            headS={headS}
            headY={headY}
            castShadow={castShadow}
          />
          <HairBlock
            position={[-headS * 0.58, headY + headS * 0.14, headS * 0.38]}
            size={[headS * 0.32, headS * 0.62, headS * 0.3]}
            color={color}
            shadeAmount={6}
            castShadow={castShadow}
          />
          <HairBlock
            position={[headS * 0.58, headY + headS * 0.14, headS * 0.38]}
            size={[headS * 0.32, headS * 0.62, headS * 0.3]}
            color={color}
            shadeAmount={-8}
            castShadow={castShadow}
          />
          <HairBlock
            position={[-headS * 0.64, headY - headS * 0.25, headS * 0.36]}
            size={[headS * 0.38, headS * 0.48, headS * 0.32]}
            color={color}
            shadeAmount={-2}
            castShadow={castShadow}
          />
          <HairBlock
            position={[headS * 0.64, headY - headS * 0.25, headS * 0.36]}
            size={[headS * 0.38, headS * 0.48, headS * 0.32]}
            color={color}
            shadeAmount={-12}
            castShadow={castShadow}
          />
          <HairBlock
            position={[-headS * 0.58, headY - headS * 0.62, headS * 0.31]}
            size={[headS * 0.3, headS * 0.3, headS * 0.28]}
            color={color}
            shadeAmount={14}
            castShadow={castShadow}
          />
          <HairBlock
            position={[headS * 0.58, headY - headS * 0.62, headS * 0.31]}
            size={[headS * 0.3, headS * 0.3, headS * 0.28]}
            color={color}
            shadeAmount={-16}
            castShadow={castShadow}
          />
          <HairBlock
            position={[0, headY + headS * 0.04, -headS * 0.46]}
            size={[headS * 0.92, headS * 0.5, headS * 0.22]}
            color={color}
            shadeAmount={-10}
            castShadow={castShadow}
          />
          <HairBlock
            position={[0, headY - headS * 0.38, -headS * 0.46]}
            size={[headS * 0.8, headS * 0.38, headS * 0.2]}
            color={color}
            shadeAmount={-4}
            castShadow={castShadow}
          />
          <HairBlock
            position={[0, headY - headS * 0.66, -headS * 0.44]}
            size={[headS * 0.68, headS * 0.28, headS * 0.18]}
            color={color}
            shadeAmount={-8}
            castShadow={castShadow}
          />
        </group>
      );
    case 'short':
    default:
      return (
        <group>
          <HairCap
            color={color}
            headS={headS}
            headY={headY}
            castShadow={castShadow}
            sideburns
          />
          <HairBlock
            position={[-headS * 0.24, headY + headS * 0.36, headS * 0.48]}
            size={[headS * 0.28, headS * 0.16, headS * 0.14]}
            rotation={[0, 0, -0.08]}
            color={color}
            shadeAmount={6}
            castShadow={castShadow}
          />
          <HairBlock
            position={[headS * 0.18, headY + headS * 0.35, headS * 0.48]}
            size={[headS * 0.24, headS * 0.14, headS * 0.14]}
            rotation={[0, 0, 0.1]}
            color={color}
            shadeAmount={-6}
            castShadow={castShadow}
          />
        </group>
      );
  }
}

function HairCap({
  color,
  headS,
  headY,
  castShadow,
  sideburns = false,
  lowProfile = false,
  rearWrap = true,
}: {
  color: string;
  headS: number;
  headY: number;
  castShadow: boolean;
  sideburns?: boolean;
  lowProfile?: boolean;
  rearWrap?: boolean;
}) {
  const top = headY + headS * 0.5;
  return (
    <group>
      <HairBlock
        position={[0, top - headS * 0.02, headS * 0.02]}
        size={[headS * 1.04, headS * (lowProfile ? 0.14 : 0.18), headS * 0.98]}
        color={color}
        shadeAmount={-4}
        castShadow={castShadow}
      />
      {!lowProfile ? (
        <HairBlock
          position={[0, top + headS * 0.1, -headS * 0.01]}
          size={[headS * 0.86, headS * 0.14, headS * 0.82]}
          color={color}
          shadeAmount={3}
          castShadow={castShadow}
        />
      ) : null}
      <HairBlock
        position={[0, headY + headS * 0.41, headS * 0.46]}
        size={[headS * (lowProfile ? 0.72 : 0.82), headS * 0.14, headS * 0.12]}
        color={color}
        shadeAmount={5}
        castShadow={castShadow}
      />
      {rearWrap ? (
        <>
          <HairBlock
            position={[0, headY + headS * 0.18, -headS * 0.43]}
            size={[headS * 0.94, headS * (lowProfile ? 0.24 : 0.28), headS * 0.18]}
            color={color}
            shadeAmount={lowProfile ? -10 : -6}
            castShadow={castShadow}
          />
          <HairBlock
            position={[0, headY + headS * 0.36, -headS * 0.36]}
            size={[headS * 0.9, headS * (lowProfile ? 0.28 : 0.3), headS * 0.28]}
            color={color}
            shadeAmount={lowProfile ? -4 : 2}
            castShadow={castShadow}
          />
        </>
      ) : null}
      {sideburns ? (
        <>
          <HairBlock
            position={[-headS * 0.49, headY + headS * 0.02, headS * 0.04]}
            size={[headS * 0.13, headS * 0.28, headS * 0.48]}
            color={color}
            shadeAmount={7}
            castShadow={castShadow}
          />
          <HairBlock
            position={[headS * 0.49, headY + headS * 0.02, headS * 0.04]}
            size={[headS * 0.13, headS * 0.28, headS * 0.48]}
            color={color}
            shadeAmount={-10}
            castShadow={castShadow}
          />
        </>
      ) : null}
    </group>
  );
}

function HairBlock({
  position,
  size,
  color,
  castShadow,
  shadeAmount = 0,
  rotation,
}: {
  position: [number, number, number];
  size: [number, number, number];
  color: string;
  castShadow: boolean;
  shadeAmount?: number;
  rotation?: [number, number, number];
}) {
  return (
    <mesh position={position} rotation={rotation} castShadow={castShadow}>
      <boxGeometry args={size} />
      <meshStandardMaterial color={shade(color, shadeAmount)} roughness={0.72} />
    </mesh>
  );
}

/** Stepped voxel volume for hairstyles that need a softer, clustered silhouette. */
function HairPuff({
  position,
  size,
  color,
  castShadow,
  shadeAmount = 0,
  rotation,
}: {
  position: [number, number, number];
  size: [number, number, number];
  color: string;
  castShadow: boolean;
  shadeAmount?: number;
  rotation?: [number, number, number];
}) {
  const [width, height, depth] = size;
  return (
    <group position={position} rotation={rotation}>
      <HairBlock
        position={[0, -height * 0.16, 0]}
        size={[width * 0.82, height * 0.52, depth * 0.82]}
        color={color}
        shadeAmount={shadeAmount - 5}
        castShadow={castShadow}
      />
      <HairBlock
        position={[0, height * 0.04, 0]}
        size={[width, height * 0.5, depth]}
        color={color}
        shadeAmount={shadeAmount}
        castShadow={castShadow}
      />
      <HairBlock
        position={[width * 0.06, height * 0.27, depth * 0.02]}
        size={[width * 0.56, height * 0.3, depth * 0.58]}
        color={color}
        shadeAmount={shadeAmount + 7}
        castShadow={castShadow}
      />
    </group>
  );
}

function Crown({ y, castShadow = true }: { y: number; castShadow?: boolean }) {
  const mat = (
    <meshStandardMaterial
      color="#f4c430"
      emissive="#f4c430"
      emissiveIntensity={0.75}
    />
  );
  return (
    <group position={[0, y, 0]}>
      <mesh castShadow={castShadow} userData={{ polyCrown: true }}>
        <boxGeometry args={[0.48, 0.14, 0.4]} />
        {mat}
      </mesh>
      <mesh
        position={[-0.14, 0.14, 0]}
        castShadow={castShadow}
        userData={{ polyCrown: true }}
      >
        <boxGeometry args={[0.12, 0.2, 0.12]} />
        {mat}
      </mesh>
      <mesh
        position={[0, 0.2, 0]}
        castShadow={castShadow}
        userData={{ polyCrown: true }}
      >
        <boxGeometry args={[0.12, 0.26, 0.12]} />
        {mat}
      </mesh>
      <mesh
        position={[0.14, 0.14, 0]}
        castShadow={castShadow}
        userData={{ polyCrown: true }}
      >
        <boxGeometry args={[0.12, 0.2, 0.12]} />
        {mat}
      </mesh>
    </group>
  );
}

type EnemyAnimMode = 'legs' | 'hop' | 'lurch' | 'heavy';

/**
 * Chunky Crossy-Road-style enemy silhouettes with walk / attack / hit juice.
 */
export function VoxelEnemyMesh({
  kind,
  attackPulse = 0,
  hitFlash = 0,
  koFall = 0,
  moving = false,
  vx = 0,
  vz = 0,
  motionRef,
  juiceRef,
  castShadow = true,
  anim,
}: {
  kind: string;
  attackPulse?: number;
  hitFlash?: number;
  koFall?: number;
  moving?: boolean;
  vx?: number;
  vz?: number;
  motionRef?: MutableRefObject<VoxelMotionSample>;
  juiceRef?: MutableRefObject<VoxelJuiceSample>;
  castShadow?: boolean;
  anim?: VoxelAnimProps;
}) {
  const root = useRef<Group>(null);
  const body = useRef<Group>(null);
  const leftLimb = useRef<Group>(null);
  const rightLimb = useRef<Group>(null);
  const phase = useRef(0);
  const yaw = useRef(anim?.moveYaw ?? 0);
  const lastHurt = useRef(false);

  const blueprint = enemyBody(kind);
  const mode = blueprint.animMode;

  useFrame((_, dt) => {
    const juice = juiceRef?.current;
    const attack = anim?.attack ?? juice?.attack ?? attackPulse;
    const hit = anim?.hit ?? juice?.hit ?? hitFlash;
    const ko = juice?.ko ?? koFall;

    const sample = motionRef?.current;
    const liveMoving = sample?.moving ?? moving;
    const liveVx = sample?.vx ?? vx;
    const liveVz = sample?.vz ?? vz;
    const isMoving =
      liveMoving || (anim?.walkPhase != null && anim.walkPhase > 0);
    if (isMoving) {
      phase.current += dt * (mode === 'hop' ? 9 : mode === 'heavy' ? 7 : 10);
    }
    else if (anim?.walkPhase != null) phase.current = anim.walkPhase;
    else phase.current += dt * 0.2;

    const walk = isMoving ? 1 : 0;
    const swing = Math.sin(phase.current) * walk;
    const speed = Math.hypot(liveVx, liveVz);

    if (speed > 0.0004) yaw.current = Math.atan2(liveVx, liveVz);
    else if (anim?.moveYaw != null) yaw.current = anim.moveYaw;

    if (root.current) {
      root.current.rotation.y = lerp(
        root.current.rotation.y,
        yaw.current,
        Math.min(1, dt * 9),
      );
      root.current.rotation.x = ko * Math.PI * 0.55 - hit * 0.4;
    }

    if (body.current) {
      let bob = 0;
      if (isMoving) {
        if (mode === 'hop') {
          bob = Math.abs(Math.sin(phase.current)) * 0.08;
        } else if (mode === 'lurch') {
          bob = Math.sin(phase.current * 0.5) * 0.03;
        } else if (mode === 'heavy') {
          bob = Math.sin(phase.current * 0.5) * 0.025;
        } else {
          bob = Math.abs(Math.sin(phase.current)) * 0.04;
        }
      } else {
        bob = Math.sin(phase.current * 3) * 0.025;
      }

      const lunge = attack * 0.28;
      const hitNudge = -hit * 0.14;
      body.current.position.y = bob - hit * 0.05;
      body.current.position.z = lunge + hitNudge;

      const squash = 1 - attack * 0.22 - hit * 0.1;
      const stretch = 1 + attack * 0.1;
      body.current.scale.set(stretch, squash, stretch);
      body.current.rotation.x =
        walk * Math.min(0.18, speed * 0.03 + 0.06) + attack * 0.3;
      body.current.rotation.z =
        mode === 'heavy' ? Math.sin(phase.current * 0.5) * 0.035 : 0;
    }

    if (mode === 'legs' || mode === 'heavy') {
      const legSwing = swing * (mode === 'heavy' ? 0.48 : 0.65);
      if (leftLimb.current)
        leftLimb.current.rotation.x = legSwing + attack * 0.4;
      if (rightLimb.current)
        rightLimb.current.rotation.x = -legSwing - attack * 0.9;
    } else if (mode === 'lurch') {
      if (leftLimb.current) leftLimb.current.rotation.z = swing * 0.15;
      if (rightLimb.current) rightLimb.current.rotation.z = -swing * 0.15;
    } else {
      if (leftLimb.current)
        leftLimb.current.rotation.x = swing * 0.35 - attack * 0.6;
      if (rightLimb.current)
        rightLimb.current.rotation.x = -swing * 0.35 + attack * 0.5;
    }

    applyHurtFlash(root.current, hurtFlashAmount(hit), lastHurt);
  });

  return (
    <group ref={root}>
      <group ref={body}>
        {blueprint.staticParts.map((p, i) => (
          <mesh key={`s${i}`} position={p.pos} castShadow={castShadow}>
            <boxGeometry args={p.size} />
            <meshStandardMaterial
              color={p.color}
              roughness={p.roughness ?? 0.55}
              metalness={p.metalness ?? 0}
            />
          </mesh>
        ))}
        <group ref={leftLimb} position={blueprint.leftAnchor}>
          {blueprint.leftParts.map((p, i) => (
            <mesh key={`l${i}`} position={p.pos} castShadow={castShadow}>
              <boxGeometry args={p.size} />
              <meshStandardMaterial
                color={p.color}
                roughness={p.roughness ?? 0.55}
                metalness={p.metalness ?? 0}
              />
            </mesh>
          ))}
        </group>
        <group ref={rightLimb} position={blueprint.rightAnchor}>
          {blueprint.rightParts.map((p, i) => (
            <mesh key={`r${i}`} position={p.pos} castShadow={castShadow}>
              <boxGeometry args={p.size} />
              <meshStandardMaterial
                color={p.color}
                roughness={p.roughness ?? 0.55}
                metalness={p.metalness ?? 0}
              />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
}

type Part = {
  pos: [number, number, number];
  size: [number, number, number];
  color: string;
  roughness?: number;
  metalness?: number;
};

/** Shared material presets for enemy parts — mirrors the player rig's per-role roughness tuning. */
const FUR = { roughness: 0.6, metalness: 0 };
const FABRIC = { roughness: 0.5, metalness: 0 };
const RUBBER = { roughness: 0.75, metalness: 0 };
const HARD_SHELL = { roughness: 0.45, metalness: 0 };
/** No IBL in the battle arena — keep metalness modest so parts don't render flat/dark under analytic-only lighting. */
const METAL_ACCENT = { roughness: 0.35, metalness: 0.25 };
const EYE_GLOSS = { roughness: 0.28, metalness: 0 };

/**
 * Target raw standing height (world units, floor to topmost part) for
 * enemyBody() blueprints. Enemies render with no scale prop anywhere
 * (battle, setup preview, home hero), so these compare 1:1 against the
 * battle-rendered player baseline: avg ~0.95, range ~0.87-1.04
 * (CLONE_RENDER_SCALE 0.85 x unscaled VoxelMiniFig height ~1.02-1.22).
 */
export const ENEMY_TARGET_HEIGHT: Record<string, number> = {
  toddler: 0.58,
  suitcase: 0.64,
  goose: 0.82,
  athlete: 1.02,
  bouncer: 1.14,
  gorilla: 1.45,
  escalator: 1.4,
  bear: 1.69,
  door: 2.28,
};
export const DEFAULT_ENEMY_HEIGHT = 1.08;

type EnemyBlueprint = {
  animMode: EnemyAnimMode;
  staticParts: Part[];
  leftAnchor: [number, number, number];
  rightAnchor: [number, number, number];
  leftParts: Part[];
  rightParts: Part[];
};

function enemyBody(kind: string): EnemyBlueprint {
  switch (kind) {
    case 'gorilla':
      // Bulk over height: a lighter silverback chest patch and real brow/jaw
      // detail sell "big and powerful" without towering over the door/bear.
      // Arms hang static at the sides; the short legs do the walk-swing —
      // keeps animMode: 'legs' unchanged (no battle-cadence side effects).
      return {
        animMode: 'legs',
        staticParts: [
          { pos: [0, 0.75, 0.02], size: [1.05, 0.85, 0.8], color: '#5c3a21', ...FUR },
          { pos: [0, 0.35, 0.1], size: [0.68, 0.32, 0.58], color: '#4a2f18', ...FUR },
          { pos: [0, 0.85, 0.38], size: [0.55, 0.42, 0.06], color: '#8a6a45', ...FUR },
          { pos: [-0.58, 0.68, 0.05], size: [0.3, 0.72, 0.3], color: '#4a2f18', ...FUR },
          { pos: [-0.58, 0.22, 0.14], size: [0.32, 0.22, 0.34], color: '#3d2814', ...FUR },
          { pos: [0.58, 0.68, 0.05], size: [0.3, 0.72, 0.3], color: '#4a2f18', ...FUR },
          { pos: [0.58, 0.22, 0.14], size: [0.32, 0.22, 0.34], color: '#3d2814', ...FUR },
          { pos: [0, 1.26, 0.14], size: [0.46, 0.4, 0.44], color: '#6b4423', ...FUR },
          { pos: [0, 1.42, 0.34], size: [0.36, 0.08, 0.1], color: '#4a2f18', ...FUR },
          { pos: [-0.11, 1.34, 0.35], size: [0.07, 0.06, 0.03], color: '#e8d9b5', ...HARD_SHELL },
          { pos: [-0.11, 1.34, 0.365], size: [0.03, 0.03, 0.015], color: '#1a1a1a', ...EYE_GLOSS },
          { pos: [0.11, 1.34, 0.35], size: [0.07, 0.06, 0.03], color: '#e8d9b5', ...HARD_SHELL },
          { pos: [0.11, 1.34, 0.365], size: [0.03, 0.03, 0.015], color: '#1a1a1a', ...EYE_GLOSS },
          { pos: [0, 1.1, 0.38], size: [0.3, 0.16, 0.22], color: '#3d2814', ...FUR },
          { pos: [0, 1.16, 0.47], size: [0.1, 0.05, 0.04], color: '#2a1a0d', ...FUR },
          { pos: [-0.24, 1.3, 0.1], size: [0.08, 0.14, 0.08], color: '#5c3a21', ...FUR },
          { pos: [0.24, 1.3, 0.1], size: [0.08, 0.14, 0.08], color: '#5c3a21', ...FUR },
        ],
        leftAnchor: [-0.2, 0.38, 0],
        rightAnchor: [0.2, 0.38, 0],
        leftParts: [
          { pos: [0, -0.14, 0.02], size: [0.26, 0.32, 0.28], color: '#4a2f18', ...FUR },
          { pos: [0, -0.32, 0.1], size: [0.28, 0.1, 0.3], color: '#3d2814', ...RUBBER },
        ],
        rightParts: [
          { pos: [0, -0.14, 0.02], size: [0.26, 0.32, 0.28], color: '#4a2f18', ...FUR },
          { pos: [0, -0.32, 0.1], size: [0.28, 0.1, 0.3], color: '#3d2814', ...RUBBER },
        ],
      };
    case 'bear':
      // Low, broad quadruped: cinnamon chest, expressive muzzle, and four
      // chunky paws make the silhouette read even at army-scale.
      return {
        animMode: 'heavy',
        staticParts: [
          // Barrel and shoulder ruff
          { pos: [0, 0.75, -0.06], size: [1.08, 0.76, 1.02], color: '#5a351f', ...FUR },
          { pos: [0, 0.84, 0.29], size: [0.92, 0.62, 0.66], color: '#754727', ...FUR },
          { pos: [0, 0.65, 0.48], size: [0.64, 0.38, 0.3], color: '#b87943', ...FUR },
          { pos: [0, 1.03, 0.31], size: [0.56, 0.42, 0.5], color: '#87502e', ...FUR },
          // Head, cheeks, and broad muzzle
          { pos: [0, 1.3, 0.5], size: [0.62, 0.54, 0.6], color: '#633a23', ...FUR },
          { pos: [-0.12, 1.16, 0.81], size: [0.23, 0.23, 0.28], color: '#bb7c48', ...FUR },
          { pos: [0.12, 1.16, 0.81], size: [0.23, 0.23, 0.28], color: '#bb7c48', ...FUR },
          { pos: [0, 1.18, 1.0], size: [0.16, 0.12, 0.12], color: '#25140f', ...EYE_GLOSS },
          { pos: [0, 1.08, 0.98], size: [0.1, 0.04, 0.04], color: '#3a1e15', ...FUR },
          // Warm ears with inset centers
          { pos: [-0.22, 1.58, 0.45], size: [0.22, 0.22, 0.2], color: '#704326', ...FUR },
          { pos: [0.22, 1.58, 0.45], size: [0.22, 0.22, 0.2], color: '#704326', ...FUR },
          { pos: [-0.22, 1.58, 0.56], size: [0.11, 0.11, 0.04], color: '#c17b55', ...FUR },
          { pos: [0.22, 1.58, 0.56], size: [0.11, 0.11, 0.04], color: '#c17b55', ...FUR },
          // Eyes, brows, back highlight, and a little tail
          { pos: [-0.17, 1.38, 0.79], size: [0.07, 0.07, 0.05], color: '#1c100c', ...EYE_GLOSS },
          { pos: [0.17, 1.38, 0.79], size: [0.07, 0.07, 0.05], color: '#1c100c', ...EYE_GLOSS },
          { pos: [-0.17, 1.41, 0.82], size: [0.025, 0.025, 0.015], color: '#fff1d0', ...EYE_GLOSS },
          { pos: [0.17, 1.41, 0.82], size: [0.025, 0.025, 0.015], color: '#fff1d0', ...EYE_GLOSS },
          { pos: [-0.17, 1.45, 0.79], size: [0.14, 0.05, 0.06], color: '#3a2115', ...FUR },
          { pos: [0.17, 1.45, 0.79], size: [0.14, 0.05, 0.06], color: '#3a2115', ...FUR },
          { pos: [0, 0.82, -0.58], size: [0.3, 0.3, 0.28], color: '#492a1a', ...FUR },
        ],
        leftAnchor: [-0.44, 0.48, 0],
        rightAnchor: [0.44, 0.48, 0],
        leftParts: [
          // Front leg
          { pos: [0, -0.13, 0.31], size: [0.31, 0.42, 0.34], color: '#633a22', ...FUR },
          { pos: [0, -0.35, 0.34], size: [0.39, 0.17, 0.42], color: '#3f2518', ...RUBBER },
          { pos: [0, -0.43, 0.48], size: [0.24, 0.06, 0.09], color: '#dfbd86', ...RUBBER },
          // Rear leg
          { pos: [0, -0.14, -0.3], size: [0.35, 0.44, 0.38], color: '#6c4024', ...FUR },
          { pos: [0, -0.36, -0.33], size: [0.41, 0.17, 0.44], color: '#3f2518', ...RUBBER },
          { pos: [0, -0.44, -0.48], size: [0.24, 0.06, 0.09], color: '#dfbd86', ...RUBBER },
        ],
        rightParts: [
          // Front leg
          { pos: [0, -0.13, 0.31], size: [0.31, 0.42, 0.34], color: '#633a22', ...FUR },
          { pos: [0, -0.35, 0.34], size: [0.39, 0.17, 0.42], color: '#3f2518', ...RUBBER },
          { pos: [0, -0.43, 0.48], size: [0.24, 0.06, 0.09], color: '#dfbd86', ...RUBBER },
          // Rear leg
          { pos: [0, -0.14, -0.3], size: [0.35, 0.44, 0.38], color: '#6c4024', ...FUR },
          { pos: [0, -0.36, -0.33], size: [0.41, 0.17, 0.44], color: '#3f2518', ...RUBBER },
          { pos: [0, -0.44, -0.48], size: [0.24, 0.06, 0.09], color: '#dfbd86', ...RUBBER },
        ],
      };
    case 'goose':
      // Small but furious — hiss-forward posture, chaos-comedy not horror.
      return {
        animMode: 'hop',
        staticParts: [
          { pos: [0, 0.3, -0.03], size: [0.36, 0.34, 0.5], color: '#f5f5f5', ...FUR },
          { pos: [0, 0.28, -0.28], size: [0.14, 0.12, 0.14], color: '#ececec', ...FUR },
          { pos: [-0.19, 0.32, -0.02], size: [0.08, 0.24, 0.34], color: '#e8e8e8', ...FUR },
          { pos: [0.19, 0.32, -0.02], size: [0.08, 0.24, 0.34], color: '#e8e8e8', ...FUR },
          { pos: [0, 0.46, 0.14], size: [0.16, 0.22, 0.16], color: '#f8f8f8', ...FUR },
          { pos: [0, 0.62, 0.3], size: [0.15, 0.22, 0.15], color: '#f8f8f8', ...FUR },
          { pos: [0, 0.72, 0.42], size: [0.22, 0.2, 0.22], color: '#ffffff', ...FUR },
          { pos: [-0.06, 0.74, 0.51], size: [0.045, 0.045, 0.03], color: '#1a1a1a', ...EYE_GLOSS },
          { pos: [0.06, 0.74, 0.51], size: [0.045, 0.045, 0.03], color: '#1a1a1a', ...EYE_GLOSS },
          { pos: [0, 0.7, 0.56], size: [0.11, 0.07, 0.22], color: '#f4a261', ...HARD_SHELL },
          { pos: [0, 0.655, 0.58], size: [0.09, 0.05, 0.18], color: '#e76f51', ...HARD_SHELL },
        ],
        leftAnchor: [-0.1, 0.13, 0],
        rightAnchor: [0.1, 0.13, 0],
        leftParts: [
          { pos: [0, 0, 0.02], size: [0.08, 0.16, 0.09], color: '#e9c46a', ...RUBBER },
          { pos: [0, -0.09, 0.05], size: [0.12, 0.03, 0.14], color: '#d99a2b', ...RUBBER },
        ],
        rightParts: [
          { pos: [0, 0, 0.02], size: [0.08, 0.16, 0.09], color: '#e9c46a', ...RUBBER },
          { pos: [0, -0.09, 0.05], size: [0.12, 0.03, 0.14], color: '#d99a2b', ...RUBBER },
        ],
      };
    case 'door':
      // Flat rectangular door + handle (Black Friday) — a sale sticker and
      // battle-worn dents sell "trampled entrance," not just a plain slab.
      return {
        animMode: 'lurch',
        staticParts: [
          { pos: [0, 1.15, 0], size: [1.15, 2.25, 0.16], color: '#5c4030', ...HARD_SHELL },
          { pos: [0, 1.15, -0.02], size: [1.05, 2.1, 0.08], color: '#6b4f2a', ...HARD_SHELL },
          { pos: [0, 2.22, 0], size: [1.2, 0.12, 0.2], color: '#3d2b1f', ...HARD_SHELL },
          { pos: [0, 0.08, 0], size: [1.2, 0.12, 0.22], color: '#3d2b1f', ...HARD_SHELL },
          { pos: [-0.52, 1.15, 0.02], size: [0.08, 2.1, 0.1], color: '#4a3728', ...HARD_SHELL },
          { pos: [0.52, 1.15, 0.02], size: [0.08, 2.1, 0.1], color: '#4a3728', ...HARD_SHELL },
          { pos: [0.25, 0.6, 0.09], size: [0.16, 0.1, 0.015], color: '#4a3728', ...HARD_SHELL },
          { pos: [-0.15, 1.8, 0.09], size: [0.12, 0.08, 0.015], color: '#4a3728', ...HARD_SHELL },
          { pos: [-0.3, 1.5, 0.09], size: [0.24, 0.24, 0.02], color: '#ffd400', ...HARD_SHELL },
          { pos: [-0.3, 1.5, 0.1], size: [0.13, 0.13, 0.01], color: '#e63946', ...HARD_SHELL },
          { pos: [0.38, 1.35, 0.13], size: [0.1, 0.1, 0.08], color: '#2a2a2a', ...METAL_ACCENT },
          { pos: [0.38, 1.35, 0.18], size: [0.03, 0.03, 0.02], color: '#0d0d0d', ...EYE_GLOSS },
          { pos: [0.38, 1.05, 0.14], size: [0.14, 0.14, 0.1], color: '#c9a227', ...METAL_ACCENT },
          { pos: [0.48, 1.05, 0.1], size: [0.08, 0.06, 0.18], color: '#b8860b', ...METAL_ACCENT },
        ],
        leftAnchor: [-0.4, 0.4, 0],
        rightAnchor: [0.4, 0.4, 0],
        leftParts: [],
        rightParts: [],
      };
    case 'athlete':
      // Lean, human-scale — the joke is that an ordinary jogger is in this
      // fight at all, so it shouldn't tower like the rest of the roster.
      return {
        animMode: 'legs',
        staticParts: [
          { pos: [0, 0.69, 0], size: [0.22, 0.22, 0.15], color: '#e63946', ...FABRIC },
          { pos: [0, 0.51, 0], size: [0.24, 0.14, 0.16], color: '#1d3557', ...FABRIC },
          { pos: [0, 0.69, 0.085], size: [0.1, 0.11, 0.02], color: '#ffffff', ...FABRIC },
          { pos: [0, 0.69, 0.1], size: [0.025, 0.08, 0.01], color: '#1d3557', ...FABRIC },
          { pos: [0, 0.9, 0], size: [0.2, 0.2, 0.2], color: '#e9c4a0', ...FUR },
          { pos: [0, 0.85, 0], size: [0.21, 0.035, 0.21], color: '#1d3557', ...FABRIC },
          { pos: [-0.045, 0.895, 0.1], size: [0.04, 0.04, 0.03], color: '#1a1a1a', ...EYE_GLOSS },
          { pos: [0.045, 0.895, 0.1], size: [0.04, 0.04, 0.03], color: '#1a1a1a', ...EYE_GLOSS },
          { pos: [-0.155, 0.72, 0], size: [0.09, 0.2, 0.09], color: '#e9c4a0', ...FUR },
          { pos: [-0.2, 0.6, 0.09], size: [0.08, 0.16, 0.08], color: '#e9c4a0', ...FUR },
          { pos: [0.155, 0.72, 0], size: [0.09, 0.2, 0.09], color: '#e9c4a0', ...FUR },
          { pos: [0.2, 0.6, 0.09], size: [0.08, 0.16, 0.08], color: '#e9c4a0', ...FUR },
        ],
        leftAnchor: [-0.14, 0.44, 0],
        rightAnchor: [0.14, 0.44, 0],
        leftParts: [
          { pos: [0, -0.15, 0], size: [0.12, 0.24, 0.13], color: '#e9c4a0', ...FUR },
          { pos: [0, -0.37, 0.03], size: [0.14, 0.1, 0.18], color: '#1d3557', ...RUBBER },
        ],
        rightParts: [
          { pos: [0, -0.15, 0], size: [0.12, 0.24, 0.13], color: '#e9c4a0', ...FUR },
          { pos: [0, -0.37, 0.03], size: [0.14, 0.1, 0.18], color: '#1d3557', ...RUBBER },
        ],
      };
    case 'escalator':
      // Mechanical wedge / steps — hazard stripes and a motor housing sell
      // "moving machinery," not just a gray ramp.
      return {
        animMode: 'lurch',
        staticParts: [
          { pos: [0, 0.18, -0.55], size: [1.35, 0.28, 0.45], color: '#8a8a8a', ...HARD_SHELL },
          { pos: [0, 0.42, -0.2], size: [1.35, 0.28, 0.45], color: '#777777', ...HARD_SHELL },
          { pos: [0, 0.66, 0.15], size: [1.35, 0.28, 0.45], color: '#666666', ...HARD_SHELL },
          { pos: [0, 0.9, 0.5], size: [1.35, 0.28, 0.45], color: '#555555', ...HARD_SHELL },
          { pos: [0, 0.335, -0.325], size: [1.3, 0.03, 0.06], color: '#ffd400', ...FABRIC },
          { pos: [0, 0.575, 0.025], size: [1.3, 0.03, 0.06], color: '#ffd400', ...FABRIC },
          { pos: [0, 0.815, 0.375], size: [1.3, 0.03, 0.06], color: '#ffd400', ...FABRIC },
          { pos: [-0.72, 0.68, 0], size: [0.1, 1.35, 1.5], color: '#333333', ...HARD_SHELL },
          { pos: [0.72, 0.68, 0], size: [0.1, 1.35, 1.5], color: '#333333', ...HARD_SHELL },
          { pos: [-0.72, 1.36, 0], size: [0.12, 0.1, 1.5], color: '#222222', ...RUBBER },
          { pos: [0.72, 1.36, 0], size: [0.12, 0.1, 1.5], color: '#222222', ...RUBBER },
          { pos: [-0.72, 1.4, 0.7], size: [0.14, 0.08, 0.14], color: '#1a1a1a', ...RUBBER },
          { pos: [0.72, 1.4, 0.7], size: [0.14, 0.08, 0.14], color: '#1a1a1a', ...RUBBER },
          { pos: [0, 0.05, -0.75], size: [1.4, 0.12, 0.2], color: '#4a4a4a', ...HARD_SHELL },
          { pos: [0, 0.95, 0.78], size: [1.15, 0.05, 0.08], color: '#9a9a9a', ...METAL_ACCENT },
          { pos: [0, 0.95, 0.72], size: [1.1, 0.08, 0.12], color: '#c1121f', ...HARD_SHELL },
        ],
        leftAnchor: [0, 0.5, -0.3],
        rightAnchor: [0, 0.7, 0.3],
        leftParts: [],
        rightParts: [],
      };
    case 'bouncer':
      // Human-scale but wide — the width, not the height, is what should
      // read as "tank" next to the leaner athlete.
      return {
        animMode: 'legs',
        staticParts: [
          { pos: [0, 0.38, 0], size: [0.5, 0.24, 0.3], color: '#0d0d0d', ...FABRIC },
          { pos: [0, 0.65, 0], size: [0.56, 0.3, 0.32], color: '#141414', ...FABRIC },
          { pos: [0, 0.79, 0.19], size: [0.32, 0.06, 0.06], color: '#3a3a3a', ...FABRIC },
          { pos: [-0.37, 0.63, 0], size: [0.16, 0.46, 0.16], color: '#111111', ...FABRIC },
          { pos: [0.37, 0.63, 0], size: [0.16, 0.46, 0.16], color: '#111111', ...FABRIC },
          { pos: [0, 0.94, 0], size: [0.28, 0.28, 0.28], color: '#c68642', ...FUR },
          { pos: [0, 0.99, 0.16], size: [0.26, 0.07, 0.05], color: '#0a0a0a', ...HARD_SHELL },
          { pos: [-0.065, 0.995, 0.185], size: [0.03, 0.02, 0.01], color: '#dfefff', ...EYE_GLOSS },
          { pos: [0.065, 0.995, 0.185], size: [0.03, 0.02, 0.01], color: '#dfefff', ...EYE_GLOSS },
          { pos: [0.15, 0.93, 0.1], size: [0.03, 0.03, 0.03], color: '#c9a227', ...METAL_ACCENT },
          { pos: [0, 1.11, 0], size: [0.24, 0.06, 0.22], color: '#0a0a0a', ...FUR },
        ],
        leftAnchor: [-0.22, 0.26, 0],
        rightAnchor: [0.22, 0.26, 0],
        leftParts: [
          { pos: [0, -0.09, 0], size: [0.16, 0.24, 0.15], color: '#1a1a1a', ...FABRIC },
          { pos: [0, -0.22, 0.03], size: [0.17, 0.08, 0.17], color: '#0a0a0a', ...RUBBER },
        ],
        rightParts: [
          { pos: [0, -0.09, 0], size: [0.16, 0.24, 0.15], color: '#1a1a1a', ...FABRIC },
          { pos: [0, -0.22, 0.03], size: [0.17, 0.08, 0.17], color: '#0a0a0a', ...RUBBER },
        ],
      };
    case 'toddler':
      // Tiny, top-heavy proportions — the big head sells "small and chaotic"
      // better than shrinking everything uniformly would.
      return {
        animMode: 'hop',
        staticParts: [
          { pos: [0, 0.19, 0], size: [0.28, 0.13, 0.22], color: '#fef6e4', ...FABRIC },
          { pos: [0, 0.19, 0.12], size: [0.05, 0.05, 0.02], color: '#ffd166', ...FABRIC },
          { pos: [0, 0.305, 0], size: [0.27, 0.11, 0.23], color: '#ff6b6b', ...FABRIC },
          { pos: [0, 0.355, 0.13], size: [0.13, 0.06, 0.03], color: '#ffffff', ...FABRIC },
          { pos: [0, 0.46, 0], size: [0.27, 0.2, 0.25], color: '#f6e0c8', ...FUR },
          { pos: [-0.055, 0.49, 0.12], size: [0.045, 0.045, 0.03], color: '#1a1a1a', ...EYE_GLOSS },
          { pos: [0.055, 0.49, 0.12], size: [0.045, 0.045, 0.03], color: '#1a1a1a', ...EYE_GLOSS },
          { pos: [0, 0.42, 0.13], size: [0.06, 0.04, 0.03], color: '#ff8fa3', ...RUBBER },
          { pos: [-0.07, 0.565, -0.03], size: [0.05, 0.06, 0.05], color: '#c99a4b', ...FUR },
          { pos: [0.06, 0.57, 0.02], size: [0.045, 0.055, 0.045], color: '#c99a4b', ...FUR },
        ],
        leftAnchor: [-0.1, 0.09, 0],
        rightAnchor: [0.1, 0.09, 0],
        leftParts: [
          { pos: [0, 0, 0.01], size: [0.12, 0.14, 0.14], color: '#4cc9f0', ...FABRIC },
        ],
        rightParts: [
          { pos: [0, 0, 0.01], size: [0.12, 0.14, 0.14], color: '#4cc9f0', ...FABRIC },
        ],
      };
    case 'suitcase':
      // Small chaos-hazard luggage — rounded shell, a front pocket, and a
      // luggage-tag fleck keep it reading as an object, not just a block.
      return {
        animMode: 'hop',
        staticParts: [
          { pos: [0, 0.33, 0], size: [0.62, 0.34, 0.36], color: '#264653', ...HARD_SHELL },
          { pos: [0, 0.33, 0.2], size: [0.48, 0.22, 0.08], color: '#2f5a68', ...HARD_SHELL },
          { pos: [0, 0.33, 0.25], size: [0.4, 0.05, 0.03], color: '#2a9d8f', ...HARD_SHELL },
          { pos: [0, 0.505, 0], size: [0.64, 0.03, 0.38], color: '#e9c46a', ...METAL_ACCENT },
          { pos: [0, 0.585, 0], size: [0.26, 0.09, 0.09], color: '#e9c46a', ...METAL_ACCENT },
          { pos: [0.2, 0.5, 0.2], size: [0.05, 0.08, 0.02], color: '#e63946', ...EYE_GLOSS },
        ],
        leftAnchor: [-0.28, 0.09, 0],
        rightAnchor: [0.28, 0.09, 0],
        leftParts: [
          { pos: [0, 0, 0], size: [0.13, 0.13, 0.13], color: '#1a1a1a', ...RUBBER },
          { pos: [0, 0.02, 0], size: [0.05, 0.05, 0.14], color: '#3a3a3a', ...METAL_ACCENT },
        ],
        rightParts: [
          { pos: [0, 0, 0], size: [0.13, 0.13, 0.13], color: '#1a1a1a', ...RUBBER },
          { pos: [0, 0.02, 0], size: [0.05, 0.05, 0.14], color: '#3a3a3a', ...METAL_ACCENT },
        ],
      };
    default:
      // Fallback blob, sized to DEFAULT_ENEMY_HEIGHT so an unrecognized kind
      // still lands in the MEDIUM band rather than towering or vanishing.
      return {
        animMode: 'legs',
        staticParts: [
          { pos: [0, 0.49, 0], size: [0.52, 0.67, 0.38], color: '#c1121f', ...FABRIC },
          { pos: [0, 0.94, 0], size: [0.36, 0.29, 0.32], color: '#e63946', ...FUR },
          { pos: [-0.1, 0.965, 0.18], size: [0.08, 0.08, 0.04], color: '#1a1a1a', ...EYE_GLOSS },
          { pos: [0.1, 0.965, 0.18], size: [0.08, 0.08, 0.04], color: '#1a1a1a', ...EYE_GLOSS },
        ],
        leftAnchor: [-0.28, 0.4, 0],
        rightAnchor: [0.28, 0.4, 0],
        leftParts: [
          { pos: [0, -0.13, 0], size: [0.14, 0.36, 0.14], color: '#9b2226', ...FABRIC },
        ],
        rightParts: [
          { pos: [0, -0.13, 0], size: [0.14, 0.36, 0.14], color: '#9b2226', ...FABRIC },
        ],
      };
  }
}
