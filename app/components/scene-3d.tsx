"use client"

import { useRef, useState, useEffect } from "react"
import { useFrame, useThree } from "@react-three/fiber"
import { useGLTF, Environment, Grid, Html } from "@react-three/drei"
import type { BIMViewerState, SkyPreset } from "./bim-viewer"
import * as THREE from "three"
import { CustomSky } from "./custom-sky"
import { CityTerrain3D } from "./city-terrain-3d"

// Track whether we've already auto-focused on the first model
let firstModelFocused = false

// Helper function to calculate bounding box and center model
function processModel(object: THREE.Object3D) {
  const box = new THREE.Box3().setFromObject(object)
  const center = box.getCenter(new THREE.Vector3())
  const size = box.getSize(new THREE.Vector3())

  // Center the model horizontally (X,Z) but place above grid (Y)
  object.position.set(-center.x, -box.min.y, -center.z)

  // Scale model to reasonable size (max dimension = 10 units)
  const maxDimension = Math.max(size.x, size.y, size.z)
  if (maxDimension > 0) {
    const scale = Math.min(10 / maxDimension, 1) // Don't scale up, only down
    object.scale.setScalar(scale)
  }

  console.log("Model processed:", {
    originalCenter: center,
    originalSize: size,
    maxDimension,
    appliedScale: object.scale.x,
    finalPosition: object.position.toArray(),
    boundingBox: { min: box.min.toArray(), max: box.max.toArray() }
  })

  object.userData.isModel = true // flag for later traversal

  return { center, size, scale: object.scale.x }
}

// Helper function to focus camera on object
function focusCameraOnObject(camera: THREE.Camera, object: THREE.Object3D, controls?: any) {
  console.log("[FocusCamera] Starting focus on object:", object.name, object.type)

  const box = new THREE.Box3().setFromObject(object)

  if (box.isEmpty()) {
    console.warn("[FocusCamera] Object has empty bounding box, using object position")
    const center = object.position.clone()
    const distance = 10 // Default distance
    const direction = new THREE.Vector3(1, 1, 1).normalize()
    const newPosition = center.clone().add(direction.multiplyScalar(distance))

    // Animate camera
    animateCameraToPosition(camera, newPosition)
    return
  }

  const center = box.getCenter(new THREE.Vector3())
  const size = box.getSize(new THREE.Vector3())
  const maxDimension = Math.max(size.x, size.y, size.z)
  const distance = Math.max(maxDimension * 3, 5) // Increased multiplier for better view

  // Position camera to view the object
  const direction = new THREE.Vector3(1, 1, 1).normalize()
  const newPosition = center.clone().add(direction.multiplyScalar(distance))

  console.log("[FocusCamera] Calculated values:", {
    center: center.toArray(),
    size: size.toArray(),
    maxDimension,
    distance,
    newPosition: newPosition.toArray(),
    currentCameraPos: camera.position.toArray(),
  })

  // Animate camera
  animateCameraToPosition(camera, newPosition)
}

// Separate animation function for reusability
function animateCameraToPosition(camera: THREE.Camera, targetPosition: THREE.Vector3) {
  const startPosition = camera.position.clone()
  const startTime = performance.now()
  const duration = 1500 // 1.5 second animation

  console.log("[AnimateCamera] Starting animation from", startPosition.toArray(), "to", targetPosition.toArray())

  const animateCamera = (currentTime: number) => {
    const elapsed = currentTime - startTime
    const progress = Math.min(elapsed / duration, 1)

    // Smooth easing function (ease-out cubic)
    const easeProgress = 1 - Math.pow(1 - progress, 3)

    camera.position.lerpVectors(startPosition, targetPosition, easeProgress)

    // Log progress every 10%
    if (Math.floor(progress * 10) !== Math.floor((progress - 0.1) * 10)) {
      console.log(`[AnimateCamera] Progress: ${Math.round(progress * 100)}%`, camera.position.toArray())
    }

    if (progress < 1) {
      requestAnimationFrame(animateCamera)
    } else {
      console.log("[AnimateCamera] Animation complete")
    }
  }

  requestAnimationFrame(animateCamera)
}

