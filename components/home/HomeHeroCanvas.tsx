'use client';

import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Environment } from '@react-three/drei';
import type { Group } from 'three';
import { avatarToMeshParams, type QuickStats } from '@/lib/avatar';
import {
  VoxelEnemyMesh,
  VoxelMiniFig,
} from '@/components/avatar/VoxelMiniFig';
import { useSavedCharactersStore } from '@/lib/store/saved-characters-store';

type ShowcaseFig = {
  id: string;
  quick: QuickStats;
  position: [number, number, number];
  scale: number;
  yaw: number;
};

const MAX_HERO_FIGS = 12;

const SHOWCASE_QUICK: QuickStats[] = [
  {
    heightCm: 178,
    build: 'stocky',
    age: 26,
    bodyType: 'tank',
    fitness: 'beast',
    traits: ['stubborn'],
    skinTone: '#c68642',
    hairStyle: 'mohawk',
    hairColor: '#1a1a1a',
    outfitColor: '#ef476f',
    name: 'You',
  },
  {
    heightCm: 165,
    build: 'slim',
    age: 22,
    bodyType: 'lanky',
    fitness: 'active',
    traits: ['caffeinated'],
    skinTone: '#e8c4a2',
    hairStyle: 'ponytail',
    hairColor: '#6b4423',
    outfitColor: '#118ab2',
    name: 'You',
  },
  {
    heightCm: 190,
    build: 'average',
    age: 34,
    bodyType: 'brick',
    fitness: 'casual',
    traits: ['dadJokeEnergy'],
    skinTone: '#8d5524',
    hairStyle: 'afro',
    hairColor: '#1a1a1a',
    outfitColor: '#ffd166',
    name: 'You',
  },
  {
    heightCm: 155,
    build: 'slim',
    age: 19,
    bodyType: 'bean',
    fitness: 'couch',
    traits: ['afraidOfBirds'],
    skinTone: '#f6e0c8',
    hairStyle: 'messy',
    hairColor: '#e85d04',
    outfitColor: '#06d6a0',
    name: 'You',
  },
  {
    heightCm: 172,
    build: 'stocky',
    age: 41,
    bodyType: 'brick',
    fitness: 'active',
    traits: ['clumsy'],
    skinTone: '#5c3a21',
    hairStyle: 'bald',
    hairColor: '#3b2f2f',
    outfitColor: '#9b5de5',
    name: 'You',
  },
];

/** Arc / staggered-row formation that scales from 1–N figures. */
function layoutFormation(
  count: number,
): Array<{ position: [number, number, number]; scale: number; yaw: number }> {
  if (count <= 0) return [];

  if (count === 1) {
    return [{ position: [0.05, 0, 0.55], scale: 1.12, yaw: 0.28 }];
  }

  if (count === 2) {
    return [
      { position: [-0.45, 0, 0.55], scale: 1.05, yaw: 0.4 },
      { position: [0.55, 0, 0.35], scale: 1.0, yaw: -0.15 },
    ];
  }

  // Prefer a shallow front arc; spill into a back row past ~6
  const frontCount = count <= 6 ? count : Math.ceil(count * 0.55);
  const backCount = count - frontCount;
  const slots: Array<{
    position: [number, number, number];
    scale: number;
    yaw: number;
  }> = [];

  const placeArc = (
    n: number,
    z: number,
    radius: number,
    scaleBase: number,
    yawBias: number,
  ) => {
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0.5 : i / (n - 1);
      // Arc opens toward +X (goose) so figures feel ready to clash
      const angle = -0.85 + t * 1.7;
      const x = Math.sin(angle) * radius;
      const depth = z - Math.cos(angle) * (radius * 0.22);
      const scale = scaleBase - Math.abs(t - 0.5) * 0.12 - (z < 0 ? 0.08 : 0);
      const yaw = yawBias + (0.5 - t) * 0.55;
      slots.push({
        position: [x, 0, depth],
        scale: Math.max(0.72, scale),
        yaw,
      });
    }
  };

  placeArc(frontCount, 0.55, 1.55 + frontCount * 0.06, 1.02, 0.2);
  if (backCount > 0) {
    placeArc(backCount, -0.55, 1.85 + backCount * 0.05, 0.88, 0.12);
  }

  return slots;
}

