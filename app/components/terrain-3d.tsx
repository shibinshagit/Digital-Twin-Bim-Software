"use client"

import { useRef, useEffect, useState } from "react"
import * as THREE from "three"

interface Terrain3DProps {
  coordinates: { lat: number; lng: number; zoom: number } | null
  visible: boolean
}

export function Terrain3D({ coordinates, visible }: Terrain3DProps) {
  const meshRef = useRef<THREE.Mesh>(null)
  const [terrainData, setTerrainData] = useState<{
    heightmap: string
    satellite: string
    bounds: { width: number; height: number }
  } | null>(null)

  const [heightmapTexture, setHeightmapTexture] = useState<THREE.Texture | null>(null)
  const [satelliteTexture, setSatelliteTexture] = useState<THREE.Texture | null>(null)
  const [terrainGeometry, setTerrainGeometry] = useState<THREE.PlaneGeometry | null>(null)

  // Generate terrain data when coordinates change
  useEffect(() => {
    if (!coordinates) return

    const generateTerrainData = async () => {
      try {
        console.log("Generating terrain for:", coordinates)

        // Create procedural heightmap based on coordinates
        const canvas = document.createElement("canvas")
        canvas.width = 256
        canvas.height = 256
        const ctx = canvas.getContext("2d")!

        // Generate procedural heightmap
        const imageData = ctx.createImageData(256, 256)
        const data = imageData.data

        for (let i = 0; i < data.length; i += 4) {
          const x = (i / 4) % 256
          const y = Math.floor(i / 4 / 256)

          // Create terrain based on coordinates with more variation
          const noise1 = Math.sin(x * 0.02 + coordinates.lat * 0.1) * Math.cos(y * 0.02 + coordinates.lng * 0.1)
          const noise2 = Math.sin((x + y) * 0.01) * 0.5
          const noise3 = Math.sin(x * 0.05) * Math.cos(y * 0.05) * 0.3

          const height = (noise1 + noise2 + noise3) * 127 + 128

          data[i] = height // R
          data[i + 1] = height // G
          data[i + 2] = height // B
          data[i + 3] = 255 // A
        }

        ctx.putImageData(imageData, 0, 0)
        const heightmapUrl = canvas.toDataURL()

        // Generate satellite-like texture
        const satCanvas = document.createElement("canvas")
        satCanvas.width = 256
        satCanvas.height = 256
        const satCtx = satCanvas.getContext("2d")!

        const satImageData = satCtx.createImageData(256, 256)
        const satData = satImageData.data

        for (let i = 0; i < satData.length; i += 4) {
          const x = (i / 4) % 256
          const y = Math.floor(i / 4 / 256)

          // Create more realistic terrain colors
          const elevation = data[i] / 255

          let r, g, b
          if (elevation < 0.3) {
            // Water/low areas - blue-green
            r = 50 + elevation * 100
            g = 100 + elevation * 150
            b = 150 + elevation * 50
          } else if (elevation < 0.6) {
            // Grass/medium areas - green-brown
            r = 80 + elevation * 100
            g = 120 + elevation * 100
            b = 40 + elevation * 60
          } else {
            // Mountains/high areas - brown-gray
            r = 120 + elevation * 80
            g = 100 + elevation * 80
            b = 80 + elevation * 60
          }

          satData[i] = Math.min(255, r) // R
          satData[i + 1] = Math.min(255, g) // G
          satData[i + 2] = Math.min(255, b) // B
          satData[i + 3] = 255 // A
        }

        satCtx.putImageData(satImageData, 0, 0)
        const satelliteUrl = satCanvas.toDataURL()

        setTerrainData({
          heightmap: heightmapUrl,
          satellite: satelliteUrl,
          bounds: { width: 100, height: 100 },
        })
      } catch (error) {
        console.error("Error generating terrain:", error)
      }
    }

    generateTerrainData()
  }, [coordinates])

  // Load textures when terrain data is available
  useEffect(() => {
    if (!terrainData) return

    const loader = new THREE.TextureLoader()

    // Load heightmap texture
    loader.load(
      terrainData.heightmap,
      (texture) => {
        texture.colorSpace = THREE.SRGBColorSpace
        texture.wrapS = THREE.ClampToEdgeWrapping
        texture.wrapT = THREE.ClampToEdgeWrapping
        setHeightmapTexture(texture)
        console.log("Heightmap texture loaded")
      },
      undefined,
      (error) => {
        console.error("Error loading heightmap texture:", error)
      },
    )

    // Load satellite texture
    loader.load(
      terrainData.satellite,
      (texture) => {
        texture.colorSpace = THREE.SRGBColorSpace
        texture.wrapS = THREE.ClampToEdgeWrapping
        texture.wrapT = THREE.ClampToEdgeWrapping
        setSatelliteTexture(texture)
        console.log("Satellite texture loaded")
      },
      undefined,
      (error) => {
        console.error("Error loading satellite texture:", error)
      },
    )
  }, [terrainData])

  // Create terrain geometry with heightmap displacement
  useEffect(() => {
    if (!terrainData || !heightmapTexture) return

    console.log("Creating terrain geometry...")

    // Create geometry with sufficient detail
    const geometry = new THREE.PlaneGeometry(
      terrainData.bounds.width,
      terrainData.bounds.height,
      127, // width segments
      127, // height segments
    )

    // Apply heightmap displacement
    const canvas = document.createElement("canvas")
    canvas.width = 128
    canvas.height = 128
    const ctx = canvas.getContext("2d")!

    const img = new Image()
    img.crossOrigin = "anonymous"

    img.onload = () => {
      try {
        ctx.drawImage(img, 0, 0, 128, 128)
        const imageData = ctx.getImageData(0, 0, 128, 128)
        const pixels = imageData.data

        const position = geometry.attributes.position

        if (position && position.array && position.count) {
          const vertices = position.array as Float32Array

          for (let i = 0; i < position.count; i++) {
            const x = Math.floor(i % 128)
            const y = Math.floor(i / 128)

            if (x < 128 && y < 128) {
              const pixelIndex = (y * 128 + x) * 4
              const height = (pixels[pixelIndex] / 255) * 15 // Scale height

              // Z is the third component (index * 3 + 2)
              vertices[i * 3 + 2] = height
            }
          }

          position.needsUpdate = true
          geometry.computeVertexNormals()

          setTerrainGeometry(geometry)
          console.log("Terrain geometry created with", position.count, "vertices")
        }
      } catch (error) {
        console.error("Error processing heightmap:", error)
      }
    }

    img.onerror = (error) => {
      console.error("Error loading heightmap image:", error)
    }

    img.src = terrainData.heightmap
  }, [terrainData, heightmapTexture])

  // Update mesh geometry when ready
  useEffect(() => {
    if (meshRef.current && terrainGeometry) {
      meshRef.current.geometry = terrainGeometry
      console.log("Terrain mesh updated")
    }
  }, [terrainGeometry])

  if (!visible || !terrainData || !heightmapTexture || !satelliteTexture) {
    return null
  }

  return (
    <mesh ref={meshRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, -5, 0]} castShadow receiveShadow>
      <planeGeometry args={[100, 100, 127, 127]} />
      <meshStandardMaterial
        map={satelliteTexture}
        displacementMap={heightmapTexture}
        displacementScale={15}
        wireframe={false}
        side={THREE.DoubleSide}
      />
    </mesh>
  )
}