// Enhanced helper function to search for meshes
function searchMeshes(scene: THREE.Scene, query: string) {
  const results: Array<{
    object: THREE.Object3D
    name: string
    id: string
    type: string
    position: [number, number, number]
  }> = []

  const searchTerm = query.toLowerCase()
  console.log("[SearchMeshes] Starting search for:", searchTerm)

  // First try to use window.THREE_SCENE if available (like your code)
  const sceneToSearch = (window as any).THREE_SCENE || scene
  console.log("[SearchMeshes] Using scene:", sceneToSearch)

  let meshCount = 0
  let totalObjects = 0

  sceneToSearch.traverse((child: THREE.Object3D) => {
    totalObjects++

    // Log every object for debugging
    if (totalObjects <= 20) {
      // Limit logging to first 20 objects
      console.log(`[SearchMeshes] Object ${totalObjects}:`, {
        name: child.name,
        type: child.type,
        id: child.id,
        visible: child.visible,
        isMesh: child instanceof THREE.Mesh,
      })
    }

    if (child instanceof THREE.Mesh && child.visible) {
      meshCount++
      const name = child.name.toLowerCase()
      const id = child.id.toString()
      const uuid = child.uuid.toLowerCase()

      console.log(`[SearchMeshes] Checking mesh ${meshCount}:`, {
        name: child.name,
        searchTerm,
        nameMatch: name.includes(searchTerm),
        exactNameMatch: name === searchTerm,
        idMatch: id.includes(searchTerm),
        uuidMatch: uuid.includes(searchTerm),
      })

      // Check if query matches name, id, or uuid (both partial and exact)
      if (name.includes(searchTerm) || name === searchTerm || id.includes(searchTerm) || uuid.includes(searchTerm)) {
        console.log("[SearchMeshes] MATCH FOUND:", child.name)

        results.push({
          object: child,
          name: child.name || `Object_${child.id}`,
          id: child.id.toString(),
          type: child.type,
          position: [child.position.x, child.position.y, child.position.z],
        })
      }
    }
  })

  console.log(
    `[SearchMeshes] Search complete. Total objects: ${totalObjects}, Meshes: ${meshCount}, Results: ${results.length}`,
  )

  return results
}

interface Scene3DProps {
  state: BIMViewerState
  currentSkyData: SkyPreset | null
  onSelectionChange: (object: THREE.Object3D | null) => void
}

