import { useEffect, useState } from 'react'

interface Burst {
  id: number
  x: number
  y: number
  bits: Array<{ dx: number; dy: number; color: string; size: number; isHeart: boolean }>
}

const BURST_COLORS = ['#ffd978', '#ff6e82', '#fff4d4', '#f2a5b3']

export function ClickSparkleLayer() {
  const [bursts, setBursts] = useState<Burst[]>([])

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      const id = Date.now() + Math.random()
      const bits = Array.from({ length: 8 }, (_, idx) => {
        const angle = (idx / 8) * Math.PI * 2 + Math.random() * 0.45
        const dist = 22 + Math.random() * 28
        return {
          dx: Math.cos(angle) * dist,
          dy: Math.sin(angle) * dist - 6,
          color: BURST_COLORS[idx % BURST_COLORS.length],
          size: idx % 2 === 0 ? 7 : 5,
          isHeart: idx % 3 === 0,
        }
      })
      setBursts((prev) => [...prev.slice(-5), { id, x: e.clientX, y: e.clientY, bits }])
      window.setTimeout(() => {
        setBursts((prev) => prev.filter((b) => b.id !== id))
      }, 720)
    }

    window.addEventListener('pointerdown', onPointerDown)
    return () => window.removeEventListener('pointerdown', onPointerDown)
  }, [])

  if (bursts.length === 0) return null

  return (
    <div className="pointer-events-none fixed inset-0 z-[60] overflow-hidden" aria-hidden="true">
      {bursts.map((burst) =>
        burst.bits.map((bit, i) => (
          <span
            key={`${burst.id}-${i}`}
            className="animate-sparkle-burst fixed text-center leading-none"
            style={
              {
                left: burst.x,
                top: burst.y,
                color: bit.color,
                fontSize: `${bit.size + 4}px`,
                '--bx': `${bit.dx}px`,
                '--by': `${bit.dy}px`,
              } as React.CSSProperties
            }
          >
            {bit.isHeart ? '♥' : '•'}
          </span>
        )),
      )}
    </div>
  )
}
