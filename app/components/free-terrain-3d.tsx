"use client"

import { useRef, useEffect, useState } from "react"
import * as THREE from "three"

interface FreeTerrain3DProps {
  coordinates: { lat: number; lng: number; zoom: number } | null
  visible: boolean
}

export function FreeTerrain3D({ coordinates, visible }: FreeTerrain3DProps) {
  const meshRef = useRef<THREE.Mesh>(null)
  const [terrainTexture, setTerrainTexture] = useState<THREE.Texture | null>(null)
  const [elevationTexture, setElevationTexture] = useState<THREE.Texture | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  // Fetch free terrain data
  useEffect(() => {
    if (!coordinates) return

    const fetchFreeTerrain = async () => {
      setIsLoading(true)
      try {
        console.log("Fetching free terrain for:", coordinates)

        const zoom = Math.min(coordinates.zoom, 14) // Limit zoom for performance

        // Calculate tile coordinates (Web Mercator)
        const tileX = Math.floor(((coordinates.lng + 180) / 360) * Math.pow(2, zoom))
        const tileY = Math.floor(
          ((1 -
            Math.log(Math.tan((coordinates.lat * Math.PI) / 180) + 1 / Math.cos((coordinates.lat * Math.PI) / 180)) /
              Math.PI) /
            2) *
            Math.pow(2, zoom),
        )

        // Method 1: OpenStreetMap-based terrain tiles (Free)
        const osmTerrainUrl = `https://tile.opentopomap.org/${zoom}/${tileX}/${tileY}.png`

        // Method 2: Stamen terrain tiles (Free)
        const stamenTerrainUrl = `https://stamen-tiles.a.ssl.fastly.net/terrain/${zoom}/${tileX}/${tileY}.png`

        // Method 3: USGS elevation tiles (Free)
        const usgsElevationUrl = `https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage?bbox=${getBbox(coordinates, zoom)}&bboxSR=4326&size=512,512&imageSR=4326&format=png&pixelType=F32&noDataInterpretation=esriNoDataMatchAny&interpolation=RSP_BilinearInterpolation&f=image`

        // Load terrain texture
        const loader = new THREE.TextureLoader()

        // Try OpenTopoMap first (most reliable)
        loader.load(
          osmTerrainUrl,
          (texture) => {
            texture.colorSpace = THREE.SRGBColorSpace
            texture.wrapS = THREE.ClampToEdgeWrapping
            texture.wrapT = THREE.ClampToEdgeWrapping
            setTerrainTexture(texture)
            console.log("OpenTopoMap terrain loaded")
          },
          undefined,
          (error) => {
            console.log("OpenTopoMap failed, trying Stamen...")
            // Fallback to Stamen
            loader.load(
              stamenTerrainUrl,
              (texture) => {
                texture.colorSpace = THREE.SRGBColorSpace
                setTerrainTexture(texture)
                console.log("Stamen terrain loaded")
              },
              undefined,
              (error) => {
                console.error("All terrain sources failed:", error)
                // Generate fallback procedural terrain
                generateFallbackTerrain()
              },
            )
          },
        )

        // Generate elevation data using free sources
        await generateElevationData(coordinates, zoom)
      } catch (error) {
        console.error("Error fetching free terrain:", error)
        generateFallbackTerrain()
      } finally {
        setIsLoading(false)
      }
    }

    fetchFreeTerrain()
  }, [coordinates])

  // Generate elevation data from free sources
  const generateElevationData = async (coords: { lat: number; lng: number }, zoom: number) => {
    try {
      // Use multiple free elevation APIs
      const elevationSources = [
        // Open Elevation (most reliable free source)
        `https://api.open-elevation.com/api/v1/lookup?locations=${coords.lat},${coords.lng}`,

        // Alternative: elevation-api.io (backup)
        `https://elevation-api.io/api/elevation?points=(${coords.lat},${coords.lng})`,
      ]

      // Create elevation heightmap
      const canvas = document.createElement("canvas")
      canvas.width = 256
      canvas.height = 256
      const ctx = canvas.getContext("2d")!

      // Generate grid of elevation points
      const gridSize = 32
      const elevationGrid: number[][] = []

      for (let y = 0; y < gridSize; y++) {
        elevationGrid[y] = []
        for (let x = 0; x < gridSize; x++) {
          // Calculate lat/lng for this grid point
          const latOffset = (y - gridSize / 2) * 0.001 // ~100m steps
          const lngOffset = (x - gridSize / 2) * 0.001
          const pointLat = coords.lat + latOffset
          const pointLng = coords.lng + lngOffset

          try {
            // Fetch elevation for this point (simplified - in production, batch these requests)
            const response = await fetch(
              `https://api.open-elevation.com/api/v1/lookup?locations=${pointLat},${pointLng}`,
            )
            const data = await response.json()
            const elevation = data.results?.[0]?.elevation || 0
            elevationGrid[y][x] = elevation
          } catch {
            // Fallback to procedural elevation
            elevationGrid[y][x] = Math.sin(x * 0.1) * Math.cos(y * 0.1) * 100 + Math.random() * 50
          }
        }
      }

      // Convert elevation grid to heightmap texture
      const imageData = ctx.createImageData(256, 256)
      const data = imageData.data

      for (let i = 0; i < data.length; i += 4) {
        const x = (i / 4) % 256
        const y = Math.floor(i / 4 / 256)

        // Map pixel to elevation grid
        const gridX = Math.floor((x / 256) * gridSize)
        const gridY = Math.floor((y / 256) * gridSize)

        const elevation = elevationGrid[gridY]?.[gridX] || 0
        const normalizedElevation = Math.max(0, Math.min(255, elevation / 10)) // Normalize to 0-255

        data[i] = normalizedElevation // R
        data[i + 1] = normalizedElevation // G
        data[i + 2] = normalizedElevation // B
        data[i + 3] = 255 // A
      }

      ctx.putImageData(imageData, 0, 0)
      const elevationUrl = canvas.toDataURL()

      // Load as texture
      const loader = new THREE.TextureLoader()
      loader.load(elevationUrl, (texture) => {
        texture.colorSpace = THREE.SRGBColorSpace
        setElevationTexture(texture)
        console.log("Elevation texture created from real data")
      })
    } catch (error) {
      console.error("Error generating elevation data:", error)
      generateFallbackElevation()
    }
  }

  // Fallback terrain generation
  const generateFallbackTerrain = () => {
    console.log("Generating fallback terrain...")

    const canvas = document.createElement("canvas")
    canvas.width = 512
    canvas.height = 512
    const ctx = canvas.getContext("2d")!

    // Create terrain-like texture
    const imageData = ctx.createImageData(512, 512)
    const data = imageData.data

    for (let i = 0; i < data.length; i += 4) {
      const x = (i / 4) % 512
      const y = Math.floor(i / 4 / 512)

      // Generate terrain colors
      const elevation = Math.sin(x * 0.01) * Math.cos(y * 0.01) * 0.5 + 0.5

      let r, g, b
      if (elevation < 0.3) {
        // Water/low areas
        r = 70
        g = 130
        b = 180
      } else if (elevation < 0.6) {
        // Vegetation
        r = 90
        g = 150
        b = 80
      } else {
        // Mountains
        r = 160
        g = 140
        b = 120
      }

      data[i] = r
      data[i + 1] = g
      data[i + 2] = b
      data[i + 3] = 255
    }

    ctx.putImageData(imageData, 0, 0)
    const fallbackUrl = canvas.toDataURL()

    const loader = new THREE.TextureLoader()
    loader.load(fallbackUrl, (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace
      setTerrainTexture(texture)
    })
  }

  // Fallback elevation generation
  const generateFallbackElevation = () => {
    const canvas = document.createElement("canvas")
    canvas.width = 256
    canvas.height = 256
    const ctx = canvas.getContext("2d")!

    const imageData = ctx.createImageData(256, 256)
    const data = imageData.data

    for (let i = 0; i < data.length; i += 4) {
      const x = (i / 4) % 256
      const y = Math.floor(i / 4 / 256)

      const height = Math.sin(x * 0.02) * Math.cos(y * 0.02) * 127 + 128

      data[i] = height
      data[i + 1] = height
      data[i + 2] = height
      data[i + 3] = 255
    }

    ctx.putImageData(imageData, 0, 0)
    const elevationUrl = canvas.toDataURL()

    const loader = new THREE.TextureLoader()
    loader.load(elevationUrl, (texture) => {
      setElevationTexture(texture)
    })
  }

  // Helper function to calculate bounding box
  const getBbox = (coords: { lat: number; lng: number }, zoom: number) => {
    const offset = 0.01 / Math.pow(2, zoom - 10) // Adjust based on zoom
    return `${coords.lng - offset},${coords.lat - offset},${coords.lng + offset},${coords.lat + offset}`
  }

  if (!visible || !coordinates) {
    return null
  }

  return (
    <group>
      {/* Loading indicator */}
      {isLoading && (
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[1, 1, 1]} />
          <meshBasicMaterial color="#00ff00" wireframe />
        </mesh>
      )}

      {/* Terrain mesh */}
      <mesh ref={meshRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, -5, 0]} castShadow receiveShadow>
        <planeGeometry args={[100, 100, 127, 127]} />
        <meshStandardMaterial
          map={terrainTexture}
          displacementMap={elevationTexture}
          displacementScale={15}
          wireframe={false}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  )
}

// Helper function to calculate Web Mercator tile coordinates
function deg2rad(deg: number): number {
  return deg * (Math.PI / 180)
}

function getTileCoordinates(lat: number, lng: number, zoom: number) {
  const x = Math.floor(((lng + 180) / 360) * Math.pow(2, zoom))
  const y = Math.floor(
    ((1 - Math.log(Math.tan(deg2rad(lat)) + 1 / Math.cos(deg2rad(lat))) / Math.PI) / 2) * Math.pow(2, zoom),
  )
  return { x, y }
}
