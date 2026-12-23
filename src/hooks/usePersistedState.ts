import { useEffect, useState } from 'react'

export function usePersistedState<T>(key: string, createInitial: () => T) {
  const [state, setState] = useState<T>(() => {
    try {
      const raw = window.localStorage.getItem(key)
      if (!raw) return createInitial()
      const parsed = JSON.parse(raw) as T
      return parsed
    } catch {
      return createInitial()
    }
  })

  const [storageWarning, setStorageWarning] = useState<string | null>(null)

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(state))
      setStorageWarning(null)
    } catch {
      setStorageWarning('Browser storage is nearly full. Remove a few large photos to save future edits.')
    }
  }, [key, state])

  return [state, setState, storageWarning] as const
}
