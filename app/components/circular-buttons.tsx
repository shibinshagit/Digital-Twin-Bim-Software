"use client"

import type React from "react"

import { useRef } from "react"
import { Button } from "@/components/ui/button"
import { FileText, ImageIcon, MessageSquare } from "lucide-react"

interface CircularButtonsProps {
  onFilesDrop: (files: File[]) => void
  onAIAssistantToggle?: () => void
}

export function CircularButtons({ onFilesDrop, onAIAssistantToggle }: CircularButtonsProps) {
  const modelInputRef = useRef<HTMLInputElement>(null)
  const skyInputRef = useRef<HTMLInputElement>(null)

  const handleModelClick = () => {
    console.log("Model button clicked")
    if (modelInputRef.current) {
      modelInputRef.current.click()
    }
  }

  const handleSkyClick = () => {
    console.log("Sky button clicked")
    if (skyInputRef.current) {
      skyInputRef.current.click()
    }
  }

  const handleModelFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    console.log("Model file input changed")
    if (e.target.files) {
      const files = Array.from(e.target.files)
      console.log("Model files selected:", files)
      onFilesDrop(files)
      // Reset input value to allow selecting the same file again
      e.target.value = ""
    }
  }

  const handleSkyFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    console.log("Sky file input changed")
    if (e.target.files) {
      const files = Array.from(e.target.files)
      console.log("Sky files selected:", files)
      onFilesDrop(files)
      // Reset input value to allow selecting the same file again
      e.target.value = ""
    }
  }

  return (
    <div className="absolute bottom-24 right-6 flex flex-col gap-4 z-40 pointer-events-auto">
      {/* Load Models Button */}
      <div className="relative group">
        <Button
          size="lg"
          onClick={handleModelClick}
          className="w-16 h-16 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 shadow-2xl backdrop-blur-xl transition-all duration-500 hover:scale-110 group-hover:shadow-cyan-400/40 relative overflow-hidden"
          style={{
            background: 'linear-gradient(145deg, rgba(255,255,255,0.15), rgba(255,255,255,0.05))',
            boxShadow: '0 8px 32px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.2)',
          }}
        >
          <div className="absolute inset-0 bg-gradient-to-br from-cyan-400/20 to-transparent rounded-full"></div>
          <FileText className="w-7 h-7 text-white relative z-10" />
        </Button>
        <input
          ref={modelInputRef}
          type="file"
          multiple
          accept=".glb,.gltf"
          onChange={handleModelFileChange}
          className="hidden"
        />

        {/* Tooltip */}
        <div className="absolute right-20 top-1/2 transform -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
          <div className="bg-black/90 backdrop-blur-md rounded-lg p-3 border border-cyan-400/30 text-cyan-400 font-mono text-sm whitespace-nowrap shadow-xl">
            Load 3D Models
          </div>
        </div>
      </div>

      {/* Add Sky Button */}
      <div className="relative group">
        <Button
          size="lg"
          onClick={handleSkyClick}
          className="w-16 h-16 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 shadow-2xl backdrop-blur-xl transition-all duration-500 hover:scale-110 group-hover:shadow-purple-400/40 relative overflow-hidden"
          style={{
            background: 'linear-gradient(145deg, rgba(255,255,255,0.15), rgba(255,255,255,0.05))',
            boxShadow: '0 8px 32px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.2)',
          }}
        >
          <div className="absolute inset-0 bg-gradient-to-br from-purple-400/20 to-transparent rounded-full"></div>
          <ImageIcon className="w-7 h-7 text-white relative z-10" />
        </Button>
        <input
          ref={skyInputRef}
          type="file"
          multiple
          accept="image/*"
          onChange={handleSkyFileChange}
          className="hidden"
        />

        {/* Tooltip */}
        <div className="absolute right-20 top-1/2 transform -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
          <div className="bg-black/90 backdrop-blur-md rounded-lg p-3 border border-purple-400/30 text-purple-400 font-mono text-sm whitespace-nowrap shadow-xl">
            Add Sky Image
          </div>
        </div>
      </div>

      {/* AI Assistant Button - Eye-catching with shine effect */}
      <div className="relative group">
        <Button
          size="lg"
          onClick={() => onAIAssistantToggle?.()}
          className="w-16 h-16 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 shadow-2xl backdrop-blur-xl transition-all duration-500 hover:scale-110 group-hover:shadow-emerald-400/50 relative overflow-hidden animate-pulse"
          style={{
            background: 'linear-gradient(145deg, rgba(16, 185, 129, 0.4), rgba(16, 185, 129, 0.1))',
            boxShadow: '0 8px 32px rgba(16, 185, 129, 0.3), inset 0 1px 0 rgba(255,255,255,0.3), 0 0 20px rgba(16, 185, 129, 0.2)',
          }}
        >
          {/* Shining effect */}
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-300/30 via-transparent to-emerald-400/20 rounded-full animate-pulse"></div>
          <div className="absolute -inset-1 bg-gradient-to-r from-emerald-400/0 via-emerald-400/40 to-emerald-400/0 rounded-full animate-spin" style={{ animationDuration: '3s' }}></div>

          {/* Moving shine effect */}
          <div className="absolute inset-0 rounded-full overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-r from-transparent via-white/30 to-transparent transform -skew-x-12 animate-pulse"></div>
          </div>

          <MessageSquare className="w-7 h-7 text-white relative z-10 drop-shadow-lg" />
        </Button>

        {/* Beta Tag */}
        <div className="absolute -top-1 -right-1 bg-gradient-to-r from-orange-500 to-red-500 text-white text-xs font-bold px-2 py-1 rounded-full border border-white/30 shadow-lg animate-bounce">
          BETA
        </div>

        {/* Enhanced Tooltip */}
        <div className="absolute right-20 top-1/2 transform -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
          <div className="bg-black/90 backdrop-blur-md rounded-lg p-3 border border-emerald-400/30 text-emerald-400 font-mono text-sm whitespace-nowrap shadow-xl relative">
            <div className="absolute -left-1 top-1/2 transform -translate-y-1/2 w-2 h-2 bg-emerald-400 rounded-full animate-ping"></div>
            🤖 AI Assistant (Beta)
          </div>
        </div>
      </div>
    </div>
  )
}
