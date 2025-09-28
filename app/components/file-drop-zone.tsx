"use client"

import type React from "react"
import { useState, useCallback } from "react"
import { Upload } from "lucide-react"

const MAX_FILE_SIZE = 500 * 1024 * 1024 // 500MB in bytes
const LARGE_FILE_THRESHOLD = 100 * 1024 * 1024 // 100MB threshold for warnings

const SUPPORTED_FORMATS = {
  models: ['.glb', '.gltf'],
  images: ['.jpg', '.jpeg', '.png', '.hdr', '.exr']
}

interface FileValidationResult {
  valid: boolean
  errors: string[]
  warnings: string[]
}

interface FileDropZoneProps {
  onFilesDrop: (files: File[]) => void
  onFileError: (errors: string[]) => void
  onFileWarning: (warnings: string[]) => void
}

function validateFile(file: File): FileValidationResult {
  const errors: string[] = []
  const warnings: string[] = []

  // Check file size
  if (file.size > MAX_FILE_SIZE) {
    errors.push(`File "${file.name}" exceeds 500MB limit (${(file.size / (1024 * 1024)).toFixed(1)}MB)`)
  } else if (file.size > LARGE_FILE_THRESHOLD) {
    warnings.push(`Large file "${file.name}" (${(file.size / (1024 * 1024)).toFixed(1)}MB) - may take time to load`)
  }

  // Check file format
  const extension = '.' + file.name.split('.').pop()?.toLowerCase() || ''
  const allSupportedFormats = [...SUPPORTED_FORMATS.models, ...SUPPORTED_FORMATS.images]

  if (!allSupportedFormats.includes(extension)) {
    errors.push(`Unsupported file format "${extension}". Supported: ${allSupportedFormats.join(', ')}`)
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings
  }
}

export function FileDropZone({ onFilesDrop, onFileError, onFileWarning }: FileDropZoneProps) {
  const [isDragOver, setIsDragOver] = useState(false)

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
  }, [])

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setIsDragOver(false)

      const files = Array.from(e.dataTransfer.files)
      const validFiles: File[] = []
      const allErrors: string[] = []
      const allWarnings: string[] = []

      files.forEach(file => {
        const validation = validateFile(file)

        if (validation.valid) {
          validFiles.push(file)
        }

        allErrors.push(...validation.errors)
        allWarnings.push(...validation.warnings)
      })

      // Report errors and warnings
      if (allErrors.length > 0) {
        onFileError(allErrors)
      }
      if (allWarnings.length > 0) {
        onFileWarning(allWarnings)
      }

      // Process valid files
      if (validFiles.length > 0) {
        onFilesDrop(validFiles)
      }
    },
    [onFilesDrop, onFileError, onFileWarning],
  )

  return (
    <>
      {/* Invisible drop zone overlay */}
      <div
        className="absolute inset-0 z-10 pointer-events-none"
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        style={{ pointerEvents: isDragOver ? "auto" : "none" }}
      />

      {/* Drag overlay */}
      {isDragOver && (
        <div className="absolute inset-0 z-20 bg-black/80 backdrop-blur-sm flex items-center justify-center pointer-events-none">
          <div className="text-center text-cyan-400 font-mono">
            <Upload className="w-16 h-16 mx-auto mb-4 animate-bounce" />
            <h2 className="text-2xl font-bold mb-2">DROP FILES HERE</h2>
            <p className="text-lg mb-2">GLB/GLTF models or Sky images</p>
            <div className="text-sm text-gray-400">
              <p>Max size: 500MB per file</p>
              <p>Supported: {SUPPORTED_FORMATS.models.join(', ')} • {SUPPORTED_FORMATS.images.join(', ')}</p>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
