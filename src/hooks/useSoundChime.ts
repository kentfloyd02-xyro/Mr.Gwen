import { useCallback, useRef, useState } from 'react'

/**
 * Tiny zero-dependency Web Audio music-box chime generator.
 * Always off by default and strictly triggered by user interaction.
 */
export function useSoundChime() {
  const [enabled, setEnabled] = useState(false)
  const ctxRef = useRef<AudioContext | null>(null)

  const playNote = useCallback(
    (freq: number, duration = 0.42, gainPeak = 0.06, delay = 0) => {
      if (!enabled) return
      try {
        if (!ctxRef.current) {
          ctxRef.current = new window.AudioContext()
        }
        const ctx = ctxRef.current
        if (ctx.state === 'suspended') {
          void ctx.resume()
        }
        const now = ctx.currentTime + delay
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(freq, now)
        gain.gain.setValueAtTime(0.0001, now)
        gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.02)
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)
        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.start(now)
        osc.stop(now + duration + 0.04)
      } catch {
        // gracefully skip if audio blocked
      }
    },
    [enabled],
  )

  const playHang = useCallback(() => {
    playNote(783.99, 0.35, 0.045, 0)
    playNote(1046.5, 0.48, 0.032, 0.065)
  }, [playNote])

  const playBloom = useCallback(() => {
    playNote(523.25, 0.45, 0.03, 0)
    playNote(659.25, 0.45, 0.03, 0.09)
    playNote(783.99, 0.65, 0.035, 0.18)
  }, [playNote])

  const toggleSound = useCallback(() => {
    setEnabled((prev) => !prev)
  }, [])

  return { soundEnabled: enabled, toggleSound, playHang, playBloom }
}
