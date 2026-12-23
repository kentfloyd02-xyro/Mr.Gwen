export type ThemeMode = 'dark' | 'light'

export type LightingMode = 'warm' | 'rose' | 'multicolor' | 'off'

export type LightAnimationId =
  | 'twinkle'
  | 'breathing'
  | 'wave'
  | 'chase'
  | 'sparkle'
  | 'steady'

export type InteractionMode = 'explore' | 'ornament' | 'photo' | 'tree'

export type TreeStyleId = 'classic' | 'slim' | 'full'

export type TreeColorId = 'pine' | 'frost' | 'emerald' | 'blush' | 'gold'

export type GiftThemeId = 'velvet' | 'ivory' | 'pastel' | 'emerald' | 'none'

export type OrnamentKind =
  | 'bauble'
  | 'star'
  | 'bow'
  | 'bell'
  | 'snowflake'
  | 'candy'

export type OrnamentSize = 'sm' | 'md'

export type TopperKind = 'star' | 'heart' | 'bow' | 'snowflake' | 'crown'

export type BouquetPaletteId = 'velvet' | 'snowy' | 'sunset'

export interface Vec3 {
  x: number
  y: number
  z: number
}

export interface TreeDecoration {
  id: string
  category: 'ornament' | 'photo'
  position: Vec3
  /** Outward surface normal used to orient photos & bows along the branch angle */
  normal: Vec3
  /** Slight organic tilt in radians */
  tiltZ: number
  size: OrnamentSize
  placedAt: number
  // Ornament-specific
  kind?: OrnamentKind
  color?: string
  // Photo-specific
  photoId?: string
}

export interface PhotoMemory {
  id: string
  dataUrl: string
  caption: string
  dateLabel: string
  isSample?: boolean
  createdAt: number
}

export interface LoveNote {
  to: string
  from: string
  title: string
  message: string
}

export interface AppState {
  decorations: TreeDecoration[]
  photos: PhotoMemory[]
  lighting: LightingMode
  lightAnimation: LightAnimationId
  lightSpeed: number
  bouquetPalette: BouquetPaletteId
  treeStyle: TreeStyleId
  treeColor: TreeColorId
  /** Optional custom hex color chosen by the user via the color picker */
  customTreeHex?: string | null
  topperKind: TopperKind
  topperColor: string
  giftTheme: GiftThemeId
  trainEnabled: boolean
  note: LoveNote
}

export interface CameraCommand {
  type: 'rotate' | 'angle' | 'zoomDelta' | 'zoomTo' | 'reset' | 'focusPoint'
  value?: number
  angle?: number
  point?: Vec3
  normal?: Vec3
  nonce: number
}
