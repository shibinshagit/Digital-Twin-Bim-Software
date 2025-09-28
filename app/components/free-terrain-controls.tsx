"use client"

import { useState } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { MapPin, Search, Globe, Download, Info } from "lucide-react"

interface FreeTerrainControlsProps {
  onLocationSearch: (location: string, source: string) => void
  onTerrainLoad: (coordinates: { lat: number; lng: number; zoom: number }, source: string) => void
  currentLocation: string
  isLoading: boolean
}

export function FreeTerrainControls({
  onLocationSearch,
  onTerrainLoad,
  currentLocation,
  isLoading,
}: FreeTerrainControlsProps) {
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedSource, setSelectedSource] = useState("opentopomap")

  const freeSources = [
    {
      id: "opentopomap",
      name: "OpenTopoMap",
      description: "Free topographic maps based on OpenStreetMap",
      coverage: "Global",
      quality: "High",
    },
    {
      id: "stamen",
      name: "Stamen Terrain",
      description: "Beautiful terrain tiles by Stamen Design",
      coverage: "Global",
      quality: "High",
    },
    {
      id: "open-elevation",
      name: "Open Elevation",
      description: "Free elevation API with SRTM data",
      coverage: "Global",
      quality: "Medium",
    },
    {
      id: "usgs",
      name: "USGS Elevation",
      description: "US Geological Survey elevation data",
      coverage: "USA",
      quality: "Very High",
    },
    {
      id: "aster",
      name: "ASTER GDEM",
      description: "NASA/METI Global Digital Elevation Model",
      coverage: "Global",
      quality: "High",
    },
  ]

  const handleSearch = () => {
    if (searchQuery.trim()) {
      onLocationSearch(searchQuery.trim(), selectedSource)
    }
  }

  const selectedSourceInfo = freeSources.find((s) => s.id === selectedSource)

  const famousLocations = [
    { name: "Mount Fuji", coords: { lat: 35.3606, lng: 138.7274, zoom: 14 } },
    { name: "Alps", coords: { lat: 46.5197, lng: 7.4815, zoom: 12 } },
    { name: "Himalayas", coords: { lat: 27.9881, lng: 86.925, zoom: 12 } },
    { name: "Grand Canyon", coords: { lat: 36.1069, lng: -112.1129, zoom: 13 } },
    { name: "Yellowstone", coords: { lat: 44.428, lng: -110.5885, zoom: 12 } },
    { name: "Patagonia", coords: { lat: -49.3, lng: -73.0, zoom: 11 } },
  ]

  return (
    <Card className="absolute top-20 left-4 w-96 bg-black/80 backdrop-blur-md border-blue-500/30 text-blue-400 shadow-lg shadow-blue-500/10 pointer-events-auto">
      <div className="p-4 space-y-4">
        {/* Header */}
        <div className="flex items-center gap-2">
          <Globe className="w-5 h-5" />
          <h3 className="font-mono font-bold">FREE 3D TERRAIN</h3>
          <div className="ml-auto text-xs bg-green-600 px-2 py-1 rounded font-mono">100% FREE</div>
        </div>

        <Separator className="bg-blue-500/30" />

        {/* Data Source Selection */}
        <div className="space-y-3">
          <h4 className="font-mono text-sm font-semibold">DATA SOURCE</h4>

          <Select value={selectedSource} onValueChange={setSelectedSource}>
            <SelectTrigger className="bg-black/50 border-blue-500/50 text-blue-400">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-black border-blue-500/50">
              {freeSources.map((source) => (
                <SelectItem key={source.id} value={source.id} className="text-blue-400">
                  {source.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {selectedSourceInfo && (
            <div className="text-xs text-blue-300 bg-blue-900/20 p-3 rounded border border-blue-500/20">
              <div className="flex items-center gap-2 mb-2">
                <Info className="w-3 h-3" />
                <span className="font-semibold">{selectedSourceInfo.name}</span>
              </div>
              <p className="mb-2">{selectedSourceInfo.description}</p>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-blue-400">Coverage:</span>
                  <span className="text-white ml-1">{selectedSourceInfo.coverage}</span>
                </div>
                <div>
                  <span className="text-blue-400">Quality:</span>
                  <span className="text-white ml-1">{selectedSourceInfo.quality}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        <Separator className="bg-blue-500/30" />

        {/* Location Search */}
        <div className="space-y-3">
          <h4 className="font-mono text-sm font-semibold flex items-center gap-2">
            <Search className="w-4 h-4" />
            LOCATION SEARCH
          </h4>

          <div className="flex gap-2">
            <Input
              placeholder="Enter location..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && handleSearch()}
              className="bg-black/50 border-blue-500/50 text-blue-400 placeholder:text-blue-400/60 font-mono text-xs"
              disabled={isLoading}
            />
            <Button
              onClick={handleSearch}
              disabled={!searchQuery.trim() || isLoading}
              className="bg-blue-600 hover:bg-blue-500 text-white font-mono text-xs"
            >
              <Search className="w-4 h-4" />
            </Button>
          </div>

          {currentLocation && (
            <div className="text-xs text-blue-300 bg-blue-900/20 p-2 rounded border border-blue-500/20">
              📍 Current: {currentLocation}
            </div>
          )}
        </div>

        <Separator className="bg-blue-500/30" />

        {/* Famous Terrain Locations */}
        <div className="space-y-3">
          <h4 className="font-mono text-sm font-semibold flex items-center gap-2">
            <MapPin className="w-4 h-4" />
            FAMOUS TERRAIN
          </h4>

          <div className="grid grid-cols-2 gap-2">
            {famousLocations.map((location) => (
              <Button
                key={location.name}
                variant="outline"
                size="sm"
                onClick={() => onTerrainLoad(location.coords, selectedSource)}
                disabled={isLoading}
                className="font-mono text-xs h-12 flex flex-col gap-1 bg-black/50 text-blue-400 border-blue-500/50 hover:bg-blue-900/20"
              >
                <MapPin className="w-3 h-3" />
                <span className="text-xs">{location.name}</span>
              </Button>
            ))}
          </div>
        </div>

        <Separator className="bg-blue-500/30" />

        {/* Free Data Sources Info */}
        <div className="space-y-2">
          <h4 className="font-mono text-sm font-semibold flex items-center gap-2">
            <Download className="w-4 h-4" />
            DATA SOURCES
          </h4>
          <div className="text-xs text-blue-300 space-y-1">
            <div>
              🗺️ <strong>OpenStreetMap:</strong> Community-driven mapping
            </div>
            <div>
              🛰️ <strong>NASA SRTM:</strong> Shuttle radar topography
            </div>
            <div>
              🏔️ <strong>ASTER GDEM:</strong> Global elevation model
            </div>
            <div>
              🇺🇸 <strong>USGS:</strong> US geological survey data
            </div>
          </div>
        </div>

        {isLoading && (
          <div className="text-center py-4">
            <div className="w-8 h-8 border-2 border-blue-400 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
            <p className="text-xs text-blue-400 font-mono">Loading free terrain data...</p>
          </div>
        )}
      </div>
    </Card>
  )
}
