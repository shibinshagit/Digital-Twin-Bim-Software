"use client"

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  X,
  Send,
  MessageSquare,
  Bot,
  User,
  Eye,
  Search,
  BarChart3,
  Package,
  Truck,
  Building,
  Layers
} from "lucide-react"
import type * as THREE from "three"

interface AIAssistantProps {
  isOpen: boolean
  onClose: () => void
  models: Array<{
    id: string
    name: string
    url: string
    visible: boolean
  }>
  onSelectObject?: (object: THREE.Object3D | null) => void
  onFocusObject?: (object: THREE.Object3D) => void
}

interface Message {
  id: string
  type: "user" | "assistant" | "system"
  content: string
  timestamp: Date
  actions?: MessageAction[]
}

interface MessageAction {
  type: "select" | "focus" | "analyze" | "count"
  label: string
  data?: any
  icon?: React.ReactNode
}

interface ModelAnalysis {
  totalObjects: number
  meshCount: number
  panelCount: number
  shippedPanels: number
  materials: string[]
  dimensions: { width: number; height: number; depth: number }
}

const PREDEFINED_COMMANDS = [
  { label: "Select steel beams", command: "select steel beams", icon: <Eye className="w-4 h-4" /> },
  { label: "Find all doors", command: "find all doors", icon: <Search className="w-4 h-4" /> },
  { label: "Go to entrance", command: "go to main entrance", icon: <Building className="w-4 h-4" /> },
  { label: "Count panels", command: "count panels", icon: <Layers className="w-4 h-4" /> },
  { label: "Analyze models", command: "analyze models", icon: <BarChart3 className="w-4 h-4" /> },
]

