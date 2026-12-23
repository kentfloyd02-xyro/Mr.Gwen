import type { BouquetPaletteId } from '../types/tree'

export const BOUQUET_WIDTH = 48
export const BOUQUET_HEIGHT = 54

export type PixelLayer =
  | 'stem'
  | 'leaf'
  | 'wrap'
  | 'flower'
  | 'accent'
  | 'ribbon'
  | 'sparkle'

export interface BouquetPixel {
  x: number
  y: number
  layer: PixelLayer
  /** Palette slot key resolved dynamically for Velvet / Snowy / Sunset themes */
  tone: string
  /** Target start threshold in [0..1] scroll progress */
  startAt: number
  /** Duration window in progress units */
  duration: number
  /** Starting scattered offset before assembly */
  scatterX: number
  scatterY: number
  /** Subtle deterministic twinkle phase */
  phase: number
}

export interface PaletteColors {
  [key: string]: string
}

export const BOUQUET_PALETTES_MAP: Record<BouquetPaletteId, PaletteColors> = {
  velvet: {
    stemDark: '#234a39',
    stemMid: '#31654d',
    leafDark: '#1f4d3b',
    leafMid: '#2e7256',
    leafLight: '#569c7a',
    leafFrost: '#88bea1',
    wrapBack: '#cbb396',
    wrapBackDark: '#ae9477',
    wrapMid: '#e8d7c1',
    wrapLight: '#f6ede0',
    wrapShade: '#cbb091',
    wrapFold: '#9d8267',
    roseDark: '#7d1e2f',
    roseMid: '#b52e46',
    roseBright: '#da4d63',
    roseHigh: '#f48fa0',
    peonyDark: '#9e3b56',
    peonyMid: '#cf647d',
    peonyLight: '#f1a9b8',
    tulipDark: '#b34c5e',
    tulipMid: '#df7b89',
    tulipLight: '#f9d2d8',
    breath: '#fff6e4',
    breathGold: '#f2cf7e',
    ribbonDark: '#7a1f30',
    ribbonMid: '#b83249',
    ribbonHigh: '#e47486',
    ribbonGold: '#e5bc65',
    sparkle: '#ffe394',
    heart: '#f06e85',
  },
  snowy: {
    stemDark: '#2d4b42',
    stemMid: '#3f685a',
    leafDark: '#2b5548',
    leafMid: '#447967',
    leafLight: '#73a895',
    leafFrost: '#b5d6c9',
    wrapBack: '#b9c4c8',
    wrapBackDark: '#97a5ab',
    wrapMid: '#dde3e5',
    wrapLight: '#f5f7f8',
    wrapShade: '#c3ccd0',
    wrapFold: '#8e9ba2',
    roseDark: '#b8b0a4',
    roseMid: '#ddd6ca',
    roseBright: '#f3efe7',
    roseHigh: '#ffffff',
    peonyDark: '#a7b8c9',
    peonyMid: '#cbd8e5',
    peonyLight: '#eef4f9',
    tulipDark: '#c5a8a8',
    tulipMid: '#e4cece',
    tulipLight: '#fbf3f2',
    breath: '#ffffff',
    breathGold: '#e8c97a',
    ribbonDark: '#8b6928',
    ribbonMid: '#c89b44',
    ribbonHigh: '#f0d285',
    ribbonGold: '#f7e4b0',
    sparkle: '#e8f5ff',
    heart: '#e6b875',
  },
  sunset: {
    stemDark: '#2a4738',
    stemMid: '#3b634a',
    leafDark: '#284d3b',
    leafMid: '#437557',
    leafLight: '#6ca17b',
    leafFrost: '#9bc29e',
    wrapBack: '#d6a997',
    wrapBackDark: '#b88673',
    wrapMid: '#f2d3c4',
    wrapLight: '#fcebe2',
    wrapShade: '#dfb29e',
    wrapFold: '#a67461',
    roseDark: '#a93b37',
    roseMid: '#d96350',
    roseBright: '#f09070',
    roseHigh: '#ffcca8',
    peonyDark: '#b85060',
    peonyMid: '#e47f86',
    peonyLight: '#fac4be',
    tulipDark: '#c46f38',
    tulipMid: '#eba05a',
    tulipLight: '#ffe0a3',
    breath: '#fff6e0',
    breathGold: '#ffd36e',
    ribbonDark: '#8f3a43',
    ribbonMid: '#cc6266',
    ribbonHigh: '#f2a4a2',
    ribbonGold: '#f3c86f',
    sparkle: '#ffe099',
    heart: '#ff8a80',
  },
}

