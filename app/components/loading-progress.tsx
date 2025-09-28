"use client"

import { Progress } from "../../components/ui/progress"

interface LoadingProgressProps {
  progress: number
  message?: string
  fileName?: string
}

export function LoadingProgress({ progress, message = "Loading...", fileName }: LoadingProgressProps) {
  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center">
      <div className="bg-gray-900 border border-cyan-500/50 rounded-lg p-6 max-w-md w-full mx-4">
        <div className="text-center text-cyan-400 font-mono mb-4">
          <div className="w-12 h-12 mx-auto mb-3 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin"></div>
          <h3 className="text-lg font-bold">{message}</h3>
          {fileName && (
            <p className="text-sm text-gray-400 mt-1 truncate" title={fileName}>
              {fileName}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Progress
            value={progress}
            className="w-full h-2 bg-gray-700"
          />
          <div className="flex justify-between text-xs text-gray-400 font-mono">
            <span>{Math.round(progress)}%</span>
            <span>Please wait...</span>
          </div>
        </div>
      </div>
    </div>
  )
}