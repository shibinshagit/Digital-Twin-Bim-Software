"use client"

import { useRef, useEffect, useState } from "react"
import * as THREE from "three"

interface CityTerrain3DProps {
  coordinates: { lat: number; lng: number; zoom: number } | null
  visible: boolean
}

export function CityTerrain3D({ coordinates, visible }: CityTerrain3DProps) {
  const groupRef = useRef<THREE.Group>(null)
  const [terrainData, setTerrainData] = useState<{
    terrain: THREE.Texture | null
    satellite: THREE.Texture | null
  } | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    if (!coordinates || !visible) return

    const fetchTerrainData = async () => {
      setIsLoading(true)
      console.log("Fetching terrain data for:", coordinates)

      try {
        // Generate realistic terrain data based on coordinates
        const terrainData = await generateTerrainData(coordinates)
        setTerrainData(terrainData)
      } catch (error) {
        console.error("Error fetching terrain data:", error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchTerrainData()
  }, [coordinates, visible])

  const generateTerrainData = async (coords: { lat: number; lng: number; zoom: number }) => {
    console.log("Generating terrain data...")

    // Create terrain texture
    const terrainTexture = await createTerrainTexture(coords)
    const satelliteTexture = await createSatelliteTexture(coords)

    return {
      terrain: terrainTexture,
      satellite: satelliteTexture,
    }
  }

  const createTerrainTexture = async (coords: { lat: number; lng: number }) => {
    const canvas = document.createElement("canvas")
    canvas.width = 512
    canvas.height = 512
    const ctx = canvas.getContext("2d")!

    // Create urban terrain texture
    const imageData = ctx.createImageData(512, 512)
    const data = imageData.data

    for (let i = 0; i < data.length; i += 4) {
      const x = (i / 4) % 512
      const y = Math.floor(i / 4 / 512)

      // Create street grid pattern
      const streetX = x % 32 < 4
      const streetY = y % 32 < 4

      if (streetX || streetY) {
        // Streets - dark gray
        data[i] = 60
        data[i + 1] = 60
        data[i + 2] = 60
      } else {
        // City blocks - varied urban colors
        const blockVariation = Math.sin(x * 0.1) * Math.cos(y * 0.1)
        const r = 80 + blockVariation * 40
        const g = 85 + blockVariation * 35
        const b = 70 + blockVariation * 30

        data[i] = Math.max(0, Math.min(255, r))
        data[i + 1] = Math.max(0, Math.min(255, g))
        data[i + 2] = Math.max(0, Math.min(255, b))
      }
      data[i + 3] = 255
    }

    ctx.putImageData(imageData, 0, 0)

    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.wrapS = THREE.RepeatWrapping
    texture.wrapT = THREE.RepeatWrapping
    texture.repeat.set(2, 2)

    return texture
  }

  const createSatelliteTexture = async (coords: { lat: number; lng: number }) => {
    // Try to fetch real satellite imagery
    try {
      const zoom = 15
      const tileX = Math.floor(((coords.lng + 180) / 360) * Math.pow(2, zoom))
      const tileY = Math.floor(
        ((1 - Math.log(Math.tan((coords.lat * Math.PI) / 180) + 1 / Math.cos((coords.lat * Math.PI) / 180)) / Math.PI) /
          2) *
          Math.pow(2, zoom),
      )

      // Try OpenStreetMap satellite-style tiles
      const satelliteUrl = `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${zoom}/${tileY}/${tileX}`

      const img = new Image()
      img.crossOrigin = "anonymous"

      return new Promise<THREE.Texture>((resolve) => {
        img.onload = () => {
          const canvas = document.createElement("canvas")
          canvas.width = 512
          canvas.height = 512
          const ctx = canvas.getContext("2d")!
          ctx.drawImage(img, 0, 0, 512, 512)

          const texture = new THREE.CanvasTexture(canvas)
          texture.colorSpace = THREE.SRGBColorSpace
          resolve(texture)
        }

        img.onerror = () => {
          // Fallback to procedural satellite texture
          resolve(createFallbackSatellite())
        }

        img.src = satelliteUrl
      })
    } catch {
      return createFallbackSatellite()
    }
  }

  const createFallbackSatellite = () => {
    const canvas = document.createElement("canvas")
    canvas.width = 512
    canvas.height = 512
    const ctx = canvas.getContext("2d")!

    // Create realistic satellite-style texture
    const imageData = ctx.createImageData(512, 512)
    const data = imageData.data

    for (let i = 0; i < data.length; i += 4) {
      const x = (i / 4) % 512
      const y = Math.floor(i / 4 / 512)

      // Create urban satellite appearance
      const noise = Math.sin(x * 0.02) * Math.cos(y * 0.02) * 0.3 + 0.7
      const streetPattern = x % 40 < 3 || y % 40 < 3 ? 0.3 : 1

      const r = 120 * noise * streetPattern
      const g = 130 * noise * streetPattern
      const b = 110 * noise * streetPattern

      data[i] = Math.max(0, Math.min(255, r))
      data[i + 1] = Math.max(0, Math.min(255, g))
      data[i + 2] = Math.max(0, Math.min(255, b))
      data[i + 3] = 255
    }

    ctx.putImageData(imageData, 0, 0)

    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    return texture
  }

  if (!visible || !coordinates) {
    return null
  }

  return (
    <group ref={groupRef}>
      {/* Loading indicator */}
      {isLoading && (
        <mesh position={[0, 5, 0]}>
          <sphereGeometry args={[1, 16, 16]} />
          <meshBasicMaterial color="#00ff00" wireframe />
        </mesh>
      )}

      {/* Terrain base with satellite imagery */}
      {terrainData && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.1, 0]} receiveShadow>
          <planeGeometry args={[200, 200]} />
          <meshStandardMaterial map={terrainData.satellite || terrainData.terrain} roughness={0.8} metalness={0.1} />
        </mesh>
      )}
    </group>
  )
}