export function Scene3D({ state, currentSkyData, onSelectionChange }: Scene3DProps) {
  const { scene, camera, raycaster, pointer, gl } = useThree()
  const sectionPlaneRef = useRef<THREE.Plane>(new THREE.Plane())
  const skyGroupRef = useRef<THREE.Group>(null)
  const [skyRotation, setSkyRotation] = useState(0)
  const [searchHighlightedObject, setSearchHighlightedObject] = useState<THREE.Object3D | null>(null)

  // Make scene available globally (like your code does)
  useEffect(() => {
    ;(window as any).THREE_SCENE = scene
    console.log("[Scene3D] Scene made available globally:", scene)
  }, [scene])

  // Update the lighting defaults when no sky is selected
  const defaultLighting = {
    lightIntensity: 0.8,
    lightColor: "#ffffff",
    ambientIntensity: 0.4,
  }

  const lighting = currentSkyData || defaultLighting

  // Close selection when selection mode is turned off
  useEffect(() => {
    if (!state.selectionMode && state.selectedObject) {
      console.log("Selection mode turned off, clearing selection")
      onSelectionChange(null)
      // Reset highlights only
      scene.traverse((child) => {
        if (child instanceof THREE.Mesh && child.material) {
          const materials = Array.isArray(child.material) ? child.material : [child.material]
          materials.forEach((material) => {
            if (material instanceof THREE.MeshStandardMaterial) {
              material.emissive.setHex(0x000000)
            }
          })
        }
      })
    }
  }, [state.selectionMode, state.selectedObject, scene, onSelectionChange])

  // Setup global clipping planes for section plane
  useEffect(() => {
    if (state.sectionPlane.enabled) {
      const plane = new THREE.Plane()
      plane.setFromNormalAndCoplanarPoint(
        new THREE.Vector3(...state.sectionPlane.normal),
        new THREE.Vector3(...state.sectionPlane.position),
      )
      gl.clippingPlanes = [plane]
      gl.localClippingEnabled = true
      console.log("Section plane enabled:", plane)
    } else {
      gl.clippingPlanes = []
      gl.localClippingEnabled = false
      console.log("Section plane disabled")
    }
  }, [state.sectionPlane.enabled, state.sectionPlane.position, state.sectionPlane.normal, gl])

  // Handle mesh selection by name functionality
  useEffect(() => {
    const handleSelectMeshByName = (event: CustomEvent) => {
      const meshName = event.detail.meshName
      console.log("[HandleSelectMeshByName] Selecting mesh:", meshName)

      // Search for mesh by name in the scene
      let foundMesh: THREE.Object3D | null = null
      scene.traverse((child) => {
        if (child.name === meshName || child.name.includes(meshName)) {
          foundMesh = child
          console.log("[HandleSelectMeshByName] Found mesh:", child.name, child.type)
        }
      })

      if (foundMesh) {
        // Clear previous selection
        if (selectedObject instanceof THREE.Mesh && selectedObject.material) {
          const materials = Array.isArray(selectedObject.material) ? selectedObject.material : [selectedObject.material]
          materials.forEach((material) => {
            if (material instanceof THREE.MeshStandardMaterial) {
              material.emissive.setHex(0x000000)
            }
          })
        }

        // Set new selection
        setSelectedObject(foundMesh)
        onSelectionChange(foundMesh)

        // Highlight the selected mesh
        if (foundMesh instanceof THREE.Mesh && foundMesh.material) {
          const materials = Array.isArray(foundMesh.material) ? foundMesh.material : [foundMesh.material]
          materials.forEach((material) => {
            if (material instanceof THREE.MeshStandardMaterial) {
              material.emissive.setHex(0x444444) // Gray highlight
            }
          })
        }

        console.log("[HandleSelectMeshByName] Selected and highlighted:", foundMesh.name)
      } else {
        console.log("[HandleSelectMeshByName] Mesh not found:", meshName)
      }
    }

    const handleSearchMesh = (event: CustomEvent) => {
      const query = event.detail.query
      console.log("[HandleSearchMesh] Searching for mesh:", query)

      // Add a small delay to ensure models are fully loaded
      setTimeout(() => {
        const results = searchMeshes(scene, query)
        console.log("[HandleSearchMesh] Search results:", results)

        // Dispatch results back
        const resultsEvent = new CustomEvent("searchResults", {
          detail: { results },
        })
        document.dispatchEvent(resultsEvent)
      }, 100)
    }

    const handleFocusSearchResult = (event: CustomEvent) => {
      const object = event.detail.object
      console.log("[HandleFocusSearchResult] Focusing on search result:", object.name, object.type)

      // Clear previous search highlight
      if (
        searchHighlightedObject &&
        searchHighlightedObject instanceof THREE.Mesh &&
        searchHighlightedObject.material
      ) {
        const materials = Array.isArray(searchHighlightedObject.material)
          ? searchHighlightedObject.material
          : [searchHighlightedObject.material]
        materials.forEach((material) => {
          if (material instanceof THREE.MeshStandardMaterial) {
            material.emissive.setHex(0x000000)
          }
        })
      }

      // Highlight new search result
      if (object instanceof THREE.Mesh && object.material) {
        const materials = Array.isArray(object.material) ? object.material : [object.material]
        materials.forEach((material) => {
          if (material instanceof THREE.MeshStandardMaterial) {
            material.emissive.setHex(0x00ff00) // Green highlight for search results
            console.log("[HandleFocusSearchResult] Applied green highlight to:", object.name)
          }
        })
      }

      setSearchHighlightedObject(object)

      // Focus camera with delay to ensure highlighting is applied
      setTimeout(() => {
        focusCameraOnObject(camera, object)
      }, 100)
    }

    document.addEventListener("selectMeshByName", handleSelectMeshByName as EventListener)
    document.addEventListener("searchMesh", handleSearchMesh as EventListener)
    document.addEventListener("focusSearchResult", handleFocusSearchResult as EventListener)

    return () => {
      document.removeEventListener("selectMeshByName", handleSelectMeshByName as EventListener)
      document.removeEventListener("searchMesh", handleSearchMesh as EventListener)
      document.removeEventListener("focusSearchResult", handleFocusSearchResult as EventListener)
    }
  }, [scene, camera, searchHighlightedObject])

  // Animate sky rotation during transitions
  useFrame((_, delta) => {
    if (state.skyTransitioning) {
      setSkyRotation((prev) => prev + delta * 2)
    }
    if (skyGroupRef.current) {
      skyGroupRef.current.rotation.y = skyRotation
    }

    // Update section plane position in real-time
    if (state.sectionPlane.enabled) {
      const plane = sectionPlaneRef.current
      plane.setFromNormalAndCoplanarPoint(
        new THREE.Vector3(...state.sectionPlane.normal),
        new THREE.Vector3(...state.sectionPlane.position),
      )
      gl.clippingPlanes = [plane]
    }
  })

  // Handle click events for selection
  useEffect(() => {
    const handleCanvasClick = (event: MouseEvent) => {
      if (!state.selectionMode) {
        console.log("Selection mode is off")
        return
      }

      console.log("Canvas clicked, selection mode is on")

      // Calculate mouse position in normalized device coordinates
      const canvas = gl.domElement
      const rect = canvas.getBoundingClientRect()
      const x = ((event.clientX - rect.left) / rect.width) * 2 - 1
      const y = -((event.clientY - rect.top) / rect.height) * 2 + 1

      console.log("Mouse position:", { x, y })

      // Update raycaster
      raycaster.setFromCamera({ x, y }, camera)
      const intersects = raycaster.intersectObjects(scene.children, true)

      console.log("Intersects found:", intersects.length)

      if (intersects.length > 0) {
        const selectedObject = intersects[0].object
        console.log("Selected object:", selectedObject.name, selectedObject.type)
        onSelectionChange(selectedObject)

        // Remove previous highlights (but keep search highlights)
        scene.traverse((child) => {
          if (child instanceof THREE.Mesh && child.material && child !== searchHighlightedObject) {
            const materials = Array.isArray(child.material) ? child.material : [child.material]
            materials.forEach((material) => {
              if (material instanceof THREE.MeshStandardMaterial) {
                material.emissive.setHex(0x000000)
              }
            })
          }
        })

        // Highlight selected object in red (no movement)
        if (selectedObject instanceof THREE.Mesh && selectedObject.material) {
          const materials = Array.isArray(selectedObject.material) ? selectedObject.material : [selectedObject.material]
          materials.forEach((material) => {
            if (material instanceof THREE.MeshStandardMaterial) {
              // Red highlight for selection (override search highlight if same object)
              material.emissive.setHex(0xff0000)
              console.log("Applied red highlight to:", selectedObject.name)
            }
          })
        }
      } else {
        console.log("No object selected")
        onSelectionChange(null)
        // Remove selection highlights (but keep search highlights)
        scene.traverse((child) => {
          if (child instanceof THREE.Mesh && child.material && child !== searchHighlightedObject) {
            const materials = Array.isArray(child.material) ? child.material : [child.material]
            materials.forEach((material) => {
              if (material instanceof THREE.MeshStandardMaterial) {
                material.emissive.setHex(0x000000)
              }
            })
          }
        })
      }
    }

    const canvas = gl.domElement
    canvas.addEventListener("click", handleCanvasClick)

    return () => {
      canvas.removeEventListener("click", handleCanvasClick)
    }
  }, [state.selectionMode, scene, camera, raycaster, gl, onSelectionChange, searchHighlightedObject])

  // Handle focus on models event
  useEffect(() => {
    const handleSceneRefocus = (event: CustomEvent) => {
      console.log("Scene refocus triggered")

      // Find all model objects in the scene
      const modelObjects: THREE.Object3D[] = []
      scene.traverse((child) => {
        if (child.userData.isModel) {
          modelObjects.push(child)
        }
      })

      if (modelObjects.length === 0) {
        console.log("No model objects found in scene")
        return
      }

      // Calculate combined bounding box of all models
      const combinedBox = new THREE.Box3()
      modelObjects.forEach((obj) => {
        const box = new THREE.Box3().setFromObject(obj)
        combinedBox.union(box)
      })

      if (combinedBox.isEmpty()) {
        console.log("Combined bounding box is empty")
        return
      }

      const center = combinedBox.getCenter(new THREE.Vector3())
      const size = combinedBox.getSize(new THREE.Vector3())
      const maxDimension = Math.max(size.x, size.y, size.z)

      // Position camera to view all models
      const distance = maxDimension * 1.5
      const direction = new THREE.Vector3(1, 1, 1).normalize()
      const newPosition = center.clone().add(direction.multiplyScalar(distance))

      // Smoothly animate camera to new position
      const startPosition = camera.position.clone()
      const startTime = performance.now()
      const duration = 1000 // 1 second animation

      const animateCamera = (currentTime: number) => {
        const elapsed = currentTime - startTime
        const progress = Math.min(elapsed / duration, 1)

        // Smooth easing function
        const easeProgress = 1 - Math.pow(1 - progress, 3)

        camera.position.lerpVectors(startPosition, newPosition, easeProgress)

        if (progress < 1) {
          requestAnimationFrame(animateCamera)
        }
      }

      requestAnimationFrame(animateCamera)

      console.log("Camera focused on all models:", {
        center,
        size,
        newPosition,
        modelCount: modelObjects.length,
      })
    }

    const canvas = gl.domElement
    canvas.addEventListener("sceneRefocus", handleSceneRefocus as EventListener)

    return () => {
      canvas.removeEventListener("sceneRefocus", handleSceneRefocus as EventListener)
    }
  }, [scene, camera, gl])

  return (
    <>
      {/* Dynamic Environment / Sky */}
      <group ref={skyGroupRef}>
        {currentSkyData &&
          (currentSkyData.customImage ? (
            <CustomSky url={currentSkyData.customImage} />
          ) : (
            <Environment preset={currentSkyData.environment as any} background blur={0.1} />
          ))}
      </group>

      {/* Dynamic Lighting based on sky */}
      <ambientLight intensity={lighting.ambientIntensity} color={lighting.lightColor} />
      <directionalLight
        position={[10, 10, 5]}
        intensity={lighting.lightIntensity}
        color={lighting.lightColor}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-far={50}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
      />

      {/* Additional atmospheric lighting */}
      <pointLight position={[-10, -10, -10]} intensity={lighting.ambientIntensity * 0.5} color={lighting.lightColor} />
      <pointLight position={[10, -10, 10]} intensity={lighting.ambientIntensity * 0.3} color={lighting.lightColor} />

      {/* Real 3D City Terrain */}
      <CityTerrain3D coordinates={state.terrain.coordinates} visible={state.terrain.enabled} />

      {/* Models */}
      {state.models.map((model) => (
        <ModelComponent
          key={model.id}
          url={model.url}
          fileName={model.name}
          visible={model.visible}
          wireframe={model.wireframe || state.viewMode === "wireframe" || state.blueprintMode}
          xray={state.viewMode === "xray"}
          blueprintMode={state.blueprintMode}
          sectionPlaneEnabled={state.sectionPlane.enabled}
        />
      ))}

      {/* Grid */}
      {state.showGrid && (
        <Grid args={[50, 50]} cellColor="#444444" sectionColor="#666666" fadeDistance={30} fadeStrength={1} />
      )}

      {/* Section Plane Visualization */}
      {state.sectionPlane.enabled && (
        <mesh position={state.sectionPlane.position}>
          <planeGeometry args={[20, 20]} />
          <meshBasicMaterial
            color="#ff4444"
            transparent
            opacity={0.2}
            side={THREE.DoubleSide}
            depthWrite={false}
            depthTest={false}
          />
        </mesh>
      )}

      {/* Floating Selection Info - Only show when selection mode is on */}
      {state.selectedObject && state.selectionMode && <SelectionFloatingInfo object={state.selectedObject} />}
    </>
  )
}

