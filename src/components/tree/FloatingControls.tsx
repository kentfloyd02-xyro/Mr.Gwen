import {
  ArrowDown,
  Hand,
  ImagePlus,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Sparkles,
  Trash2,
  TreePine,
  Undo2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import type { InteractionMode } from '../../types/tree'
import { GlassPanel } from '../ui/GlassPanel'
import { IconButton } from '../ui/IconButton'

interface FloatingControlsProps {
  mode: InteractionMode
  autoRotate: boolean
  zoomPercent: number
  canUndo: boolean
  decorationCount: number
  onModeChange: (mode: InteractionMode) => void
  onToggleAutoRotate: () => void
  onRotateLeft: () => void
  onRotateRight: () => void
  onZoomIn: () => void
  onZoomOut: () => void
  onZoomSlider: (percent: number) => void
  onUndo: () => void
  onRequestClearAll: () => void
  onResetView: () => void
  onScrollToBouquet: () => void
}

const MODES: { id: InteractionMode; label: string; icon: typeof Hand }[] = [
  { id: 'explore', label: 'Explore', icon: Hand },
  { id: 'ornament', label: 'Decorate', icon: Sparkles },
  { id: 'photo', label: 'Hang Photo', icon: ImagePlus },
  { id: 'tree', label: 'Tree', icon: TreePine },
]

export function FloatingControls({
  mode,
  autoRotate,
  zoomPercent,
  canUndo,
  decorationCount,
  onModeChange,
  onToggleAutoRotate,
  onRotateLeft,
  onRotateRight,
  onZoomIn,
  onZoomOut,
  onZoomSlider,
  onUndo,
  onRequestClearAll,
  onResetView,
  onScrollToBouquet,
}: FloatingControlsProps) {
  return (
    <div className="pointer-events-none absolute right-0 bottom-3 left-0 z-20 flex flex-col items-center gap-2 px-3 sm:bottom-5">
      <GlassPanel className="pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-1.5 rounded-3xl px-2 py-1.5 sm:flex-nowrap sm:rounded-full sm:px-2.5 sm:py-2">
        {/* Mode segmented toggle */}
        <div className="flex items-center gap-1 rounded-full bg-[var(--surface-subtle)] p-1">
          {MODES.map(({ id, label, icon: Icon }) => {
            const active = mode === id
            return (
              <button
                key={id}
                type="button"
                onClick={() => onModeChange(id)}
                className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-medium whitespace-nowrap transition-all duration-200 ${
                  active
                    ? 'bg-[var(--primary)] text-[var(--primary-fg)] shadow-sm'
                    : 'text-[var(--fg-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--fg)]'
                }`}
                aria-pressed={active}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </button>
            )
          })}
        </div>

        <span className="hidden h-5 w-px bg-[var(--border)] sm:block" />

        {/* Rotation controls */}
        <div className="flex items-center gap-0.5">
          <IconButton label="Rotate tree left" onClick={onRotateLeft}>
            <RotateCcw className="h-4 w-4" />
          </IconButton>
          <IconButton
            label={autoRotate ? 'Pause slow rotation' : 'Auto-rotate tree 360°'}
            active={autoRotate}
            onClick={onToggleAutoRotate}
          >
            {autoRotate ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          </IconButton>
          <IconButton label="Rotate tree right" onClick={onRotateRight}>
            <RotateCw className="h-4 w-4" />
          </IconButton>
        </div>

        <span className="hidden h-5 w-px bg-[var(--border)] sm:block" />

        {/* Zoom controls */}
        <div className="flex items-center gap-1">
          <IconButton label="Zoom out" onClick={onZoomOut}>
            <ZoomOut className="h-4 w-4" />
          </IconButton>
          <input
            type="range"
            min={0}
            max={100}
            value={zoomPercent}
            onChange={(e) => onZoomSlider(Number(e.target.value))}
            aria-label="Tree zoom level"
            className="gold-slider hidden w-20 md:block"
          />
          <span className="min-w-[34px] text-center text-[11px] font-medium tabular-nums text-[var(--fg-muted)]">
            {zoomPercent}%
          </span>
          <IconButton label="Zoom in close" onClick={onZoomIn}>
            <ZoomIn className="h-4 w-4" />
          </IconButton>
        </div>

        <span className="hidden h-5 w-px bg-[var(--border)] md:block" />

        {/* Undo, Remove All Decor & Reset */}
        <div className="flex items-center gap-0.5">
          <IconButton label="Undo last decoration" onClick={onUndo} disabled={!canUndo}>
            <Undo2 className="h-4 w-4" />
          </IconButton>
          <button
            type="button"
            onClick={onRequestClearAll}
            disabled={decorationCount === 0}
            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full px-2.5 text-[11px] font-medium whitespace-nowrap text-[var(--danger)] transition-colors hover:bg-[var(--accent-soft)] disabled:cursor-not-allowed disabled:opacity-40"
            title="Remove all decorations from the tree"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">Remove All</span>
          </button>
          <button
            type="button"
            onClick={onResetView}
            className="hidden h-8 cursor-pointer rounded-full px-2.5 text-[11px] font-medium text-[var(--fg-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--fg)] sm:inline-flex sm:items-center"
          >
            Reset
          </button>
        </div>
      </GlassPanel>

      {/* Scroll-down cue to the Pixel Bouquet */}
      <button
        type="button"
        onClick={onScrollToBouquet}
        className="pointer-events-auto inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-1 text-xs font-medium text-[var(--fg)] backdrop-blur-md transition-colors hover:bg-[var(--surface-strong)]"
      >
        <span>Scroll down para sa bouquet surprise</span>
        <ArrowDown className="animate-float-slow h-3.5 w-3.5 text-[var(--primary)]" />
      </button>
    </div>
  )
}
