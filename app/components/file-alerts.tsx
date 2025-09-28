"use client"

import { AlertTriangle, FileX, HardDrive } from "lucide-react"

interface FileAlert {
  type: "error" | "warning" | "info"
  title: string
  message: string
}

interface FileAlertsProps {
  alerts: FileAlert[]
  onDismiss: (index: number) => void
}

export function FileAlerts({ alerts, onDismiss }: FileAlertsProps) {
  if (alerts.length === 0) return null

  return (
    <div className="fixed top-4 right-4 z-40 space-y-2">
      {alerts.map((alert, index) => (
        <div
          key={index}
          className={`max-w-sm p-4 rounded-lg shadow-lg border font-mono text-sm ${
            alert.type === "error"
              ? "bg-red-900/90 border-red-500 text-red-100"
              : alert.type === "warning"
              ? "bg-yellow-900/90 border-yellow-500 text-yellow-100"
              : "bg-blue-900/90 border-blue-500 text-blue-100"
          }`}
        >
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0 mt-0.5">
              {alert.type === "error" ? (
                <FileX className="w-4 h-4" />
              ) : alert.type === "warning" ? (
                <AlertTriangle className="w-4 h-4" />
              ) : (
                <HardDrive className="w-4 h-4" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="font-semibold">{alert.title}</h4>
              <p className="mt-1 text-xs opacity-90">{alert.message}</p>
            </div>
            <button
              onClick={() => onDismiss(index)}
              className="flex-shrink-0 text-gray-400 hover:text-white transition-colors"
            >
              ×
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}