import type {
  BouquetPaletteId,
  GiftThemeId,
  LightAnimationId,
  LightingMode,
  LoveNote,
  OrnamentKind,
  OrnamentSize,
  TopperKind,
  TreeColorId,
  TreeDecoration,
  TreeStyleId,
} from '../types/tree'

export interface OrnamentOption {
  id: OrnamentKind
  label: string
  shortLabel: string
  defaultColor: string
}

export const ORNAMENT_OPTIONS: OrnamentOption[] = [
  { id: 'bauble', label: 'Glass Bauble', shortLabel: 'Bauble', defaultColor: '#c84b59' },
  { id: 'bow', label: 'Velvet Bow', shortLabel: 'Bow', defaultColor: '#b93847' },
  { id: 'star', label: 'Gold Star', shortLabel: 'Star', defaultColor: '#e2b75b' },
  { id: 'bell', label: 'Sleigh Bell', shortLabel: 'Bell', defaultColor: '#d9a44a' },
  { id: 'snowflake', label: 'Frost Snowflake', shortLabel: 'Flake', defaultColor: '#e7f0f5' },
  { id: 'candy', label: 'Candy Cane', shortLabel: 'Candy', defaultColor: '#cf3e4e' },
]

export interface ColorSwatch {
  name: string
  hex: string
}

export const ORNAMENT_COLORS: ColorSwatch[] = [
  { name: 'Velvet Red', hex: '#c84b59' },
  { name: 'Champagne', hex: '#e2b75b' },
  { name: 'Rose Quartz', hex: '#e396a2' },
  { name: 'Pearl Ivory', hex: '#f4efe4' },
  { name: 'Pine Emerald', hex: '#2e8564' },
  { name: 'Frost Blue', hex: '#8fbcd4' },
  { name: 'Copper Glow', hex: '#cf7d4d' },
  { name: 'Plum Velvet', hex: '#7a4968' },
]

export const ORNAMENT_SIZES: { id: OrnamentSize; label: string; scale: number }[] = [
  { id: 'sm', label: 'Small', scale: 0.78 },
  { id: 'md', label: 'Medium', scale: 1.02 },
]

export const TOPPER_OPTIONS: { id: TopperKind; label: string }[] = [
  { id: 'star', label: 'Star' },
  { id: 'heart', label: 'Heart' },
  { id: 'bow', label: 'Bow' },
  { id: 'snowflake', label: 'Snowflake' },
  { id: 'crown', label: 'Crown' },
]

export const TOPPER_COLORS: { name: string; hex: string }[] = [
  { name: 'Gold', hex: '#f2ca70' },
  { name: 'Rose Gold', hex: '#e6a5a8' },
  { name: 'Pearl White', hex: '#f7f3eb' },
  { name: 'Velvet Red', hex: '#c84b59' },
  { name: 'Ice Blue', hex: '#9ed2ec' },
]

export const LIGHTING_OPTIONS: { id: LightingMode; label: string; dot: string }[] = [
  { id: 'warm', label: 'Warm Gold', dot: '#f3cb72' },
  { id: 'rose', label: 'Soft Rose', dot: '#f1a7b5' },
  { id: 'multicolor', label: 'Festive', dot: '#7be0a8' },
  { id: 'off', label: 'Off', dot: '#6d7771' },
]

export const LIGHT_ANIMATION_OPTIONS: { id: LightAnimationId; label: string }[] = [
  { id: 'twinkle', label: 'Twinkle' },
  { id: 'breathing', label: 'Breathing' },
  { id: 'wave', label: 'Spiral Wave' },
  { id: 'chase', label: 'Chase' },
  { id: 'sparkle', label: 'Sparkle' },
  { id: 'steady', label: 'Steady' },
]

export const BOUQUET_PALETTES: { id: BouquetPaletteId; label: string; swatch: string }[] = [
  { id: 'velvet', label: 'Velvet Rose', swatch: '#c94356' },
  { id: 'snowy', label: 'Snowy White', swatch: '#ebe7de' },
  { id: 'sunset', label: 'Sunset Peony', swatch: '#e58e7b' },
]

