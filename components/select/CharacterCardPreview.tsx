'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import type { Group } from 'three';
import { VoxelMiniFig } from '@/components/avatar/VoxelMiniFig';
import { avatarToMeshParams } from '@/lib/avatar';
import type { QuickStats } from '@/lib/avatar';

type CharacterCardPreviewProps = {
  quick: QuickStats;
  /** Active selection — slow spin + continuous frames. */
  active?: boolean;
  className?: string;
  /** Compact tile for brief / dense layout. */
  compact?: boolean;
};

function MiniScene({
  quick,
  spinning,
}: {
  quick: QuickStats;
  spinning: boolean;
}) {
  const mesh = avatarToMeshParams(quick);
  const groupRef = useRef<Group>(null);
  const { invalidate } = useThree();

  // Paint first frame when using frameloop="demand"
  useEffect(() => {
    invalidate();
  }, [quick, spinning, invalidate]);

  useFrame((_, dt) => {
    if (!spinning || !groupRef.current) return;
    groupRef.current.rotation.y += dt * 0.55;
  });

  return (
    <>
      <ambientLight intensity={0.7} />
      <directionalLight position={[3.2, 6.5, 2.4]} intensity={1.15} />
      <directionalLight position={[-2.5, 3, -1.5]} intensity={0.3} color="#ffe8a3" />
      <group ref={groupRef} position={[0, -0.9, 0]}>
        <VoxelMiniFig quick={quick} mesh={mesh} scale={1.05} castShadow={false} />
      </group>
    </>
  );
}

function ColorFallback({ quick }: { quick: QuickStats }) {
  return (
    <div
      className="absolute inset-0"
      style={{
        background: `linear-gradient(165deg, ${quick.outfitColor}55 0%, ${quick.skinTone}88 45%, #fff6d6 100%)`,
      }}
      aria-hidden
    />
  );
}

export function CharacterCardPreview({
  quick,
  active = false,
  className = '',
  compact = false,
}: CharacterCardPreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { rootMargin: '100px', threshold: 0.05 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden bg-[linear-gradient(165deg,#e8f6ff_0%,#fff6d6_55%,#ffe0d6_100%)] ${
        compact ? 'h-[112px]' : 'h-[148px] sm:h-[168px]'
      } ${className}`}
    >
      <ColorFallback quick={quick} />
      {visible ? (
        <Suspense fallback={null}>
          <Canvas
            frameloop={active ? 'always' : 'demand'}
            camera={{ position: [1.85, 1.35, 2.85], fov: 40 }}
            gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
            dpr={[1, 1.25]}
            className="relative z-[1] h-full w-full touch-none"
          >
            <MiniScene quick={quick} spinning={active} />
          </Canvas>
        </Suspense>
      ) : null}
    </div>
  );
}
