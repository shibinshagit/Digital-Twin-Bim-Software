"use client"

import { useRef, useEffect, useState } from "react"
import * as THREE from "three"

interface RealTerrainSystemProps {
  coordinates: { lat: number; lng: number; zoom: number } | null
  visible: boolean
}

export function RealTerrainSystem({ coordinates, visible }: RealTerrainSystemProps) {
  const meshRef = useRef<THREE.Mesh>(null)
  const [terrainTexture, setTerrainTexture] = useState<THREE.Texture | null>(null)
  const [elevationTexture, setElevationTexture] = useState<THREE.Texture | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    if (!coordinates || !visible) return

    const fetchRealTerrain = async () => {
      setIsLoading(true)
      console.log("Fetching real terrain for:", coordinates)

      try {
        // Calculate tile coordinates for the location
        const zoom = Math.min(coordinates.zoom, 15)
        const tileCoords = getTileCoordinates(coordinates.lat, coordinates.lng, zoom)

        // Fetch multiple tiles for better coverage
        const tilePromises = []
        const tileSize = 2 // 2x2 grid of tiles

        for (let x = -tileSize / 2; x <= tileSize / 2; x++) {
          for (let y = -tileSize / 2; y <= tileSize / 2; y++) {
            const tileX = tileCoords.x + x
            const tileY = tileCoords.y + y

            // Use multiple free sources as fallbacks
            const sources = [
              `https://tile.opentopomap.org/${zoom}/${tileX}/${tileY}.png`,
              `https://stamen-tiles.a.ssl.fastly.net/terrain/${zoom}/${tileX}/${tileY}.png`,
              `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${zoom}/${tileY}/${tileX}`,
            ]

            tilePromises.push(loadTileWithFallback(sources, x, y))
          }
        }

        const tiles = await Promise.all(tilePromises)

        // Combine tiles into a single texture
        const combinedTexture = await combineTiles(tiles, tileSize + 1)
        setTerrainTexture(combinedTexture)

        // Fetch elevation data
        const elevationData = await fetchElevationData(coordinates, zoom)
        const elevationTexture = createElevationTexture(elevationData)
        setElevationTexture(elevationTexture)
      } catch (error) {
        console.error("Error fetching real terrain:", error)
        // Fallback to procedural terrain
        generateFallbackTerrain()
      } finally {
        setIsLoading(false)
      }
    }

    fetchRealTerrain()
  }, [coordinates, visible])

  // Load tile with multiple fallback sources
  const loadTileWithFallback = async (
    sources: string[],
    x: number,
    y: number,
  ): Promise<{ image: HTMLImageElement; x: number; y: number } | null> => {
    for (const source of sources) {
      try {
        const image = await loadImage(source)
        return { image, x, y }
      } catch (error) {
        console.log(`Failed to load from ${source}, trying next...`)
        continue
      }
    }
    return null
  }

  // Load image with promise
  const loadImage = (src: string): Promise<HTMLImageElement> => {
    return new Promise((resolve, reject) => {
      const img = new Image()
      img.crossOrigin = "anonymous"
      img.onload = () => resolve(img)
      img.onerror = reject
      img.src = src
    })
  }

  // Combine multiple tiles into single texture
  const combineTiles = async (tiles: (any | null)[], gridSize: number): Promise<THREE.Texture> => {
    const canvas = document.createElement("canvas")
    const tileSize = 256
    canvas.width = tileSize * gridSize
    canvas.height = tileSize * gridSize
    const ctx = canvas.getContext("2d")!

    // Fill with default terrain color
    ctx.fillStyle = "#8B7355"
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    // Draw tiles
    tiles.forEach((tile) => {
      if (tile && tile.image) {
        const canvasX = (tile.x + Math.floor(gridSize / 2)) * tileSize
        const canvasY = (tile.y + Math.floor(gridSize / 2)) * tileSize
        ctx.drawImage(tile.image, canvasX, canvasY, tileSize, tileSize)
      }
    })

    // Create texture from canvas
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.wrapS = THREE.ClampToEdgeWrapping
    texture.wrapT = THREE.ClampToEdgeWrapping
    texture.minFilter = THREE.LinearFilter
    texture.magFilter = THREE.LinearFilter

    return texture
  }

  // Fetch real elevation data
  const fetchElevationData = async (coords: { lat: number; lng: number }, zoom: number) => {
    const gridSize = 64
    const elevationGrid: number[][] = []
    const step = 0.005 // ~500m steps

    console.log("Fetching elevation data...")

    // Create batched requests to avoid rate limiting
    const batchSize = 10
    const requests = []

    for (let y = 0; y < gridSize; y++) {
      elevationGrid[y] = []
      for (let x = 0; x < gridSize; x++) {
        const lat = coords.lat + (y - gridSize / 2) * step
        const lng = coords.lng + (x - gridSize / 2) * step

        requests.push({ x, y, lat, lng })
      }
    }

    // Process in batches
    for (let i = 0; i < requests.length; i += batchSize) {
      const batch = requests.slice(i, i + batchSize)
      const batchPromises = batch.map(async ({ x, y, lat, lng }) => {
        try {
          // Try Open Elevation API first
          const response = await fetch(`https://api.open-elevation.com/api/v1/lookup?locations=${lat},${lng}`)
          const data = await response.json()
          const elevation = data.results?.[0]?.elevation || 0
          return { x, y, elevation }
        } catch {
          // Fallback to procedural elevation based on coordinates
          const noise =
            Math.sin(lat * 0.1) * Math.cos(lng * 0.1) * 500 +
            Math.sin(lat * 0.05) * Math.cos(lng * 0.05) * 200 +
            Math.random() * 100
          return { x, y, elevation: Math.max(0, noise) }
        }
      })

      const batchResults = await Promise.all(batchPromises)
      batchResults.forEach(({ x, y, elevation }) => {
        elevationGrid[y][x] = elevation
      })

      // Small delay between batches to be respectful to free APIs
      if (i + batchSize < requests.length) {
        await new Promise((resolve) => setTimeout(resolve, 100))
      }
    }

    return elevationGrid
  }

  // Create elevation texture from elevation data
  const createElevationTexture = (elevationGrid: number[][]) => {
    const size = elevationGrid.length
    const canvas = document.createElement("canvas")
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext("2d")!

    const imageData = ctx.createImageData(size, size)
    const data = imageData.data

    // Find min/max elevation for normalization
    let minElevation = Number.POSITIVE_INFINITY
    let maxElevation = Number.NEGATIVE_INFINITY

    elevationGrid.forEach((row) => {
      row.forEach((elevation) => {
        minElevation = Math.min(minElevation, elevation)
        maxElevation = Math.max(maxElevation, elevation)
      })
    })

    const elevationRange = maxElevation - minElevation || 1

    // Convert to heightmap
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const elevation = elevationGrid[y][x]
        const normalized = ((elevation - minElevation) / elevationRange) * 255
        const index = (y * size + x) * 4

        data[index] = normalized // R
        data[index + 1] = normalized // G
        data[index + 2] = normalized // B
        data[index + 3] = 255 // A
      }
    }

    ctx.putImageData(imageData, 0, 0)

    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.wrapS = THREE.ClampToEdgeWrapping
    texture.wrapT = THREE.ClampToEdgeWrapping

    return texture
  }

  // Fallback terrain generation
  const generateFallbackTerrain = () => {
    console.log("Generating fallback terrain...")

    const canvas = document.createElement("canvas")
    canvas.width = 512
    canvas.height = 512
    const ctx = canvas.getContext("2d")!

    // Create realistic terrain texture
    const imageData = ctx.createImageData(512, 512)
    const data = imageData.data

    for (let i = 0; i < data.length; i += 4) {
      const x = (i / 4) % 512
      const y = Math.floor(i / 4 / 512)

      // Generate realistic terrain colors
      const elevation =
        (Math.sin(x * 0.01) * Math.cos(y * 0.01) + Math.sin(x * 0.005) * Math.cos(y * 0.005) * 0.5) * 0.5 + 0.5

      let r, g, b
      if (elevation < 0.2) {
        // Water
        r = 65
        g = 105
        b = 225
      } else if (elevation < 0.4) {
        // Beach/shore
        r = 238
        g = 203
        b = 173
      } else if (elevation < 0.6) {
        // Grass/forest
        r = 34 + elevation * 50
        g = 139 + elevation * 50
        b = 34 + elevation * 30
      } else if (elevation < 0.8) {
        // Hills
        r = 160 + elevation * 40
        g = 82 + elevation * 60
        b = 45 + elevation * 40
      } else {
        // Mountains/snow
        r = 220 + elevation * 35
        g = 220 + elevation * 35
        b = 220 + elevation * 35
      }

      data[i] = Math.min(255, r)
      data[i + 1] = Math.min(255, g)
      data[i + 2] = Math.min(255, b)
      data[i + 3] = 255
    }

    ctx.putImageData(imageData, 0, 0)

    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    setTerrainTexture(texture)
  }

  if (!visible || !coordinates) {
    return null
  }

  return (
    <group>
      {/* Loading indicator */}
      {isLoading && (
        <mesh position={[0, 5, 0]}>
          <sphereGeometry args={[0.5, 16, 16]} />
          <meshBasicMaterial color="#00ff00" wireframe />
        </mesh>
      )}

      {/* Real terrain mesh */}
      <mesh ref={meshRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, -2, 0]} castShadow receiveShadow>
        <planeGeometry args={[200, 200, 255, 255]} />
        <meshStandardMaterial
          map={terrainTexture}
          displacementMap={elevationTexture}
          displacementScale={20}
          roughness={0.8}
          metalness={0.1}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Water plane for coastal areas */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.5, 0]}>
        <planeGeometry args={[300, 300]} />
        <meshStandardMaterial color="#1e40af" transparent opacity={0.6} roughness={0.1} metalness={0.8} />
      </mesh>
    </group>
  )
}

// Helper function to calculate tile coordinates
function getTileCoordinates(lat: number, lng: number, zoom: number) {
  const x = Math.floor(((lng + 180) / 360) * Math.pow(2, zoom))
  const y = Math.floor(
    ((1 - Math.log(Math.tan((lat * Math.PI) / 180) + 1 / Math.cos((lat * Math.PI) / 180)) / Math.PI) / 2) *
      Math.pow(2, zoom),
  )
  return { x, y }
}
