import { useEffect, useState } from 'react'
import { Trash2 } from 'lucide-react'
import type { OrnamentSize, PhotoMemory, TreeDecoration } from '../../types/tree'
import { Modal } from '../ui/Modal'

interface PhotoInspectModalProps {
  decoration: TreeDecoration | null
  photo: PhotoMemory | null
  onClose: () => void
  onUpdateCaption: (photoId: string, caption: string, dateLabel: string) => void
  onUpdateSize: (decorationId: string, size: OrnamentSize) => void
  onRemoveDecoration: (decorationId: string) => void
}

export function PhotoInspectModal({
  decoration,
  photo,
  onClose,
  onUpdateCaption,
  onUpdateSize,
  onRemoveDecoration,
}: PhotoInspectModalProps) {
  const [caption, setCaption] = useState('')
  const [dateLabel, setDateLabel] = useState('')

  useEffect(() => {
    if (photo) {
      setCaption(photo.caption)
      setDateLabel(photo.dateLabel)
    }
  }, [photo])

  const open = Boolean(decoration)

  if (!open || !decoration) return null

  const isPhoto = decoration.category === 'photo' && photo

  return (
    <Modal
      open={open}
      title={isPhoto ? 'Hanging Memory' : 'Tree Ornament'}
      onClose={onClose}
      maxWidth={isPhoto ? 'max-w-md' : 'max-w-xs'}
    >
      {isPhoto ? (
        <div className="space-y-4">
          <div className="mx-auto max-w-[290px] rounded-lg bg-[#faf5ec] p-3 pb-5 shadow-xl">
            <img
              src={photo.dataUrl}
              alt={photo.caption}
              className="aspect-square w-full rounded-[4px] object-cover"
            />
            <p className="mt-3 text-center font-serif text-base italic text-[#2a231c]">
              {caption || 'Untitled memory'}
            </p>
            <p className="mt-0.5 text-center text-[11px] text-[#7c705e]">
              {dateLabel || (photo.isSample ? 'Sample memory' : '')}
            </p>
          </div>

          {photo.isSample && (
            <p className="rounded-xl bg-[var(--primary)]/10 px-3 py-2 text-center text-[11px] text-[var(--fg-muted)]">
              Sample illustration — switch to <strong>Hang Photo</strong> to upload your real pictures.
            </p>
          )}

          <div className="space-y-2.5">
            <input
              type="text"
              value={caption}
              maxLength={48}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Caption"
              aria-label="Photo caption"
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2 text-xs text-[var(--fg)]"
            />
            <input
              type="text"
              value={dateLabel}
              maxLength={28}
              onChange={(e) => setDateLabel(e.target.value)}
              placeholder="Date or label"
              aria-label="Photo date label"
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2 text-xs text-[var(--fg)]"
            />
          </div>

          <div>
            <p className="mb-1.5 text-[10px] font-semibold tracking-wider text-[var(--fg-soft)] uppercase">
              Frame Size
            </p>
            <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-[var(--surface-subtle)] p-1">
              {(['sm', 'md'] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => onUpdateSize(decoration.id, sz)}
                  className={`cursor-pointer rounded-xl py-1.5 text-xs font-medium transition-all ${
                    decoration.size === sz
                      ? 'bg-[var(--primary)] text-[var(--primary-fg)]'
                      : 'text-[var(--fg-muted)] hover:text-[var(--fg)]'
                  }`}
                >
                  {sz === 'sm' ? 'Small' : 'Medium'}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                onRemoveDecoration(decoration.id)
                onClose()
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--accent-soft)] px-3 py-2 text-xs font-medium text-[var(--danger)] transition-colors hover:bg-[var(--danger)]/20"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Remove</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onUpdateCaption(photo.id, caption.trim() || 'Our memory', dateLabel.trim())
                onClose()
              }}
              className="cursor-pointer rounded-xl bg-[var(--primary)] px-4 py-2 text-xs font-semibold text-[var(--primary-fg)] transition-all hover:brightness-105"
            >
              Save Caption
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-3 rounded-2xl bg-[var(--surface-subtle)] p-3">
            <span
              className="h-8 w-8 rounded-full border border-white/25 shadow-inner"
              style={{ backgroundColor: decoration.color ?? '#e2b75b' }}
            />
            <div>
              <p className="text-sm font-medium capitalize text-[var(--fg)]">
                {decoration.kind ?? 'Ornament'}
              </p>
              <p className="text-xs text-[var(--fg-soft)]">Adjust size or take off branch</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-[var(--surface-subtle)] p-1">
            {(['sm', 'md'] as const).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => onUpdateSize(decoration.id, sz)}
                className={`cursor-pointer rounded-xl py-1.5 text-xs font-medium transition-all ${
                  decoration.size === sz
                    ? 'bg-[var(--primary)] text-[var(--primary-fg)]'
                    : 'text-[var(--fg-muted)] hover:text-[var(--fg)]'
                }`}
              >
                {sz === 'sm' ? 'Small' : 'Medium'}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              onRemoveDecoration(decoration.id)
              onClose()
            }}
            className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[var(--accent-soft)] py-2.5 text-xs font-medium text-[var(--danger)] transition-colors hover:bg-[var(--danger)]/20"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Remove Ornament</span>
          </button>
        </div>
      )}
    </Modal>
  )
}