function buildShowcaseFigs(): ShowcaseFig[] {
  const layout = layoutFormation(SHOWCASE_QUICK.length);
  return SHOWCASE_QUICK.map((quick, i) => ({
    id: `showcase-${i}`,
    quick,
    ...layout[i]!,
  }));
}

const SHOWCASE_FIGS = buildShowcaseFigs();

function ShowcaseFigMesh({ fig }: { fig: ShowcaseFig }) {
  const mesh = useMemo(() => avatarToMeshParams(fig.quick), [fig.quick]);
  return (
    <group position={fig.position} rotation={[0, fig.yaw, 0]} scale={fig.scale}>
      <VoxelMiniFig quick={fig.quick} mesh={mesh} castShadow />
    </group>
  );
}

function useHeroArmyFigs(): ShowcaseFig[] {
  const savedCharacters = useSavedCharactersStore((s) => s.savedCharacters);
  const [hydrated, setHydrated] = useState(() =>
    useSavedCharactersStore.persist.hasHydrated(),
  );

  useEffect(() => {
    return useSavedCharactersStore.persist.onFinishHydration(() => {
      setHydrated(true);
    });
  }, []);

  return useMemo(() => {
    // Keep showcase until persist rehydrates to avoid empty→saved flash
    if (!hydrated || savedCharacters.length === 0) {
      return SHOWCASE_FIGS;
    }

    const capped = savedCharacters.slice(0, MAX_HERO_FIGS);
    const layout = layoutFormation(capped.length);
    return capped.map((char, i) => ({
      id: char.id,
      quick: {
        ...char.config.quick,
        name: char.name || char.config.quick.name,
      },
      ...layout[i]!,
    }));
  }, [hydrated, savedCharacters]);
}

function ClashStage({ figs }: { figs: ShowcaseFig[] }) {
  const army = useRef<Group>(null);
  const goose = useRef<Group>(null);
  const gorilla = useRef<Group>(null);
  const bear = useRef<Group>(null);
  const t = useRef(0);

  useFrame((_, dt) => {
    t.current += dt;
    const time = t.current;

    if (army.current) {
      army.current.position.y = Math.sin(time * 1.4) * 0.02;
      army.current.rotation.y = Math.sin(time * 0.35) * 0.04;
    }
    if (goose.current) {
      goose.current.position.x = 2.45 + Math.sin(time * 2.2) * 0.08;
      goose.current.position.z = 0.35 + Math.cos(time * 1.6) * 0.06;
      goose.current.rotation.y = -1.15 + Math.sin(time * 1.8) * 0.18;
    }
    if (gorilla.current) {
      gorilla.current.position.y = Math.sin(time * 1.1 + 1) * 0.03;
      gorilla.current.rotation.y = 0.9 + Math.sin(time * 0.5) * 0.08;
    }
    if (bear.current) {
      bear.current.position.y = Math.sin(time * 0.85 + 0.6) * 0.025;
      bear.current.rotation.y = -0.45 + Math.sin(time * 0.42) * 0.06;
    }
  });

  return (
    <group position={[0.85, 0, 0]}>
      <ambientLight intensity={0.62} />
      <directionalLight
        position={[5, 9, 4]}
        intensity={1.25}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-far={18}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
      />
      <directionalLight position={[-4, 3, -2]} intensity={0.4} color="#ffe8a3" />
      <directionalLight position={[2, 2, -5]} intensity={0.28} color="#3db8ff" />

      <Suspense fallback={null}>
        <Environment preset="city" environmentIntensity={0.28} />
      </Suspense>

      {/* Soft ground disc */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0.3, -0.02, 0]}
        receiveShadow
      >
        <circleGeometry args={[4.2, 48]} />
        <meshStandardMaterial color="#fff4e0" roughness={0.92} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.3, 0.001, 0]}>
        <ringGeometry args={[2.6, 3.35, 48]} />
        <meshStandardMaterial color="#ffd84d" roughness={0.85} />
      </mesh>

      <group ref={army} position={[0, 0, 0]}>
        {figs.map((fig) => (
          <ShowcaseFigMesh key={fig.id} fig={fig} />
        ))}
      </group>

      <group ref={goose} position={[2.45, 0, 0.35]}>
        <VoxelEnemyMesh kind="goose" moving castShadow />
      </group>

      <group ref={gorilla} position={[-2.15, 0, -1.1]}>
        <VoxelEnemyMesh kind="gorilla" castShadow />
      </group>

      <group ref={bear} position={[2.15, 0, -1.35]}>
        <VoxelEnemyMesh kind="bear" castShadow />
      </group>

      <ContactShadows
        position={[0.3, 0, 0]}
        opacity={0.42}
        scale={10}
        blur={2.4}
        far={4}
      />
    </group>
  );
}

