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
  const { scene } = useThree()

  useLayoutEffect(() => {
    scene.background = null
    scene.fog = null
  }, [scene])

  const isPark = arenaId === 'park'
  const isCity = arenaId === 'city'
  const battle = quality === 'battle'
  const shadowSize = battle ? 512 : 1024
  const shadowExtent = battle ? 30 : 45

  // Fog tuned so playable pad stays clear; soft blend over outer ring (~110)
  const fogNear = isCity ? 28 : isPark ? 36 : 32
  const fogFar = isCity ? 105 : isPark ? 115 : 110
  const ambient = isCity ? 0.38 : isPark ? 0.62 : 0.52
  const sunIntensity = isCity ? 0.75 : isPark ? 1.05 : 1.2
  const hemiIntensity = isCity ? 0.28 : isPark ? 0.48 : 0.42
  const hemiSky = isPark ? '#FFE8B8' : isCity ? '#8FA0B8' : arena.skyColor
  const hemiGround = isPark ? '#5A8F4A' : isCity ? '#2A2A32' : arena.groundColor

  return (
    <>
      <color attach="background" args={[arena.skyColor]} />
      <fog attach="fog" args={[arena.fogColor, fogNear, fogFar]} />

      <ambientLight intensity={ambient} />
      <directionalLight
        position={isCity ? [12, 22, 8] : isPark ? [14, 26, 10] : [18, 28, 12]}
        intensity={sunIntensity}
        castShadow
        color={isPark ? '#FFF0D0' : isCity ? '#C8D0E0' : '#FFF8E8'}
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

      {/* City neon accents — one fill in battle, full set otherwise */}
      {isCity && !battle && (
        <>
          <pointLight position={[-14, 6, -6]} intensity={0.7} distance={18} color="#FF6B6B" />
          <pointLight position={[14, 7, 8]} intensity={0.55} distance={16} color="#FF8C42" />
          <pointLight position={[0, 5, -14]} intensity={0.45} distance={14} color="#FF4D6D" />
        </>
      )}
      {isCity && battle && (
        <pointLight position={[-14, 6, -6]} intensity={0.55} distance={18} color="#FF6B6B" />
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
