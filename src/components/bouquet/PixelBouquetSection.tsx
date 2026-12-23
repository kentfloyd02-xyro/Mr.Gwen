import { useEffect, useRef, useState } from 'react'
import { ArrowUp, Download, Heart, RotateCcw } from 'lucide-react'
import bouquetSnowy from '../../assets/bouquet-snowy.jpg'
import bouquetSunset from '../../assets/bouquet-sunset.jpg'
import bouquetVelvet from '../../assets/bouquet-velvet.jpg'
import { BOUQUET_PALETTES } from '../../data/catalog'
import type { BouquetPaletteId, LoveNote } from '../../types/tree'

interface PixelBouquetSectionProps {
  palette: BouquetPaletteId
  note: LoveNote
  onPaletteChange: (palette: BouquetPaletteId) => void
  onOpenNote: () => void
  onBloomComplete?: () => void
}

const BOUQUET_SOURCES: Record<BouquetPaletteId, string> = {
  velvet: bouquetVelvet,
  snowy: bouquetSnowy,
  sunset: bouquetSunset,
}

/** Dramatic slithering snake formation animation (~5.4 seconds) */
const ASSEMBLE_DURATION_MS = 5400
/** Brief pause after arriving full-screen so you clearly see scattered particles first */
const INITIAL_HOLD_MS = 400

type AnimationStyle = 'snakes' | 'vortex' | 'cascade'

const PALETTE_ANIMATION: Record<BouquetPaletteId, AnimationStyle> = {
  velvet: 'snakes',
  snowy: 'vortex',
  sunset: 'cascade',
}

interface HdParticle {
  txNorm: number
  tyNorm: number
  sxNorm: number
  syNorm: number
  color: string
  stagger: number
  slitherAmp: number
  slitherFreq: number
  phase: number
  vortexAngle: number
  vortexRadius: number
}

function easeOutQuart(t: number): number {
  return 1 - Math.pow(1 - t, 4)
}

function boostColor(r: number, g: number, b: number): string {
  const avg = (r + g + b) / 3
  const sat = 1.2
  const lift = 1.06
  const nr = Math.min(255, Math.max(0, Math.round((avg + (r - avg) * sat) * lift)))
  const ng = Math.min(255, Math.max(0, Math.round((avg + (g - avg) * sat) * lift)))
  const nb = Math.min(255, Math.max(0, Math.round((avg + (b - avg) * sat) * lift)))
  return `rgb(${nr},${ng},${nb})`
}

/**
 * Samples a HIGH-DEFINITION dense grid (~10,000+ crisp micro-particles) directly from
 * the real bouquet photo so even made purely of particles, every single rose petal,
 * tulip, eucalyptus leaf, kraft paper fold, and satin ribbon bow reads like a PHOTO!
 */
function sampleHdBouquetParticles(img: HTMLImageElement): {
  particles: HdParticle[]
  cols: number
  rows: number
} {
  const cols = 128
  const rows = 166
  const off = document.createElement('canvas')
  off.width = cols
  off.height = rows
  const octx = off.getContext('2d')
  if (!octx) return { particles: [], cols, rows }

  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight)
  const boxRatio = cols / rows
  let dw = cols
  let dh = rows
  let ox = 0
  let oy = 0
  if (imgRatio > boxRatio) {
    dh = rows
    dw = dh * imgRatio
    ox = (cols - dw) / 2
  } else {
    dw = cols
    dh = dw / imgRatio
    oy = (rows - dh) / 2
  }
  octx.drawImage(img, ox, oy, dw, dh)

  const data = octx.getImageData(0, 0, cols, rows).data
  const particles: HdParticle[] = []

  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      const idx = (y * cols + x) * 4
      const r = data[idx]
      const g = data[idx + 1]
      const b = data[idx + 2]
      const lum = 0.299 * r + 0.587 * g + 0.114 * b
      // Strictly strip the dark obsidian-emerald backdrop so ONLY the bouquet exists!
      if (lum < 34 && g < 42 && r < 32 && b < 34) continue

      const s1 = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453
      const ra = s1 - Math.floor(s1)
      const s2 = Math.sin(x * 39.346 + y * 11.135) * 24634.6345
      const rb = s2 - Math.floor(s2)

      const dx = x / cols - 0.5
      const dy = y / rows - 0.5

      particles.push({
        txNorm: x / cols,
        tyNorm: y / rows,
        sxNorm: -0.06 + ra * 1.12,
        syNorm: -0.06 + rb * 1.12,
        color: boostColor(r, g, b),
        stagger: ra * 0.42,
        slitherAmp: (ra - 0.5) * 110,
        slitherFreq: 2.0 + rb * 2.2,
        phase: rb * Math.PI * 2,
        vortexAngle: Math.atan2(dy, dx) + (ra > 0.5 ? 2.4 : -2.4),
        vortexRadius: 0.4 + rb * 0.65,
      })
    }
  }

  return { particles, cols, rows }
}

