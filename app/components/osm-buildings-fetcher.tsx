"use client"

import { useEffect, useState } from "react"

interface OSMBuildingsFetcherProps {
  coordinates: { lat: number; lng: number; zoom: number }
  onBuildingsLoaded: (buildings: any[]) => void
}

export function OSMBuildingsFetcher({ coordinates, onBuildingsLoaded }: OSMBuildingsFetcherProps) {
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    const fetchOSMBuildings = async () => {
      setIsLoading(true)
      console.log("Fetching OSM building data...")

      try {
        // Create bounding box around coordinates
        const offset = 0.01 // ~1km
        const bbox = {
          south: coordinates.lat - offset,
          west: coordinates.lng - offset,
          north: coordinates.lat + offset,
          east: coordinates.lng + offset,
        }

        // Overpass API query for buildings
        const overpassQuery = `
          [out:json][timeout:25];
          (
            way["building"](${bbox.south},${bbox.west},${bbox.north},${bbox.east});
            relation["building"](${bbox.south},${bbox.west},${bbox.north},${bbox.east});
          );
          out geom;
        `

        const overpassUrl = `https://overpass-api.de/api/interpreter?data=${encodeURIComponent(overpassQuery)}`

        const response = await fetch(overpassUrl)
        const data = await response.json()

        console.log("OSM data received:", data)

        // Process building data
        const buildings = data.elements
          .filter((element: any) => element.type === "way" && element.geometry)
          .map((building: any) => {
            // Calculate building center and dimensions
            const coords = building.geometry
            if (coords.length < 3) return null

            const lats = coords.map((c: any) => c.lat)
            const lngs = coords.map((c: any) => c.lon)

            const centerLat = (Math.min(...lats) + Math.max(...lats)) / 2
            const centerLng = (Math.min(...lngs) + Math.max(...lngs)) / 2

            // Convert to local coordinates (simplified)
            const x = (centerLng - coordinates.lng) * 111320 * Math.cos((coordinates.lat * Math.PI) / 180)
            const z = (centerLat - coordinates.lat) * 110540

            // Estimate building dimensions
            const width = Math.abs(Math.max(...lngs) - Math.min(...lngs)) * 111320
            const depth = Math.abs(Math.max(...lats) - Math.min(...lats)) * 110540

            // Estimate height from building type
            const tags = building.tags || {}
            let height = 10 // default height

            if (tags.height) {
              height = Number.parseFloat(tags.height.replace("m", ""))
            } else if (tags.levels || tags["building:levels"]) {
              height = Number.parseInt(tags.levels || tags["building:levels"]) * 3
            } else if (tags.building) {
              // Estimate by building type
              const buildingType = tags.building
              if (buildingType === "skyscraper") height = 100 + Math.random() * 100
              else if (buildingType === "commercial") height = 15 + Math.random() * 20
              else if (buildingType === "residential") height = 8 + Math.random() * 12
              else if (buildingType === "industrial") height = 12 + Math.random() * 8
            }

            return {
              position: [x, height / 2, z] as [number, number, number],
              dimensions: [Math.max(width, 5), height, Math.max(depth, 5)],
              type: tags.building || "building",
              height,
            }
          })
          .filter(Boolean)

        console.log(`Processed ${buildings.length} buildings`)
        onBuildingsLoaded(buildings)
      } catch (error) {
        console.error("Error fetching OSM buildings:", error)
        // Fallback to procedural buildings
        onBuildingsLoaded([])
      } finally {
        setIsLoading(false)
      }
    }

    fetchOSMBuildings()
  }, [coordinates, onBuildingsLoaded])

  return null // This is a data fetcher component
}
