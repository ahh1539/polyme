'use client'

import { useThree } from '@react-three/fiber'
import { useLayoutEffect } from 'react'
import { getArena } from '@/lib/arenas'
import type { ArenaId } from '@/lib/arenas/types'
import { CityArena } from './CityArena'
import { ParkArena } from './ParkArena'
import { PlainsArena } from './PlainsArena'

type ArenaSceneProps = {
  arenaId: ArenaId
  /** Battle uses cheaper shadows; creator/preview keep high. */
  quality?: 'high' | 'battle'
}

/** Picks arena geometry and applies fog / background / key lights. */
export function ArenaScene({ arenaId, quality = 'high' }: ArenaSceneProps) {
  const arena = getArena(arenaId)
  const get = useThree((state) => state.get)

  useLayoutEffect(() => {
    const { scene } = get()
    scene.background = null
    scene.fog = null
  }, [get])

  const isPark = arenaId === 'park'
  const isCity = arenaId === 'city'
  const battle = quality === 'battle'
  const shadowSize = battle ? 512 : 1024
  const shadowExtent = battle ? 30 : 45

  // Fog soft-blends over expanded outer ring (~200); playable pad stays clear
  const fogNear = isCity ? 38 : isPark ? 42 : 38
  const fogFar = isCity ? 175 : isPark ? 180 : 175
  const ambient = isCity ? 0.58 : isPark ? 0.62 : 0.52
  const sunIntensity = isCity ? 1.15 : isPark ? 1.05 : 1.2
  const hemiIntensity = isCity ? 0.45 : isPark ? 0.48 : 0.42
  const hemiSky = isPark ? '#FFE8B8' : isCity ? '#B8D4F0' : arena.skyColor
  const hemiGround = isPark ? '#5A8F4A' : isCity ? '#6A6A72' : arena.groundColor

  return (
    <>
      <color attach="background" args={[arena.skyColor]} />
      <fog attach="fog" args={[arena.fogColor, fogNear, fogFar]} />

      <ambientLight intensity={ambient} />
      <directionalLight
        position={isCity ? [16, 28, 10] : isPark ? [14, 26, 10] : [18, 28, 12]}
        intensity={sunIntensity}
        castShadow
        color={isPark ? '#FFF0D0' : isCity ? '#FFF4E0' : '#FFF8E8'}
        shadow-mapSize-width={shadowSize}
        shadow-mapSize-height={shadowSize}
        shadow-camera-far={battle ? 80 : 120}
        shadow-camera-left={-shadowExtent}
        shadow-camera-right={shadowExtent}
        shadow-camera-top={shadowExtent}
        shadow-camera-bottom={-shadowExtent}
      />
      <hemisphereLight args={[hemiSky, hemiGround, hemiIntensity]} />

      {/* Park: warm dappled fill — skip extra point lights in battle */}
      {isPark && !battle && (
        <>
          <pointLight position={[-10, 8, -6]} intensity={0.35} distance={22} color="#FFD89A" />
          <pointLight position={[12, 7, 8]} intensity={0.28} distance={20} color="#FFE4B0" />
        </>
      )}

      {/* City: soft daytime bounce fill */}
      {isCity && !battle && (
        <>
          <pointLight position={[-14, 10, -6]} intensity={0.22} distance={24} color="#FFE8C8" />
          <pointLight position={[14, 9, 8]} intensity={0.18} distance={22} color="#E8F2FF" />
        </>
      )}

      {isPark ? (
        <ParkArena arena={arena} />
      ) : isCity ? (
        <CityArena arena={arena} />
      ) : (
        <PlainsArena arena={arena} />
      )}
    </>
  )
}
