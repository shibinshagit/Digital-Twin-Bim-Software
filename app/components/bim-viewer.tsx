"use client"

import { useState, useRef, useCallback, useEffect } from "react"
import { Canvas } from "@react-three/fiber"
import { OrbitControls } from "@react-three/drei"
import { Scene3D } from "./scene-3d"
import { GamingHeader } from "./gaming-header"
import { FileDropZone } from "./file-drop-zone"
import { SelectionInfo } from "./selection-info"
import { SectionControls } from "./section-controls"
import { CircularButtons } from "./circular-buttons"
import { TerrainControls } from "./terrain-controls"
import { SearchControls } from "./search-controls"
import { LoadingProgress } from "./loading-progress"
import { FileAlerts } from "./file-alerts"
import { AIAssistant } from "./ai-assistant"
import type * as THREE from "three"

export interface SkyPreset {
  id: string
  name: string
  environment: string
  lightIntensity: number
  lightColor: string
  ambientIntensity: number
  customImage?: string
}

export interface BIMViewerState {
  models: Array<{
    id: string
    name: string
    url: string
    visible: boolean
    wireframe: boolean
  }>
  selectedObject: THREE.Object3D | null
  selectionMode: boolean
  blueprintMode: boolean
  sectionPlane: {
    enabled: boolean
    position: [number, number, number]
    normal: [number, number, number]
  }
  viewMode: "solid" | "wireframe" | "xray"
  showGrid: boolean
  showStats: boolean
  currentSky: string
  skyTransitioning: boolean
  customSkies: SkyPreset[]
  terrain: {
    enabled: boolean
    coordinates: { lat: number; lng: number; zoom: number } | null
    currentLocation: string
    isLoading: boolean
  }
}

const DEFAULT_SKIES: SkyPreset[] = [
  {
    id: "day",
    name: "Day",
    environment: "city",
    lightIntensity: 1.2,
    lightColor: "#ffffff",
    ambientIntensity: 0.6,
  },
  {
    id: "evening",
    name: "Evening",
    environment: "sunset",
    lightIntensity: 0.8,
    lightColor: "#ff8844",
    ambientIntensity: 0.4,
  },
  {
    id: "night",
    name: "Night",
    environment: "night",
    lightIntensity: 0.3,
    lightColor: "#4488ff",
    ambientIntensity: 0.2,
  },
]

