import { Camera, Gift, Heart, Moon, Sun, Volume2, VolumeX } from 'lucide-react'
import { LIGHTING_OPTIONS } from '../../data/catalog'
import type { LightingMode, ThemeMode } from '../../types/tree'
import { GlassPanel } from '../ui/GlassPanel'
import { IconButton } from '../ui/IconButton'

interface TopHeaderProps {
  theme: ThemeMode
  lighting: LightingMode
  songPlaying: boolean
  onToggleTheme: () => void
  onCycleLighting: () => void
  onToggleSong: () => void
  onOpenNote: () => void
  onSnapshot: () => void
}

export function TopHeader({
  theme,
  lighting,
  songPlaying,
  onToggleTheme,
  onCycleLighting,
  onToggleSong,
  onOpenNote,
  onSnapshot,
}: TopHeaderProps) {
  const lightMeta = LIGHTING_OPTIONS.find((opt) => opt.id === lighting) ?? LIGHTING_OPTIONS[0]

  return (
    <header className="pointer-events-none fixed top-0 right-0 left-0 z-40 flex items-center justify-end gap-2 px-2.5 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-6 sm:pt-4">
      <GlassPanel className="pointer-events-auto flex items-center gap-1 rounded-full p-1 sm:gap-1.5 sm:p-1.5">
        <button
          type="button"
          onClick={onCycleLighting}
          className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-2.5 text-xs font-medium text-[var(--fg-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--fg)] sm:px-3"
          title="Change fairy lights mode"
          aria-label={`Fairy lights mode: ${lightMeta.label}. Click to cycle.`}
        >
          <span
            className="h-2 w-2 rounded-full ring-2 ring-white/15"
            style={{ backgroundColor: lightMeta.dot }}
          />
          <Gift className="hidden h-3.5 w-3.5 sm:block" />
          <span className="hidden md:inline">{lightMeta.label}</span>
        </button>

        <button
          type="button"
          onClick={onOpenNote}
          className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-2.5 text-xs font-medium text-[var(--fg)] transition-colors hover:bg-[var(--accent)]/25 sm:px-3"
          aria-label="Open Christmas love note"
        >
          <Heart className="h-3.5 w-3.5 text-[var(--accent)]" />
          <span className="hidden sm:inline">Love Note</span>
        </button>

        <IconButton label="Save tree snapshot (PNG)" onClick={onSnapshot}>
          <Camera className="h-4 w-4" />
        </IconButton>

        <IconButton
          label={songPlaying ? 'Pause background song' : 'Play background song'}
          active={songPlaying}
          onClick={onToggleSong}
        >
          {songPlaying ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
        </IconButton>

        <IconButton
          label={theme === 'dark' ? 'Switch to snowy light theme' : 'Switch to Christmas Eve dark theme'}
          onClick={onToggleTheme}
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </IconButton>
      </GlassPanel>
    </header>
  )
}
