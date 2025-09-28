"use client"

import type React from "react"
import * as THREE from "three"

import { useState } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import { Search, Target, X, Eye, Bug } from "lucide-react"

interface SearchResult {
  object: THREE.Object3D
  name: string
  id: string
  type: string
  position: [number, number, number]
}

interface SearchControlsProps {
  onSearchResult: (object: THREE.Object3D | null) => void
  onFocusObject: (object: THREE.Object3D) => void
}

export function SearchControls({ onSearchResult, onFocusObject }: SearchControlsProps) {
  const [searchQuery, setSearchQuery] = useState("")
  const [searchResults, setSearchResults] = useState<SearchResult[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [selectedResult, setSelectedResult] = useState<SearchResult | null>(null)
  const [debugInfo, setDebugInfo] = useState<string>("")

  const handleSearch = () => {
    if (!searchQuery.trim()) {
      setSearchResults([])
      return
    }

    setIsSearching(true)
    setDebugInfo("Starting search...")
    console.log("Searching for:", searchQuery)

    // Dispatch search event to scene
    const searchEvent = new CustomEvent("searchMesh", {
      detail: { query: searchQuery.trim() },
    })
    document.dispatchEvent(searchEvent)

    // Listen for search results
    const handleSearchResults = (event: CustomEvent) => {
      const results = event.detail.results as SearchResult[]
      setSearchResults(results)
      setIsSearching(false)
      setDebugInfo(`Found ${results.length} matches`)
      console.log("Search results:", results)
    }

    document.addEventListener("searchResults", handleSearchResults as EventListener, { once: true })

    // Timeout for search
    setTimeout(() => {
      setIsSearching(false)
      if (searchResults.length === 0) {
        setDebugInfo("Search timeout - no results found")
      }
    }, 3000)
  }

  const handleDebugScene = () => {
    console.log("[Debug] Checking scene...")

    // Check if window.THREE_SCENE exists
    const globalScene = (window as any).THREE_SCENE
    if (globalScene) {
      console.log("[Debug] Found window.THREE_SCENE:", globalScene)

      let meshCount = 0
      let totalObjects = 0
      const meshNames: string[] = []

      globalScene.traverse((child: THREE.Object3D) => {
        totalObjects++
        if (child instanceof THREE.Mesh) {
          meshCount++
          meshNames.push(child.name || `Unnamed_${child.id}`)
          if (meshCount <= 10) {
            // Log first 10 meshes
            console.log(`[Debug] Mesh ${meshCount}:`, {
              name: child.name,
              id: child.id,
              type: child.type,
              visible: child.visible,
            })
          }
        }
      })

      setDebugInfo(
        `Scene: ${totalObjects} objects, ${meshCount} meshes. Names: ${meshNames.slice(0, 5).join(", ")}${meshNames.length > 5 ? "..." : ""}`,
      )
      console.log("[Debug] All mesh names:", meshNames)
    } else {
      setDebugInfo("window.THREE_SCENE not found")
      console.log("[Debug] window.THREE_SCENE not available")
    }
  }

  const handleSelectResult = (result: SearchResult) => {
    setSelectedResult(result)
    onSearchResult(result.object)

    // Dispatch focus event to scene with the object
    const focusEvent = new CustomEvent("focusSearchResult", {
      detail: { object: result.object },
    })
    document.dispatchEvent(focusEvent)

    console.log("Selected search result and dispatched focus event:", result)
  }

  const handleClearSearch = () => {
    setSearchQuery("")
    setSearchResults([])
    setSelectedResult(null)
    setDebugInfo("")
    onSearchResult(null)
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSearch()
    }
  }

  return (
    <Card className="absolute top-[80px] right-4 w-96 bg-black/80 backdrop-blur-md border-green-500/30 text-green-400 shadow-lg shadow-green-500/10 pointer-events-auto">
      <div className="p-4 space-y-4">
        {/* Header */}
        {/* <div className="flex items-center gap-2">
          <Search className="w-5 h-5" />
          <h3 className="font-mono font-bold">MESH SEARCH</h3>
          <Button
            onClick={handleDebugScene}
            variant="ghost"
            size="sm"
            className="ml-auto p-1 h-6 w-6 text-yellow-400 hover:bg-yellow-900/20"
            title="Debug Scene"
          >
            <Bug className="w-3 h-3" />
          </Button>
        </div> */}

        {/* <Separator className="bg-green-500/30" /> */}

        {/* Search Input */}
        <div className="space-y-3">
          <h4 className="font-mono text-sm font-semibold">FIND BY ID/NAME</h4>

          <div className="flex gap-2">
            <Input
              placeholder="Enter mesh ID or name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyPress={handleKeyPress}
              className="bg-black/50 border-green-500/50 text-green-400 placeholder:text-green-400/60 font-mono text-xs"
              disabled={isSearching}
            />
            <Button
              onClick={handleSearch}
              disabled={!searchQuery.trim() || isSearching}
              className="bg-green-600 hover:bg-green-500 text-white font-mono text-xs"
            >
              <Search className="w-4 h-4" />
            </Button>
            {(searchQuery || searchResults.length > 0) && (
              <Button
                onClick={handleClearSearch}
                variant="outline"
                className="bg-black/50 text-red-400 border-red-500/50 hover:bg-red-900/20"
              >
                <X className="w-4 h-4" />
              </Button>
            )}
          </div>

          {/* Debug Info */}
          {debugInfo && (
            <div className="text-xs text-yellow-300 bg-yellow-900/20 p-2 rounded border border-yellow-500/20 font-mono">
              🐛 {debugInfo}
            </div>
          )}

          {/* Search Status */}
          {isSearching && (
            <div className="text-xs text-green-300 bg-green-900/20 p-2 rounded border border-green-500/20">
              🔍 Searching through models...
            </div>
          )}

          {searchResults.length === 0 && searchQuery && !isSearching && (
            <div className="text-xs text-red-300 bg-red-900/20 p-2 rounded border border-red-500/20">
              ❌ No meshes found matching "{searchQuery}"
              <br />
              <span className="text-red-400/80">Try: exact name, partial name, or mesh ID</span>
            </div>
          )}
        </div>

        {/* Search Results */}
        {searchResults.length > 0 && (
          <>
            <Separator className="bg-green-500/30" />

            <div className="space-y-3">
              <h4 className="font-mono text-sm font-semibold flex items-center gap-2">
                <Target className="w-4 h-4" />
                RESULTS ({searchResults.length})
              </h4>

              <div className="max-h-60 overflow-y-auto space-y-2">
                {searchResults.map((result, index) => (
                  <div
                    key={index}
                    className={`p-3 rounded border transition-colors cursor-pointer ${
                      selectedResult === result
                        ? "bg-green-600/20 border-green-400/50"
                        : "bg-gray-800/50 border-green-500/20 hover:border-green-400/40"
                    }`}
                    onClick={() => handleSelectResult(result)}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-mono text-xs font-bold text-white truncate flex-1">
                        {result.name || "Unnamed"}
                      </span>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation()
                            // Dispatch focus event directly
                            const focusEvent = new CustomEvent("focusSearchResult", {
                              detail: { object: result.object },
                            })
                            document.dispatchEvent(focusEvent)
                            console.log("Focus button clicked for:", result.object.name)
                          }}
                          className="p-1 h-6 w-6 text-green-400 hover:bg-green-900/20"
                        >
                          <Eye className="w-3 h-3" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleSelectResult(result)
                          }}
                          className="p-1 h-6 w-6 text-green-400 hover:bg-green-900/20"
                        >
                          <Target className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>

                    <div className="space-y-1 font-mono text-xs">
                      <div className="flex justify-between">
                        <span className="text-green-400/80">ID:</span>
                        <span className="text-white">{result.id || "N/A"}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-green-400/80">Type:</span>
                        <span className="text-white">{result.type}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-green-400/80">Position:</span>
                        <span className="text-white">{result.position.map((p) => p.toFixed(1)).join(", ")}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {/* Search Tips */}
        {/* <Separator className="bg-green-500/30" /> */}

        {/* OpenCoders Branding */}
        {/* <Separator className="bg-green-500/30" /> */}
        <div className="text-center"></div>
      </div>
    </Card>
  )
}
