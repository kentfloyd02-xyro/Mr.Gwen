import { useCallback, useEffect, useRef, useState } from 'react'
import { PixelBouquetSection } from './components/bouquet/PixelBouquetSection'
import { TopHeader } from './components/layout/TopHeader'
import { ConfirmClearModal } from './components/modals/ConfirmClearModal'
import { HeartIntroGate } from './components/modals/HeartIntroGate'
import { LoveNoteModal } from './components/modals/LoveNoteModal'
import { ClickSparkleLayer } from './components/ui/ClickSparkleLayer'
import { ChristmasTreeScene } from './components/tree/ChristmasTreeScene'
import { DecoratorDrawer } from './components/tree/DecoratorDrawer'
import { FloatingControls } from './components/tree/FloatingControls'
import { PhotoInspectModal } from './components/tree/PhotoInspectModal'
import {
  DEFAULT_LOVE_NOTE,
  LIGHTING_OPTIONS,
  ORNAMENT_OPTIONS,
  createStarterDecorations,
  getGarlandPoint,
  hasDecorationOverlap,
} from './data/catalog'
import { usePersistedState } from './hooks/usePersistedState'
import { useSoundChime } from './hooks/useSoundChime'
import { useTheme } from './hooks/useTheme'
import type {
  AppState,
  BouquetPaletteId,
  CameraCommand,
  GiftThemeId,
  InteractionMode,
  LightAnimationId,
  OrnamentKind,
  OrnamentSize,
  PhotoMemory,
  TopperKind,
  TreeColorId,
  TreeDecoration,
  TreeStyleId,
  Vec3,
} from './types/tree'
import { createSamplePhotos } from './utils/samplePhotos'

const STORAGE_KEY = 'evergreen-christmas-tree-v9'

function createInitialAppState(): AppState {
  const samplePhotos = createSamplePhotos()
  return {
    photos: samplePhotos,
    decorations: createStarterDecorations(samplePhotos.map((p) => p.id)),
    lighting: 'warm',
    lightAnimation: 'twinkle',
    lightSpeed: 1.0,
    bouquetPalette: 'velvet',
    treeStyle: 'classic',
    treeColor: 'pine',
    topperKind: 'star',
    topperColor: '#f2ca70',
    giftTheme: 'velvet',
    trainEnabled: true,
    note: DEFAULT_LOVE_NOTE,
  }
}

