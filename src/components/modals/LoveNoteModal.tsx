import { Heart } from 'lucide-react'
import type { LoveNote } from '../../types/tree'
import { Modal } from '../ui/Modal'

interface LoveNoteModalProps {
  open: boolean
  note: LoveNote
  onClose: () => void
}

export function LoveNoteModal({ open, note, onClose }: LoveNoteModalProps) {
  return (
    <Modal open={open} title="A note for you" onClose={onClose}>
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)] p-5">
        <p className="text-xs font-medium tracking-wider text-[var(--primary)] uppercase">
          Para kay {note.to}
        </p>
        <h3 className="mt-1 font-serif text-xl font-medium italic text-[var(--fg)]">
          {note.title}
        </h3>
        <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[var(--fg-muted)]">
          {note.message}
        </p>
        <div className="mt-5 flex items-center justify-end gap-1.5 text-sm font-medium text-[var(--fg)]">
          <Heart className="h-3.5 w-3.5 fill-[var(--accent)] text-[var(--accent)]" />
          <span className="font-serif italic">{note.from}</span>
        </div>
      </div>
    </Modal>
  )
}