export const TREE_STYLE_OPTIONS: {
  id: TreeStyleId
  label: string
  desc: string
  radiusScale: number
  tiers: number
}[] = [
  { id: 'classic', label: 'Classic Fir', desc: 'Balanced 8 tiers', radiusScale: 1.0, tiers: 8 },
  { id: 'slim', label: 'Slim Alpine', desc: 'Modern narrow', radiusScale: 0.82, tiers: 10 },
  { id: 'full', label: 'Full Spruce', desc: 'Cozy & lush', radiusScale: 1.14, tiers: 9 },
]

export const TREE_COLOR_OPTIONS: {
  id: TreeColorId
  label: string
  swatch: string
  darkShades: [string, string, string, string, string]
  lightShades: [string, string, string, string, string]
}[] = [
  {
    id: 'pine',
    label: 'Nordic Pine',
    swatch: '#1d4f3c',
    darkShades: ['#143b2d', '#184434', '#1d4f3c', '#235c46', '#2c6850'],
    lightShades: ['#1f503e', '#265c47', '#2c6850', '#347459', '#dfe9e2'],
  },
  {
    id: 'frost',
    label: 'Snowy Frost',
    swatch: '#dce6e9',
    darkShades: ['#b8cad0', '#c7d6db', '#d5e2e6', '#e4eef0', '#f4f8f9'],
    lightShades: ['#c0d0d6', '#cfdde1', '#dde8ec', '#ebf2f4', '#ffffff'],
  },
  {
    id: 'emerald',
    label: 'Deep Emerald',
    swatch: '#0f5c4e',
    darkShades: ['#09362e', '#0c4339', '#0f5145', '#136051', '#1c7765'],
    lightShades: ['#0e473d', '#13574b', '#186859', '#1f7867', '#2c8d7a'],
  },
  {
    id: 'blush',
    label: 'Blush Sakura',
    swatch: '#e5bcc6',
    darkShades: ['#8d5563', '#a66877', '#be7d8c', '#d59aa7', '#ecc6cf'],
    lightShades: ['#ad6b7b', '#c28190', '#d59ba9', '#e5b8c3', '#f5dce2'],
  },
  {
    id: 'gold',
    label: 'Champagne',
    swatch: '#d6be8a',
    darkShades: ['#6b5a36', '#836f45', '#9d8655', '#b89f69', '#dcc696'],
    lightShades: ['#8c7648', '#a38b59', '#b8a06d', '#ceb885', '#e9d8ae'],
  },
]

export interface GiftBoxPreset {
  x: number
  z: number
  w: number
  h: number
  d: number
  box: string
  rib: string
  rot: number
}

