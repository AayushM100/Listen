import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'

interface ElectronAPI {
  notchResize: (width: number, height: number) => Promise<void>
  notchMove: (deltaX: number, deltaY: number) => Promise<void>
  notchToggleVisibility: () => Promise<void>
  notchGetInitialState: () => Promise<{ isExpanded: boolean; isVisible: boolean }>
  onExpandChanged: (callback: (expanded: boolean) => void) => () => void
}

declare global {
  interface Window {
    electronAPI: ElectronAPI
  }
}

const INITIAL_WIDTH = 318
const INITIAL_HEIGHT = 40
const EXPANDED_WIDTH = 400
const EXPANDED_HEIGHT = 480

const springTransition = {
  type: 'spring',
  stiffness: 420,
  damping: 32,
  mass: 0.8,
} as const

function App() {
  const [isExpanded, setIsExpanded] = useState(false)
  const [isVisible, setIsVisible] = useState(true)
  const notchRef = useRef<HTMLDivElement>(null)

  const dragStartRef = useRef<{ x: number; y: number } | null>(null)
  const hasDraggedRef = useRef(false)

  // Listen for expand changes from main process
  useEffect(() => {
    const cleanup = window.electronAPI.onExpandChanged((expanded) => {
      setIsExpanded(expanded)
    })
    return cleanup
  }, [])

  // Get initial state from main process
  useEffect(() => {
    window.electronAPI.notchGetInitialState().then((state) => {
      setIsExpanded(state.isExpanded)
      setIsVisible(state.isVisible)
    })
  }, [])

  const handleMouseDown = (e: React.MouseEvent) => {
    dragStartRef.current = { x: e.screenX, y: e.screenY }
    hasDraggedRef.current = false
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!dragStartRef.current) return

    const dx = e.screenX - dragStartRef.current.x
    const dy = e.screenY - dragStartRef.current.y
    const distance = Math.hypot(dx, dy)

    if (distance >= 4) {
      hasDraggedRef.current = true
      window.electronAPI.notchMove(dx, dy)
      dragStartRef.current = { x: e.screenX, y: e.screenY }
    }
  }

  const handleMouseUp = (e: React.MouseEvent) => {
    if (!dragStartRef.current) return

    const dx = e.screenX - dragStartRef.current.x
    const dy = e.screenY - dragStartRef.current.y
    const distance = Math.hypot(dx, dy)

    if (distance < 4 && !hasDraggedRef.current) {
      // Click detected - toggle expand/collapse
      const newExpanded = !isExpanded
      setIsExpanded(newExpanded)
      window.electronAPI.notchResize(
        newExpanded ? EXPANDED_WIDTH : INITIAL_WIDTH,
        newExpanded ? EXPANDED_HEIGHT : INITIAL_HEIGHT
      )
    }

    dragStartRef.current = null
    hasDraggedRef.current = false
  }

  const handleDoubleClick = () => {
    // Toggle visibility on double click
    window.electronAPI.notchToggleVisibility()
    setIsVisible((v) => !v)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape' && isExpanded) {
      setIsExpanded(false)
      window.electronAPI.notchResize(INITIAL_WIDTH, INITIAL_HEIGHT)
    }
  }

  return (
    <motion.div
      ref={notchRef}
      className="fixed top-0 left-1/2 -translate-x-1/2 z-[9999]"
      style={{
        width: isExpanded ? EXPANDED_WIDTH : INITIAL_WIDTH,
        height: isExpanded ? EXPANDED_HEIGHT : INITIAL_HEIGHT,
      }}
      initial={false}
      animate={{
        width: isExpanded ? EXPANDED_WIDTH : INITIAL_WIDTH,
        height: isExpanded ? EXPANDED_HEIGHT : INITIAL_HEIGHT,
      }}
      transition={springTransition}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onDoubleClick={handleDoubleClick}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="region"
      aria-label="Listen notch"
    >
      <div
        className="w-full h-full rounded-[28px]"
        style={{
          backgroundColor: '#000000',
          border: '1px solid rgba(255, 255, 255, 0.13)',
        }}
      >
        {/* Collapsed state - just a centered play button */}
        {!isExpanded && (
          <div className="w-full h-full flex items-center justify-center">
            <motion.button
              className="w-9 h-9 rounded-full flex items-center justify-center"
              style={{
                backgroundColor: '#FFFFFF',
                color: '#000000',
                border: 'none',
                cursor: 'pointer',
              }}
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.88 }}
              aria-label="Play/Pause"
              onClick={(e) => e.stopPropagation()}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                <path d="M8 5v14l11-7z" />
              </svg>
            </motion.button>
          </div>
        )}

        {/* Expanded state - placeholder for now */}
        {isExpanded && (
          <div className="w-full h-full flex flex-col p-4 text-white">
            <div className="text-center py-8">
              <h1 className="font-bold text-xl tracking-tight">Listen</h1>
              <p className="text-sm mt-2" style={{ color: '#A1A1AA' }}>
                Expanded notch - playback controls coming next
              </p>
            </div>
            <motion.button
              className="w-9 h-9 rounded-full flex items-center justify-center mx-auto mt-auto mb-4"
              style={{
                backgroundColor: '#FFFFFF',
                color: '#000000',
                border: 'none',
                cursor: 'pointer',
              }}
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.88 }}
              onClick={(e) => {
                e.stopPropagation()
                setIsExpanded(false)
                window.electronAPI.notchResize(INITIAL_WIDTH, INITIAL_HEIGHT)
              }}
              aria-label="Collapse"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </motion.button>
          </div>
        )}
      </div>
    </motion.div>
  )
}

export default App