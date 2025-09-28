"use client"

import { useState } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { MapPin, Search, Globe, Key, Info } from "lucide-react"

interface APITerrainControlsProps {
  onLocationSearch: (location: string, provider: string) => void
  onTerrainLoad: (coordinates: { lat: number; lng: number; zoom: number }, provider: string) => void
  currentLocation: string
  isLoading: boolean
}

export function APITerrainControls({
  onLocationSearch,
  onTerrainLoad,
  currentLocation,
  isLoading,
}: APITerrainControlsProps) {
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedProvider, setSelectedProvider] = useState("open-elevation")
  const [apiKey, setApiKey] = useState("")

  const terrainProviders = [
    {
      id: "open-elevation",
      name: "Open Elevation (Free)",
      needsKey: false,
      description: "Free global elevation data",
    },
    {
      id: "mapbox",
      name: "Mapbox Terrain",
      needsKey: true,
      description: "High-quality terrain + satellite imagery",
    },
    {
      id: "google",
      name: "Google Maps Elevation",
      needsKey: true,
      description: "Google's elevation API",
    },
    {
      id: "cesium",
      name: "Cesium World Terrain",
      needsKey: true,
      description: "Professional 3D terrain",
    },
  ]

  const handleSearch = () => {
    if (searchQuery.trim()) {
      onLocationSearch(searchQuery.trim(), selectedProvider)
    }
  }

  const selectedProviderInfo = terrainProviders.find((p) => p.id === selectedProvider)

  return (
    <Card className="absolute top-20 left-4 w-96 bg-black/80 backdrop-blur-md border-green-500/30 text-green-400 shadow-lg shadow-green-500/10 pointer-events-auto">
      <div className="p-4 space-y-4">
        {/* Header */}
        <div className="flex items-center gap-2">
          <Globe className="w-5 h-5" />
          <h3 className="font-mono font-bold">REAL 3D TERRAIN</h3>
        </div>

        <Separator className="bg-green-500/30" />

        {/* Provider Selection */}
        <div className="space-y-3">
          <h4 className="font-mono text-sm font-semibold">TERRAIN PROVIDER</h4>

          <Select value={selectedProvider} onValueChange={setSelectedProvider}>
            <SelectTrigger className="bg-black/50 border-green-500/50 text-green-400">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-black border-green-500/50">
              {terrainProviders.map((provider) => (
                <SelectItem key={provider.id} value={provider.id} className="text-green-400">
                  {provider.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {selectedProviderInfo && (
            <div className="text-xs text-green-300 bg-green-900/20 p-2 rounded border border-green-500/20">
              <div className="flex items-center gap-2 mb-1">
                <Info className="w-3 h-3" />
                <span className="font-semibold">{selectedProviderInfo.name}</span>
              </div>
              <p>{selectedProviderInfo.description}</p>
              {selectedProviderInfo.needsKey && <p className="text-yellow-400 mt-1">⚠️ Requires API key</p>}
            </div>
          )}
        </div>

        {/* API Key Input */}
        {selectedProviderInfo?.needsKey && (
          <div className="space-y-2">
            <h4 className="font-mono text-sm font-semibold flex items-center gap-2">
              <Key className="w-4 h-4" />
              API KEY
            </h4>
            <Input
              type="password"
              placeholder="Enter your API key..."
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              className="bg-black/50 border-green-500/50 text-green-400 placeholder:text-green-400/60 font-mono text-xs"
            />
            <div className="text-xs text-green-300">
              Get your key from:
              {selectedProvider === "mapbox" && (
                <a href="https://mapbox.com" target="_blank" className="text-blue-400 ml-1" rel="noreferrer">
                  mapbox.com
                </a>
              )}
              {selectedProvider === "google" && (
                <a
                  href="https://console.cloud.google.com"
                  target="_blank"
                  className="text-blue-400 ml-1"
                  rel="noreferrer"
                >
                  Google Cloud Console
                </a>
              )}
              {selectedProvider === "cesium" && (
                <a href="https://cesium.com/ion" target="_blank" className="text-blue-400 ml-1" rel="noreferrer">
                  cesium.com/ion
                </a>
              )}
            </div>
          </div>
        )}

        <Separator className="bg-green-500/30" />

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
              className="bg-black/50 border-green-500/50 text-green-400 placeholder:text-green-400/60 font-mono text-xs"
              disabled={isLoading}
            />
            <Button
              onClick={handleSearch}
              disabled={!searchQuery.trim() || isLoading || (selectedProviderInfo?.needsKey && !apiKey)}
              className="bg-green-600 hover:bg-green-500 text-white font-mono text-xs"
            >
              <Search className="w-4 h-4" />
            </Button>
          </div>

          {currentLocation && (
            <div className="text-xs text-green-300 bg-green-900/20 p-2 rounded border border-green-500/20">
              📍 Current: {currentLocation}
            </div>
          )}
        </div>

        <Separator className="bg-green-500/30" />

        {/* Quick Locations */}
        <div className="space-y-3">
          <h4 className="font-mono text-sm font-semibold flex items-center gap-2">
            <MapPin className="w-4 h-4" />
            FAMOUS LOCATIONS
          </h4>

          <div className="grid grid-cols-2 gap-2">
            {[
              { name: "Mount Everest", coords: { lat: 27.9881, lng: 86.925, zoom: 15 } },
              { name: "Grand Canyon", coords: { lat: 36.1069, lng: -112.1129, zoom: 15 } },
              { name: "Manhattan", coords: { lat: 40.7831, lng: -73.9712, zoom: 15 } },
              { name: "Swiss Alps", coords: { lat: 46.5197, lng: 7.4815, zoom: 15 } },
            ].map((location) => (
              <Button
                key={location.name}
                variant="outline"
                size="sm"
                onClick={() => onTerrainLoad(location.coords, selectedProvider)}
                disabled={isLoading || (selectedProviderInfo?.needsKey && !apiKey)}
                className="font-mono text-xs h-12 flex flex-col gap-1 bg-black/50 text-green-400 border-green-500/50 hover:bg-green-900/20"
              >
                <MapPin className="w-3 h-3" />
                <span className="text-xs">{location.name}</span>
              </Button>
            ))}
          </div>
        </div>

        {isLoading && (
          <div className="text-center py-4">
            <div className="w-8 h-8 border-2 border-green-400 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
            <p className="text-xs text-green-400 font-mono">Loading real terrain...</p>
          </div>
        )}
      </div>
    </Card>
  )
}
