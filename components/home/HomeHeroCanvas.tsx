'use client';

import { Suspense, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Environment } from '@react-three/drei';
import type { Group } from 'three';
import { avatarToMeshParams, type QuickStats } from '@/lib/avatar';
import {
  VoxelEnemyMesh,
  VoxelMiniFig,
} from '@/components/avatar/VoxelMiniFig';

type ShowcaseFig = {
  quick: QuickStats;
  position: [number, number, number];
  scale: number;
  yaw: number;
};

const SHOWCASE_FIGS: ShowcaseFig[] = [
  {
    quick: {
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
    position: [-0.55, 0, 0.85],
    scale: 1.05,
    yaw: 0.35,
  },
  {
    quick: {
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
    position: [0.7, 0, 0.55],
    scale: 0.92,
    yaw: -0.2,
  },
  {
    quick: {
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
    position: [-1.35, 0, -0.15],
    scale: 0.88,
    yaw: 0.55,
  },
  {
    quick: {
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
    position: [1.35, 0, -0.35],
    scale: 0.82,
    yaw: -0.45,
  },
  {
    quick: {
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
    position: [0.05, 0, -0.95],
    scale: 0.78,
    yaw: 0.1,
  },
];

function ShowcaseFigMesh({ fig }: { fig: ShowcaseFig }) {
  const mesh = useMemo(() => avatarToMeshParams(fig.quick), [fig.quick]);
  return (
    <group position={fig.position} rotation={[0, fig.yaw, 0]} scale={fig.scale}>
      <VoxelMiniFig quick={fig.quick} mesh={mesh} castShadow />
    </group>
  );
}

function ClashStage() {
  const army = useRef<Group>(null);
  const goose = useRef<Group>(null);
  const gorilla = useRef<Group>(null);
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
        {SHOWCASE_FIGS.map((fig, i) => (
          <ShowcaseFigMesh key={i} fig={fig} />
        ))}
      </group>

      <group ref={goose} position={[2.45, 0, 0.35]} scale={1.15}>
        <VoxelEnemyMesh kind="goose" moving castShadow />
      </group>

      <group ref={gorilla} position={[-2.15, 0, -1.1]} scale={0.95}>
        <VoxelEnemyMesh kind="gorilla" castShadow />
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

function CameraDrift() {
  const t = useRef(0);
  useFrame((state, dt) => {
    t.current += dt;
    const cam = state.camera;
    const orbit = t.current * 0.18;
    cam.position.x = 3.9 + Math.sin(orbit) * 0.55;
    cam.position.y = 2.05 + Math.sin(orbit * 0.7) * 0.12;
    cam.position.z = 4.5 + Math.cos(orbit) * 0.35;
    cam.lookAt(1.1, 0.55, 0);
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
  return (
    <div className="relative h-full w-full overflow-hidden">
      <Suspense fallback={<HeroFallback />}>
        <Canvas
          shadows
          camera={{ position: [3.9, 2.05, 4.5], fov: 36, near: 0.1, far: 40 }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
          dpr={[1, 1.75]}
          className="h-full w-full touch-none"
          style={{ background: 'transparent' }}
        >
          <CameraDrift />
          <ClashStage />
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