export const GIFT_THEME_OPTIONS: {
  id: GiftThemeId
  label: string
  swatch: string
  boxes: GiftBoxPreset[]
}[] = [
  {
    id: 'velvet',
    label: 'Velvet Red',
    swatch: '#a93848',
    boxes: [
      { x: 1.02, z: 0.96, w: 0.62, h: 0.42, d: 0.56, box: '#a93848', rib: '#e4be6a', rot: 0.35 },
      { x: -1.1, z: 0.78, w: 0.56, h: 0.52, d: 0.56, box: '#f0e8da', rib: '#b83f4e', rot: -0.45 },
      { x: 0.2, z: 1.38, w: 0.72, h: 0.3, d: 0.48, box: '#2a5e4a', rib: '#e2b75b', rot: 0.14 },
      { x: -0.78, z: -1.06, w: 0.68, h: 0.44, d: 0.54, box: '#cfa254', rib: '#fff6e6', rot: 0.6 },
      { x: 0.98, z: -0.94, w: 0.52, h: 0.38, d: 0.52, box: '#b76c77', rib: '#f5e6ca', rot: -0.22 },
      { x: -1.5, z: -0.1, w: 0.44, h: 0.34, d: 0.44, box: '#d8cfc0', rib: '#285644', rot: 0.85 },
    ],
  },
  {
    id: 'ivory',
    label: 'Ivory Gold',
    swatch: '#efe8da',
    boxes: [
      { x: 1.02, z: 0.96, w: 0.64, h: 0.44, d: 0.56, box: '#f4eee2', rib: '#d4ad5c', rot: 0.35 },
      { x: -1.1, z: 0.78, w: 0.56, h: 0.54, d: 0.56, box: '#d9b56a', rib: '#fffaf0', rot: -0.45 },
      { x: 0.2, z: 1.38, w: 0.74, h: 0.3, d: 0.48, box: '#e6ded0', rib: '#b79246', rot: 0.14 },
      { x: -0.78, z: -1.06, w: 0.68, h: 0.42, d: 0.54, box: '#fbf6ec', rib: '#c9a152', rot: 0.6 },
      { x: 0.98, z: -0.94, w: 0.52, h: 0.4, d: 0.52, box: '#c4b8a6', rib: '#f7efd8', rot: -0.22 },
      { x: -1.5, z: -0.1, w: 0.44, h: 0.34, d: 0.44, box: '#e8d7b6', rib: '#9e7c36', rot: 0.85 },
    ],
  },
  {
    id: 'pastel',
    label: 'Blush Rose',
    swatch: '#e5a4b4',
    boxes: [
      { x: 1.02, z: 0.96, w: 0.62, h: 0.42, d: 0.56, box: '#df9bab', rib: '#fff4f6', rot: 0.35 },
      { x: -1.1, z: 0.78, w: 0.56, h: 0.52, d: 0.56, box: '#f7e6ea', rib: '#c96f86', rot: -0.45 },
      { x: 0.2, z: 1.38, w: 0.72, h: 0.32, d: 0.48, box: '#e6c6b8', rib: '#f3d18d', rot: 0.14 },
      { x: -0.78, z: -1.06, w: 0.68, h: 0.44, d: 0.54, box: '#c98899', rib: '#fff3e8', rot: 0.6 },
      { x: 0.98, z: -0.94, w: 0.52, h: 0.38, d: 0.52, box: '#f2dfe3', rib: '#d9a468', rot: -0.22 },
      { x: -1.5, z: -0.1, w: 0.44, h: 0.34, d: 0.44, box: '#d9b4be', rib: '#9e5d70', rot: 0.85 },
    ],
  },
  {
    id: 'emerald',
    label: 'Pine & Gold',
    swatch: '#23614a',
    boxes: [
      { x: 1.02, z: 0.96, w: 0.62, h: 0.42, d: 0.56, box: '#1e5742', rib: '#e4be6a', rot: 0.35 },
      { x: -1.1, z: 0.78, w: 0.56, h: 0.52, d: 0.56, box: '#163c2e', rib: '#f5e6ca', rot: -0.45 },
      { x: 0.2, z: 1.38, w: 0.72, h: 0.3, d: 0.48, box: '#36755b', rib: '#e2b75b', rot: 0.14 },
      { x: -0.78, z: -1.06, w: 0.68, h: 0.44, d: 0.54, box: '#c9a152', rib: '#163c2e', rot: 0.6 },
      { x: 0.98, z: -0.94, w: 0.52, h: 0.38, d: 0.52, box: '#2a664f', rib: '#e9c878', rot: -0.22 },
      { x: -1.5, z: -0.1, w: 0.44, h: 0.34, d: 0.44, box: '#d8d0c0', rib: '#1d4f3c', rot: 0.85 },
    ],
  },
  {
    id: 'none',
    label: 'No Gifts',
    swatch: '#4a544e',
    boxes: [],
  },
]

export const DEFAULT_LOVE_NOTE: LoveNote = {
  to: 'Ms.Gwen',
  from: 'Mr.Kent',
  title: 'Bawi',
  message:
    "Sana makabawi me sa simpleng gawa ko na 'to alam kung malaki kasalanan ko sa'yo, at sana mapatawad mo ako. Sorry kung mas'yado akong pasaway sa'yo at ako ang dahilan ng sakit ng ulo mo(minsan). pero tulog ka ngayon kase masakit ulo mo ako rin ba dahilan n'yan? ayos ahhhh. wala na ako masabi di naman me sweet basta MAHAL NA MAHAL KITA MWAA!!!",
}

/**
 * Single source of truth for the tree's outer silhouette radius at world height y.
 * Shared by the 3D tree builder, fairy lights, garland, raycast cone, and starter decorations.
 */
export const TREE_BASE_Y = 0.88
export const TREE_TOP_Y = 4.78
export const TREE_BASE_RADIUS = 1.98
export const TREE_TOP_RADIUS = 0.14

/**
 * Exact spiral gold garland wire ("dilaw na line") parameters.
 * Shared by the 3D garland tube, starter decorations, and click snap-to-line placement
 * so every ornament and mini Polaroid literally clips onto the yellow wire!
 */