interface ModelComponentProps {
  url: string
  fileName?: string
  visible: boolean
  wireframe: boolean
  xray: boolean
  blueprintMode: boolean
  sectionPlaneEnabled: boolean
}

function ModelComponent({ url, fileName, visible, wireframe, xray, blueprintMode, sectionPlaneEnabled }: ModelComponentProps) {
  return (
    <GLTFModelComponent
      url={url}
      fileName={fileName}
      visible={visible}
      wireframe={wireframe}
      xray={xray}
      blueprintMode={blueprintMode}
      sectionPlaneEnabled={sectionPlaneEnabled}
    />
  )
}

function GLTFModelComponent({ url, fileName, visible, wireframe, xray, blueprintMode, sectionPlaneEnabled }: ModelComponentProps) {
  const { scene } = useGLTF(url)
  const modelRef = useRef<THREE.Group>(null)
  const { camera } = useThree()
  const [isProcessed, setIsProcessed] = useState(false)

  // Process model on first load
  useEffect(() => {
    if (modelRef.current && !isProcessed && scene) {
      const clonedScene = scene.clone()

      // Process the model (center and scale)
      const modelInfo = processModel(clonedScene)

      // Replace the model with processed version
      modelRef.current.clear()
      modelRef.current.add(clonedScene)

      // Focus camera on the first model loaded
      if (!firstModelFocused) {
        firstModelFocused = true
        setTimeout(() => focusCameraOnObject(camera, clonedScene), 100)
      }

      // Mark as processed
      setIsProcessed(true)

      console.log("Model loaded and processed:", url, modelInfo)

      // Log all mesh names in this model for debugging
      console.log("[ModelComponent] Meshes in this model:")
      clonedScene.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          console.log(`  - Mesh: "${child.name}" (ID: ${child.id}, Type: ${child.type})`)
        }
      })
    }
  }, [scene, camera, isProcessed, url])


  // Apply material modifications
  useEffect(() => {
    if (modelRef.current) {
      modelRef.current.traverse((child) => {
        if (child instanceof THREE.Mesh && child.material) {

          const materials = Array.isArray(child.material) ? child.material : [child.material]
          materials.forEach((material) => {
            if (material instanceof THREE.MeshStandardMaterial) {
              material.wireframe = wireframe
              material.transparent = xray
              material.opacity = xray ? 0.3 : 1
              material.depthWrite = !xray

              // Enable clipping for section plane
              if (sectionPlaneEnabled) {
                material.clippingPlanes = null // Use global clipping planes
                material.clipShadows = true
              } else {
                material.clippingPlanes = []
                material.clipShadows = false
              }

              // Blueprint mode styling
              if (blueprintMode) {
                material.color.setHex(0x0088ff)
                material.emissive.setHex(0x001122)
                material.wireframe = true
              } else if (!wireframe) {
                // Reset to original colors when not in blueprint mode
                material.color.setHex(0xffffff)
                material.emissive.setHex(0x000000)
              }
            }
          })
        }
      })
    }
  }, [wireframe, xray, blueprintMode, sectionPlaneEnabled])

  return <group ref={modelRef} visible={visible} castShadow receiveShadow />
}


