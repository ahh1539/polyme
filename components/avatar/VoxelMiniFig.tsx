'use client';

import { useRef, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group, Mesh, MeshStandardMaterial } from 'three';
import { avatarToMeshParams } from '@/lib/avatar';
import type { HairStyle, MeshParams, QuickStats } from '@/lib/avatar';

/** Minecraft-style red overlay — drives emissive on every body part. */
function applyHurtFlash(
  root: Group | null,
  amount: number,
  last: MutableRefObject<number>,
) {
  if (!root) return;
  if (Math.abs(amount - last.current) < 0.02) return;
  last.current = amount;
  const on = amount > 0.01;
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
  legsY: 1,
  torsoY: 1,
  torsoXZ: 1,
  limbThickness: 1,
  headScale: 1,
  postureLean: 0,
  idleBobAmp: 0.04,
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
  const lastHurt = useRef(-1);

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

  const legH = 0.38 * mesh.legsY;
  const torsoH = 0.42 * mesh.torsoY;
  const torsoW = 0.36 * mesh.torsoXZ;
  const torsoD = 0.22 * Math.min(1.15, mesh.torsoXZ);
  const limb = 0.12 * mesh.limbThickness;
  const headS = 0.28 * mesh.headScale;
  const headY = legH + torsoH + headS * 0.55;
  const armY = legH + torsoH * 0.55;

  return (
    <group scale={scale}>
      <group ref={root}>
        <group ref={body}>
          {/* Legs */}
          <group ref={leftLeg} position={[-0.1, 0, 0]}>
            <mesh position={[0, legH * 0.5, 0]} castShadow={castShadow}>
              <boxGeometry args={[limb * 1.05, legH, limb * 1.1]} />
              <meshStandardMaterial color={pants} roughness={0.55} />
            </mesh>
            <mesh position={[0, 0.05, 0.04]} castShadow={castShadow}>
              <boxGeometry args={[limb * 1.15, 0.08, limb * 1.4]} />
              <meshStandardMaterial color={shade(pants, -20)} />
            </mesh>
          </group>
          <group ref={rightLeg} position={[0.1, 0, 0]}>
            <mesh position={[0, legH * 0.5, 0]} castShadow={castShadow}>
              <boxGeometry args={[limb * 1.05, legH, limb * 1.1]} />
              <meshStandardMaterial color={pants} roughness={0.55} />
            </mesh>
            <mesh position={[0, 0.05, 0.04]} castShadow={castShadow}>
              <boxGeometry args={[limb * 1.15, 0.08, limb * 1.4]} />
              <meshStandardMaterial color={shade(pants, -20)} />
            </mesh>
          </group>

          {/* Torso */}
          <mesh position={[0, legH + torsoH * 0.5, 0]} castShadow={castShadow}>
            <boxGeometry args={[torsoW, torsoH, torsoD]} />
            <meshStandardMaterial color={outfit} roughness={0.5} />
          </mesh>

          {/* Arms */}
          <group
            ref={leftArm}
            position={[-(torsoW * 0.5 + limb * 0.55), armY, 0]}
          >
            <mesh position={[0, -torsoH * 0.35, 0]} castShadow={castShadow}>
              <boxGeometry args={[limb, torsoH * 0.85, limb]} />
              <meshStandardMaterial color={colors.skin} />
            </mesh>
          </group>
          <group
            ref={rightArm}
            position={[torsoW * 0.5 + limb * 0.55, armY, 0]}
          >
            <mesh position={[0, -torsoH * 0.35, 0]} castShadow={castShadow}>
              <boxGeometry args={[limb, torsoH * 0.85, limb]} />
              <meshStandardMaterial color={colors.skin} />
            </mesh>
          </group>

          {/* Oversized head */}
          <mesh position={[0, headY, 0]} castShadow={castShadow}>
            <boxGeometry args={[headS, headS, headS * 0.9]} />
            <meshStandardMaterial color={colors.skin} />
          </mesh>

          {/* Eyes */}
          <mesh position={[-headS * 0.2, headY + headS * 0.08, headS * 0.48]}>
            <boxGeometry args={[headS * 0.14, headS * 0.14, 0.04]} />
            <meshStandardMaterial color="#1a1a1a" />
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
          <mesh position={[0, top + headS * 0.05, 0.02]} castShadow={castShadow}>
            <boxGeometry args={[headS * 1.1, headS * 0.32, headS * 0.95]} />
            <meshStandardMaterial color={color} />
          </mesh>
          <mesh
            position={[-headS * 0.28, top + headS * 0.22, 0.08]}
            castShadow={castShadow}
          >
            <boxGeometry args={[headS * 0.28, headS * 0.28, headS * 0.28]} />
            <meshStandardMaterial color={color} />
          </mesh>
        </group>
      );
    case 'ponytail':
      return (
        <group>
          {/* Crown — overhangs the head so no side pieces (avoids z-fight) */}
          <mesh
            position={[0, top + headS * 0.02, -headS * 0.02]}
            castShadow={castShadow}
          >
            <boxGeometry args={[headS * 1.14, headS * 0.28, headS * 1.0]} />
            <meshStandardMaterial color={color} />
          </mesh>
          {/* Back plate — bridges crown into the gather */}
          <mesh
            position={[0, headY + headS * 0.18, -headS * 0.52]}
            castShadow={castShadow}
          >
            <boxGeometry args={[headS * 0.9, headS * 0.55, headS * 0.24]} />
            <meshStandardMaterial color={color} />
          </mesh>
          {/* High gather knot */}
          <mesh
            position={[0, top - headS * 0.02, -headS * 0.62]}
            castShadow={castShadow}
          >
            <boxGeometry args={[headS * 0.34, headS * 0.3, headS * 0.3]} />
            <meshStandardMaterial color={color} />
          </mesh>
          {/* Continuous tapered tail — one parent, overlapping segments */}
          <group
            position={[0, top - headS * 0.12, -headS * 0.72]}
            rotation={[-0.55, 0, 0]}
          >
            <mesh position={[0, -headS * 0.22, 0]} castShadow={castShadow}>
              <boxGeometry args={[headS * 0.26, headS * 0.52, headS * 0.26]} />
              <meshStandardMaterial color={color} />
            </mesh>
            <mesh position={[0, -headS * 0.58, 0]} castShadow={castShadow}>
              <boxGeometry args={[headS * 0.2, headS * 0.42, headS * 0.2]} />
              <meshStandardMaterial color={color} />
            </mesh>
            <mesh position={[0, -headS * 0.9, 0]} castShadow={castShadow}>
              <boxGeometry args={[headS * 0.14, headS * 0.36, headS * 0.14]} />
              <meshStandardMaterial color={color} />
            </mesh>
          </group>
        </group>
      );
    case 'afro':
      return (
        <mesh position={[0, top + headS * 0.2, 0]} castShadow={castShadow}>
          <boxGeometry args={[headS * 1.35, headS * 0.85, headS * 1.3]} />
          <meshStandardMaterial color={color} />
        </mesh>
      );
    case 'mohawk':
      return (
        <mesh position={[0, top + headS * 0.28, 0]} castShadow={castShadow}>
          <boxGeometry args={[headS * 0.22, headS * 0.55, headS * 0.85]} />
          <meshStandardMaterial color={color} />
        </mesh>
      );
    case 'bun':
      return (
        <group>
          <mesh position={[0, top + headS * 0.02, 0.02]} castShadow={castShadow}>
            <boxGeometry args={[headS * 1.05, headS * 0.24, headS * 0.95]} />
            <meshStandardMaterial color={color} />
          </mesh>
          <mesh position={[0, top + headS * 0.32, 0]} castShadow={castShadow}>
            <boxGeometry args={[headS * 0.4, headS * 0.4, headS * 0.4]} />
            <meshStandardMaterial color={color} />
          </mesh>
        </group>
      );
    case 'long':
      return (
        <group>
          <mesh position={[0, top + headS * 0.02, 0.02]} castShadow={castShadow}>
            <boxGeometry args={[headS * 1.08, headS * 0.26, headS * 0.95]} />
            <meshStandardMaterial color={color} />
          </mesh>
          <mesh
            position={[0, headY - headS * 0.15, -headS * 0.4]}
            castShadow={castShadow}
          >
            <boxGeometry args={[headS * 1.0, headS * 0.85, headS * 0.28]} />
            <meshStandardMaterial color={color} />
          </mesh>
        </group>
      );
    case 'short':
    default:
      return (
        <mesh position={[0, top + headS * 0.02, 0.02]} castShadow={castShadow}>
          <boxGeometry args={[headS * 1.05, headS * 0.28, headS * 0.95]} />
          <meshStandardMaterial color={color} />
        </mesh>
      );
  }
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
  const lastHurt = useRef(-1);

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
            <meshStandardMaterial color={p.color} />
          </mesh>
        ))}
        <group ref={leftLimb} position={blueprint.leftAnchor}>
          {blueprint.leftParts.map((p, i) => (
            <mesh key={`l${i}`} position={p.pos} castShadow={castShadow}>
              <boxGeometry args={p.size} />
              <meshStandardMaterial color={p.color} />
            </mesh>
          ))}
        </group>
        <group ref={rightLimb} position={blueprint.rightAnchor}>
          {blueprint.rightParts.map((p, i) => (
            <mesh key={`r${i}`} position={p.pos} castShadow={castShadow}>
              <boxGeometry args={p.size} />
              <meshStandardMaterial color={p.color} />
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
};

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
      // Big brown body, long arms, small head
      return {
        animMode: 'legs',
        staticParts: [
          { pos: [0, 0.62, 0.05], size: [0.95, 0.85, 0.72], color: '#5c3a21' },
          { pos: [0, 0.28, 0.08], size: [0.7, 0.35, 0.55], color: '#4a2f18' },
          { pos: [0, 1.18, 0.12], size: [0.42, 0.38, 0.42], color: '#6b4423' },
          { pos: [0, 1.05, 0.32], size: [0.28, 0.18, 0.18], color: '#3d2814' },
          { pos: [-0.18, 0.12, 0.05], size: [0.22, 0.22, 0.28], color: '#3d2814' },
          { pos: [0.18, 0.12, 0.05], size: [0.22, 0.22, 0.28], color: '#3d2814' },
        ],
        leftAnchor: [-0.55, 0.7, 0],
        rightAnchor: [0.55, 0.7, 0],
        leftParts: [
          { pos: [0, -0.35, 0.05], size: [0.32, 0.85, 0.32], color: '#4a2f18' },
          { pos: [0, -0.78, 0.12], size: [0.34, 0.22, 0.34], color: '#3d2814' },
        ],
        rightParts: [
          { pos: [0, -0.35, 0.05], size: [0.32, 0.85, 0.32], color: '#4a2f18' },
          { pos: [0, -0.78, 0.12], size: [0.34, 0.22, 0.34], color: '#3d2814' },
        ],
      };
    case 'bear':
      // Low, broad quadruped: cinnamon chest, expressive muzzle, and four
      // chunky paws make the silhouette read even at army-scale.
      return {
        animMode: 'heavy',
        staticParts: [
          // Barrel and shoulder ruff
          { pos: [0, 0.75, -0.06], size: [1.08, 0.76, 1.02], color: '#5a351f' },
          { pos: [0, 0.84, 0.29], size: [0.92, 0.62, 0.66], color: '#754727' },
          { pos: [0, 0.65, 0.48], size: [0.64, 0.38, 0.3], color: '#b87943' },
          { pos: [0, 1.03, 0.31], size: [0.56, 0.42, 0.5], color: '#87502e' },
          // Head, cheeks, and broad muzzle
          { pos: [0, 1.3, 0.5], size: [0.62, 0.54, 0.6], color: '#633a23' },
          { pos: [-0.12, 1.16, 0.81], size: [0.23, 0.23, 0.28], color: '#bb7c48' },
          { pos: [0.12, 1.16, 0.81], size: [0.23, 0.23, 0.28], color: '#bb7c48' },
          { pos: [0, 1.18, 1.0], size: [0.16, 0.12, 0.12], color: '#25140f' },
          { pos: [0, 1.08, 0.98], size: [0.1, 0.04, 0.04], color: '#3a1e15' },
          // Warm ears with inset centers
          { pos: [-0.22, 1.58, 0.45], size: [0.22, 0.22, 0.2], color: '#704326' },
          { pos: [0.22, 1.58, 0.45], size: [0.22, 0.22, 0.2], color: '#704326' },
          { pos: [-0.22, 1.58, 0.56], size: [0.11, 0.11, 0.04], color: '#c17b55' },
          { pos: [0.22, 1.58, 0.56], size: [0.11, 0.11, 0.04], color: '#c17b55' },
          // Eyes, brows, back highlight, and a little tail
          { pos: [-0.17, 1.38, 0.79], size: [0.07, 0.07, 0.05], color: '#1c100c' },
          { pos: [0.17, 1.38, 0.79], size: [0.07, 0.07, 0.05], color: '#1c100c' },
          { pos: [-0.17, 1.41, 0.82], size: [0.025, 0.025, 0.015], color: '#fff1d0' },
          { pos: [0.17, 1.41, 0.82], size: [0.025, 0.025, 0.015], color: '#fff1d0' },
          { pos: [-0.17, 1.45, 0.79], size: [0.14, 0.05, 0.06], color: '#3a2115' },
          { pos: [0.17, 1.45, 0.79], size: [0.14, 0.05, 0.06], color: '#3a2115' },
          { pos: [0, 0.82, -0.58], size: [0.3, 0.3, 0.28], color: '#492a1a' },
        ],
        leftAnchor: [-0.44, 0.48, 0],
        rightAnchor: [0.44, 0.48, 0],
        leftParts: [
          // Front leg
          { pos: [0, -0.13, 0.31], size: [0.31, 0.42, 0.34], color: '#633a22' },
          { pos: [0, -0.35, 0.34], size: [0.39, 0.17, 0.42], color: '#3f2518' },
          { pos: [0, -0.43, 0.48], size: [0.24, 0.06, 0.09], color: '#dfbd86' },
          // Rear leg
          { pos: [0, -0.14, -0.3], size: [0.35, 0.44, 0.38], color: '#6c4024' },
          { pos: [0, -0.36, -0.33], size: [0.41, 0.17, 0.44], color: '#3f2518' },
          { pos: [0, -0.44, -0.48], size: [0.24, 0.06, 0.09], color: '#dfbd86' },
        ],
        rightParts: [
          // Front leg
          { pos: [0, -0.13, 0.31], size: [0.31, 0.42, 0.34], color: '#633a22' },
          { pos: [0, -0.35, 0.34], size: [0.39, 0.17, 0.42], color: '#3f2518' },
          { pos: [0, -0.43, 0.48], size: [0.24, 0.06, 0.09], color: '#dfbd86' },
          // Rear leg
          { pos: [0, -0.14, -0.3], size: [0.35, 0.44, 0.38], color: '#6c4024' },
          { pos: [0, -0.36, -0.33], size: [0.41, 0.17, 0.44], color: '#3f2518' },
          { pos: [0, -0.44, -0.48], size: [0.24, 0.06, 0.09], color: '#dfbd86' },
        ],
      };
    case 'goose':
      // White body, long neck, orange beak — scary vibe
      return {
        animMode: 'hop',
        staticParts: [
          { pos: [0, 0.38, -0.05], size: [0.42, 0.42, 0.62], color: '#f5f5f5' },
          { pos: [0, 0.55, -0.28], size: [0.28, 0.22, 0.22], color: '#ececec' },
          { pos: [0, 0.72, 0.22], size: [0.18, 0.55, 0.18], color: '#f8f8f8' },
          { pos: [0, 1.05, 0.28], size: [0.28, 0.26, 0.28], color: '#ffffff' },
          { pos: [-0.08, 1.08, 0.4], size: [0.06, 0.06, 0.04], color: '#1a1a1a' },
          { pos: [0.08, 1.08, 0.4], size: [0.06, 0.06, 0.04], color: '#1a1a1a' },
          { pos: [0, 1.0, 0.48], size: [0.14, 0.1, 0.28], color: '#f4a261' },
          { pos: [0, 0.95, 0.62], size: [0.08, 0.06, 0.1], color: '#e76f51' },
        ],
        leftAnchor: [-0.12, 0.18, 0],
        rightAnchor: [0.12, 0.18, 0],
        leftParts: [
          { pos: [0, 0, 0.02], size: [0.1, 0.22, 0.12], color: '#e9c46a' },
        ],
        rightParts: [
          { pos: [0, 0, 0.02], size: [0.1, 0.22, 0.12], color: '#e9c46a' },
        ],
      };
    case 'door':
      // Flat rectangular door + handle (Black Friday)
      return {
        animMode: 'lurch',
        staticParts: [
          { pos: [0, 1.15, 0], size: [1.15, 2.25, 0.16], color: '#5c4030' },
          { pos: [0, 1.15, -0.02], size: [1.05, 2.1, 0.08], color: '#6b4f2a' },
          { pos: [0, 2.22, 0], size: [1.2, 0.12, 0.2], color: '#3d2b1f' },
          { pos: [0, 0.08, 0], size: [1.2, 0.12, 0.22], color: '#3d2b1f' },
          { pos: [-0.52, 1.15, 0.02], size: [0.08, 2.1, 0.1], color: '#4a3728' },
          { pos: [0.52, 1.15, 0.02], size: [0.08, 2.1, 0.1], color: '#4a3728' },
          { pos: [0.38, 1.05, 0.14], size: [0.14, 0.14, 0.1], color: '#c9a227' },
          { pos: [0.48, 1.05, 0.1], size: [0.08, 0.06, 0.18], color: '#b8860b' },
        ],
        leftAnchor: [-0.4, 0.4, 0],
        rightAnchor: [0.4, 0.4, 0],
        leftParts: [],
        rightParts: [],
      };
    case 'athlete':
      // Tall lanky + jersey-ish
      return {
        animMode: 'legs',
        staticParts: [
          { pos: [0, 1.05, 0], size: [0.38, 0.85, 0.26], color: '#e63946' },
          { pos: [0, 0.72, 0], size: [0.36, 0.2, 0.24], color: '#ffffff' },
          { pos: [0, 1.55, 0], size: [0.3, 0.28, 0.28], color: '#e9c4a0' },
          { pos: [0, 1.72, 0], size: [0.32, 0.1, 0.3], color: '#1d3557' },
          { pos: [-0.08, 1.58, 0.15], size: [0.06, 0.06, 0.04], color: '#1a1a1a' },
          { pos: [0.08, 1.58, 0.15], size: [0.06, 0.06, 0.04], color: '#1a1a1a' },
          { pos: [-0.28, 1.1, 0], size: [0.11, 0.65, 0.11], color: '#e9c4a0' },
          { pos: [0.28, 1.1, 0], size: [0.11, 0.65, 0.11], color: '#e9c4a0' },
        ],
        leftAnchor: [-0.14, 0.52, 0],
        rightAnchor: [0.14, 0.52, 0],
        leftParts: [
          { pos: [0, -0.22, 0], size: [0.12, 0.55, 0.12], color: '#1d3557' },
          { pos: [0, -0.52, 0.04], size: [0.14, 0.1, 0.18], color: '#ffffff' },
        ],
        rightParts: [
          { pos: [0, -0.22, 0], size: [0.12, 0.55, 0.12], color: '#1d3557' },
          { pos: [0, -0.52, 0.04], size: [0.14, 0.1, 0.18], color: '#ffffff' },
        ],
      };
    case 'escalator':
      // Mechanical wedge / steps
      return {
        animMode: 'lurch',
        staticParts: [
          { pos: [0, 0.18, -0.55], size: [1.35, 0.28, 0.45], color: '#8a8a8a' },
          { pos: [0, 0.42, -0.2], size: [1.35, 0.28, 0.45], color: '#777777' },
          { pos: [0, 0.66, 0.15], size: [1.35, 0.28, 0.45], color: '#666666' },
          { pos: [0, 0.9, 0.5], size: [1.35, 0.28, 0.45], color: '#555555' },
          { pos: [-0.72, 0.65, 0], size: [0.1, 1.35, 1.5], color: '#333333' },
          { pos: [0.72, 0.65, 0], size: [0.1, 1.35, 1.5], color: '#333333' },
          { pos: [-0.72, 1.35, 0], size: [0.12, 0.1, 1.5], color: '#222222' },
          { pos: [0.72, 1.35, 0], size: [0.12, 0.1, 1.5], color: '#222222' },
          { pos: [0, 0.95, 0.72], size: [1.1, 0.08, 0.12], color: '#c1121f' },
        ],
        leftAnchor: [0, 0.5, -0.3],
        rightAnchor: [0, 0.7, 0.3],
        leftParts: [],
        rightParts: [],
      };
    case 'bouncer':
      // Wide tank, dark shades / jacket
      return {
        animMode: 'legs',
        staticParts: [
          { pos: [0, 0.95, 0], size: [0.85, 0.95, 0.48], color: '#141414' },
          { pos: [0, 0.6, 0.05], size: [0.9, 0.35, 0.5], color: '#0d0d0d' },
          { pos: [0, 1.55, 0], size: [0.38, 0.36, 0.34], color: '#c68642' },
          { pos: [0, 1.6, 0.18], size: [0.36, 0.1, 0.08], color: '#0a0a0a' },
          { pos: [0, 1.47, 0.2], size: [0.2, 0.08, 0.1], color: '#8b5a2b' },
          { pos: [0, 1.78, 0], size: [0.4, 0.12, 0.36], color: '#1a1a1a' },
          { pos: [-0.52, 1.0, 0], size: [0.24, 0.7, 0.24], color: '#111111' },
          { pos: [0.52, 1.0, 0], size: [0.24, 0.7, 0.24], color: '#111111' },
        ],
        leftAnchor: [-0.22, 0.42, 0],
        rightAnchor: [0.22, 0.42, 0],
        leftParts: [
          { pos: [0, -0.15, 0], size: [0.2, 0.4, 0.22], color: '#1a1a1a' },
          { pos: [0, -0.38, 0.04], size: [0.22, 0.12, 0.26], color: '#0a0a0a' },
        ],
        rightParts: [
          { pos: [0, -0.15, 0], size: [0.2, 0.4, 0.22], color: '#1a1a1a' },
          { pos: [0, -0.38, 0.04], size: [0.22, 0.12, 0.26], color: '#0a0a0a' },
        ],
      };
    case 'toddler':
      // Tiny proportions, bright colors
      return {
        animMode: 'hop',
        staticParts: [
          { pos: [0, 0.32, 0], size: [0.34, 0.32, 0.26], color: '#ff6b6b' },
          { pos: [0, 0.58, 0], size: [0.3, 0.28, 0.28], color: '#f6e0c8' },
          { pos: [0, 0.76, 0], size: [0.34, 0.12, 0.3], color: '#ffd166' },
          { pos: [-0.08, 0.6, 0.15], size: [0.07, 0.07, 0.04], color: '#1a1a1a' },
          { pos: [0.08, 0.6, 0.15], size: [0.07, 0.07, 0.04], color: '#1a1a1a' },
          { pos: [0, 0.52, 0.16], size: [0.1, 0.05, 0.04], color: '#e76f51' },
          { pos: [-0.22, 0.38, 0], size: [0.1, 0.22, 0.1], color: '#f6e0c8' },
          { pos: [0.22, 0.38, 0], size: [0.1, 0.22, 0.1], color: '#f6e0c8' },
        ],
        leftAnchor: [-0.12, 0.14, 0],
        rightAnchor: [0.12, 0.14, 0],
        leftParts: [
          { pos: [0, 0, 0.02], size: [0.12, 0.16, 0.14], color: '#4cc9f0' },
        ],
        rightParts: [
          { pos: [0, 0, 0.02], size: [0.12, 0.16, 0.14], color: '#4cc9f0' },
        ],
      };
    case 'suitcase':
      return {
        animMode: 'hop',
        staticParts: [
          { pos: [0, 0.38, 0], size: [0.72, 0.58, 0.42], color: '#264653' },
          { pos: [0, 0.72, 0], size: [0.32, 0.12, 0.12], color: '#e9c46a' },
          { pos: [0, 0.38, 0.22], size: [0.5, 0.08, 0.04], color: '#2a9d8f' },
        ],
        leftAnchor: [-0.28, 0.1, 0],
        rightAnchor: [0.28, 0.1, 0],
        leftParts: [
          { pos: [0, 0, 0], size: [0.12, 0.12, 0.12], color: '#1a1a1a' },
        ],
        rightParts: [
          { pos: [0, 0, 0], size: [0.12, 0.12, 0.12], color: '#1a1a1a' },
        ],
      };
    default:
      return {
        animMode: 'legs',
        staticParts: [
          { pos: [0, 0.55, 0], size: [0.52, 0.75, 0.38], color: '#c1121f' },
          { pos: [0, 1.05, 0], size: [0.36, 0.32, 0.32], color: '#e63946' },
          { pos: [-0.1, 1.08, 0.18], size: [0.08, 0.08, 0.04], color: '#1a1a1a' },
          { pos: [0.1, 1.08, 0.18], size: [0.08, 0.08, 0.04], color: '#1a1a1a' },
        ],
        leftAnchor: [-0.28, 0.45, 0],
        rightAnchor: [0.28, 0.45, 0],
        leftParts: [
          { pos: [0, -0.15, 0], size: [0.14, 0.4, 0.14], color: '#9b2226' },
        ],
        rightParts: [
          { pos: [0, -0.15, 0], size: [0.14, 0.4, 0.14], color: '#9b2226' },
        ],
      };
  }
}