export const GARLAND_TURNS = 4.6
export const GARLAND_START_Y = TREE_BASE_Y + 0.16
export const GARLAND_END_Y = TREE_TOP_Y - 0.22
export const GARLAND_RADIUS_OFFSET = 0.036

export function getTreeSurfaceRadius(y: number): number {
  const t = Math.min(1, Math.max(0, (y - TREE_BASE_Y) / (TREE_TOP_Y - TREE_BASE_Y)))
  return TREE_BASE_RADIUS + (TREE_TOP_RADIUS - TREE_BASE_RADIUS) * t
}

export function getTreeStyleScale(style: TreeStyleId = 'classic'): number {
  return TREE_STYLE_OPTIONS.find((s) => s.id === style)?.radiusScale ?? 1.0
}

/**
 * Generates 5 harmonious shaded foliage tones (dark core -> bright sunlit needle tips)
 * from any user-chosen custom hex color.
 */
export function buildShadesFromHex(hex: string): [string, string, string, string, string] {
  const clean = hex.replace('#', '')
  const num = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16)
  const r = Number.isNaN(num) ? 29 : (num >> 16) & 255
  const g = Number.isNaN(num) ? 79 : (num >> 8) & 255
  const b = Number.isNaN(num) ? 60 : num & 255

  const shade = (factor: number, lift = 0) => {
    const cr = Math.min(255, Math.max(0, Math.round(r * factor + lift)))
    const cg = Math.min(255, Math.max(0, Math.round(g * factor + lift)))
    const cb = Math.min(255, Math.max(0, Math.round(b * factor + lift)))
    return `#${cr.toString(16).padStart(2, '0')}${cg.toString(16).padStart(2, '0')}${cb.toString(16).padStart(2, '0')}`
  }

  return [shade(0.56), shade(0.76), shade(0.95), shade(1.08, 12), shade(1.16, 36)]
}

/**
 * Compute an exact point directly on the spiral gold garland wire for t in [0..1]
 * matching the active tree style's outer radius scale so ornaments & Polaroids NEVER clip!
 */
export function getGarlandPoint(
  t: number,
  styleScale = 1.0,
): {
  position: { x: number; y: number; z: number }
  normal: { x: number; y: number; z: number }
  angle: number
  t: number
} {
  const clamped = Math.min(1, Math.max(0, t))
  const yBase = GARLAND_START_Y + clamped * (GARLAND_END_Y - GARLAND_START_Y)
  const angle = clamped * Math.PI * 2 * GARLAND_TURNS
  const swag = Math.sin(angle * 4) * 0.032
  const y = yBase + swag
  const r = getTreeSurfaceRadius(y) * styleScale + GARLAND_RADIUS_OFFSET + 0.08
  return {
    position: {
      x: Math.cos(angle) * r,
      y,
      z: Math.sin(angle) * r,
    },
    normal: {
      x: Math.cos(angle),
      y: 0.28,
      z: Math.sin(angle),
    },
    angle,
    t: clamped,
  }
}

export function getDecorationRadius(
  category: 'ornament' | 'photo',
  size: OrnamentSize,
): number {
  if (category === 'photo') {
    return size === 'sm' ? 0.25 : 0.33
  }
  return size === 'sm' ? 0.14 : 0.19
}

/**
 * Snap a 3D hit coordinate strictly onto the nearest point on the yellow spiral garland wire
 * matching the active tree style scale.
 */
export function snapPointToTreeLine(
  point: { x: number; y: number; z: number },
  _category: 'ornament' | 'photo',
  styleScale = 1.0,
): {
  position: { x: number; y: number; z: number }
  normal: { x: number; y: number; z: number }
  t: number
} {
  const samples = 360
  let bestT = 0.25
  let bestDistSq = Infinity
  for (let i = 4; i <= samples - 14; i++) {
    const t = i / samples
    const gp = getGarlandPoint(t, styleScale)
    const dx = point.x - gp.position.x
    const dy = point.y - gp.position.y
    const dz = point.z - gp.position.z
    const distSq = dx * dx + dy * dy + dz * dz
    if (distSq < bestDistSq) {
      bestDistSq = distSq
      bestT = t
    }
  }
  const snapped = getGarlandPoint(bestT, styleScale)
  return {
    position: snapped.position,
    normal: snapped.normal,
    t: snapped.t,
  }
}

/**
 * Returns true if placing an ornament/photo at `candidate` overlaps any existing decoration.
 */