function SelectionFloatingInfo({ object }: { object: THREE.Object3D }) {
  const mesh = object as THREE.Mesh

  return (
    <Html
      transform={false}
      style={{
        position: 'fixed',
        bottom: '80px',
        left: '16px',
        zIndex: 10
      }}
    >
      <div className="bg-black/90 backdrop-blur-md rounded-lg p-3 border border-red-400/50 text-red-400 font-mono text-xs min-w-48 shadow-lg shadow-red-400/20">
        <div className="text-center mb-2 font-bold text-red-300 flex items-center justify-center gap-2">
          <span className="w-2 h-2 bg-red-400 rounded-full animate-ping"></span>📋 SELECTED OBJECT
          <span className="w-2 h-2 bg-red-400 rounded-full animate-ping"></span>
        </div>
        <div className="space-y-1">
          <div className="flex justify-between">
            <span>ID:</span>
            <span className="text-white">{object.id}</span>
          </div>
          <div className="flex justify-between">
            <span>Note:</span>
            <span className="text-white">some issues are reported by fabricator</span>
          </div>
         
          
          {/* <div className="flex justify-between">
            <span>Position:</span>
            <span className="text-white">
              {`${object.position.x.toFixed(1)}, ${object.position.y.toFixed(1)}, ${object.position.z.toFixed(1)}`}
            </span>
          </div>
          {mesh.geometry && (
            <div className="flex justify-between">
              <span>Vertices:</span>
              <span className="text-white">{mesh.geometry.attributes.position?.count || 0}</span>
            </div>
          )} */}
        </div>
      </div>
    </Html>
  )
}
