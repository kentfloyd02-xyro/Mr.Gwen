import { Trash2 } from 'lucide-react'
import { Modal } from '../ui/Modal'

interface ConfirmClearModalProps {
  open: boolean
  count: number
  onClose: () => void
  onConfirm: () => void
}

export function ConfirmClearModal({
  open,
  count,
  onClose,
  onConfirm,
}: ConfirmClearModalProps) {
  return (
    <Modal open={open} title="Remove all decorations?" onClose={onClose} maxWidth="max-w-sm">
      <div className="space-y-4">
        <p className="text-sm leading-relaxed text-[var(--fg-muted)]">
          This will clear all <strong className="text-[var(--fg)]">{count}</strong> ornaments and
          hanging mini photos from the tree so you can start decorating fresh. Your uploaded photos
          stay safe in the tray, and you can press <strong>Undo</strong> right after.
        </p>

        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-xl px-3.5 py-2 text-xs font-medium text-[var(--fg-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--fg)]"
          >
            Keep them
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm()
              onClose()
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--danger)] px-4 py-2 text-xs font-semibold text-white transition-all hover:brightness-105"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Remove All Decor</span>
          </button>
        </div>
      </div>
    </Modal>
  )
}