function hash(x: number, y: number, seed = 1): number {
  const s = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123
  return s - Math.floor(s)
}

/**
 * Generates a balanced, multi-layered 48×54 pixel-art bouquet grid once.
 * Each pixel stores its semantic layer, palette key, scroll-assembly timing,
 * and gentle scattered start offset.
 */
export function buildBouquetPixels(): BouquetPixel[] {
  const grid = new Map<string, { x: number; y: number; layer: PixelLayer; tone: string; priority: number }>()

  const put = (x: number, y: number, layer: PixelLayer, tone: string, priority: number) => {
    const ix = Math.round(x)
    const iy = Math.round(y)
    if (ix < 0 || ix >= BOUQUET_WIDTH || iy < 0 || iy >= BOUQUET_HEIGHT) return
    const key = `${ix},${iy}`
    const existing = grid.get(key)
    if (!existing || priority >= existing.priority) {
      grid.set(key, { x: ix, y: iy, layer, tone, priority })
    }
  }

  const drawDisc = (
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    layer: PixelLayer,
    tone: string,
    priority: number,
  ) => {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x - cx) / rx
        const dy = (y - cy) / ry
        if (dx * dx + dy * dy <= 1.0) {
          put(x, y, layer, tone, priority)
        }
      }
    }
  }

  // 1) Stems fanning down from the ribbon waist to the bottom edge
  const stemEnds = [18, 20, 22, 24, 26, 28, 30]
  stemEnds.forEach((sx, idx) => {
    const topX = 16 + idx * 2.6
    for (let y = 34; y <= 49; y++) {
      const t = (y - 34) / 15
      const x = topX * (1 - t) + sx * t
      put(x, y, 'stem', idx % 2 === 0 ? 'stemDark' : 'stemMid', 5)
    }
  })

  // 2) Back layer of wrapping paper fan (behind flowers)
  for (let y = 9; y <= 34; y++) {
    const t = (y - 9) / 25
    const halfWidth = 17.5 * (1 - t * 0.72) + 1.8
    // Gentle double-scalloped paper peak silhouette
    const peakCut = Math.abs(Math.sin(t * 2.5)) * 1.1
    for (let x = Math.floor(24 - halfWidth); x <= Math.ceil(24 + halfWidth); x++) {
      const dist = Math.abs(x - 24)
      if (y < 14 && dist < 5 - (y - 9) * 0.8) continue
      const isEdge = dist >= halfWidth - 1.2 || y <= 11 + peakCut * 0.4
      put(
        x,
        y,
        'wrap',
        isEdge ? 'wrapBackDark' : dist > halfWidth * 0.65 ? 'wrapBack' : 'wrapBackDark',
        10,
      )
    }
  }
  // Upper pointed tissue corners left & right
  drawDisc(12, 13, 4.5, 4.5, 'wrap', 'wrapBack', 11)
  drawDisc(36, 13, 4.5, 4.5, 'wrap', 'wrapBack', 11)
  drawDisc(24, 10, 5.2, 3.6, 'wrap', 'wrapLight', 11)

  // 3) Lush eucalyptus & pine sprigs peeking behind & around the blooms
  const drawSprig = (x0: number, y0: number, dx: number, dy: number, steps: number) => {
    for (let i = 0; i <= steps; i++) {
      const px = x0 + dx * i
      const py = y0 + dy * i
      put(px, py, 'leaf', 'leafDark', 20)
      if (i > 1 && i % 2 === 0) {
        const perpX = -dy
        const perpY = dx
        put(px + perpX * 1.3, py + perpY * 1.3, 'leaf', 'leafMid', 21)
        put(px + perpX * 2.1, py + perpY * 2.1, 'leaf', 'leafLight', 21)
        put(px - perpX * 1.3, py - perpY * 1.3, 'leaf', 'leafMid', 21)
        if (i === steps - 1) {
          put(px + perpX * 2.6, py + perpY * 2.6, 'leaf', 'leafFrost', 22)
        }
      }
    }
  }
  drawSprig(20, 26, -0.78, -0.72, 16)
  drawSprig(28, 26, 0.78, -0.72, 16)
  drawSprig(16, 25, -0.95, -0.25, 11)
  drawSprig(32, 25, 0.95, -0.25, 11)
  drawSprig(23, 24, -0.35, -0.95, 16)
  drawSprig(25, 24, 0.35, -0.95, 16)
  drawSprig(19, 27, -0.5, -0.88, 12)
  drawSprig(29, 27, 0.5, -0.88, 12)

  // Lush foliage bed under flowers
  drawDisc(24, 23, 13.5, 7.8, 'leaf', 'leafDark', 18)
  drawDisc(16, 23, 5.2, 4.2, 'leaf', 'leafMid', 19)
  drawDisc(32, 23, 5.2, 4.2, 'leaf', 'leafMid', 19)
  drawDisc(24, 15, 6.2, 4.2, 'leaf', 'leafMid', 19)

  // 4) Hand-crafted multi-shade Pixel Roses
  const drawRose = (
    cx: number,
    cy: number,
    r: number,
    dark: string,
    mid: string,
    bright: string,
    high: string,
    basePriority: number,
  ) => {
    for (let y = cy - r; y <= cy + r; y++) {
      for (let x = cx - r; x <= cx + r; x++) {
        const dx = x - cx
        const dy = y - cy
        const d = Math.hypot(dx, dy)
        if (d > r + 0.15) continue
        // Ruffled petal edge modulation
        const ang = Math.atan2(dy, dx)
        const ruffle = Math.sin(ang * 5) * 0.25
        if (d > r + ruffle) continue

        let tone = mid
        if (d > r - 0.85) tone = dark
        else if (d < r * 0.42) tone = dy < 0 ? high : dark
        else if ((dx + dy) < -0.2 && d < r * 0.78) tone = bright
        else if (Math.sin(ang * 3 + d * 1.4) > 0.45) tone = high
        else if (dy > r * 0.35) tone = dark
        put(x, y, 'flower', tone, basePriority)
      }
    }
    // Crisp center swirl pixel
    put(cx, cy, 'flower', high, basePriority + 1)
    put(cx + 1, cy, 'flower', dark, basePriority + 1)
    put(cx, cy + 1, 'flower', dark, basePriority + 1)
  }

  // Secondary peony/tulip flank blooms
  drawRose(15, 22, 3.6, 'tulipDark', 'tulipMid', 'tulipLight', 'breath', 30)
  drawRose(33, 22, 3.6, 'tulipDark', 'tulipMid', 'tulipLight', 'breath', 30)
  drawRose(19, 14, 3.5, 'peonyDark', 'peonyMid', 'peonyLight', 'breath', 31)
  drawRose(29, 14, 3.5, 'peonyDark', 'peonyMid', 'peonyLight', 'breath', 31)

  // Hero velvet roses arranged in a balanced romantic dome
  drawRose(24, 15, 4.1, 'roseDark', 'roseMid', 'roseBright', 'roseHigh', 35)
  drawRose(19, 20, 4.2, 'roseDark', 'roseMid', 'roseBright', 'roseHigh', 36)
  drawRose(29, 20, 4.2, 'roseDark', 'roseMid', 'roseBright', 'roseHigh', 36)
  drawRose(24, 24, 4.4, 'roseDark', 'roseMid', 'roseBright', 'roseHigh', 38)
  drawRose(14, 27, 3.2, 'peonyDark', 'peonyMid', 'peonyLight', 'breath', 34)
  drawRose(34, 27, 3.2, 'peonyDark', 'peonyMid', 'peonyLight', 'breath', 34)

  // Delicate Baby's Breath clusters between petals
  const breathSpots: [number, number, boolean][] = [
    [13, 17, false], [14, 18, true], [12, 20, false],
    [35, 17, false], [34, 18, true], [36, 20, false],
    [22, 11, true], [26, 11, false], [24, 9, true],
    [16, 16, false], [32, 16, false],
    [11, 24, false], [37, 24, false],
    [17, 25, true], [31, 25, true],
    [22, 18, true], [26, 18, false],
    [21, 28, false], [27, 28, false],
  ]
  breathSpots.forEach(([bx, by, isGold]) => {
    put(bx, by, 'accent', isGold ? 'breathGold' : 'breath', 42)
  })

  // 5) Front folded wrapping paper cone overlapping lower petals
  for (let y = 27; y <= 46; y++) {
    const t = (y - 27) / 19
    // Pinches sharply at the ribbon waist (y=36), then flares softly below
    const halfWidth =
      y <= 36
        ? 14.5 * (1 - ((y - 27) / 9) * 0.72)
        : 4.1 + ((y - 36) / 10) * 4.4

    for (let x = Math.floor(24 - halfWidth); x <= Math.ceil(24 + halfWidth); x++) {
      const dx = x - 24
      // Gentle V-collar dip right below the hero center rose
      if (y < 30 && Math.abs(dx) < (30 - y) * 1.4) continue
      let tone = 'wrapMid'
      if (Math.abs(dx) > halfWidth - 1.1) tone = 'wrapFold'
      else if (dx < -1.5 && t < 0.75) tone = 'wrapLight'
      else if (dx > 2.2) tone = 'wrapShade'
      // Diagonal overlapping fold seam line
      if (y >= 29 && y <= 36 && Math.abs(dx - (34 - y) * 0.5) < 0.85) tone = 'wrapFold'
      if (y === 46 && (x + y) % 2 === 0) continue
      put(x, y, 'wrap', tone, 50)
    }
  }

  // 6) Satin Ribbon Bow tied at the waist (y = 35..37) + trailing tails
  for (let x = 20; x <= 28; x++) {
    put(x, 35, 'ribbon', x === 24 ? 'ribbonGold' : 'ribbonMid', 62)
    put(x, 36, 'ribbon', x === 24 ? 'ribbonHigh' : 'ribbonDark', 62)
    put(x, 37, 'ribbon', 'ribbonDark', 61)
  }
  // Left & Right plump bow loops
  const drawBowLoop = (sign: -1 | 1) => {
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = 1; dx <= 6; dx++) {
        const px = 24 + sign * dx
        const py = 36 + dy
        const isEdge = Math.abs(dy) === 2 || dx === 6
        if (dx === 6 && Math.abs(dy) === 2) continue
        if (dx === 3 && dy === 0) continue // tiny hollow inner crease
        put(
          px,
          py,
          'ribbon',
          isEdge ? 'ribbonDark' : dy < 0 ? 'ribbonHigh' : 'ribbonMid',
          63,
        )
      }
    }
  }
  drawBowLoop(-1)
  drawBowLoop(1)
  // Center satin knot
  drawDisc(24, 36, 1.5, 1.5, 'ribbon', 'ribbonMid', 65)
  put(24, 35, 'ribbon', 'ribbonGold', 66)

  // Trailing ribbon tails flowing down smoothly
  for (let i = 0; i <= 7; i++) {
    const py = 38 + i
    const lx = 22.5 - i * 0.55
    const rx = 25.5 + i * 0.55
    put(lx, py, 'ribbon', i < 2 ? 'ribbonDark' : 'ribbonMid', 64)
    put(lx + 1, py, 'ribbon', i % 3 === 0 ? 'ribbonHigh' : 'ribbonMid', 64)
    put(rx, py, 'ribbon', i < 2 ? 'ribbonDark' : 'ribbonMid', 64)
    put(rx - 1, py, 'ribbon', i % 3 === 0 ? 'ribbonHigh' : 'ribbonMid', 64)
  }

  // 7) Subtle floating pixel sparkles & tiny heart charm above the bouquet
  const sparkles: [number, number, string][] = [
    [9, 10, 'sparkle'],
    [39, 9, 'sparkle'],
    [6, 22, 'sparkle'],
    [42, 23, 'sparkle'],
    [24, 4, 'heart'],
    [23, 3, 'heart'],
    [25, 3, 'heart'],
    [22, 4, 'heart'],
    [26, 4, 'heart'],
    [23, 5, 'heart'],
    [25, 5, 'heart'],
    [24, 5, 'heart'],
    [24, 6, 'heart'],
    [15, 7, 'sparkle'],
    [33, 7, 'sparkle'],
  ]
  sparkles.forEach(([sx, sy, tone]) => put(sx, sy, 'sparkle', tone, 70))

  // Convert map to choreographed pixel list with deterministic start windows & scatter offsets
  const pixels: BouquetPixel[] = []
  grid.forEach((cell) => {
    const rndA = hash(cell.x, cell.y, 3)
    const rndB = hash(cell.x, cell.y, 11)
    const distFromCenter = Math.hypot(cell.x - 24, cell.y - 24) / 28

    let baseStart = 0
    let duration = 0.22
    if (cell.layer === 'stem') {
      baseStart = 0.04 + ((49 - cell.y) / 16) * 0.14
      duration = 0.18
    } else if (cell.layer === 'leaf') {
      baseStart = 0.12 + distFromCenter * 0.18 + rndA * 0.06
      duration = 0.2
    } else if (cell.layer === 'wrap') {
      baseStart = 0.3 + ((46 - cell.y) / 36) * 0.22 + rndA * 0.05
      duration = 0.2
    } else if (cell.layer === 'flower') {
      baseStart = 0.48 + distFromCenter * 0.24 + rndA * 0.07
      duration = 0.18
    } else if (cell.layer === 'accent') {
      baseStart = 0.64 + rndA * 0.16
      duration = 0.16
    } else if (cell.layer === 'ribbon') {
      baseStart = 0.72 + (Math.abs(cell.x - 24) / 10) * 0.12 + rndA * 0.04
      duration = 0.16
    } else {
      baseStart = 0.8 + rndA * 0.1
      duration = 0.14
    }

    const angle = Math.atan2(cell.y - 25, cell.x - 24) + (rndA - 0.5) * 0.9
    const radius = 14 + rndB * 22
    pixels.push({
      x: cell.x,
      y: cell.y,
      layer: cell.layer,
      tone: cell.tone,
      startAt: Math.min(0.86, baseStart),
      duration,
      scatterX: Math.cos(angle) * radius,
      scatterY: Math.sin(angle) * radius - 8,
      phase: rndA * Math.PI * 2,
    })
  })

  // Sort draw order so foreground wraps & bows always render crisply on top
  const layerOrder: Record<PixelLayer, number> = {
    stem: 1,
    wrap: 2,
    leaf: 3,
    flower: 4,
    accent: 5,
    ribbon: 6,
    sparkle: 7,
  }
  pixels.sort((a, b) => {
    // Back wrap sits behind leaves; front wrap sits above stems/flower base
    const aWrapFront = a.layer === 'wrap' && a.y >= 27 ? 4.5 : layerOrder[a.layer]
    const bWrapFront = b.layer === 'wrap' && b.y >= 27 ? 4.5 : layerOrder[b.layer]
    return aWrapFront - bWrapFront
  })

  return pixels
}
