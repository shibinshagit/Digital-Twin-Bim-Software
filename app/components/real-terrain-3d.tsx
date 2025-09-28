"use client"

import { useRef, useEffect, useState } from "react"
import * as THREE from "three"

interface RealTerrain3DProps {
  coordinates: { lat: number; lng: number; zoom: number } | null
  visible: boolean
  mapboxToken?: string
}

export function RealTerrain3D({ coordinates, visible, mapboxToken }: RealTerrain3DProps) {
  const meshRef = useRef<THREE.Mesh>(null)
  const [terrainTexture, setTerrainTexture] = useState<THREE.Texture | null>(null)
  const [satelliteTexture, setSatelliteTexture] = useState<THREE.Texture | null>(null)
  const [elevationData, setElevationData] = useState<number[][]>([])

  // Fetch real terrain data
  useEffect(() => {
    if (!coordinates) return

    const fetchRealTerrain = async () => {
      try {
        console.log("Fetching real terrain for:", coordinates)

        // Method 1: Use Open Elevation API (Free)
        const gridSize = 32
        const elevationPromises = []
        const latStep = 0.01 // ~1km steps
        const lngStep = 0.01

        for (let i = 0; i < gridSize; i++) {
          for (let j = 0; j < gridSize; j++) {
            const lat = coordinates.lat + (i - gridSize / 2) * latStep
            const lng = coordinates.lng + (j - gridSize / 2) * lngStep

            elevationPromises.push(
              fetch(`https://api.open-elevation.com/api/v1/lookup?locations=${lat},${lng}`)
                .then((res) => res.json())
                .then((data) => ({
                  i,
                  j,
                  elevation: data.results[0]?.elevation || 0,
                }))
                .catch(() => ({ i, j, elevation: 0 })),
            )
          }
        }

        const elevationResults = await Promise.all(elevationPromises)

        // Create elevation grid
        const grid: number[][] = Array(gridSize)
          .fill(null)
          .map(() => Array(gridSize).fill(0))
        elevationResults.forEach(({ i, j, elevation }) => {
          grid[i][j] = elevation
        })

        setElevationData(grid)

        // Method 2: Fetch satellite imagery (if you have Mapbox token)
        if (mapboxToken) {
          const zoom = 14
          const tileX = Math.floor(((coordinates.lng + 180) / 360) * Math.pow(2, zoom))
          const tileY = Math.floor(
            ((1 -
              Math.log(Math.tan((coordinates.lat * Math.PI) / 180) + 1 / Math.cos((coordinates.lat * Math.PI) / 180)) /
                Math.PI) /
              2) *
              Math.pow(2, zoom),
          )

          const satelliteUrl = `https://api.mapbox.com/v1/tiles/mapbox.satellite/${zoom}/${tileX}/${tileY}@2x?access_token=${mapboxToken}`

          const loader = new THREE.TextureLoader()
          loader.load(satelliteUrl, (texture) => {
            texture.colorSpace = THREE.SRGBColorSpace
            setSatelliteTexture(texture)
          })
        }
      } catch (error) {
        console.error("Error fetching real terrain:", error)
      }
    }

    fetchRealTerrain()
  }, [coordinates, mapboxToken])

  // Create terrain geometry from real elevation data
  useEffect(() => {
    if (!elevationData.length || !meshRef.current) return

    const gridSize = elevationData.length
    const geometry = new THREE.PlaneGeometry(100, 100, gridSize - 1, gridSize - 1)
    const position = geometry.attributes.position

    if (position && position.array) {
      const vertices = position.array as Float32Array

      for (let i = 0; i < position.count; i++) {
        const x = i % gridSize
        const y = Math.floor(i / gridSize)

        if (x < gridSize && y < gridSize) {
          const elevation = elevationData[y][x] * 0.1 // Scale down elevation
          vertices[i * 3 + 2] = elevation // Z coordinate
        }
      }

      position.needsUpdate = true
      geometry.computeVertexNormals()
      meshRef.current.geometry = geometry
    }
  }, [elevationData])

  if (!visible || !coordinates) {
    return null
  }

  return (
    <mesh ref={meshRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, -5, 0]} castShadow receiveShadow>
      <planeGeometry args={[100, 100, 31, 31]} />
      <meshStandardMaterial
        map={satelliteTexture}
        color={satelliteTexture ? 0xffffff : 0x90ee90}
        wireframe={false}
        side={THREE.DoubleSide}
      />
    </mesh>
  )
}