/** Slow cinematic truck / boom / dolly with drifting look-at across the army. */
function CinematicCamera() {
  const t = useRef(0);

  useFrame((state, dt) => {
    t.current += dt;
    const cam = state.camera;

    // ~30s full cycle — premium, not dizzy
    const cycle = t.current * ((Math.PI * 2) / 30);

    // Truck (lateral), dolly (depth), boom (height) — compound for filmic sweep
    const truck = Math.sin(cycle);
    const dolly = Math.cos(cycle * 0.5);
    const boom =
      Math.sin(cycle * 0.35) * 0.55 + Math.sin(cycle * 0.85 + 0.4) * 0.2;

    // Ease the extremes slightly so turnarounds feel softer
    const truckEased = truck * (0.85 + 0.15 * Math.cos(cycle));

    cam.position.x = 3.55 + truckEased * 1.45;
    cam.position.y = 2.0 + boom * 0.32;
    cam.position.z = 4.4 + dolly * 1.05;

    // Look-at drifts along the formation; biased right so left copy stays clear
    const lookX = 1.2 + Math.sin(cycle * 0.5) * 0.55;
    const lookY = 0.52 + Math.sin(cycle * 0.4 + 0.6) * 0.12;
    const lookZ = -0.05 + Math.cos(cycle * 0.5) * 0.45;
    cam.lookAt(lookX, lookY, lookZ);
  });

  return null;
}

function HeroFallback() {
  return (
    <div
      aria-hidden
      className="absolute inset-0 bg-[radial-gradient(ellipse_at_60%_40%,#ffd84d_0%,transparent_45%),radial-gradient(ellipse_at_80%_70%,#ff6b5b_0%,transparent_40%),linear-gradient(160deg,#eaf6ff_0%,#fff8ef_55%,#ffe0d6_100%)]"
    />
  );
}

export function HomeHeroCanvas() {
  const figs = useHeroArmyFigs();
  const containerRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={containerRef} className="relative h-full w-full overflow-hidden">
      <Suspense fallback={<HeroFallback />}>
        <Canvas
          shadows="percentage"
          camera={{ position: [3.9, 2.05, 4.5], fov: 36, near: 0.1, far: 40 }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
          dpr={[1, 1.75]}
          frameloop={inView ? 'always' : 'never'}
          className="h-full w-full touch-none"
          style={{ background: 'transparent' }}
        >
          <CinematicCamera />
          <ClashStage figs={figs} />
        </Canvas>
      </Suspense>
      {/* Soft vignette so text stays readable on the left */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(105deg,rgba(255,248,239,0.92)_0%,rgba(255,248,239,0.72)_28%,rgba(255,248,239,0.18)_52%,transparent_68%),radial-gradient(ellipse_at_75%_55%,transparent_30%,rgba(28,36,48,0.08)_100%)]"
      />
    </div>
  );
}
