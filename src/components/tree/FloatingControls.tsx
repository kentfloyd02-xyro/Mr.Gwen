import {
  ArrowDown,
  Hand,
  ImagePlus,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Gift,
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
  { id: 'ornament', label: 'Decorate', icon: Gift },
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
    <div
      className="pointer-events-none absolute right-0 bottom-0 left-0 z-20 flex flex-col items-center gap-2 px-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:bottom-5 sm:px-3 sm:pb-0"
    >
      <GlassPanel className="pointer-events-auto flex w-full max-w-[440px] flex-col items-center gap-1.5 rounded-3xl px-2 py-2 sm:w-auto sm:max-w-full sm:flex-row sm:flex-nowrap sm:rounded-full sm:px-2.5 sm:py-2">
        {/* Mode segmented toggle */}
        <div className="grid w-full grid-cols-4 items-center gap-1 rounded-full bg-[var(--surface-subtle)] p-1 sm:flex sm:w-auto">
          {MODES.map(({ id, label, icon: Icon }) => {
            const active = mode === id
            const mobileLabel = id === 'photo' ? 'Photos' : label
            return (
              <button
                key={id}
                type="button"
                onClick={() => onModeChange(id)}
                className={`inline-flex h-8 cursor-pointer items-center justify-center gap-1 rounded-full px-2 text-[11px] font-medium whitespace-nowrap transition-all duration-200 sm:gap-1.5 sm:px-3 sm:text-xs ${
                  active
                    ? 'bg-[var(--primary)] text-[var(--primary-fg)] shadow-sm'
                    : 'text-[var(--fg-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--fg)]'
                }`}
                aria-pressed={active}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="sm:hidden">{mobileLabel}</span>
                <span className="hidden sm:inline">{label}</span>
              </button>
            )
          })}
        </div>

        <span className="hidden h-5 w-px bg-[var(--border)] sm:block" />

        {/* Secondary controls row (single clean row on mobile, inline on desktop) */}
        <div className="flex w-full flex-wrap items-center justify-center gap-0.5 sm:w-auto sm:flex-nowrap sm:gap-1.5">
          {/* Rotation controls */}
          <div className="flex items-center gap-0.5">
            <IconButton label="Rotate tree left" onClick={onRotateLeft} className="h-8 w-8 sm:h-9 sm:w-9">
              <RotateCcw className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </IconButton>
            <IconButton
              label={autoRotate ? 'Pause slow rotation' : 'Auto-rotate tree 360°'}
              active={autoRotate}
              onClick={onToggleAutoRotate}
              className="h-8 w-8 sm:h-9 sm:w-9"
            >
              {autoRotate ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            </IconButton>
            <IconButton label="Rotate tree right" onClick={onRotateRight} className="h-8 w-8 sm:h-9 sm:w-9">
              <RotateCw className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </IconButton>
          </div>

          <span className="hidden h-5 w-px bg-[var(--border)] sm:block" />

          {/* Zoom controls */}
          <div className="flex items-center gap-0.5 sm:gap-1">
            <IconButton label="Zoom out" onClick={onZoomOut} className="h-8 w-8 sm:h-9 sm:w-9">
              <ZoomOut className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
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
            <span className="min-w-[30px] text-center text-[11px] font-medium tabular-nums text-[var(--fg-muted)] sm:min-w-[34px]">
              {zoomPercent}%
            </span>
            <IconButton label="Zoom in close" onClick={onZoomIn} className="h-8 w-8 sm:h-9 sm:w-9">
              <ZoomIn className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </IconButton>
          </div>

          <span className="hidden h-5 w-px bg-[var(--border)] md:block" />

          {/* Undo, Remove All Decor & Reset */}
          <div className="flex items-center gap-0.5">
            <IconButton label="Undo last decoration" onClick={onUndo} disabled={!canUndo} className="h-8 w-8 sm:h-9 sm:w-9">
              <Undo2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </IconButton>
            <button
              type="button"
              onClick={onRequestClearAll}
              disabled={decorationCount === 0}
              className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full px-2 text-[11px] font-medium whitespace-nowrap text-[var(--danger)] transition-colors hover:bg-[var(--accent-soft)] disabled:cursor-not-allowed disabled:opacity-40 sm:px-2.5"
              title="Remove all decorations from the tree"
              aria-label="Remove all decorations from the tree"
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
        </div>
      </GlassPanel>

      {/* Scroll-down cue to the Bouquet */}
      <button
        type="button"
        onClick={onScrollToBouquet}
        className="pointer-events-auto inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-1 text-[11px] font-medium text-[var(--fg)] backdrop-blur-md transition-colors hover:bg-[var(--surface-strong)] sm:text-xs"
      >
        <span>Scroll down para sa bouquet surprise</span>
        <ArrowDown className="animate-float-slow h-3.5 w-3.5 text-[var(--primary)]" />
      </button>
    </div>
  )
}