export default function App() {
  const { theme, toggleTheme } = useTheme()
  const { playHang, playBloom } = useSoundChime()
  const [state, setState, storageWarning] = usePersistedState<AppState>(
    STORAGE_KEY,
    createInitialAppState,
  )
  // Guarantee all 43 bundled memories appear even if an older saved state had an empty tray
  useEffect(() => {
    setState((prev) => {
      if (prev.photos && prev.photos.length > 0) return prev
      return { ...prev, photos: createSamplePhotos() }
    })
  }, [setState])
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [songPlaying, setSongPlaying] = useState(false)

  const [mode, setMode] = useState<InteractionMode>('explore')
  const [selectedOrnament, setSelectedOrnament] = useState<OrnamentKind>('bauble')
  const [selectedColor, setSelectedColor] = useState<string>('#c84b59')
  const [selectedSize, setSelectedSize] = useState<OrnamentSize>('md')
  const [selectedPhotoId, setSelectedPhotoId] = useState<string | null>(
    () => state.photos[0]?.id ?? null,
  )

  const [autoRotate, setAutoRotate] = useState(true)
  const [zoomPercent, setZoomPercent] = useState(28)
  const [cameraCommand, setCameraCommand] = useState<CameraCommand | null>(null)
  const [undoStack, setUndoStack] = useState<TreeDecoration[][]>([])

  const [inspectedDecorationId, setInspectedDecorationId] = useState<string | null>(null)
  const [unlocked, setUnlocked] = useState(false)
  const [noteOpen, setNoteOpen] = useState(false)
  const [confirmClearOpen, setConfirmClearOpen] = useState(false)
  const [snapshotTrigger, setSnapshotTrigger] = useState(0)
  const [toast, setToast] = useState<string | null>(null)
  const toastTimerRef = useRef<number | null>(null)
  const bloomNoteTimerRef = useRef<number | null>(null)

  const showToast = useCallback((message: string) => {
    setToast(message)
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null)
    }, 2400)
  }, [])

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
      if (bloomNoteTimerRef.current) window.clearTimeout(bloomNoteTimerRef.current)
    }
  }, [])

  useEffect(() => {
    if (storageWarning) showToast(storageWarning)
  }, [storageWarning, showToast])

  // Ensure selectedPhotoId remains valid if photos change
  useEffect(() => {
    if (state.photos.length === 0) {
      setSelectedPhotoId(null)
      return
    }
    if (!selectedPhotoId || !state.photos.some((p) => p.id === selectedPhotoId)) {
      setSelectedPhotoId(state.photos[0].id)
    }
  }, [state.photos, selectedPhotoId])

  const sendCamera = useCallback((cmd: Omit<CameraCommand, 'nonce'>) => {
    setCameraCommand({ ...cmd, nonce: Date.now() + Math.random() })
  }, [])

  const handleModeChange = useCallback(
    (nextMode: InteractionMode) => {
      setMode(nextMode)
      if (nextMode !== 'explore') {
        setAutoRotate(false)
      }
    },
    [],
  )

  const handleSelectOrnament = useCallback((kind: OrnamentKind) => {
    setSelectedOrnament(kind)
    const option = ORNAMENT_OPTIONS.find((o) => o.id === kind)
    if (option) setSelectedColor(option.defaultColor)
  }, [])

  const handlePlaceDecoration = useCallback(
    (pos: Vec3, normal: Vec3) => {
      if (mode === 'photo' && !selectedPhotoId) {
        showToast('Upload or select a photo first!')
        return
      }

      const newDec: TreeDecoration =
        mode === 'photo'
          ? {
              id: `dec-photo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              category: 'photo',
              photoId: selectedPhotoId ?? undefined,
              size: selectedSize,
              position: pos,
              normal,
              tiltZ: (Math.random() - 0.5) * 0.14,
              placedAt: Date.now(),
            }
          : {
              id: `dec-orn-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              category: 'ornament',
              kind: selectedOrnament,
              color: selectedColor,
              size: selectedSize,
              position: pos,
              normal,
              tiltZ: (Math.random() - 0.5) * 0.08,
              placedAt: Date.now(),
            }

      setUndoStack((prev) => [...prev.slice(-19), state.decorations])
      setState((prev) => ({
        ...prev,
        decorations: [...prev.decorations, newDec],
      }))
      playHang()
      showToast(mode === 'photo' ? 'Mini Polaroid hung on the tree!' : 'Ornament added!')
    },
    [mode, selectedPhotoId, selectedSize, selectedOrnament, selectedColor, state.decorations, setState, playHang, showToast],
  )

  const handleSelectDecoration = useCallback(
    (decoration: TreeDecoration) => {
      setAutoRotate(false)
      setInspectedDecorationId(decoration.id)
      sendCamera({
        type: 'focusPoint',
        point: decoration.position,
        normal: decoration.normal,
      })
    },
    [sendCamera],
  )

  const handleUndo = useCallback(() => {
    setUndoStack((prev) => {
      if (prev.length === 0) return prev
      const previous = prev[prev.length - 1]
      setState((curr) => ({ ...curr, decorations: previous }))
      showToast('Undid last decoration')
      return prev.slice(0, -1)
    })
  }, [setState, showToast])

  const handleRemoveDecoration = useCallback(
    (id: string) => {
      setUndoStack((prev) => [...prev.slice(-19), state.decorations])
      setState((prev) => ({
        ...prev,
        decorations: prev.decorations.filter((d) => d.id !== id),
      }))
      showToast('Removed from tree')
    },
    [state.decorations, setState, showToast],
  )

  const handleUpdateDecorationSize = useCallback(
    (id: string, size: OrnamentSize) => {
      setState((prev) => ({
        ...prev,
        decorations: prev.decorations.map((d) => (d.id === id ? { ...d, size } : d)),
      }))
    },
    [setState],
  )

  const handleAddPhotos = useCallback(
    (newPhotos: PhotoMemory[]) => {
      setState((prev) => ({
        ...prev,
        photos: [...newPhotos, ...prev.photos],
      }))
      if (newPhotos[0]) setSelectedPhotoId(newPhotos[0].id)
      showToast(
        newPhotos.length === 1
          ? 'Photo ready — click the tree to hang it!'
          : `${newPhotos.length} photos ready to hang!`,
      )
    },
    [setState, showToast],
  )

  const handleDeletePhoto = useCallback(
    (photoId: string) => {
      setState((prev) => ({
        ...prev,
        photos: prev.photos.filter((p) => p.id !== photoId),
        decorations: prev.decorations.filter((d) => d.photoId !== photoId),
      }))
      showToast('Photo removed from tray and tree')
    },
    [setState, showToast],
  )

  const handleUpdateCaption = useCallback(
    (photoId: string, caption: string, dateLabel: string) => {
      setState((prev) => ({
        ...prev,
        photos: prev.photos.map((p) =>
          p.id === photoId ? { ...p, caption, dateLabel } : p,
        ),
      }))
      showToast('Memory caption saved')
    },
    [setState, showToast],
  )

  const handleRequestClearAll = useCallback(() => {
    if (state.decorations.length === 0) return
    setConfirmClearOpen(true)
  }, [state.decorations.length])

  const handleClearAllConfirmed = useCallback(() => {
    if (state.decorations.length === 0) return
    setUndoStack((prev) => [...prev.slice(-19), state.decorations])
    setState((prev) => ({ ...prev, decorations: [] }))
    showToast('Removed all decor — press Undo anytime')
  }, [state.decorations, setState, showToast])

  const handleOverlapAttempt = useCallback(() => {
    showToast("May nakalagay na d'yan — pumili ng ibang space sa line!")
  }, [showToast])

  const handleCycleLighting = useCallback(() => {
    setState((prev) => {
      const idx = LIGHTING_OPTIONS.findIndex((opt) => opt.id === prev.lighting)
      const next = LIGHTING_OPTIONS[(idx + 1) % LIGHTING_OPTIONS.length]
      showToast(`Lights: ${next.label}`)
      return { ...prev, lighting: next.id }
    })
  }, [setState, showToast])

  const handlePaletteChange = useCallback(
    (bouquetPalette: BouquetPaletteId) => {
      setState((prev) => ({ ...prev, bouquetPalette }))
    },
    [setState],
  )

  const handleTreeStyleChange = useCallback(
    (treeStyle: TreeStyleId) => {
      setState((prev) => ({ ...prev, treeStyle }))
      showToast('Tree style updated!')
    },
    [setState, showToast],
  )

  const handleTreeColorChange = useCallback(
    (treeColor: TreeColorId) => {
      setState((prev) => ({ ...prev, treeColor, customTreeHex: null }))
    },
    [setState],
  )

  const handleCustomTreeHexChange = useCallback(
    (customTreeHex: string) => {
      setState((prev) => ({ ...prev, customTreeHex }))
    },
    [setState],
  )

  const handleGiftThemeChange = useCallback(
    (giftTheme: GiftThemeId) => {
      setState((prev) => ({ ...prev, giftTheme }))
    },
    [setState],
  )

  const handleToggleTrain = useCallback(() => {
    setState((prev) => ({
      ...prev,
      trainEnabled: !(prev.trainEnabled ?? true),
    }))
  }, [setState])

  const handleLightAnimationChange = useCallback(
    (lightAnimation: LightAnimationId) => {
      setState((prev) => ({ ...prev, lightAnimation }))
    },
    [setState],
  )

  const handleLightSpeedChange = useCallback(
    (lightSpeed: number) => {
      setState((prev) => ({ ...prev, lightSpeed }))
    },
    [setState],
  )

  const handleTopperKindChange = useCallback(
    (topperKind: TopperKind) => {
      setState((prev) => ({ ...prev, topperKind }))
    },
    [setState],
  )

  const handleTopperColorChange = useCallback(
    (topperColor: string) => {
      setState((prev) => ({ ...prev, topperColor }))
    },
    [setState],
  )

  const handleAutoHangPhotos = useCallback(() => {
    if (state.photos.length === 0) {
      showToast('Upload your photos first!')
      return
    }
    const baseExisting = [...state.decorations]
    const added: TreeDecoration[] = []
    const sampleSteps = 120
    const photosToPlace = state.photos

    // Walk evenly along the yellow spiral garland wire to hang photos with ZERO overlaps!
    let placedCount = 0
    for (const photo of photosToPlace) {
      // Try finding an open slot along the wire
      let placed = false
      for (let i = 0; i < sampleSteps; i++) {
        // Offset each attempt nicely around 360° so photos distribute evenly top-to-bottom
        const t = 0.08 + (((i * 23 + placedCount * 17) % sampleSteps) / sampleSteps) * 0.78
        const gp = getGarlandPoint(t, 1.0)
        if (!hasDecorationOverlap(gp.position, 'photo', selectedSize, [...baseExisting, ...added])) {
          added.push({
            id: `auto-photo-${Date.now()}-${placedCount}-${Math.random().toString(36).slice(2, 6)}`,
            category: 'photo',
            photoId: photo.id,
            size: selectedSize,
            position: gp.position,
            normal: gp.normal,
            tiltZ: placedCount % 2 === 0 ? -0.05 : 0.05,
            placedAt: Date.now() + placedCount,
          })
          placedCount += 1
          placed = true
          break
        }
      }
      if (!placed) break
    }

    if (added.length === 0) {
      showToast('Tree line is full — remove some decor first to auto-hang more photos!')
      return
    }
    setUndoStack((prev) => [...prev.slice(-19), state.decorations])
    setState((prev) => ({
      ...prev,
      decorations: [...prev.decorations, ...added],
    }))
    playHang()
    showToast(`Auto-hung ${added.length} ${selectedSize === 'sm' ? 'small' : 'medium'} photo${added.length > 1 ? 's' : ''}!`)
  }, [state.photos, state.decorations, selectedSize, setState, playHang, showToast])

  const handleSnapshotReady = useCallback(
    (dataUrl: string) => {
      const link = document.createElement('a')
      link.href = dataUrl
      link.download = 'our-christmas-tree.png'
      link.click()
      showToast('Saved Christmas tree snapshot!')
    },
    [showToast],
  )

  const handleScrollToBouquet = useCallback(() => {
    document.getElementById('pixel-bouquet')?.scrollIntoView({ behavior: 'smooth' })
  }, [])

  const handleBloomComplete = useCallback(() => {
    playBloom()
    if (bloomNoteTimerRef.current) window.clearTimeout(bloomNoteTimerRef.current)
    bloomNoteTimerRef.current = window.setTimeout(() => {
      setNoteOpen(true)
    }, 1200)
  }, [playBloom])

  const startUnlockSong = useCallback(() => {
    const audio = audioRef.current
    if (!audio) return
    audio.volume = 0.65
    audio
      .play()
      .then(() => {
        setSongPlaying(true)
      })
      .catch(() => {
        setSongPlaying(false)
      })
  }, [])

  const handleToggleSong = useCallback(() => {
    const audio = audioRef.current
    if (!audio) return
    if (audio.paused) {
      audio.volume = 0.65
      audio
        .play()
        .then(() => setSongPlaying(true))
        .catch(() => setSongPlaying(false))
    } else {
      audio.pause()
      setSongPlaying(false)
    }
  }, [])

  const handleUnlock = useCallback(() => {
    setUnlocked(true)
    startUnlockSong()
  }, [startUnlockSong])

  const inspectedDecoration =
    state.decorations.find((d) => d.id === inspectedDecorationId) ?? null
  const inspectedPhoto = inspectedDecoration?.photoId
    ? state.photos.find((p) => p.id === inspectedDecoration.photoId) ?? null
    : null

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--fg)]">
      <audio ref={audioRef} src="/audio/unlock-song.mp3" loop preload="auto" />
      <ClickSparkleLayer />
      {!unlocked && <HeartIntroGate onUnlock={handleUnlock} />}

      <TopHeader
        theme={theme}
        lighting={state.lighting}
        songPlaying={songPlaying}
        onToggleTheme={toggleTheme}
        onCycleLighting={handleCycleLighting}
        onToggleSong={handleToggleSong}
        onOpenNote={() => setNoteOpen(true)}
        onSnapshot={() => setSnapshotTrigger((n) => n + 1)}
      />

      <main>
        {/* HERO: Full-viewport Interactive 3D Christmas Tree */}
        <section
          aria-label="Interactive 3D Christmas tree stage"
          className="tree-stage-bg relative h-[100svh] min-h-[600px] w-full overflow-hidden"
        >
          {/* Ambient radial glow centered behind the tree */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{ background: 'var(--canvas-glow)' }}
          />

          {/* Live 3D WebGL Tree */}
          <div className="absolute inset-0">
            <ChristmasTreeScene
              theme={theme}
              lighting={state.lighting}
              lightAnimation={state.lightAnimation ?? 'twinkle'}
              lightSpeed={state.lightSpeed ?? 1.0}
              treeStyle={state.treeStyle ?? 'classic'}
              treeColor={state.treeColor ?? 'pine'}
              customTreeHex={state.customTreeHex ?? null}
              topperKind={state.topperKind ?? 'star'}
              topperColor={state.topperColor ?? '#f2ca70'}
              giftTheme={state.giftTheme ?? 'velvet'}
              trainEnabled={state.trainEnabled ?? true}
              decorations={state.decorations}
              photos={state.photos}
              mode={mode}
              selectedOrnament={selectedOrnament}
              selectedColor={selectedColor}
              selectedSize={selectedSize}
              selectedPhotoId={selectedPhotoId}
              autoRotate={autoRotate}
              cameraCommand={cameraCommand}
              onPlaceDecoration={handlePlaceDecoration}
              onOverlapAttempt={handleOverlapAttempt}
              onSelectDecoration={handleSelectDecoration}
              onZoomChange={setZoomPercent}
              snapshotTrigger={snapshotTrigger}
              onSnapshotReady={handleSnapshotReady}
            />
          </div>

          {/* Collapsible Decorator / Photo Hanging Drawer */}
          <DecoratorDrawer
            mode={mode}
            selectedOrnament={selectedOrnament}
            selectedColor={selectedColor}
            selectedSize={selectedSize}
            selectedPhotoId={selectedPhotoId}
            treeStyle={state.treeStyle ?? 'classic'}
            treeColor={state.treeColor ?? 'pine'}
            customTreeHex={state.customTreeHex ?? null}
            topperKind={state.topperKind ?? 'star'}
            topperColor={state.topperColor ?? '#f2ca70'}
            giftTheme={state.giftTheme ?? 'velvet'}
            trainEnabled={state.trainEnabled ?? true}
            lightAnimation={state.lightAnimation ?? 'twinkle'}
            lightSpeed={state.lightSpeed ?? 1.0}
            photos={state.photos}
            onClose={() => setMode('explore')}
            onSelectOrnament={handleSelectOrnament}
            onSelectColor={setSelectedColor}
            onSelectSize={setSelectedSize}
            onSelectPhoto={setSelectedPhotoId}
            onSelectTreeStyle={handleTreeStyleChange}
            onSelectTreeColor={handleTreeColorChange}
            onSelectCustomTreeHex={handleCustomTreeHexChange}
            onSelectTopperKind={handleTopperKindChange}
            onSelectTopperColor={handleTopperColorChange}
            onSelectGiftTheme={handleGiftThemeChange}
            onToggleTrain={handleToggleTrain}
            onSelectLightAnimation={handleLightAnimationChange}
            onChangeLightSpeed={handleLightSpeedChange}
            onAutoHangPhotos={handleAutoHangPhotos}
            onAddPhotos={handleAddPhotos}
            onDeletePhoto={handleDeletePhoto}
            onQuickAngle={(angle) => {
              setAutoRotate(false)
              sendCamera({ type: 'angle', angle })
            }}
            onClearAll={handleRequestClearAll}
          />

          {/* Floating Bottom Control Dock */}
          <FloatingControls
            mode={mode}
            autoRotate={autoRotate}
            zoomPercent={zoomPercent}
            canUndo={undoStack.length > 0}
            decorationCount={state.decorations.length}
            onModeChange={handleModeChange}
            onToggleAutoRotate={() => setAutoRotate((v) => !v)}
            onRotateLeft={() => {
              setAutoRotate(false)
              sendCamera({ type: 'rotate', value: Math.PI / 4 })
            }}
            onRotateRight={() => {
              setAutoRotate(false)
              sendCamera({ type: 'rotate', value: -Math.PI / 4 })
            }}
            onZoomIn={() => sendCamera({ type: 'zoomDelta', value: -1.45 })}
            onZoomOut={() => sendCamera({ type: 'zoomDelta', value: 1.45 })}
            onZoomSlider={(pct) => sendCamera({ type: 'zoomTo', value: pct })}
            onUndo={handleUndo}
            onRequestClearAll={handleRequestClearAll}
            onResetView={() => {
              setAutoRotate(true)
              sendCamera({ type: 'reset' })
            }}
            onScrollToBouquet={handleScrollToBouquet}
          />
        </section>

        {/* SCROLL-DRIVEN PIXEL ART BOUQUET */}
        <PixelBouquetSection
          palette={state.bouquetPalette}
          note={DEFAULT_LOVE_NOTE}
          onPaletteChange={handlePaletteChange}
          onOpenNote={() => setNoteOpen(true)}
          onBloomComplete={handleBloomComplete}
        />
      </main>

      {/* Modals */}
      <PhotoInspectModal
        decoration={inspectedDecoration}
        photo={inspectedPhoto}
        onClose={() => setInspectedDecorationId(null)}
        onUpdateCaption={handleUpdateCaption}
        onUpdateSize={handleUpdateDecorationSize}
        onRemoveDecoration={handleRemoveDecoration}
      />

      <LoveNoteModal
        open={noteOpen}
        note={DEFAULT_LOVE_NOTE}
        onClose={() => setNoteOpen(false)}
      />

      <ConfirmClearModal
        open={confirmClearOpen}
        count={state.decorations.length}
        onClose={() => setConfirmClearOpen(false)}
        onConfirm={handleClearAllConfirmed}
      />

      {/* Toast feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="animate-toast-in pointer-events-none fixed bottom-24 left-1/2 z-50 rounded-full border border-[var(--border-strong)] bg-[var(--surface-strong)] px-4 py-2 text-xs font-medium whitespace-nowrap text-[var(--fg)] shadow-xl backdrop-blur-lg"
        >
          {toast}
        </div>
      )}
    </div>
  )
}
