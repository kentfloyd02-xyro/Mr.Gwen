import { useRef, useState, type ChangeEvent } from 'react'
import { Check, Gift, ImagePlus, Trash2, Upload, X } from 'lucide-react'
import {
  GIFT_THEME_OPTIONS,
  LIGHT_ANIMATION_OPTIONS,
  ORNAMENT_COLORS,
  ORNAMENT_OPTIONS,
  ORNAMENT_SIZES,
  TOPPER_COLORS,
  TOPPER_OPTIONS,
  TREE_COLOR_OPTIONS,
  TREE_STYLE_OPTIONS,
} from '../../data/catalog'
import type {
  GiftThemeId,
  InteractionMode,
  LightAnimationId,
  OrnamentKind,
  OrnamentSize,
  PhotoMemory,
  TopperKind,
  TreeColorId,
  TreeStyleId,
} from '../../types/tree'
import { compressImageFile } from '../../utils/imageCompression'
import { GlassPanel } from '../ui/GlassPanel'
import { IconButton } from '../ui/IconButton'

interface DecoratorDrawerProps {
  mode: InteractionMode
  selectedOrnament: OrnamentKind
  selectedColor: string
  selectedSize: OrnamentSize
  selectedPhotoId: string | null
  treeStyle: TreeStyleId
  treeColor: TreeColorId
  customTreeHex: string | null
  topperKind: TopperKind
  topperColor: string
  giftTheme: GiftThemeId
  trainEnabled: boolean
  lightAnimation: LightAnimationId
  lightSpeed: number
  photos: PhotoMemory[]
  onClose: () => void
  onSelectOrnament: (kind: OrnamentKind) => void
  onSelectColor: (hex: string) => void
  onSelectSize: (size: OrnamentSize) => void
  onSelectPhoto: (photoId: string) => void
  onSelectTreeStyle: (style: TreeStyleId) => void
  onSelectTreeColor: (color: TreeColorId) => void
  onSelectCustomTreeHex: (hex: string) => void
  onSelectTopperKind: (kind: TopperKind) => void
  onSelectTopperColor: (hex: string) => void
  onSelectGiftTheme: (gift: GiftThemeId) => void
  onToggleTrain: () => void
  onSelectLightAnimation: (anim: LightAnimationId) => void
  onChangeLightSpeed: (speed: number) => void
  onAutoHangPhotos: () => void
  onAddPhotos: (newPhotos: PhotoMemory[]) => void
  onDeletePhoto: (photoId: string) => void
  onQuickAngle: (radians: number) => void
  onClearAll: () => void
}

const SIDE_ANGLES = [
  { label: 'Front', angle: 0 },
  { label: 'Right', angle: Math.PI / 2 },
  { label: 'Back', angle: Math.PI },
  { label: 'Left', angle: -Math.PI / 2 },
]

