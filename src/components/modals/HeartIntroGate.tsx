import { useCallback, useEffect, useRef, useState } from 'react'
import { Delete, Heart, Lock, RotateCcw } from 'lucide-react'

interface HeartIntroGateProps {
  onUnlock: () => void
}

/** June 10 -> 0610 */
const CORRECT_PIN = '0610'
/** Heart drawing duration (~5.0 seconds) before the PIN entry gracefully appears */
const HEART_DURATION_MS = 5000

const KEYPAD = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'replay', '0', 'del'] as const

export function HeartIntroGate({ onUnlock }: HeartIntroGateProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const progressRef = useRef(0)
  const [heartDone, setHeartDone] = useState(false)
  const [pin, setPin] = useState('')
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [shaking, setShaking] = useState(false)
  const [unlocking, setUnlocking] = useState(false)

  // Render exact Python Turtle parametric heart animation on full-screen black backdrop (always animated!)
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const w = window.innerWidth
      const h = window.innerHeight
      canvas.width = Math.max(1, Math.floor(w * dpr))
      canvas.height = Math.max(1, Math.floor(h * dpr))
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

    let rafId = 0
    let lastTime = performance.now()
    let notifiedDone = false
    const startTime = performance.now()

    const renderFrame = (now: number) => {
      rafId = requestAnimationFrame(renderFrame)
      const dtMs = Math.min(50, Math.max(1, now - lastTime))
      lastTime = now
      const elapsed = (now - startTime) / 1000

      progressRef.current = Math.min(1, progressRef.current + dtMs / HEART_DURATION_MS)

      const progress = progressRef.current
      if (progress >= 1 && !notifiedDone) {
        notifiedDone = true
        setHeartDone(true)
      }

      const vw = window.innerWidth
      const vh = window.innerHeight
      ctx.fillStyle = '#050507'
      ctx.fillRect(0, 0, vw, vh)

      // Gentle rhythmic heartbeat pulse once the heart finishes drawing!
      const heartbeat = progress >= 1 ? 1 + Math.pow(Math.max(0, Math.sin(elapsed * 3.1)), 6) * 0.045 : 1

      // Center heart cleanly so it looks stunning on both desktop & mobile
      const cx = vw / 2
      const cy = vh * 0.47
      const unit = (Math.min(vw, vh) / 570) * heartbeat
      const layers = 16
      const stepsPerLayer = 100
      const totalSteps = layers * stepsPerLayer
      const drawUpTo = Math.floor(progress * totalSteps)

      // Soft pulsing ambient crimson aura behind the heart
      const auraAlpha = 0.08 + progress * 0.16 + (heartbeat - 1) * 1.4
      const aura = ctx.createRadialGradient(cx, cy, 20, cx, cy, Math.min(vw, vh) * 0.45)
      aura.addColorStop(0, `rgba(255, 42, 60, ${auraAlpha})`)
      aura.addColorStop(1, 'rgba(5, 5, 7, 0)')
      ctx.fillStyle = aura
      ctx.fillRect(0, 0, vw, vh)

      ctx.save()
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.strokeStyle = '#ff2a3c'
      ctx.shadowColor = '#ff2a3c'
      ctx.shadowBlur = 14 + (heartbeat - 1) * 260
      ctx.lineWidth = Math.max(2.0, 3.4 * unit)

      let headX = cx
      let headY = cy
      let hasHead = false

      for (let i = 1; i <= layers; i++) {
        const layerStart = (i - 1) * stepsPerLayer
        if (drawUpTo <= layerStart) break
        const maxJ = Math.min(stepsPerLayer - 1, drawUpTo - layerStart)

        ctx.globalAlpha = 0.34 + (i / layers) * 0.66
        ctx.beginPath()
        for (let j = 0; j <= maxJ; j++) {
          const n = j / 15
          const hx = 15 * Math.pow(Math.sin(n), 3)
          const hy =
            12 * Math.cos(n) -
            5 * Math.cos(2 * n) -
            2 * Math.cos(3 * n) -
            Math.cos(4 * n)
          const px = cx + hx * i * unit
          const py = cy - hy * i * unit
          if (j === 0) ctx.moveTo(px, py)
          else ctx.lineTo(px, py)
          headX = px
          headY = py
          hasHead = true
        }
        ctx.stroke()
      }

      // Luminous pen tip while drawing
      if (hasHead && progress > 0.005 && progress < 0.995) {
        ctx.globalAlpha = 1
        ctx.shadowBlur = 28
        ctx.fillStyle = '#fff0f2'
        ctx.beginPath()
        ctx.arc(headX, headY, Math.max(3.6, 5.4 * unit), 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.restore()
    }

    rafId = requestAnimationFrame(renderFrame)
    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
    }
  }, [])

  const submitPin = useCallback(
    (candidate: string) => {
      if (candidate === CORRECT_PIN) {
        setErrorMsg(null)
        setUnlocking(true)
        window.setTimeout(() => {
          onUnlock()
        }, 550)
      } else {
        setShaking(true)
        setErrorMsg('Mali yung date, mahal — clue: MMDD')
        window.setTimeout(() => {
          setShaking(false)
          setPin('')
        }, 520)
      }
    },
    [onUnlock],
  )

  const handleDigit = useCallback(
    (digit: string) => {
      if (unlocking || !heartDone) return
      setErrorMsg(null)
      setPin((prev) => {
        if (prev.length >= 4) return prev
        const next = prev + digit
        if (next.length === 4) {
          window.setTimeout(() => submitPin(next), 120)
        }
        return next
      })
    },
    [heartDone, submitPin, unlocking],
  )

  const handleDelete = useCallback(() => {
    if (unlocking) return
    setErrorMsg(null)
    setPin((prev) => prev.slice(0, -1))
  }, [unlocking])

  const handleReplay = useCallback(() => {
    progressRef.current = 0
    setHeartDone(false)
    setPin('')
    setErrorMsg(null)
  }, [])

  // Keyboard support (0-9 + Backspace) once heart animation finishes
  useEffect(() => {
    if (!heartDone || unlocking) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) {
        handleDigit(e.key)
      } else if (e.key === 'Backspace') {
        handleDelete()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleDelete, handleDigit, heartDone, unlocking])

  return (
    <div
      className={`fixed inset-0 z-50 flex h-[100svh] items-center justify-center overflow-hidden bg-[#050507] p-3 transition-opacity duration-500 ${
        unlocking ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
      role="dialog"
      aria-modal="true"
      aria-label="Enter our special date to unlock your Christmas tree"
    >
      {/* Full-screen glowing Python Turtle parametric heart */}
      <canvas ref={canvasRef} className="absolute inset-0 block h-full w-full" />

      {/* Glass PIN card revealed smoothly AFTER the heart finishes drawing */}
      <div
        className={`relative z-10 w-full max-w-[min(300px,92vw)] transition-all duration-700 ${
          heartDone
            ? 'pointer-events-auto translate-y-0 scale-100 opacity-100'
            : 'pointer-events-none translate-y-4 scale-95 opacity-0'
        }`}
      >
        <div
          className={`rounded-3xl border border-white/15 bg-[#0b0608]/80 p-5 text-center shadow-2xl backdrop-blur-xl transition-transform ${
            shaking ? 'animate-[pinShake_380ms_ease-in-out]' : ''
          }`}
        >
          <div className="mx-auto mb-2.5 flex h-9 w-9 items-center justify-center rounded-full bg-[#ff2a3c]/20 text-[#ff5c6a]">
            {unlocking ? <Heart className="h-4 w-4 fill-current" /> : <Lock className="h-4 w-4" />}
          </div>

          <h1 className="font-serif text-lg font-medium text-[#fff4f5]">
            TO: Ms.Gwen
          </h1>
          <p className="mt-1 text-xs text-[#d6b7ba]">
            HINT: COURTING
          </p>

          {/* 4-digit PIN dots */}
          <div className="mt-4 flex items-center justify-center gap-3" aria-label={`Entered ${pin.length} of 4 digits`}>
            {[0, 1, 2, 3].map((idx) => {
              const filled = idx < pin.length
              return (
                <span
                  key={idx}
                  className={`h-3.5 w-3.5 rounded-full border transition-all duration-150 ${
                    filled
                      ? 'scale-110 border-[#ff4a5a] bg-[#ff3b4d] shadow-[0_0_12px_rgba(255,59,77,0.75)]'
                      : 'border-white/30 bg-white/5'
                  }`}
                />
              )
            })}
          </div>

          <p className="mt-2.5 min-h-[16px] text-[11px] text-[#ff8892]">
            {errorMsg ?? 'Format: MMDD'}
          </p>

          {/* Touch & mouse keypad */}
          <div className="mt-3 grid grid-cols-3 gap-2">
            {KEYPAD.map((key) => {
              if (key === 'replay') {
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={handleReplay}
                    aria-label="Replay heart animation"
                    title="Replay heart"
                    className="flex h-11 cursor-pointer items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-[#d6b7ba] transition-colors hover:bg-white/12 hover:text-white active:scale-95"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                )
              }
              if (key === 'del') {
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={handleDelete}
                    aria-label="Delete digit"
                    className="flex h-11 cursor-pointer items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-[#d6b7ba] transition-colors hover:bg-white/12 hover:text-white active:scale-95"
                  >
                    <Delete className="h-4 w-4" />
                  </button>
                )
              }
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleDigit(key)}
                  className="flex h-11 cursor-pointer items-center justify-center rounded-2xl border border-white/10 bg-white/8 text-sm font-semibold text-white transition-all hover:bg-[#ff2a3c]/25 hover:border-[#ff4a5a]/50 active:scale-95"
                >
                  {key}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes pinShake {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-8px); }
          40% { transform: translateX(8px); }
          60% { transform: translateX(-6px); }
          80% { transform: translateX(6px); }
        }
      `}</style>
    </div>
  )
}
