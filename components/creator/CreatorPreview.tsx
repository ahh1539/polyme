'use client';

import { Suspense, type ReactNode } from 'react';
import { Canvas } from '@react-three/fiber';
import { ContactShadows, Environment, OrbitControls } from '@react-three/drei';
import { avatarToMeshParams } from '@/lib/avatar';
import type { AvatarConfig } from '@/lib/avatar';
import { useAvatarStore } from '@/lib/store/avatar-store';
import { VoxelMiniFig } from '@/components/avatar/VoxelMiniFig';

function PreviewScene({ config }: { config: AvatarConfig }) {
  const quick = config.quick;
  const mesh = avatarToMeshParams(quick);

  return (
    <>
      <ambientLight intensity={0.55} />
      <directionalLight
        position={[4, 8, 3]}
        intensity={1.15}
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <directionalLight position={[-3, 4, -2]} intensity={0.35} color="#ffe8a3" />
      <Suspense fallback={null}>
        <Environment preset="city" environmentIntensity={0.35} />
      </Suspense>
      <group position={[0, -0.95, 0]}>
        <VoxelMiniFig quick={quick} mesh={mesh} scale={1.15} />
      </group>
      <ContactShadows
        position={[0, -0.95, 0]}
        opacity={0.35}
        scale={6}
        blur={2.2}
        far={3}
      />
      <OrbitControls
        enablePan={false}
        minPolarAngle={Math.PI / 4}
        maxPolarAngle={Math.PI / 2.05}
        minDistance={2.4}
        maxDistance={5.5}
        autoRotate
        autoRotateSpeed={0.65}
        target={[0, 0.15, 0]}
      />
    </>
  );
}

function PreviewFallback() {
  return (
    <div className="flex h-full w-full items-center justify-center bg-[var(--poly-sky-soft)] text-sm font-medium text-[var(--poly-ink-muted)]">
      Loading your blocky self…
    </div>
  );
}

export type CreatorPreviewProps = {
  /** Shorter stage for dense layouts (e.g. select `?mode=quick`). */
  compact?: boolean;
  /** Optional draft config. When absent, the live Zustand config is rendered. */
  config?: AvatarConfig;
  /** Overlay content (e.g. MeLO HUD) rendered above the 3D canvas. */
  children?: ReactNode;
};

export function CreatorPreview({
  compact = false,
  config: previewConfig,
  children,
}: CreatorPreviewProps) {
  const storeConfig = useAvatarStore((s) => s.config);
  const config = previewConfig ?? storeConfig;

  return (
    <div
      className={`creator-preview relative w-full overflow-hidden rounded-[1.75rem] border-[4px] border-[var(--poly-ink)] bg-[linear-gradient(165deg,#e8f6ff_0%,#fff6d6_55%,#ffe0d6_100%)] shadow-[6px_6px_0_var(--poly-ink)] ${
        compact
          ? 'h-[240px] sm:h-[280px]'
          : children
            ? 'h-[360px] sm:h-[420px]'
            : 'h-[320px] sm:h-[380px]'
      }`}
    >
      <Suspense fallback={<PreviewFallback />}>
        <Canvas
          shadows="percentage"
          camera={{ position: [2.2, 1.6, 3.4], fov: 38 }}
          gl={{ antialias: true, alpha: true }}
          dpr={[1, 1.75]}
          className="h-full w-full touch-none"
        >
          <PreviewScene config={config} />
        </Canvas>
      </Suspense>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-[1.5rem] ring-1 ring-inset ring-white/40"
      />
      {children}
    </div>
  );
}
