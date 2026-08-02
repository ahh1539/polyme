import type { BodyType, Build, MeshParams, QuickStats } from './types';

export const AVATAR_REFERENCE_HEIGHT_CM = 175;
export const AVATAR_MIN_HEIGHT_CM = 140;
export const AVATAR_MAX_HEIGHT_CM = 210;

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

const BUILD_MESH: Record<
  Build,
  Pick<MeshParams, 'torsoXZ' | 'limbThickness'>
> = {
  slim: { torsoXZ: 0.82, limbThickness: 0.78 },
  average: { torsoXZ: 1, limbThickness: 1 },
  stocky: { torsoXZ: 1.18, limbThickness: 1.16 },
  tank: { torsoXZ: 1.35, limbThickness: 1.28 },
};

const BODY_MESH: Record<
  BodyType,
  Partial<Pick<MeshParams, 'torsoY' | 'torsoXZ' | 'legsY' | 'headScale' | 'limbThickness'>>
> = {
  bean: { torsoY: 0.92, torsoXZ: 1.08, headScale: 1.12, legsY: 0.94 },
  brick: { torsoY: 1, torsoXZ: 1.05, limbThickness: 1.05 },
  lanky: { torsoY: 1.12, legsY: 1.14, torsoXZ: 0.9, headScale: 0.95, limbThickness: 0.9 },
  tank: { torsoY: 1.05, torsoXZ: 1.22, legsY: 0.92, limbThickness: 1.18, headScale: 1.05 },
};

/**
 * Map Quick cosmetics/body vibes → parametric voxel mini-fig scales.
 * Head stays relatively large for silhouette readability at army scale.
 */
export function avatarToMeshParams(quick: QuickStats): MeshParams {
  const height = clamp(
    quick.heightCm,
    AVATAR_MIN_HEIGHT_CM,
    AVATAR_MAX_HEIGHT_CM,
  );
  // Keep height as an explicit uniform scale so the same value affects the
  // actual battle mesh, previews, and saved-character cards consistently.
  const heightScale = height / AVATAR_REFERENCE_HEIGHT_CM;

  const build = BUILD_MESH[quick.build];
  const body = BODY_MESH[quick.bodyType];

  const age = clamp(quick.age, 5, 100);
  // Kids bob more; elders lean slightly forward, quieter idle.
  const idleBobAmp =
    age < 16 ? 0.085 : age < 40 ? 0.055 : age < 65 ? 0.04 : 0.028;
  const postureLean = age < 50 ? 0 : clamp((age - 50) / 80, 0, 0.12);

  // Keep heads readable without hiding the physical height difference in the
  // proportions themselves. The outer heightScale handles the real size.
  const headScale = clamp(
    (body.headScale ?? 1) * 1.08,
    0.88,
    1.22,
  );

  return {
    bodyType: quick.bodyType,
    build: quick.build,
    heightScale: round3(heightScale),
    legsY: round3(body.legsY ?? 1),
    torsoY: round3(body.torsoY ?? 1),
    torsoXZ: round3(build.torsoXZ * (body.torsoXZ ?? 1)),
    limbThickness: round3(
      build.limbThickness * (body.limbThickness ?? 1),
    ),
    headScale: round3(headScale),
    postureLean: round3(postureLean),
    idleBobAmp: round3(idleBobAmp),
  };
}

function round3(n: number): number {
  return Math.round(n * 1000) / 1000;
}
