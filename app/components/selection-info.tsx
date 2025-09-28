"use client"

import { useState } from "react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { QrCode } from "lucide-react"
import type * as THREE from "three"

interface SelectionInfoProps {
  selectedObject: THREE.Object3D | null
}

// Generate QR code data URL
function generateQRCode(data: string): string {
  // Simple QR code generation using a placeholder pattern
  // In a real app, you'd use a proper QR code library
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')!
  canvas.width = 80
  canvas.height = 80

  // Create a simple pattern that looks like a QR code
  ctx.fillStyle = '#000000'
  ctx.fillRect(0, 0, 80, 80)
  ctx.fillStyle = '#ffffff'

  // Generate a simple pattern based on the data
  let hash = data.split('').reduce((a, b) => { a = ((a << 5) - a) + b.charCodeAt(0); return a & a }, 0)
  const random = () => { const x = Math.sin(hash++) * 10000; return x - Math.floor(x) }

  for (let x = 0; x < 16; x++) {
    for (let y = 0; y < 16; y++) {
      if (random() > 0.5) {
        ctx.fillRect(x * 5, y * 5, 5, 5)
      }
    }
  }

  return canvas.toDataURL()
}

export function SelectionInfo({ selectedObject }: SelectionInfoProps) {
  if (!selectedObject) return null

  const objectId = selectedObject.name || selectedObject.uuid.slice(0, 8)
  const [status, setStatus] = useState<string>(Math.random() > 0.5 ? "shipped" : "pending")

  // Mock data based on object ID
  const mockData = {
    id: objectId,
    type: selectedObject.name?.includes("empty") ? "Panel" : "Component",
    shipped: status === "shipped",
    manufacturer: "BIM Corp",
    batch: `B-${Math.floor(Math.random() * 999) + 100}`,
    weight: `${(Math.random() * 500 + 50).toFixed(1)}kg`,
    installDate: status === "shipped" ? "2024-10-15" : "Pending"
  }

  const qrData = JSON.stringify({
    id: mockData.id,
    type: mockData.type,
    status: status,
    batch: mockData.batch,
    details: `Component ${mockData.id} - ${mockData.type} - Status: ${status}`
  })

  return (
    <div className="absolute bottom-4 right-40 pointer-events-auto">
      <div className="bg-black/90 backdrop-blur-md border border-cyan-400/30 rounded-lg p-4 shadow-2xl shadow-cyan-400/20 min-w-[280px]">
        <div className="flex items-start gap-4">
          {/* QR Code */}
          <div className="flex-shrink-0">
            <div className="w-20 h-20 bg-white rounded-lg p-1 flex items-center justify-center">
              <img
                src={generateQRCode(qrData)}
                alt="QR Code"
                className="w-full h-full object-contain"
              />
            </div>
          </div>

          {/* Details */}
          <div className="flex-1 space-y-3">
            <div>
              <h3 className="text-cyan-400 font-mono font-bold text-sm">COMPONENT INFO</h3>
              <p className="text-white font-mono text-xs">ID: {mockData.id}</p>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs font-mono">
              <div>
                <span className="text-gray-400">Type:</span>
                <p className="text-white">{mockData.type}</p>
              </div>
              <div>
                <span className="text-gray-400">Batch:</span>
                <p className="text-white">{mockData.batch}</p>
              </div>
              <div>
                <span className="text-gray-400">Weight:</span>
                <p className="text-white">{mockData.weight}</p>
              </div>
              <div>
                <span className="text-gray-400">Install:</span>
                <p className="text-white">{mockData.installDate}</p>
              </div>
            </div>

            {/* Status Dropdown */}
            <div>
              <label className="text-gray-400 text-xs font-mono block mb-1">Status:</label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger className="h-8 text-xs bg-gray-800/50 border-gray-600 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-gray-800 border-gray-600">
                  <SelectItem value="pending" className="text-orange-400">🔄 Pending</SelectItem>
                  <SelectItem value="shipped" className="text-green-400">✅ Shipped</SelectItem>
                  <SelectItem value="delivered" className="text-blue-400">📦 Delivered</SelectItem>
                  <SelectItem value="installed" className="text-purple-400">🔧 Installed</SelectItem>
                  <SelectItem value="rejected" className="text-red-400">❌ Rejected</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* QR Scan Info */}
        <div className="mt-3 pt-3 border-t border-cyan-400/20">
          <div className="flex items-center gap-2 text-xs text-gray-400">
            <QrCode className="w-3 h-3" />
            <span>Scan QR code for detailed specifications</span>
          </div>
        </div>
      </div>
    </div>
  )
}