export function BIMViewer() {
  const [state, setState] = useState<BIMViewerState>({
    models: [],
    selectedObject: null,
    selectionMode: false,
    blueprintMode: false,
    sectionPlane: {
      enabled: false,
      position: [0, 0, 0],
      normal: [1, 0, 0],
    },
    viewMode: "solid",
    showGrid: true,
    showStats: true,
    currentSky: "",
    skyTransitioning: false,
    customSkies: [],
    terrain: {
      enabled: false,
      coordinates: null,
      currentLocation: "",
      isLoading: false,
    },
  })

  // Loading and alert states
  const [loadingProgress, setLoadingProgress] = useState({ progress: 0, message: "", fileName: "", visible: false })
  const [fileAlerts, setFileAlerts] = useState<Array<{ type: "error" | "warning" | "info", title: string, message: string }>>([])

  // AI Assistant state
  const [aiAssistantOpen, setAiAssistantOpen] = useState(false)

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const fpsRef = useRef<number>(0)
  const frameCountRef = useRef<number>(0)
  const lastTimeRef = useRef<number>(performance.now())

  // FPS Counter
  useEffect(() => {
    const updateFPS = () => {
      frameCountRef.current++
      const now = performance.now()
      const delta = now - lastTimeRef.current

      if (delta >= 1000) {
        fpsRef.current = Math.round((frameCountRef.current * 1000) / delta)
        frameCountRef.current = 0
        lastTimeRef.current = now

        // Update FPS display in header
        const fpsDisplay = document.getElementById("fps-display")
        if (fpsDisplay) {
          fpsDisplay.textContent = `FPS: ${fpsRef.current}`
        }
      }

      requestAnimationFrame(updateFPS)
    }

    updateFPS()
  }, [])

  // File alert handlers
  const handleFileError = useCallback((errors: string[]) => {
    const newAlerts = errors.map(error => ({
      type: "error" as const,
      title: "File Error",
      message: error
    }))
    setFileAlerts(prev => [...prev, ...newAlerts])
  }, [])

  const handleFileWarning = useCallback((warnings: string[]) => {
    const newAlerts = warnings.map(warning => ({
      type: "warning" as const,
      title: "Large File Warning",
      message: warning
    }))
    setFileAlerts(prev => [...prev, ...newAlerts])
  }, [])

  const handleDismissAlert = useCallback((index: number) => {
    setFileAlerts(prev => prev.filter((_, i) => i !== index))
  }, [])

  const simulateLoadingProgress = useCallback((fileName: string, callback: () => void) => {
    setLoadingProgress({ progress: 0, message: "Loading model...", fileName, visible: true })

    let progress = 0
    const interval = setInterval(() => {
      progress += Math.random() * 15 + 5 // Random progress between 5-20%
      if (progress >= 100) {
        progress = 100
        setLoadingProgress(prev => ({ ...prev, progress }))
        setTimeout(() => {
          setLoadingProgress(prev => ({ ...prev, visible: false }))
          callback()
        }, 500)
        clearInterval(interval)
      } else {
        setLoadingProgress(prev => ({ ...prev, progress }))
      }
    }, 100)
  }, [])

  const handleFilesDrop = useCallback((files: File[]) => {
    console.log("Files dropped/selected:", files)

    if (!files || files.length === 0) {
      console.log("No files provided")
      return
    }

    files.forEach((file) => {
      console.log("Processing file:", file.name, file.type)
      const extension = '.' + file.name.split('.').pop()?.toLowerCase()

      if (extension === '.glb' || extension === '.gltf') {
        simulateLoadingProgress(file.name, () => {
          const url = URL.createObjectURL(file)
          const newModel = {
            id: Math.random().toString(36).substr(2, 9),
            name: file.name,
            url,
            visible: true,
            wireframe: false,
          }
          console.log("Adding model:", newModel)
          setState((prev) => {
            const updated = {
              ...prev,
              models: [...prev.models, newModel],
            }
            console.log("Updated state with new model:", updated)
            return updated
          })

          // Show success info for large files
          if (file.size > 50 * 1024 * 1024) { // 50MB+
            setFileAlerts(prev => [...prev, {
              type: "info",
              title: "Model Loaded",
              message: `Successfully loaded ${file.name} (${(file.size / (1024 * 1024)).toFixed(1)}MB)`
            }])
          }

        })
      } else if (file.type.startsWith("image/")) {
        // Handle sky image uploads
        const url = URL.createObjectURL(file)
        const newSky: SkyPreset = {
          id: Math.random().toString(36).substr(2, 9),
          name: file.name.replace(/\.[^/.]+$/, ""),
          environment: "warehouse", // fallback environment
          lightIntensity: 1.0,
          lightColor: "#ffffff",
          ambientIntensity: 0.5,
          customImage: url,
        }
        console.log("Adding custom sky:", newSky)
        setState((prev) => {
          const updated = {
            ...prev,
            customSkies: [...prev.customSkies, newSky],
          }
          console.log("Updated state with new sky:", updated)
          return updated
        })
      } else {
        console.log("Unsupported file type:", file.type)
      }
    })
  }, [])

  const updateState = useCallback((updates: Partial<BIMViewerState>) => {
    console.log("State update:", updates)
    setState((prev) => ({ ...prev, ...updates }))
  }, [])

  const changeSky = useCallback((skyId: string) => {
    console.log("Changing sky to:", skyId)
    setState((prev) => ({ ...prev, skyTransitioning: true }))

    setTimeout(() => {
      setState((prev) => ({
        ...prev,
        currentSky: skyId,
        skyTransitioning: false,
      }))
    }, 500)
  }, [])

  // Terrain functions
  const handleLocationSearch = useCallback(async (location: string) => {
    console.log("Searching for location:", location)

    setState((prev) => ({
      ...prev,
      terrain: { ...prev.terrain, isLoading: true },
    }))

    try {
      // In a real implementation, you'd use a geocoding API like:
      // - Google Maps Geocoding API
      // - Mapbox Geocoding API
      // - OpenStreetMap Nominatim

      // For demo, we'll simulate a search
      await new Promise((resolve) => setTimeout(resolve, 1000))

      // Mock coordinates for demo
      const mockCoordinates = {
        lat: 40.7128 + (Math.random() - 0.5) * 0.1,
        lng: -74.006 + (Math.random() - 0.5) * 0.1,
        zoom: 15,
      }

      setState((prev) => ({
        ...prev,
        terrain: {
          ...prev.terrain,
          enabled: true,
          coordinates: mockCoordinates,
          currentLocation: location,
          isLoading: false,
        },
      }))
    } catch (error) {
      console.error("Error searching location:", error)
      setState((prev) => ({
        ...prev,
        terrain: { ...prev.terrain, isLoading: false },
      }))
    }
  }, [])

  const handleTerrainLoad = useCallback((coordinates: { lat: number; lng: number; zoom: number }) => {
    console.log("Loading terrain for coordinates:", coordinates)

    setState((prev) => ({
      ...prev,
      terrain: {
        ...prev.terrain,
        enabled: true,
        coordinates,
        currentLocation: `${coordinates.lat.toFixed(4)}, ${coordinates.lng.toFixed(4)}`,
        isLoading: false,
      },
    }))
  }, [])

  // Focus on models functionality
  useEffect(() => {
    const handleFocusModels = () => {
      console.log("Focusing on all models...")

      if (state.models.length === 0) {
        console.log("No models to focus on")
        return
      }

      // Dispatch event to scene to focus on models
      const canvas = canvasRef.current
      if (canvas) {
        const focusEvent = new CustomEvent("sceneRefocus", {
          detail: { models: state.models },
        })
        canvas.dispatchEvent(focusEvent)
      }
    }

    document.addEventListener("focusOnModels", handleFocusModels)

    return () => {
      document.removeEventListener("focusOnModels", handleFocusModels)
    }
  }, [state.models])

  // Search functionality
  const handleSearchResult = useCallback(
    (object: THREE.Object3D | null) => {
      console.log("Search result selected:", object)
      updateState({ selectedObject: object })
    },
    [updateState],
  )

  const handleFocusObject = useCallback((object: THREE.Object3D) => {
    console.log("Focusing on object:", object)

    // Dispatch focus event to scene
    const focusEvent = new CustomEvent("focusSearchResult", {
      detail: { object },
    })
    document.dispatchEvent(focusEvent)
  }, [])

  const allSkies = [...DEFAULT_SKIES, ...state.customSkies]
  const currentSkyData = state.currentSky ? allSkies.find((sky) => sky.id === state.currentSky) : null

  console.log("Current state:", state)
  console.log("All skies:", allSkies)
  console.log("Current sky data:", currentSkyData)

  return (
    <div className="relative w-full h-screen bg-gradient-to-b from-gray-900 to-black overflow-hidden">
      {/* Main 3D Canvas */}
      <Canvas
        ref={canvasRef}
        shadows
        camera={{
          position: [10, 10, 10],
          fov: 60,
          near: 0.1,
          far: 1000,
        }}
        className="bg-transparent"
      >
        <Scene3D
          state={state}
          currentSkyData={currentSkyData}
          onSelectionChange={(obj) => {
            console.log("Selection changed:", obj)
            updateState({ selectedObject: obj })
          }}
        />
        <OrbitControls
          enablePan={true}
          enableZoom={true}
          enableRotate={true}
          maxPolarAngle={Math.PI}
          minDistance={1}
          maxDistance={100}
        />
      </Canvas>

      {/* File Drop Zone Overlay */}
      <FileDropZone
        onFilesDrop={handleFilesDrop}
        onFileError={handleFileError}
        onFileWarning={handleFileWarning}
      />

      {/* Gaming Header */}
      <GamingHeader
        state={state}
        updateState={updateState}
        allSkies={allSkies}
        currentSky={state.currentSky}
        skyTransitioning={state.skyTransitioning}
        onSkyChange={changeSky}
        showStats={state.showStats}
      />

      {/* Search Controls */}
      <SearchControls onSearchResult={handleSearchResult} onFocusObject={handleFocusObject} />

      {/* Terrain Controls */}
      <TerrainControls
        onLocationSearch={handleLocationSearch}
        onTerrainLoad={handleTerrainLoad}
        currentLocation={state.terrain.currentLocation}
        isLoading={state.terrain.isLoading}
      />

      {/* Section Controls */}
      <SectionControls state={state} updateState={updateState} />

      {/* Selection Info Panel */}
      <SelectionInfo selectedObject={state.selectedObject} />

      {/* Circular Buttons */}
      <CircularButtons
        onFilesDrop={handleFilesDrop}
        onAIAssistantToggle={() => setAiAssistantOpen(true)}
      />

      {/* Sky Transition Overlay */}
      {state.skyTransitioning && (
        <div className="absolute inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 pointer-events-none">
          <div className="text-center text-cyan-400 font-mono">
            <div className="w-16 h-16 border-4 border-cyan-400 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-lg">Transitioning Sky...</p>
          </div>
        </div>
      )}

      {/* Loading Progress */}
      {loadingProgress.visible && (
        <LoadingProgress
          progress={loadingProgress.progress}
          message={loadingProgress.message}
          fileName={loadingProgress.fileName}
        />
      )}

      {/* File Alerts */}
      <FileAlerts alerts={fileAlerts} onDismiss={handleDismissAlert} />

      {/* AI Assistant */}
      <AIAssistant
        isOpen={aiAssistantOpen}
        onClose={() => setAiAssistantOpen(false)}
        models={state.models}
        onSelectObject={(obj) => updateState({ selectedObject: obj })}
        onFocusObject={(obj) => {
          // Dispatch focus event
          const focusEvent = new CustomEvent("focusSearchResult", {
            detail: { object: obj },
          })
          document.dispatchEvent(focusEvent)
        }}
      />
    </div>
  )
}
