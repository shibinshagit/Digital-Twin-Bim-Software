"use client"

import type React from "react"

import { useState } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import { MapPin, Search, Globe, Mountain, Building } from "lucide-react"

interface TerrainControlsProps {
  onLocationSearch: (location: string) => void
  onTerrainLoad: (coordinates: { lat: number; lng: number; zoom: number }) => void
  currentLocation: string
  isLoading: boolean
}

export function TerrainControls({ onLocationSearch, onTerrainLoad, currentLocation, isLoading }: TerrainControlsProps) {
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedPreset, setSelectedPreset] = useState<string>("")

  const handleSearch = () => {
    if (searchQuery.trim()) {
      onLocationSearch(searchQuery.trim())
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSearch()
    }
  }

  const presetLocations = [
    // { name: "Mount Everest", coords: { lat: 27.9881, lng: 86.925, zoom: 14 } },
    { name: "Grand Canyon", coords: { lat: 36.1069, lng: -112.1129, zoom: 14 } },
    { name: "Swiss Alps", coords: { lat: 46.5197, lng: 7.4815, zoom: 14 } },
    { name: "Yosemite Valley", coords: { lat: 37.7459, lng: -119.5936, zoom: 14 } },
    { name: "Mount Fuji", coords: { lat: 35.3606, lng: 138.7274, zoom: 14 } },
    // { name: "Patagonia", coords: { lat: -49.3, lng: -73.0, zoom: 12 } },
  ]

  return (
    <Card className="absolute top-20 left-4 w-80 bg-black/80 backdrop-blur-md border-blue-500/30 text-blue-400 shadow-lg shadow-blue-500/10 pointer-events-auto">
      <div className="p-4 space-y-4">
        {/* Header */}
        <div className="flex items-center gap-2">
          <Globe className="w-5 h-5" />
          <h3 className="font-mono font-bold">Google Earth Landscapes <span className="text-yellow-300">*Beta</span></h3>
        </div>

        <Separator className="bg-blue-500/30" />

        {/* Search */}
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
              onKeyPress={handleKeyPress}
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

        {/* Preset Locations */}
        <div className="space-y-3">
          <h4 className="font-mono text-sm font-semibold flex items-center gap-2">
            <MapPin className="w-4 h-4" />
            QUICK LOCATIONS
          </h4>

          <div className="grid grid-cols-2 gap-2">
            {presetLocations.map((location) => (
              <Button
                key={location.name}
                variant="outline"
                size="sm"
                onClick={() => {
                  setSelectedPreset(location.name)
                  onTerrainLoad(location.coords)
                }}
                disabled={isLoading}
                className={`font-mono text-xs h-12 flex flex-col gap-1 ${
                  selectedPreset === location.name
                    ? "bg-blue-600 text-white border-blue-400"
                    : "bg-black/50 text-blue-400 border-blue-500/50 hover:bg-blue-900/20"
                } ${isLoading ? "opacity-50" : ""}`}
              >
                <MapPin className="w-3 h-3" />
                <span className="text-xs">{location.name}</span>
              </Button>
            ))}
          </div>
        </div>

        {/* <Separator className="bg-blue-500/30" /> */}

        {/* Terrain Options */}
        {/* <div className="space-y-3">
          <h4 className="font-mono text-sm font-semibold flex items-center gap-2">
            <Mountain className="w-4 h-4" />
            TERRAIN OPTIONS
          </h4>

          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              size="sm"
              className="font-mono text-xs bg-black/50 text-blue-400 border-blue-500/50 hover:bg-blue-900/20"
            >
              <Mountain className="w-3 h-3 mr-1" />
              Terrain
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="font-mono text-xs bg-black/50 text-blue-400 border-blue-500/50 hover:bg-blue-900/20"
            >
              <Building className="w-3 h-3 mr-1" />
              Buildings
            </Button>
          </div>
        </div> */}

        {/* <Separator className="bg-blue-500/30" /> */}

        {/* Data Sources Info */}
       

        {isLoading && (
          <div className="text-center py-4">
            <div className="w-8 h-8 border-2 border-blue-400 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
            <p className="text-xs text-blue-400 font-mono">Loading terrain...</p>
          </div>
        )}

        {/* OpenCoders Branding */}
        <Separator className="bg-blue-500/30" />
        <div className="text-center">
          <div className="text-xs text-blue-400/60 font-mono">
            Powered by <span className="text-blue-400 font-bold">OpenCoders</span>
          </div>
        </div>
      </div>
    </Card>
  )
}