export function PixelBouquetSection({
  palette,
  note,
  onPaletteChange,
  onOpenNote,
  onBloomComplete,
}: PixelBouquetSectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const inViewRef = useRef(false)
  const holdMsRef = useRef(0)
  const progressRef = useRef(0)
  const bloomNotifiedRef = useRef(false)
  const onBloomRef = useRef(onBloomComplete)
  const paletteRef = useRef(palette)

  const dataRef = useRef<{ particles: HdParticle[]; cols: number; rows: number }>({
    particles: [],
    cols: 128,
    rows: 166,
  })
  const [isComplete, setIsComplete] = useState(false)

  useEffect(() => {
    onBloomRef.current = onBloomComplete
  }, [onBloomComplete])

  // Load selected high-res bouquet & ALWAYS play a fresh animation on palette switch!
  useEffect(() => {
    paletteRef.current = palette
    let cancelled = false
    const img = new Image()
    img.onload = () => {
      if (cancelled) return
      dataRef.current = sampleHdBouquetParticles(img)
      holdMsRef.current = 0
      progressRef.current = 0
      bloomNotifiedRef.current = false
      setIsComplete(false)
    }
    img.src = BOUQUET_SOURCES[palette]
    return () => {
      cancelled = true
    }
  }, [palette])

  // Strict full-screen arrival trigger: NEVER starts while partially scrolled!
  useEffect(() => {
    const section = sectionRef.current
    if (!section) return

    const checkFullScreen = () => {
      const rect = section.getBoundingClientRect()
      const isFullyVisible = Math.abs(rect.top) <= Math.max(48, window.innerHeight * 0.08)
      if (isFullyVisible) {
        if (!inViewRef.current) {
          holdMsRef.current = 0
          progressRef.current = 0
          bloomNotifiedRef.current = false
          setIsComplete(false)
        }
        inViewRef.current = true
      } else if (rect.top > window.innerHeight * 0.2 || rect.bottom < window.innerHeight * 0.2) {
        inViewRef.current = false
        holdMsRef.current = 0
        progressRef.current = 0
        bloomNotifiedRef.current = false
        setIsComplete(false)
      }
    }

    checkFullScreen()
    window.addEventListener('scroll', checkFullScreen, { passive: true })
    window.addEventListener('resize', checkFullScreen)
    return () => {
      window.removeEventListener('scroll', checkFullScreen)
      window.removeEventListener('resize', checkFullScreen)
    }
  }, [])

  // Ultra-crisp 60fps micro-particle formation canvas (always animated!)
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
    let lastCompleteState = false
    const startTime = performance.now()

    const renderFrame = (now: number) => {
      rafId = requestAnimationFrame(renderFrame)
      const dtMs = Math.min(50, Math.max(1, now - lastTime))
      lastTime = now
      const elapsed = (now - startTime) / 1000

      if (inViewRef.current && dataRef.current.particles.length > 0) {
        if (holdMsRef.current < INITIAL_HOLD_MS) {
          holdMsRef.current += dtMs
        } else {
          progressRef.current = Math.min(1, progressRef.current + dtMs / ASSEMBLE_DURATION_MS)
        }
      }

      const progress = progressRef.current
      const completeNow = progress >= 0.96
      if (completeNow !== lastCompleteState) {
        lastCompleteState = completeNow
        setIsComplete(completeNow)
      }
      if (completeNow && !bloomNotifiedRef.current) {
        bloomNotifiedRef.current = true
        onBloomRef.current?.()
      }

      const vw = window.innerWidth
      const vh = window.innerHeight

      ctx.fillStyle = '#08110d'
      ctx.fillRect(0, 0, vw, vh)

      const bouquetH = Math.min(vh * 0.9, vw * 1.18, 860)
      const bouquetW = bouquetH * 0.77
      const bx = (vw - bouquetW) / 2
      const by = (vh - bouquetH) / 2 - vh * 0.01

      // Soft warm studio aura behind the gathered bouquet
      const auraAlpha = 0.06 + progress * 0.2
      const aura = ctx.createRadialGradient(
        vw / 2,
        vh * 0.46,
        24,
        vw / 2,
        vh * 0.46,
        Math.max(bouquetW, bouquetH) * 0.62,
      )
      aura.addColorStop(0, `rgba(232, 194, 118, ${auraAlpha})`)
      aura.addColorStop(0.55, `rgba(182, 110, 112, ${auraAlpha * 0.16})`)
      aura.addColorStop(1, 'rgba(8, 17, 13, 0)')
      ctx.fillStyle = aura
      ctx.fillRect(0, 0, vw, vh)

      const { particles, cols, rows } = dataRef.current
      const cellW = Math.max(1.5, bouquetW / cols)
      const cellH = Math.max(1.5, bouquetH / rows)
      const baseDot = Math.max(1.8, Math.min(cellW, cellH) * 0.94)
      const anim = PALETTE_ANIMATION[paletteRef.current]

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i]
        const localRaw = (progress - p.stagger) / (1 - p.stagger)
        const local = Math.min(1, Math.max(0, localRaw))
        const ease = easeOutQuart(local)
        const remaining = 1 - ease

        const tx = bx + p.txNorm * bouquetW
        const ty = by + p.tyNorm * bouquetH
        let px = tx
        let py = ty

        if (remaining > 0.002) {
          if (anim === 'snakes') {
            const sx = p.sxNorm * vw
            const sy = p.syNorm * vh
            const dx = tx - sx
            const dy = ty - sy
            const len = Math.max(1, Math.hypot(dx, dy))
            const perpX = -dy / len
            const perpY = dx / len
            const slither =
              Math.sin(ease * Math.PI * p.slitherFreq + p.phase) * p.slitherAmp * remaining
            px = sx + dx * ease + perpX * slither
            py = sy + dy * ease + perpY * slither
          } else if (anim === 'vortex') {
            const angle = p.vortexAngle + remaining * Math.PI * 2.1
            const dist = remaining * Math.min(vw, vh) * p.vortexRadius
            px = tx + Math.cos(angle) * dist
            py = ty + Math.sin(angle) * dist
          } else {
            const startX = tx + Math.sin(p.phase) * vw * 0.45
            const startY = ty - vh * (0.42 + (p.phase / (Math.PI * 2)) * 0.45)
            const sway = Math.sin(ease * Math.PI * 3 + p.phase) * 48 * remaining
            px = startX + (tx - startX) * ease + sway
            py = startY + (ty - startY) * ease
          }
        } else if (i % 7 === 0) {
          // Ultra-gentle breathing shimmer on select particles once locked into the sharp photo-like bouquet
          px += Math.sin(elapsed * 1.6 + p.phase) * 0.55
          py += Math.cos(elapsed * 1.3 + p.phase) * 0.55
        }

        const drawSize = baseDot * (1 + remaining * 0.85)
        ctx.fillStyle = p.color
        // Crisp tightly packed micro-squares when locked in -> photo-clear particle bouquet!
        ctx.fillRect(px - drawSize / 2, py - drawSize / 2, drawSize, drawSize)
      }
    }

    rafId = requestAnimationFrame(renderFrame)
    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
    }
  }, [])

  const handleReplay = () => {
    holdMsRef.current = 0
    progressRef.current = 0
    bloomNotifiedRef.current = false
    setIsComplete(false)
  }

  const handleDownloadBouquet = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const exportCanvas = document.createElement('canvas')
    exportCanvas.width = canvas.width
    exportCanvas.height = canvas.height
    const ctx = exportCanvas.getContext('2d')
    if (!ctx) return
    ctx.drawImage(canvas, 0, 0)
    const a = document.createElement('a')
    a.href = exportCanvas.toDataURL('image/png')
    a.download = `bouquet-${palette}.png`
    a.click()
  }

  return (
    <section
      id="pixel-bouquet"
      ref={sectionRef}
      aria-label="High-definition particle flower bouquet"
      className="relative h-[100svh] w-full overflow-hidden bg-[#08110d]"
    >
      <canvas
        ref={canvasRef}
        className="block h-full w-full"
        aria-label="Thousands of shimmering micro-particles forming a sharp flower bouquet"
      />

      <div
        className={`absolute right-0 bottom-[max(1rem,env(safe-area-inset-bottom))] left-0 flex justify-center px-3 transition-all duration-500 ${
          isComplete ? 'opacity-100' : 'opacity-75'
        }`}
      >
        <div className="glass-panel flex flex-wrap items-center justify-center gap-1.5 rounded-full px-3 py-1.5">
          {BOUQUET_PALETTES.map((opt) => {
            const active = palette === opt.id
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onPaletteChange(opt.id)}
                title={`${opt.label} (plays new animation)`}
                aria-label={`Switch bouquet to ${opt.label}`}
                className={`inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border transition-transform hover:scale-110 ${
                  active ? 'border-[var(--primary)] ring-2 ring-[var(--primary)]/50' : 'border-white/20'
                }`}
                style={{ backgroundColor: opt.swatch }}
              />
            )
          })}

          <span className="mx-1 h-4 w-px bg-[var(--border)]" />

          <button
            type="button"
            onClick={handleReplay}
            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full px-2.5 text-xs font-medium text-[var(--fg-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--fg)]"
            aria-label="Replay bouquet animation"
            title="Replay animation"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onOpenNote}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-[var(--primary)] px-3 text-xs font-semibold text-[var(--primary-fg)] hover:brightness-105"
          >
            <Heart className="h-3.5 w-3.5" />
            <span>Letter</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadBouquet}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-2.5 text-xs font-medium text-[var(--fg-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--fg)]"
            aria-label={`Save bouquet for ${note.to}`}
            title="Save bouquet PNG"
          >
            <Download className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full px-2.5 text-xs font-medium text-[var(--fg-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--fg)]"
            aria-label="Back to Christmas tree"
            title="Back to Christmas tree"
          >
            <ArrowUp className="h-3.5 w-3.5 text-[var(--primary)]" />
            <span>Tree</span>
          </button>
        </div>
      </div>
    </section>
  )
}