export function hasDecorationOverlap(
  candidate: { x: number; y: number; z: number },
  category: 'ornament' | 'photo',
  size: OrnamentSize,
  existing: TreeDecoration[],
  ignoreId?: string,
): boolean {
  const candR = getDecorationRadius(category, size)
  const minGap = 0.04
  // Compare visual hanging centers (slightly below the wire hook)
  const candCY = candidate.y - (category === 'photo' ? 0.26 : 0.14)
  for (const dec of existing) {
    if (ignoreId && dec.id === ignoreId) continue
    const otherR = getDecorationRadius(dec.category, dec.size)
    const otherCY = dec.position.y - (dec.category === 'photo' ? 0.26 : 0.14)
    const dx = candidate.x - dec.position.x
    const dy = candCY - otherCY
    const dz = candidate.z - dec.position.z
    const dist = Math.hypot(dx, dy, dz)
    if (dist < candR + otherR + minGap) {
      return true
    }
  }
  return false
}

export function createStarterDecorations(samplePhotoIds: string[]): TreeDecoration[] {
  const result: TreeDecoration[] = []

  // Clip 6 of the real uploaded photos directly onto the yellow spiral garland wire around 360°!
  const photoTs = [0.18, 0.3, 0.42, 0.54, 0.66, 0.77]
  photoTs.forEach((t, idx) => {
    const photoId = samplePhotoIds[idx]
    if (!photoId) return
    const gp = getGarlandPoint(t)
    result.push({
      id: `starter-photo-${idx}`,
      category: 'photo',
      photoId,
      size: idx >= 4 ? 'sm' : 'md',
      position: gp.position,
      normal: gp.normal,
      tiltZ: idx % 2 === 0 ? -0.045 : 0.045,
      placedAt: idx,
    })
  })

  // Clip curated ornaments directly along the same yellow spiral garland wire with zero overlap
  const ornamentSpecs: Array<{
    t: number
    kind: OrnamentKind
    color: string
    size: OrnamentSize
  }> = [
    { t: 0.03, kind: 'bauble', color: '#c84b59', size: 'md' },
    { t: 0.065, kind: 'bow', color: '#b93847', size: 'md' },
    { t: 0.1, kind: 'bauble', color: '#e2b75b', size: 'md' },
    { t: 0.135, kind: 'bell', color: '#d9a44a', size: 'md' },
    { t: 0.17, kind: 'bauble', color: '#f4efe4', size: 'md' },
    { t: 0.27, kind: 'candy', color: '#cf3e4e', size: 'md' },
    { t: 0.305, kind: 'star', color: '#e2b75b', size: 'md' },
    { t: 0.335, kind: 'bauble', color: '#e396a2', size: 'md' },
    { t: 0.41, kind: 'snowflake', color: '#e7f0f5', size: 'md' },
    { t: 0.445, kind: 'bauble', color: '#c84b59', size: 'md' },
    { t: 0.478, kind: 'bow', color: '#c84b59', size: 'md' },
    { t: 0.56, kind: 'bauble', color: '#e2b75b', size: 'md' },
    { t: 0.595, kind: 'bell', color: '#d9a44a', size: 'sm' },
    { t: 0.625, kind: 'bauble', color: '#f4efe4', size: 'sm' },
    { t: 0.71, kind: 'star', color: '#e2b75b', size: 'sm' },
    { t: 0.745, kind: 'bauble', color: '#c84b59', size: 'sm' },
    { t: 0.785, kind: 'snowflake', color: '#e7f0f5', size: 'sm' },
    { t: 0.825, kind: 'bow', color: '#b93847', size: 'sm' },
    { t: 0.865, kind: 'bauble', color: '#e2b75b', size: 'sm' },
    { t: 0.905, kind: 'candy', color: '#cf3e4e', size: 'sm' },
  ]

  ornamentSpecs.forEach((p, idx) => {
    const gp = getGarlandPoint(p.t)
    if (hasDecorationOverlap(gp.position, 'ornament', p.size, result)) return
    result.push({
      id: `starter-orn-${idx}`,
      category: 'ornament',
      kind: p.kind,
      color: p.color,
      size: p.size,
      position: gp.position,
      normal: gp.normal,
      tiltZ: ((idx % 3) - 1) * 0.025,
      placedAt: 10 + idx,
    })
  })

  return result
}