export function DecoratorDrawer({
  mode,
  selectedOrnament,
  selectedColor,
  selectedSize,
  selectedPhotoId,
  treeStyle,
  treeColor,
  customTreeHex,
  topperKind,
  topperColor,
  giftTheme,
  trainEnabled,
  lightAnimation,
  lightSpeed,
  photos,
  onClose,
  onSelectOrnament,
  onSelectColor,
  onSelectSize,
  onSelectPhoto,
  onSelectTreeStyle,
  onSelectTreeColor,
  onSelectCustomTreeHex,
  onSelectTopperKind,
  onSelectTopperColor,
  onSelectGiftTheme,
  onToggleTrain,
  onSelectLightAnimation,
  onChangeLightSpeed,
  onAutoHangPhotos,
  onAddPhotos,
  onDeletePhoto,
  onQuickAngle,
  onClearAll,
}: DecoratorDrawerProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [captionDraft, setCaptionDraft] = useState('')
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)

  if (mode === 'explore') return null

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return
    setUploading(true)
    setUploadError(null)

    try {
      const uploaded: PhotoMemory[] = []
      const todayLabel = new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })

      for (const file of Array.from(files)) {
        if (!file.type.startsWith('image/')) continue
        const dataUrl = await compressImageFile(file)
        uploaded.push({
          id: `photo-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          dataUrl,
          caption: captionDraft.trim() || file.name.replace(/\.[^/.]+$/, '').slice(0, 34) || 'Our memory',
          dateLabel: todayLabel,
          isSample: false,
          createdAt: Date.now(),
        })
      }

      if (uploaded.length === 0) {
        setUploadError('Please choose a valid image file (JPG, PNG, or WebP).')
      } else {
        onAddPhotos(uploaded)
        setCaptionDraft('')
      }
    } catch {
      setUploadError('Could not process that photo. Try another image file.')
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  return (
    <aside
      aria-label={mode === 'ornament' ? 'Ornament decorator panel' : 'Photo hanging panel'}
      className="pointer-events-auto absolute right-2 bottom-[164px] left-2 z-30 max-h-[38svh] sm:top-20 sm:right-6 sm:bottom-auto sm:left-auto sm:w-80 sm:max-h-[calc(100svh-11rem)]"
    >
      <GlassPanel className="subtle-scroll flex max-h-[38svh] flex-col overflow-y-auto rounded-3xl p-3.5 sm:max-h-[calc(100svh-11rem)] sm:p-4">
        <div className="mb-3 flex items-start justify-between gap-2">
          <div>
            <h2 className="font-serif text-base font-medium text-[var(--fg)]">
              {mode === 'ornament'
                ? 'Decorate the tree'
                : mode === 'tree'
                  ? 'Customize tree & gifts'
                  : 'Hang your memories'}
            </h2>
            <p className="mt-0.5 text-[11px] leading-snug text-[var(--fg-muted)]">
              {mode === 'ornament'
                ? 'Pumili ng palamuti, then clip it directly onto the gold line.'
                : mode === 'tree'
                  ? 'Palitan ang style, kulay ng tree, at mga regalong nasa baba.'
                  : 'Upload your pictures, pick one, then clip it onto the gold line.'}
            </p>
          </div>
          <IconButton label="Close panel" onClick={onClose} className="h-8 w-8">
            <X className="h-4 w-4" />
          </IconButton>
        </div>

        {/* Size Selector (only for ornament & photo placement modes) */}
        {mode !== 'tree' && (
          <div className="mb-3.5">
            <p className="mb-1.5 text-[10px] font-semibold tracking-wider text-[var(--fg-soft)] uppercase">
              Size
            </p>
            <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-[var(--surface-subtle)] p-1">
              {ORNAMENT_SIZES.map((s) => {
                const active = selectedSize === s.id
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => onSelectSize(s.id)}
                    className={`cursor-pointer rounded-xl py-1.5 text-xs font-medium transition-all ${
                      active
                        ? 'bg-[var(--primary)] text-[var(--primary-fg)] shadow-sm'
                        : 'text-[var(--fg-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--fg)]'
                    }`}
                  >
                    {s.label}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {mode === 'tree' ? (
          <div className="mb-3.5 space-y-4">
            <div>
              <p className="mb-1.5 text-[10px] font-semibold tracking-wider text-[var(--fg-soft)] uppercase">
                Tree Style
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {TREE_STYLE_OPTIONS.map((opt) => {
                  const active = treeStyle === opt.id
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onSelectTreeStyle(opt.id)}
                      className={`cursor-pointer rounded-2xl border px-2 py-2.5 text-center transition-all ${
                        active
                          ? 'border-[var(--border-strong)] bg-[var(--primary)]/16 text-[var(--primary)]'
                          : 'border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--fg-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--fg)]'
                      }`}
                    >
                      <span className="block text-[11px] font-medium">{opt.label}</span>
                      <span className="mt-0.5 block text-[9px] text-[var(--fg-soft)]">
                        {opt.desc}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div>
              <p className="mb-1.5 text-[10px] font-semibold tracking-wider text-[var(--fg-soft)] uppercase">
                Tree Color
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {TREE_COLOR_OPTIONS.map((opt) => {
                  const active = !customTreeHex && treeColor === opt.id
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onSelectTreeColor(opt.id)}
                      className={`flex cursor-pointer items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-xs font-medium transition-all ${
                        active
                          ? 'border-[var(--border-strong)] bg-[var(--primary)]/16 text-[var(--fg)]'
                          : 'border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--fg-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--fg)]'
                      }`}
                    >
                      <span
                        className="h-4 w-4 shrink-0 rounded-full border border-white/25 shadow-inner"
                        style={{ backgroundColor: opt.swatch }}
                      />
                      <span className="truncate">{opt.label}</span>
                    </button>
                  )
                })}
                <label
                  className={`flex cursor-pointer items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-xs font-medium transition-all ${
                    customTreeHex
                      ? 'border-[var(--border-strong)] bg-[var(--primary)]/16 text-[var(--fg)]'
                      : 'border-dashed border-[var(--border-strong)]/60 bg-[var(--surface-subtle)] text-[var(--fg-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--fg)]'
                  }`}
                  title="Pick any custom color for your tree"
                >
                  <input
                    type="color"
                    value={customTreeHex ?? '#1d4f3c'}
                    onChange={(e) => onSelectCustomTreeHex(e.target.value)}
                    aria-label="Choose custom tree color"
                    className="h-4 w-4 shrink-0 cursor-pointer rounded-full border-0 bg-transparent p-0"
                  />
                  <span className="truncate">Custom Color</span>
                </label>
              </div>
            </div>

            <div>
              <p className="mb-1.5 text-[10px] font-semibold tracking-wider text-[var(--fg-soft)] uppercase">
                Gifts Underneath
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {GIFT_THEME_OPTIONS.map((opt) => {
                  const active = giftTheme === opt.id
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onSelectGiftTheme(opt.id)}
                      className={`flex cursor-pointer items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-xs font-medium transition-all ${
                        active
                          ? 'border-[var(--border-strong)] bg-[var(--primary)]/16 text-[var(--fg)]'
                          : 'border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--fg-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--fg)]'
                      }`}
                    >
                      <span
                        className="h-4 w-4 shrink-0 rounded-md border border-white/20"
                        style={{ backgroundColor: opt.swatch }}
                      />
                      <span className="truncate">{opt.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="border-t border-[var(--border)] pt-3">
              <p className="mb-1.5 text-[10px] font-semibold tracking-wider text-[var(--fg-soft)] uppercase">
                Tree Topper
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {TOPPER_OPTIONS.map((opt) => {
                  const active = topperKind === opt.id
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onSelectTopperKind(opt.id)}
                      className={`cursor-pointer rounded-xl border px-1.5 py-1.5 text-center text-[11px] font-medium transition-all ${
                        active
                          ? 'border-[var(--border-strong)] bg-[var(--primary)]/16 text-[var(--primary)]'
                          : 'border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--fg-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--fg)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  )
                })}
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                {TOPPER_COLORS.map((swatch) => {
                  const active = topperColor.toLowerCase() === swatch.hex.toLowerCase()
                  return (
                    <button
                      key={swatch.hex}
                      type="button"
                      title={swatch.name}
                      aria-label={`Topper color ${swatch.name}`}
                      onClick={() => onSelectTopperColor(swatch.hex)}
                      className={`h-6 w-6 cursor-pointer rounded-full border transition-transform hover:scale-110 ${
                        active ? 'border-[var(--fg)] ring-2 ring-[var(--primary)]' : 'border-white/25'
                      }`}
                      style={{ backgroundColor: swatch.hex }}
                    />
                  )
                })}
                <label
                  title="Pick custom topper color"
                  className="inline-flex h-6 cursor-pointer items-center gap-1 rounded-full border border-dashed border-[var(--border-strong)] px-2 text-[10px] font-medium text-[var(--fg-muted)]"
                >
                  <input
                    type="color"
                    value={topperColor}
                    onChange={(e) => onSelectTopperColor(e.target.value)}
                    aria-label="Choose custom topper color"
                    className="h-3.5 w-3.5 cursor-pointer border-0 bg-transparent p-0"
                  />
                  <span>Pick</span>
                </label>
              </div>
            </div>

            <div className="border-t border-[var(--border)] pt-3">
              <p className="mb-1.5 text-[10px] font-semibold tracking-wider text-[var(--fg-soft)] uppercase">
                Lights Animation
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {LIGHT_ANIMATION_OPTIONS.map((opt) => {
                  const active = lightAnimation === opt.id
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onSelectLightAnimation(opt.id)}
                      className={`cursor-pointer rounded-xl border px-1.5 py-1.5 text-center text-[11px] font-medium transition-all ${
                        active
                          ? 'border-[var(--border-strong)] bg-[var(--primary)]/16 text-[var(--primary)]'
                          : 'border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--fg-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--fg)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  )
                })}
              </div>

              <div className="mt-2.5">
                <div className="mb-1 flex items-center justify-between text-[10px] font-semibold tracking-wider text-[var(--fg-soft)] uppercase">
                  <span>Lights Speed</span>
                  <span className="tabular-nums text-[var(--primary)]">
                    {lightSpeed.toFixed(1)}×
                  </span>
                </div>
                <input
                  type="range"
                  min={0.3}
                  max={3.0}
                  step={0.1}
                  value={lightSpeed}
                  onChange={(e) => onChangeLightSpeed(Number(e.target.value))}
                  aria-label="Christmas lights animation speed"
                  className="gold-slider w-full"
                />
              </div>
            </div>

            <div className="border-t border-[var(--border)] pt-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[10px] font-semibold tracking-wider text-[var(--fg-soft)] uppercase">
                    Christmas Train
                  </p>
                  <p className="text-[11px] text-[var(--fg-muted)]">
                    {trainEnabled ? 'Circling under the tree' : 'Turned off'}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={trainEnabled}
                  onClick={onToggleTrain}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors ${
                    trainEnabled
                      ? 'border-[var(--border-strong)] bg-[var(--primary)]'
                      : 'border-[var(--border)] bg-[var(--surface-subtle)]'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                      trainEnabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>
        ) : mode === 'ornament' ? (
          <>
            <div className="mb-3.5">
              <p className="mb-1.5 text-[10px] font-semibold tracking-wider text-[var(--fg-soft)] uppercase">
                Ornament Style
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {ORNAMENT_OPTIONS.map((opt) => {
                  const active = selectedOrnament === opt.id
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onSelectOrnament(opt.id)}
                      className={`cursor-pointer rounded-2xl border px-2 py-2.5 text-center text-xs font-medium transition-all ${
                        active
                          ? 'border-[var(--border-strong)] bg-[var(--primary)]/16 text-[var(--primary)]'
                          : 'border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--fg-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--fg)]'
                      }`}
                    >
                      {opt.shortLabel}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="mb-3.5">
              <p className="mb-1.5 text-[10px] font-semibold tracking-wider text-[var(--fg-soft)] uppercase">
                Color
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {ORNAMENT_COLORS.map((swatch) => {
                  const active = selectedColor.toLowerCase() === swatch.hex.toLowerCase()
                  return (
                    <button
                      key={swatch.hex}
                      type="button"
                      aria-label={swatch.name}
                      title={swatch.name}
                      onClick={() => onSelectColor(swatch.hex)}
                      className={`relative inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border transition-transform hover:scale-110 ${
                        active
                          ? 'border-[var(--fg)] ring-2 ring-[var(--primary)] ring-offset-2 ring-offset-transparent'
                          : 'border-white/20'
                      }`}
                      style={{ backgroundColor: swatch.hex }}
                    >
                      {active && <Check className="h-3.5 w-3.5 text-white drop-shadow" />}
                    </button>
                  )
                })}
                <label
                  title="Pick custom ornament color"
                  className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-full border border-dashed border-[var(--border-strong)] px-2 text-[10px] font-medium text-[var(--fg-muted)] hover:text-[var(--fg)]"
                >
                  <input
                    type="color"
                    value={selectedColor}
                    onChange={(e) => onSelectColor(e.target.value)}
                    aria-label="Choose custom ornament color"
                    className="h-4 w-4 cursor-pointer rounded-full border-0 bg-transparent p-0"
                  />
                  <span>Pick</span>
                </label>
              </div>
            </div>
          </>
        ) : (
          <div className="mb-3.5 space-y-2.5">
            <div>
              <label
                htmlFor="photo-caption-input"
                className="mb-1 block text-[10px] font-semibold tracking-wider text-[var(--fg-soft)] uppercase"
              >
                Caption (optional)
              </label>
              <input
                id="photo-caption-input"
                type="text"
                value={captionDraft}
                maxLength={42}
                onChange={(e) => setCaptionDraft(e.target.value)}
                placeholder="e.g. First Christmas together"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2 text-xs text-[var(--fg)] placeholder:text-[var(--fg-soft)] focus:border-[var(--border-strong)]"
              />
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--primary)]/10 px-3 py-2.5 text-xs font-medium text-[var(--primary)] transition-colors hover:bg-[var(--primary)]/18 disabled:opacity-60"
            >
              {uploading ? (
                <span>Preparing mini Polaroid...</span>
              ) : (
                <>
                  <Upload className="h-3.5 w-3.5" />
                  <span>Upload Photos (multi-select)</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onAutoHangPhotos}
              disabled={photos.length === 0}
              className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-2xl bg-[var(--primary)] px-3 py-2 text-xs font-semibold text-[var(--primary-fg)] transition-all hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Gift className="h-3.5 w-3.5" />
              <span>Auto Decor Photos ({selectedSize === 'sm' ? 'Small' : 'Medium'})</span>
            </button>

            {uploadError && (
              <p className="text-[11px] text-[var(--danger)]">{uploadError}</p>
            )}

            <div>
              <p className="mb-1.5 text-[10px] font-semibold tracking-wider text-[var(--fg-soft)] uppercase">
                Polaroid Tray ({photos.length})
              </p>
              {photos.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-6 text-center">
                  <ImagePlus className="mb-1.5 h-5 w-5 text-[var(--fg-soft)]" />
                  <p className="text-xs text-[var(--fg-muted)]">No photos yet. Upload one above!</p>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {photos.map((photo) => {
                    const active = selectedPhotoId === photo.id
                    return (
                      <div key={photo.id} className="group relative">
                        <button
                          type="button"
                          onClick={() => onSelectPhoto(photo.id)}
                          className={`block w-full cursor-pointer overflow-hidden rounded-lg border bg-[#faf5ec] p-1 pb-3 text-left shadow-sm transition-all ${
                            active
                              ? 'border-[var(--primary)] ring-2 ring-[var(--primary)]'
                              : 'border-transparent hover:-translate-y-0.5'
                          }`}
                          title={photo.caption}
                        >
                          <img
                            src={photo.dataUrl}
                            alt={photo.caption}
                            className="aspect-square w-full rounded-[3px] object-cover"
                          />
                          {photo.isSample && (
                            <span className="mt-1 block truncate text-center text-[8px] font-medium text-[#7b6c55]">
                              Sample
                            </span>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeletePhoto(photo.id)}
                          aria-label={`Delete ${photo.caption}`}
                          title="Delete photo"
                          className="absolute -top-1.5 -right-1.5 inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-full bg-[var(--surface-strong)] text-[var(--fg-muted)] opacity-0 shadow transition-opacity hover:text-[var(--danger)] group-hover:opacity-100 focus-visible:opacity-100"
                        >
                          <Trash2 className="h-2.5 w-2.5" />
                        </button>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Quick 360° side jump buttons so she/he can decorate every side effortlessly */}
        <div className="border-t border-[var(--border)] pt-3">
          <p className="mb-1.5 text-[10px] font-semibold tracking-wider text-[var(--fg-soft)] uppercase">
            Jump to Side
          </p>
          <div className="grid grid-cols-4 gap-1">
            {SIDE_ANGLES.map((side) => (
              <button
                key={side.label}
                type="button"
                onClick={() => onQuickAngle(side.angle)}
                className="cursor-pointer rounded-xl bg-[var(--surface-subtle)] py-1.5 text-[11px] font-medium text-[var(--fg-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--fg)]"
              >
                {side.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onClearAll}
            className="mt-3 inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--danger)]/35 bg-[var(--accent-soft)] py-2 text-[11px] font-semibold text-[var(--danger)] transition-colors hover:bg-[var(--danger)]/20"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Remove All Decor</span>
          </button>
        </div>
      </GlassPanel>
    </aside>
  )
}