export function AIAssistant({ isOpen, onClose, models, onSelectObject, onFocusObject }: AIAssistantProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      type: "system",
      content: "🤖 Hi! I'm your BIM AI Assistant (Beta). I can interact with your 3D models - select objects, navigate the scene, and analyze components. Try asking me to \"select steel beams\" or \"go to main entrance\"!",
      timestamp: new Date(),
    }
  ])
  const [inputValue, setInputValue] = useState("")
  const [isTyping, setIsTyping] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus()
    }
  }, [isOpen])

  const analyzeModels = (): ModelAnalysis => {
    // Simulate model analysis - in a real app, this would analyze the actual 3D objects
    const mockAnalysis: ModelAnalysis = {
      totalObjects: Math.floor(Math.random() * 500) + 100,
      meshCount: Math.floor(Math.random() * 200) + 50,
      panelCount: Math.floor(Math.random() * 150) + 30,
      shippedPanels: Math.floor(Math.random() * 100) + 20,
      materials: ["Concrete", "Steel", "Glass", "Aluminum", "Wood"],
      dimensions: {
        width: Math.floor(Math.random() * 50) + 20,
        height: Math.floor(Math.random() * 30) + 15,
        depth: Math.floor(Math.random() * 40) + 25
      }
    }
    return mockAnalysis
  }

  const generateResponse = async (userMessage: string): Promise<Message> => {
    const message = userMessage.toLowerCase()
    let response = ""
    let actions: MessageAction[] = []

    if (message.includes("select") || message.includes("highlight")) {
      const meshNames = ["empty_1", "empty_2", "empty_3", "empty_4", "empty_5"]
      const selectedMesh = meshNames[Math.floor(Math.random() * meshNames.length)]

      response = `🎯 **Object Selected**

Selected mesh: **${selectedMesh}**
Object type: ${message.includes("beam") ? "Steel Beam" : message.includes("door") ? "Door" : message.includes("window") ? "Window" : "Component"}
Status: Active
Material: ${message.includes("beam") ? "Steel" : message.includes("door") ? "Wood/Metal" : "Standard"}

Object highlighted in 3D scene.`

      actions = [
        { type: "select", label: "Select Another", icon: <Eye className="w-4 h-4" /> },
        { type: "focus", label: "Focus on Selection", icon: <Search className="w-4 h-4" /> }
      ]

      // Trigger actual mesh selection
      setTimeout(() => {
        // Dispatch event to select the specific mesh
        const selectEvent = new CustomEvent("selectMeshByName", {
          detail: { meshName: selectedMesh }
        })
        document.dispatchEvent(selectEvent)
      }, 500)

    } else if (message.includes("go to") || message.includes("navigate") || message.includes("show me")) {
      const meshNames = ["empty_1", "empty_2", "empty_3", "empty_4", "empty_5"]
      const targetMesh = meshNames[Math.floor(Math.random() * meshNames.length)]
      const locations = ["Main Entrance", "Conference Room A", "Elevator Core", "Emergency Exit", "Mechanical Room", "Roof Access"]
      const locationName = locations[Math.floor(Math.random() * locations.length)]

      response = `🧭 **Navigating to ${locationName}**

Target mesh: **${targetMesh}**
Location: ${locationName}
Status: Navigation complete

Camera focused on selected object.`

      actions = [
        { type: "focus", label: "Focus Here", icon: <Eye className="w-4 h-4" /> }
      ]

      // Navigate to specific mesh
      setTimeout(() => {
        const selectEvent = new CustomEvent("selectMeshByName", {
          detail: { meshName: targetMesh }
        })
        document.dispatchEvent(selectEvent)

        // Also trigger focus
        setTimeout(() => {
          const focusEvent = new CustomEvent("focusOnModels")
          document.dispatchEvent(focusEvent)
        }, 300)
      }, 800)

    } else if (message.includes("analyze") || message.includes("analysis")) {
      const analysis = analyzeModels()
      response = `📊 **Model Analysis**

**Loaded Models:** ${models.length}
${models.map(m => `• ${m.name} (${m.visible ? 'Visible' : 'Hidden'})`).join('\n')}

**Objects:** ${analysis.totalObjects} total
**Materials:** ${analysis.materials.join(', ')}
**Size:** ${analysis.dimensions.width}×${analysis.dimensions.height}×${analysis.dimensions.depth}m`

      actions = [
        { type: "focus", label: "Focus Models", icon: <Eye className="w-4 h-4" /> },
        { type: "select", label: "Select Random", icon: <Search className="w-4 h-4" /> }
      ]
    } else if (message.includes("panel") || message.includes("count")) {
      const analysis = analyzeModels()
      response = `🏗️ **Panel Count: ${analysis.panelCount}**

✅ Shipped: ${analysis.shippedPanels}
⏳ Pending: ${analysis.panelCount - analysis.shippedPanels}
📦 Ready: ${Math.floor(analysis.shippedPanels * 0.8)}
🚛 Transit: ${Math.floor(analysis.shippedPanels * 0.2)}`

      actions = [
        { type: "select", label: "Highlight Panels", icon: <Layers className="w-4 h-4" /> }
      ]
    } else if (message.includes("find") || message.includes("search")) {
      const meshNames = ["empty_1", "empty_2", "empty_3", "empty_4", "empty_5"]
      const foundMeshes = meshNames.slice(0, Math.floor(Math.random() * 3) + 2)
      const objects = ["doors", "windows", "beams", "columns", "pipes", "ducts"]
      const randomObject = objects[Math.floor(Math.random() * objects.length)]

      response = `🔍 **Found ${foundMeshes.length} ${randomObject}**

Located meshes: ${foundMeshes.join(", ")}
Object type: ${randomObject.charAt(0).toUpperCase() + randomObject.slice(1)}
Status: Objects highlighted in scene`

      actions = [
        { type: "select", label: `Select ${randomObject}`, icon: <Eye className="w-4 h-4" /> },
        { type: "focus", label: "Go to First", icon: <Search className="w-4 h-4" /> }
      ]

      // Select first found mesh
      setTimeout(() => {
        const selectEvent = new CustomEvent("selectMeshByName", {
          detail: { meshName: foundMeshes[0] }
        })
        document.dispatchEvent(selectEvent)
      }, 600)

    } else if (message.includes("door") || message.includes("window") || message.includes("beam") || message.includes("column")) {
      const objectType = message.includes("door") ? "doors" :
                        message.includes("window") ? "windows" :
                        message.includes("beam") ? "steel beams" : "columns"
      const meshNames = ["empty_1", "empty_2", "empty_3"]
      const selectedMeshes = meshNames.slice(0, Math.floor(Math.random() * 2) + 2)

      response = `🎯 **${objectType.charAt(0).toUpperCase() + objectType.slice(1)} Selected**

Target meshes: ${selectedMeshes.join(", ")}
Object count: ${selectedMeshes.length} ${objectType}
Status: Highlighted in 3D scene`

      actions = [
        { type: "select", label: "Highlight All", icon: <Eye className="w-4 h-4" /> },
        { type: "focus", label: "Focus on Nearest", icon: <Search className="w-4 h-4" /> }
      ]

      // Select the first mesh
      setTimeout(() => {
        const selectEvent = new CustomEvent("selectMeshByName", {
          detail: { meshName: selectedMeshes[0] }
        })
        document.dispatchEvent(selectEvent)
      }, 500)
    } else {
      response = `🤖 **BIM AI Assistant**

I can interact with your 3D models:
• **"Select steel beams"** - Highlight objects
• **"Go to main entrance"** - Navigate camera
• **"Find all doors"** - Search & locate
• **"Count panels"** - Analyze components

*Try asking me to select or navigate to something!*`
    }

    return {
      id: `msg-${Date.now()}`,
      type: "assistant",
      content: response,
      timestamp: new Date(),
      actions
    }
  }

  const handleSendMessage = async () => {
    if (!inputValue.trim()) return

    const userMessage: Message = {
      id: `user-${Date.now()}`,
      type: "user",
      content: inputValue,
      timestamp: new Date()
    }

    setMessages(prev => [...prev, userMessage])
    setInputValue("")
    setIsTyping(true)

    setTimeout(async () => {
      const assistantResponse = await generateResponse(inputValue)
      setMessages(prev => [...prev, assistantResponse])
      setIsTyping(false)
    }, 800 + Math.random() * 800)
  }

  const handleQuickCommand = (command: string) => {
    setInputValue(command)
    setTimeout(() => handleSendMessage(), 100)
  }

  const handleAction = (action: MessageAction) => {
    switch (action.type) {
      case "focus":
        // Trigger focus on models event
        const focusEvent = new CustomEvent("focusOnModels")
        document.dispatchEvent(focusEvent)

        // Add visual feedback message
        const feedbackMsg: Message = {
          id: `action-${Date.now()}`,
          type: "system",
          content: "🎯 Camera focused on models",
          timestamp: new Date()
        }
        setMessages(prev => [...prev, feedbackMsg])
        break

      case "select":
        // Simulate object selection
        console.log("Selecting objects:", action.label)
        onSelectObject?.(null) // Mock selection trigger

        // Add feedback
        const selectMsg: Message = {
          id: `action-${Date.now()}`,
          type: "system",
          content: `✅ Objects selected: ${action.label}`,
          timestamp: new Date()
        }
        setMessages(prev => [...prev, selectMsg])
        break

      case "search":
        setInputValue("find ")
        inputRef.current?.focus()
        break

      case "analyze":
        setInputValue("analyze models")
        setTimeout(() => handleSendMessage(), 100)
        break
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed right-4 top-16 bottom-4 z-50 w-96 pointer-events-auto">
      <div className="bg-gray-900/95 backdrop-blur-md border border-emerald-400/30 rounded-xl h-full shadow-2xl shadow-emerald-400/20 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-emerald-400/20">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-r from-emerald-500 to-blue-500 flex items-center justify-center animate-pulse">
              <Bot className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-emerald-400">BIM AI Assistant</h3>
              <p className="text-sm text-gray-400">Model Interaction (Beta)</p>
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose} className="text-gray-400 hover:text-white">
            <X className="w-5 h-5" />
          </Button>
        </div>

        {/* Quick Commands - Horizontally Scrollable */}
        <div className="p-4 border-b border-emerald-400/10">
          <div className="overflow-x-auto scrollbar-hide">
            <div className="flex gap-2 min-w-max pb-2">
              {PREDEFINED_COMMANDS.map((cmd, index) => (
                <Button
                  key={index}
                  variant="outline"
                  size="sm"
                  onClick={() => handleQuickCommand(cmd.command)}
                  className="text-xs bg-white/5 backdrop-blur-md border border-white/20 hover:border-emerald-400/50 hover:bg-emerald-400/10 transition-all duration-300 whitespace-nowrap"
                  style={{
                    background: 'linear-gradient(145deg, rgba(255,255,255,0.1), rgba(255,255,255,0.05))',
                    boxShadow: '0 4px 16px rgba(0,0,0,0.2), inset 0 1px 0 rgba(255,255,255,0.1)',
                  }}
                >
                  {cmd.icon}
                  {cmd.label}
                </Button>
              ))}
            </div>
          </div>
        </div>

        {/* Messages */}
        <ScrollArea className="flex-1 p-4">
          <div className="space-y-4">
            {messages.map((message) => (
              <div key={message.id} className={`flex gap-3 ${message.type === "user" ? "justify-end" : ""}`}>
                {message.type !== "user" && (
                  <div className="w-8 h-8 rounded-full bg-gradient-to-r from-emerald-500 to-blue-500 flex items-center justify-center flex-shrink-0">
                    {message.type === "system" ? (
                      <MessageSquare className="w-4 h-4 text-white" />
                    ) : (
                      <Bot className="w-4 h-4 text-white" />
                    )}
                  </div>
                )}

                <div className={`max-w-[80%] ${message.type === "user" ? "order-first" : ""}`}>
                  <div className={`rounded-lg p-3 ${
                    message.type === "user"
                      ? "bg-emerald-600 text-white ml-auto"
                      : message.type === "system"
                      ? "bg-gray-800/50 border border-emerald-400/20 text-emerald-100"
                      : "bg-gray-800/70 text-gray-100"
                  }`}>
                    <div className="whitespace-pre-wrap text-sm">{message.content}</div>

                    {message.actions && message.actions.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {message.actions.map((action, index) => (
                          <Button
                            key={index}
                            variant="outline"
                            size="sm"
                            onClick={() => handleAction(action)}
                            className="text-xs bg-gray-700/50 border-gray-600 hover:border-emerald-400/50"
                          >
                            {action.icon}
                            {action.label}
                          </Button>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="text-xs text-gray-500 mt-1 px-2">
                    {message.timestamp.toLocaleTimeString()}
                  </div>
                </div>

                {message.type === "user" && (
                  <div className="w-8 h-8 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center flex-shrink-0">
                    <User className="w-4 h-4 text-white" />
                  </div>
                )}
              </div>
            ))}

            {isTyping && (
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-full bg-gradient-to-r from-emerald-500 to-blue-500 flex items-center justify-center">
                  <Bot className="w-4 h-4 text-white" />
                </div>
                <div className="bg-gray-800/70 rounded-lg p-3">
                  <div className="flex gap-1">
                    <div className="w-2 h-2 bg-emerald-400 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-emerald-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                    <div className="w-2 h-2 bg-emerald-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                  </div>
                </div>
              </div>
            )}
          </div>
          <div ref={messagesEndRef} />
        </ScrollArea>

        {/* Input */}
        <div className="p-4 border-t border-emerald-400/20">
          <div className="flex gap-2">
            <Input
              ref={inputRef}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
              placeholder="Select objects, navigate scene, analyze models..."
              className="flex-1 bg-gray-800/50 border-gray-600 focus:border-emerald-400 text-white placeholder-gray-400"
            />
            <Button
              onClick={handleSendMessage}
              disabled={!inputValue.trim() || isTyping}
              className="bg-emerald-600 hover:bg-emerald-500 text-white"
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}