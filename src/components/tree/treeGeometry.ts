import * as THREE from 'three'
import {
  GIFT_THEME_OPTIONS,
  TREE_BASE_RADIUS,
  TREE_BASE_Y,
  TREE_COLOR_OPTIONS,
  TREE_STYLE_OPTIONS,
  TREE_TOP_RADIUS,
  TREE_TOP_Y,
  buildShadesFromHex,
  getGarlandPoint,
  getTreeSurfaceRadius,
} from '../../data/catalog'
import type {
  GiftThemeId,
  LightAnimationId,
  LightingMode,
  OrnamentKind,
  OrnamentSize,
  ThemeMode,
  TopperKind,
  TreeColorId,
  TreeDecoration,
  TreeStyleId,
} from '../../types/tree'

const SIZE_MULTIPLIERS: Record<OrnamentSize, number> = {
  sm: 0.78,
  md: 1.02,
}

export interface LightBulbRecord {
  mesh: THREE.Mesh
  material: THREE.MeshStandardMaterial
  phase: number
  speed: number
  index: number
}

export interface TrainSteamPuff {
  mesh: THREE.Mesh
  age: number
  maxAge: number
  vx: number
  vy: number
  vz: number
}

export interface TrainRig {
  group: THREE.Group
  cars: Array<{ mesh: THREE.Group; angleOffset: number }>
  steamPuffs: TrainSteamPuff[]
  trackRadius: number
  angle: number
  smokeTimer: number
}

export interface TreeRig {
  root: THREE.Group
  foliageGroup: THREE.Group
  garlandMesh: THREE.Mesh
  lightsGroup: THREE.Group
  giftsGroup: THREE.Group
  trainRig: TrainRig
  hitSurface: THREE.Mesh
  starGroup: THREE.Group
  starHalo: THREE.Sprite
  starLight: THREE.PointLight
  snowPoints: THREE.Points
  bulbs: LightBulbRecord[]
  skirtMaterial: THREE.MeshStandardMaterial
  floorRingMaterial: THREE.MeshStandardMaterial
  foliageMaterials: THREE.MeshStandardMaterial[]
  snowMaterial: THREE.PointsMaterial
  dispose: () => void
}

function createSoftGlowTexture(innerHex: string, midHex: string): THREE.CanvasTexture {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2)
  grad.addColorStop(0, innerHex)
  grad.addColorStop(0.35, midHex)
  grad.addColorStop(1, 'rgba(255, 220, 140, 0)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, size, size)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function createCandyCaneTexture(baseColor: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 64
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#fbf7f0'
  ctx.fillRect(0, 0, 64, 64)
  ctx.fillStyle = baseColor
  for (let i = -64; i < 128; i += 20) {
    ctx.beginPath()
    ctx.moveTo(i, 0)
    ctx.lineTo(i + 10, 0)
    ctx.lineTo(i - 22, 64)
    ctx.lineTo(i - 32, 64)
    ctx.closePath()
    ctx.fill()
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(3, 1)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function createBackCardTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 300
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#f3ece0'
  ctx.fillRect(0, 0, 256, 300)
  ctx.strokeStyle = 'rgba(180, 152, 108, 0.35)'
  ctx.lineWidth = 6
  ctx.strokeRect(18, 18, 220, 264)
  // Tiny gold heart seal on the back of every Polaroid
  ctx.fillStyle = '#c89b49'
  ctx.beginPath()
  ctx.moveTo(128, 168)
  ctx.bezierCurveTo(128, 168, 92, 144, 92, 120)
  ctx.bezierCurveTo(92, 102, 114, 96, 128, 114)
  ctx.bezierCurveTo(142, 96, 164, 102, 164, 120)
  ctx.bezierCurveTo(164, 144, 128, 168, 128, 168)
  ctx.fill()
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function createStarShape(outerR: number, innerR: number, points: number): THREE.Shape {
  const shape = new THREE.Shape()
  const step = Math.PI / points
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR
    const angle = i * step + Math.PI / 2
    const x = Math.cos(angle) * r
    const y = Math.sin(angle) * r
    if (i === 0) shape.moveTo(x, y)
    else shape.lineTo(x, y)
  }
  shape.closePath()
  return shape
}

/** Deterministic pseudo-random helper so the tree looks identical across reloads */
function seeded(n: number): number {
  const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453
  return s - Math.floor(s)
}

/**
 * Generates seamless realistic pine-needle albedo detail + bump map textures
 * so the clean classic sculpted tree tiers have rich, tactile evergreen leaf texture
 * without messy overlapping cutout planes!
 */
function createRealisticPineTextures(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 256
  const colorCanvas = document.createElement('canvas')
  colorCanvas.width = size
  colorCanvas.height = size
  const cctx = colorCanvas.getContext('2d')!

  const bumpCanvas = document.createElement('canvas')
  bumpCanvas.width = size
  bumpCanvas.height = size
  const bctx = bumpCanvas.getContext('2d')!

  // Soft neutral base so material.color tints cleanly for ANY preset or custom hex color
  cctx.fillStyle = '#c8c8c8'
  cctx.fillRect(0, 0, size, size)
  bctx.fillStyle = '#505050'
  bctx.fillRect(0, 0, size, size)

  // Hundreds of fine overlapping directional pine needles for real tactile depth
  for (let i = 0; i < 1400; i++) {
    const s1 = Math.sin(i * 12.9898) * 43758.5453
    const s2 = Math.sin(i * 78.233) * 24634.6345
    const s3 = Math.sin(i * 39.425) * 31415.9265
    const rx = s1 - Math.floor(s1)
    const ry = s2 - Math.floor(s2)
    const rz = s3 - Math.floor(s3)

    const x = rx * size
    const y = ry * size
    const angle = Math.PI / 2 + (rz - 0.5) * 1.15
    const len = 10 + rz * 16
    const x2 = x + Math.cos(angle) * len
    const y2 = y + Math.sin(angle) * len

    const shade = Math.round(168 + rz * 82)
    cctx.strokeStyle = `rgba(${shade},${shade},${shade},0.72)`
    cctx.lineWidth = 1.6 + (1 - rz) * 1.2
    cctx.lineCap = 'round'
    cctx.beginPath()
    cctx.moveTo(x, y)
    cctx.lineTo(x2, y2)
    cctx.stroke()

    const bump = Math.round(95 + rz * 145)
    bctx.strokeStyle = `rgba(${bump},${bump},${bump},0.85)`
    bctx.lineWidth = 1.8
    bctx.lineCap = 'round'
    bctx.beginPath()
    bctx.moveTo(x, y)
    bctx.lineTo(x2, y2)
    bctx.stroke()
  }

  const map = new THREE.CanvasTexture(colorCanvas)
  map.wrapS = THREE.RepeatWrapping
  map.wrapT = THREE.RepeatWrapping
  map.repeat.set(3, 2)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 4

  const bumpMap = new THREE.CanvasTexture(bumpCanvas)
  bumpMap.wrapS = THREE.RepeatWrapping
  bumpMap.wrapT = THREE.RepeatWrapping
  bumpMap.repeat.set(3, 2)

  return { map, bumpMap }
}

export function createTreeRig(
  theme: ThemeMode,
  treeStyle: TreeStyleId = 'classic',
  treeColor: TreeColorId = 'pine',
  giftTheme: GiftThemeId = 'velvet',
  customTreeHex?: string | null,
): TreeRig {
  const root = new THREE.Group()
  const foliageMaterials: THREE.MeshStandardMaterial[] = []

  // Base pedestal & velvet skirt
  const skirtMat = new THREE.MeshStandardMaterial({
    color: theme === 'dark' ? '#3d1920' : '#f0e7d8',
    roughness: 0.88,
    metalness: 0.04,
  })
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.08, 0.11, 48), skirtMat)
  skirt.position.y = 0.055
  skirt.receiveShadow = true
  root.add(skirt)

  const trimMat = new THREE.MeshStandardMaterial({
    color: '#c9a152',
    roughness: 0.34,
    metalness: 0.72,
  })
  const skirtTrim = new THREE.Mesh(new THREE.TorusGeometry(2.07, 0.025, 10, 64), trimMat)
  skirtTrim.rotation.x = Math.PI / 2
  skirtTrim.position.y = 0.095
  root.add(skirtTrim)

  const floorRingMat = new THREE.MeshStandardMaterial({
    color: theme === 'dark' ? '#1b362b' : '#d8cfc0',
    roughness: 0.9,
    metalness: 0.05,
    transparent: true,
    opacity: theme === 'dark' ? 0.52 : 0.45,
  })
  const floorShadowDisc = new THREE.Mesh(new THREE.CircleGeometry(3.05, 64), floorRingMat)
  floorShadowDisc.rotation.x = -Math.PI / 2
  floorShadowDisc.position.y = 0.002
  floorShadowDisc.receiveShadow = true
  root.add(floorShadowDisc)

  // Cedar trunk
  const trunkMat = new THREE.MeshStandardMaterial({
    color: '#4c3222',
    roughness: 0.9,
    metalness: 0.02,
  })
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 1.05, 18), trunkMat)
  trunk.position.y = 0.56
  trunk.castShadow = true
  trunk.receiveShadow = true
  root.add(trunk)

  // Classic clean sculpted tiered tree — upgraded with realistic pine-needle detail & bump texture!
  const foliageGroup = new THREE.Group()
  root.add(foliageGroup)

  const pineTex = createRealisticPineTextures()
  const colorMeta =
    TREE_COLOR_OPTIONS.find((c) => c.id === treeColor) ?? TREE_COLOR_OPTIONS[0]
  const tierColors = customTreeHex
    ? buildShadesFromHex(customTreeHex)
    : theme === 'dark'
      ? colorMeta.darkShades
      : colorMeta.lightShades

  tierColors.slice(0, 4).forEach((hex) => {
    foliageMaterials.push(
      new THREE.MeshStandardMaterial({
        color: hex,
        map: pineTex.map,
        bumpMap: pineTex.bumpMap,
        bumpScale: 0.045,
        roughness: 0.88,
        metalness: 0.03,
      }),
    )
  })

  const pineTipMat = new THREE.MeshStandardMaterial({
    color: tierColors[4],
    map: pineTex.map,
    bumpMap: pineTex.bumpMap,
    bumpScale: 0.04,
    roughness: 0.84,
    metalness: 0.04,
  })
  foliageMaterials.push(pineTipMat)

  const styleMeta =
    TREE_STYLE_OPTIONS.find((s) => s.id === treeStyle) ?? TREE_STYLE_OPTIONS[0]
  const tierCount = styleMeta.tiers
  for (let tIdx = 0; tIdx < tierCount; tIdx++) {
    const t = tIdx / (tierCount - 1)
    const tierBottomY = TREE_BASE_Y + t * (TREE_TOP_Y - TREE_BASE_Y - 0.78)
    const tierHeight = (1.08 - t * 0.24) * (tierCount > 8 ? 0.95 : 1)
    const outerR = getTreeSurfaceRadius(tierBottomY) * 0.96

    // Lush sculpted main tier cone with realistic pine needle grain
    const core = new THREE.Mesh(
      new THREE.ConeGeometry(outerR * 0.94, tierHeight, 36, 1),
      foliageMaterials[tIdx % 4],
    )
    core.position.y = tierBottomY + tierHeight * 0.5
    core.castShadow = true
    core.receiveShadow = true
    foliageGroup.add(core)

    // Softly overlapping rounded branch tip clusters along each tier skirt
    const fronds = Math.max(10, Math.round(24 - tIdx * 1.8))
    for (let i = 0; i < fronds; i++) {
      const randA = seeded(tIdx * 100 + i * 7.1)
      const randB = seeded(tIdx * 100 + i * 13.7)
      const angle = (i / fronds) * Math.PI * 2 + tIdx * 0.42 + (randA - 0.5) * 0.1
      const frondLen = Math.max(0.28, outerR * 0.4 + randB * 0.07)
      const frondRadius = Math.max(0.14, 0.26 * (1 - t * 0.5))

      const frondGeo = new THREE.ConeGeometry(frondRadius, frondLen, 10)
      const mat = randA > 0.8 ? pineTipMat : foliageMaterials[(tIdx + i) % 4]
      const frond = new THREE.Mesh(frondGeo, mat)

      const dist = Math.max(0.08, outerR * 0.72)
      frond.position.set(
        Math.cos(angle) * dist,
        tierBottomY + 0.14 + (randB - 0.5) * 0.07,
        Math.sin(angle) * dist,
      )
      const outward = new THREE.Vector3(Math.cos(angle), -0.34 - randA * 0.1, Math.sin(angle)).normalize()
      frond.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), outward)
      frond.castShadow = true
      frond.receiveShadow = true
      foliageGroup.add(frond)
    }
  }
  foliageGroup.scale.set(styleMeta.radiusScale, 1, styleMeta.radiusScale)

  // Invisible smooth raycast hit cone aligned with the exact outer pine silhouette
  const hitHeight = TREE_TOP_Y - TREE_BASE_Y
  const hitGeo = new THREE.CylinderGeometry(TREE_TOP_RADIUS, TREE_BASE_RADIUS, hitHeight, 48, 12, true)
  const hitMat = new THREE.MeshBasicMaterial({
    visible: false,
  })
  const hitSurface = new THREE.Mesh(hitGeo, hitMat)
  hitSurface.position.y = (TREE_BASE_Y + TREE_TOP_Y) / 2
  hitSurface.scale.set(styleMeta.radiusScale, 1, styleMeta.radiusScale)
  hitSurface.userData.isTreeSurface = true
  root.add(hitSurface)

  // Spiral golden garland wire matching the exact shared getGarlandPoint(t, 1.0), scaled cleanly by styleScale!
  const garlandPts: THREE.Vector3[] = []
  const garlandSamples = 200
  for (let i = 0; i <= garlandSamples; i++) {
    const gp = getGarlandPoint(i / garlandSamples, 1.0)
    garlandPts.push(new THREE.Vector3(gp.position.x, gp.position.y, gp.position.z))
  }
  const garlandCurve = new THREE.CatmullRomCurve3(garlandPts)
  const garlandGeo = new THREE.TubeGeometry(garlandCurve, 260, 0.017, 8, false)
  const garlandMat = new THREE.MeshStandardMaterial({
    color: '#e2bc68',
    metalness: 0.82,
    roughness: 0.24,
    emissive: '#6a4b15',
    emissiveIntensity: 0.34,
  })
  const garlandMesh = new THREE.Mesh(garlandGeo, garlandMat)
  garlandMesh.scale.set(styleMeta.radiusScale, 1, styleMeta.radiusScale)
  root.add(garlandMesh)

  // Delicate twinkling fairy lights nestled cleanly inside the pine needles, scaling seamlessly with tree style
  const lightsGroup = new THREE.Group()
  lightsGroup.scale.set(styleMeta.radiusScale, 1, styleMeta.radiusScale)
  root.add(lightsGroup)

  const bulbs: LightBulbRecord[] = []
  const bulbGeo = new THREE.SphereGeometry(0.025, 10, 10)
  const bulbCount = 155
  const bulbTurns = 6.6
  for (let i = 0; i < bulbCount; i++) {
    const t = i / bulbCount
    const y = TREE_BASE_Y + 0.14 + t * (TREE_TOP_Y - TREE_BASE_Y - 0.32) + (seeded(i * 3.1) - 0.5) * 0.06
    const r = getTreeSurfaceRadius(y) + 0.075 + (seeded(i * 5.7) - 0.5) * 0.028
    const angle = t * Math.PI * 2 * bulbTurns + 0.4
    const material = new THREE.MeshStandardMaterial({
      color: '#fff1c9',
      emissive: '#ffcf6e',
      emissiveIntensity: 1.85,
      roughness: 0.2,
      metalness: 0.1,
    })
    const mesh = new THREE.Mesh(bulbGeo, material)
    mesh.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r)
    lightsGroup.add(mesh)
    bulbs.push({
      mesh,
      material,
      phase: seeded(i * 11.3) * Math.PI * 2,
      speed: 1.4 + seeded(i * 17.9) * 1.9,
      index: i,
    })
  }

  // Faceted topper (swappable shape & color) + soft glow halo
  const starGroup = new THREE.Group()
  starGroup.position.y = 4.92
  populateTopper(starGroup, 'star', '#f2ca70')

  const starHaloTex = createSoftGlowTexture('rgba(255,244,205,0.9)', 'rgba(242,193,92,0.34)')
  const starHaloMat = new THREE.SpriteMaterial({
    map: starHaloTex,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
  const starHalo = new THREE.Sprite(starHaloMat)
  starHalo.scale.set(1.5, 1.5, 1)
  starGroup.add(starHalo)

  const starLight = new THREE.PointLight('#ffd27d', 2.6, 8, 1.6)
  starLight.position.set(0, 0.05, 0)
  starGroup.add(starLight)
  root.add(starGroup)

  // Curated wrapped gift boxes underneath (swappable theme)
  const giftsGroup = new THREE.Group()
  root.add(giftsGroup)
  populateGiftBoxes(giftsGroup, giftTheme)

  // Charming animated miniature Christmas train & circular brass track around the base
  const trainRig = createChristmasTrainRig()
  root.add(trainRig.group)

  // Drifting snow particles
  const snowCount = 240
  const snowPositions = new Float32Array(snowCount * 3)
  for (let i = 0; i < snowCount; i++) {
    snowPositions[i * 3] = (seeded(i * 2.3) - 0.5) * 14
    snowPositions[i * 3 + 1] = seeded(i * 4.9) * 8
    snowPositions[i * 3 + 2] = (seeded(i * 8.1) - 0.5) * 14
  }
  const snowGeo = new THREE.BufferGeometry()
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3))
  const snowTex = createSoftGlowTexture('rgba(255,255,255,0.95)', 'rgba(235,245,255,0.4)')
  const snowMaterial = new THREE.PointsMaterial({
    size: theme === 'dark' ? 0.11 : 0.12,
    map: snowTex,
    color: theme === 'dark' ? '#fff7e8' : '#ffffff',
    transparent: true,
    opacity: theme === 'dark' ? 0.68 : 0.85,
    depthWrite: false,
  })
  const snowPoints = new THREE.Points(snowGeo, snowMaterial)
  root.add(snowPoints)

  const dispose = () => {
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
        obj.geometry.dispose()
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose())
        } else {
          obj.material.dispose()
        }
      } else if (obj instanceof THREE.Sprite) {
        obj.material.map?.dispose()
        obj.material.dispose()
      }
    })
    starHaloTex.dispose()
    snowTex.dispose()
  }

  return {
    root,
    foliageGroup,
    garlandMesh,
    lightsGroup,
    giftsGroup,
    trainRig,
    hitSurface,
    starGroup,
    starHalo,
    starLight,
    snowPoints,
    bulbs,
    skirtMaterial: skirtMat,
    floorRingMaterial: floorRingMat,
    foliageMaterials,
    snowMaterial,
    dispose,
  }
}

export function createChristmasTrainRig(): TrainRig {
  const group = new THREE.Group()
  const trackRadius = 2.48

  // Wooden sleepers all around the circular track
  const sleeperMat = new THREE.MeshStandardMaterial({
    color: '#4a3122',
    roughness: 0.9,
    metalness: 0.04,
  })
  const sleeperCount = 46
  const sleeperGeo = new THREE.BoxGeometry(0.24, 0.02, 0.055)
  for (let i = 0; i < sleeperCount; i++) {
    const a = (i / sleeperCount) * Math.PI * 2
    const sl = new THREE.Mesh(sleeperGeo, sleeperMat)
    sl.position.set(Math.cos(a) * trackRadius, 0.015, Math.sin(a) * trackRadius)
    sl.rotation.y = -a
    sl.receiveShadow = true
    group.add(sl)
  }

  // Twin brass rails
  const railMat = new THREE.MeshStandardMaterial({
    color: '#c9a45c',
    metalness: 0.82,
    roughness: 0.28,
  })
  for (const offset of [-0.085, 0.085]) {
    const rail = new THREE.Mesh(
      new THREE.TorusGeometry(trackRadius + offset, 0.014, 8, 96),
      railMat,
    )
    rail.rotation.x = Math.PI / 2
    rail.position.y = 0.032
    group.add(rail)
  }

  const redMat = new THREE.MeshStandardMaterial({ color: '#9e2634', roughness: 0.36, metalness: 0.22 })
  const darkIronMat = new THREE.MeshStandardMaterial({ color: '#24292b', roughness: 0.45, metalness: 0.65 })
  const goldMat = new THREE.MeshStandardMaterial({ color: '#e0b862', roughness: 0.24, metalness: 0.85 })
  const greenMat = new THREE.MeshStandardMaterial({ color: '#1f5a44', roughness: 0.45, metalness: 0.14 })
  const creamMat = new THREE.MeshStandardMaterial({ color: '#f3ebdc', roughness: 0.55, metalness: 0.05 })
  const windowMat = new THREE.MeshStandardMaterial({
    color: '#fff1c4',
    emissive: '#ffcf66',
    emissiveIntensity: 1.5,
    roughness: 0.2,
  })

  const wheelGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.025, 14)
  const addWheels = (car: THREE.Group, zPositions: number[]) => {
    for (const z of zPositions) {
      for (const side of [-0.1, 0.1]) {
        const w = new THREE.Mesh(wheelGeo, goldMat)
        w.rotation.z = Math.PI / 2
        w.position.set(side, 0.075, z)
        car.add(w)
      }
    }
  }

  // Car 1: Classic crimson steam locomotive
  const loco = new THREE.Group()
  const locoBase = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.48), darkIronMat)
  locoBase.position.y = 0.11
  loco.add(locoBase)
  const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.28, 16), darkIronMat)
  boiler.rotation.x = Math.PI / 2
  boiler.position.set(0, 0.21, 0.08)
  loco.add(boiler)
  const boilerBand = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.01, 6, 18), goldMat)
  boilerBand.position.set(0, 0.21, 0.12)
  loco.add(boilerBand)
  const cab = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.18), redMat)
  cab.position.set(0, 0.24, -0.14)
  cab.castShadow = true
  loco.add(cab)
  const roof = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.035, 0.22), goldMat)
  roof.position.set(0, 0.365, -0.14)
  loco.add(roof)
  const cabWinL = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.08), windowMat)
  cabWinL.rotation.y = Math.PI / 2
  cabWinL.position.set(0.112, 0.27, -0.14)
  loco.add(cabWinL)
  const cabWinR = cabWinL.clone()
  cabWinR.rotation.y = -Math.PI / 2
  cabWinR.position.x = -0.112
  loco.add(cabWinR)
  const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.025, 0.12, 12), goldMat)
  stack.position.set(0, 0.33, 0.16)
  loco.add(stack)
  const headlight = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), windowMat)
  headlight.position.set(0, 0.21, 0.23)
  loco.add(headlight)
  const cowcatcher = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.11, 4), redMat)
  cowcatcher.rotation.x = Math.PI / 2
  cowcatcher.rotation.y = Math.PI / 4
  cowcatcher.position.set(0, 0.09, 0.27)
  loco.add(cowcatcher)
  addWheels(loco, [-0.15, 0.0, 0.15])
  group.add(loco)

  // Car 2: Festive gift flatcar
  const giftCar = new THREE.Group()
  const gcBase = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.055, 0.4), greenMat)
  gcBase.position.y = 0.11
  giftCar.add(gcBase)
  const miniBox1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.14), redMat)
  miniBox1.position.set(0, 0.2, 0.08)
  giftCar.add(miniBox1)
  const miniRib1 = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.13, 0.025), goldMat)
  miniRib1.position.set(0, 0.2, 0.08)
  giftCar.add(miniRib1)
  const miniBox2 = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.1, 0.13), creamMat)
  miniBox2.position.set(0, 0.19, -0.09)
  giftCar.add(miniBox2)
  const miniRib2 = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.11, 0.14), redMat)
  miniRib2.position.set(0, 0.19, -0.09)
  giftCar.add(miniRib2)
  addWheels(giftCar, [-0.12, 0.12])
  group.add(giftCar)

  // Car 3: Cozy glowing passenger caboose
  const caboose = new THREE.Group()
  const cbBase = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.055, 0.42), darkIronMat)
  cbBase.position.y = 0.11
  caboose.add(cbBase)
  const cbBody = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.19, 0.34), redMat)
  cbBody.position.y = 0.23
  cbBody.castShadow = true
  caboose.add(cbBody)
  const cbRoof = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.032, 0.38), goldMat)
  cbRoof.position.y = 0.34
  caboose.add(cbRoof)
  const cupola = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.08, 0.13), creamMat)
  cupola.position.y = 0.39
  caboose.add(cupola)
  for (const wz of [-0.09, 0.09]) {
    const wL = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.065), windowMat)
    wL.rotation.y = Math.PI / 2
    wL.position.set(0.108, 0.24, wz)
    caboose.add(wL)
    const wR = wL.clone()
    wR.rotation.y = -Math.PI / 2
    wR.position.x = -0.108
    caboose.add(wR)
  }
  addWheels(caboose, [-0.12, 0.12])
  group.add(caboose)

  // Soft puffing white steam pool emitted from locomotive chimney
  const puffGeo = new THREE.SphereGeometry(0.045, 8, 8)
  const steamPuffs: TrainSteamPuff[] = []
  for (let i = 0; i < 16; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: '#f5f2eb',
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
    const mesh = new THREE.Mesh(puffGeo, mat)
    mesh.visible = false
    group.add(mesh)
    steamPuffs.push({ mesh, age: 99, maxAge: 1.5, vx: 0, vy: 0.34, vz: 0 })
  }

  return {
    group,
    cars: [
      { mesh: loco, angleOffset: 0 },
      { mesh: giftCar, angleOffset: -0.22 },
      { mesh: caboose, angleOffset: -0.42 },
    ],
    steamPuffs,
    trackRadius,
    angle: 0.65,
    smokeTimer: 0,
  }
}

export function updateChristmasTrain(rig: TrainRig, dt: number, enabled: boolean) {
  rig.group.visible = enabled
  if (!enabled) return

  rig.angle += dt * 0.42
  for (const car of rig.cars) {
    const a = rig.angle + car.angleOffset
    car.mesh.position.set(
      Math.cos(a) * rig.trackRadius,
      0.015,
      Math.sin(a) * rig.trackRadius,
    )
    // Tangent forward heading around the circular track
    const tx = -Math.sin(a)
    const tz = Math.cos(a)
    car.mesh.rotation.y = Math.atan2(tx, tz)
  }

  // Emit soft chimney steam puff from locomotive
  rig.smokeTimer += dt
  if (rig.smokeTimer >= 0.14) {
    rig.smokeTimer = 0
    const free = rig.steamPuffs.find((p) => p.age >= p.maxAge)
    if (free) {
      const a = rig.angle + 0.06
      free.age = 0
      free.maxAge = 1.3 + Math.random() * 0.4
      free.vx = (Math.random() - 0.5) * 0.08
      free.vy = 0.28 + Math.random() * 0.12
      free.vz = (Math.random() - 0.5) * 0.08
      free.mesh.position.set(
        Math.cos(a) * rig.trackRadius,
        0.44,
        Math.sin(a) * rig.trackRadius,
      )
      free.mesh.scale.setScalar(0.6)
      free.mesh.visible = true
    }
  }

  for (const puff of rig.steamPuffs) {
    if (puff.age >= puff.maxAge) {
      puff.mesh.visible = false
      continue
    }
    puff.age += dt
    const t = puff.age / puff.maxAge
    puff.mesh.position.x += puff.vx * dt
    puff.mesh.position.y += puff.vy * dt
    puff.mesh.position.z += puff.vz * dt
    puff.mesh.scale.setScalar(0.6 + t * 2.1)
    const mat = puff.mesh.material as THREE.MeshBasicMaterial
    mat.opacity = (1 - t) * 0.55
  }
}

export function populateGiftBoxes(giftsGroup: THREE.Group, giftTheme: GiftThemeId) {
  while (giftsGroup.children.length > 0) {
    const child = giftsGroup.children[0]
    child.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose()
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose())
        else obj.material.dispose()
      }
    })
    giftsGroup.remove(child)
  }

  const preset = GIFT_THEME_OPTIONS.find((g) => g.id === giftTheme) ?? GIFT_THEME_OPTIONS[0]
  preset.boxes.forEach((g) => {
    const group = new THREE.Group()
    group.position.set(g.x, 0.1 + g.h / 2, g.z)
    group.rotation.y = g.rot

    const boxMat = new THREE.MeshStandardMaterial({
      color: g.box,
      roughness: 0.64,
      metalness: 0.08,
    })
    const ribMat = new THREE.MeshStandardMaterial({
      color: g.rib,
      roughness: 0.32,
      metalness: 0.58,
    })
    const box = new THREE.Mesh(new THREE.BoxGeometry(g.w, g.h, g.d), boxMat)
    box.castShadow = true
    box.receiveShadow = true
    group.add(box)

    const lid = new THREE.Mesh(new THREE.BoxGeometry(g.w + 0.04, 0.07, g.d + 0.04), boxMat)
    lid.position.y = g.h / 2 - 0.02
    group.add(lid)

    const ribbonX = new THREE.Mesh(new THREE.BoxGeometry(g.w + 0.055, g.h + 0.03, 0.07), ribMat)
    group.add(ribbonX)
    const ribbonZ = new THREE.Mesh(new THREE.BoxGeometry(0.07, g.h + 0.03, g.d + 0.055), ribMat)
    group.add(ribbonZ)

    const bowLeft = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.022, 8, 18), ribMat)
    bowLeft.position.set(-0.07, g.h / 2 + 0.05, 0)
    bowLeft.rotation.y = Math.PI / 6
    group.add(bowLeft)
    const bowRight = bowLeft.clone()
    bowRight.position.x = 0.07
    bowRight.rotation.y = -Math.PI / 6
    group.add(bowRight)

    giftsGroup.add(group)
  })
}

export function applyLightingMode(
  rig: TreeRig,
  mode: LightingMode,
  elapsed: number,
  animation: LightAnimationId = 'twinkle',
  speed = 1.0,
) {
  const palette = ['#ffd479', '#f28b99', '#8ce0b3', '#96cdf2']
  rig.starLight.intensity = mode === 'off' ? 0.45 : mode === 'rose' ? 2.2 : 2.8
  rig.starHalo.material.opacity = mode === 'off' ? 0.18 : 0.92
  const t = elapsed * Math.max(0.2, speed)
  const total = Math.max(1, rig.bulbs.length)

  for (const bulb of rig.bulbs) {
    if (mode === 'off') {
      bulb.material.emissiveIntensity = 0.05
      bulb.material.color.set('#7a827d')
      continue
    }

    let level = 1.0
    if (animation === 'steady') {
      level = 1.0
    } else if (animation === 'breathing') {
      level = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * 1.4))
    } else if (animation === 'wave') {
      level = 0.18 + 0.82 * Math.pow(0.5 + 0.5 * Math.sin(t * 2.6 - (bulb.index / total) * Math.PI * 10), 2)
    } else if (animation === 'chase') {
      const band = Math.floor(t * 4.5 + bulb.index) % 4
      level = band === 0 ? 1.3 : band === 1 ? 0.65 : 0.12
    } else if (animation === 'sparkle') {
      const s = Math.sin(t * (bulb.speed * 2.1) + bulb.phase * 3.1)
      level = s > 0.78 ? 1.55 : s > 0.2 ? 0.5 : 0.12
    } else {
      // twinkle
      level = 0.42 + 0.58 * (0.5 + 0.5 * Math.sin(t * bulb.speed + bulb.phase))
    }

    if (mode === 'warm') {
      bulb.material.color.set('#fff3d1')
      bulb.material.emissive.set('#ffc966')
      bulb.material.emissiveIntensity = 0.35 + level * 2.05
    } else if (mode === 'rose') {
      bulb.material.color.set(bulb.index % 2 === 0 ? '#ffe3ea' : '#fff0d6')
      bulb.material.emissive.set(bulb.index % 2 === 0 ? '#f08ea4' : '#f2c37d')
      bulb.material.emissiveIntensity = 0.35 + level * 1.95
    } else {
      const hex = palette[bulb.index % palette.length]
      bulb.material.color.set('#fffaf2')
      bulb.material.emissive.set(hex)
      bulb.material.emissiveIntensity = 0.35 + level * 2.15
    }
  }
}

export function populateTopper(
  starGroup: THREE.Group,
  kind: TopperKind = 'star',
  colorHex = '#f2ca70',
) {
  // Remove old topper meshes while keeping starHalo & starLight intact
  const toRemove: THREE.Object3D[] = []
  starGroup.children.forEach((child) => {
    if (child.userData.isTopperMesh) toRemove.push(child)
  })
  toRemove.forEach((obj) => {
    obj.traverse((m) => {
      if (m instanceof THREE.Mesh) {
        m.geometry.dispose()
        if (Array.isArray(m.material)) m.material.forEach((mt) => mt.dispose())
        else m.material.dispose()
      }
    })
    starGroup.remove(obj)
  })

  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.56,
    metalness: 0.82,
    roughness: 0.2,
  })
  const topper = new THREE.Group()
  topper.userData.isTopperMesh = true

  if (kind === 'heart') {
    const hs = new THREE.Shape()
    hs.moveTo(0, -0.22)
    hs.bezierCurveTo(0, -0.22, -0.34, -0.02, -0.34, 0.16)
    hs.bezierCurveTo(-0.34, 0.34, -0.1, 0.38, 0, 0.2)
    hs.bezierCurveTo(0.1, 0.38, 0.34, 0.34, 0.34, 0.16)
    hs.bezierCurveTo(0.34, -0.02, 0, -0.22, 0, -0.22)
    const geo = new THREE.ExtrudeGeometry(hs, {
      depth: 0.09,
      bevelEnabled: true,
      bevelThickness: 0.035,
      bevelSize: 0.025,
      bevelSegments: 2,
    })
    geo.center()
    topper.add(new THREE.Mesh(geo, mat))
  } else if (kind === 'bow') {
    const bowMat = new THREE.MeshStandardMaterial({
      color: colorHex,
      roughness: 0.58,
      metalness: 0.16,
      emissive: colorHex,
      emissiveIntensity: 0.18,
    })
    const loopL = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.055, 12, 24), bowMat)
    loopL.position.set(-0.16, 0.04, 0.02)
    loopL.scale.set(1.15, 0.82, 0.58)
    loopL.rotation.z = 0.25
    topper.add(loopL)
    const loopR = loopL.clone()
    loopR.position.x = 0.16
    loopR.rotation.z = -0.25
    topper.add(loopR)
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 14), bowMat)
    knot.position.set(0, 0.04, 0.04)
    topper.add(knot)
    const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.38, 0.022), bowMat)
    tailL.position.set(-0.11, -0.2, 0.01)
    tailL.rotation.z = -0.26
    topper.add(tailL)
    const tailR = tailL.clone()
    tailR.position.x = 0.11
    tailR.rotation.z = 0.26
    topper.add(tailR)
  } else if (kind === 'snowflake') {
    for (let i = 0; i < 3; i++) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.045, 0.036), mat)
      arm.rotation.z = (i * Math.PI) / 3
      topper.add(arm)
      for (const side of [-1, 1]) {
        const angle = (i * Math.PI) / 3
        const barb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.032, 0.03), mat)
        barb.position.set(Math.cos(angle) * side * 0.19, Math.sin(angle) * side * 0.19, 0)
        barb.rotation.z = angle + 0.78
        topper.add(barb)
      }
    }
  } else if (kind === 'crown') {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.16, 18, 1, true), mat)
    band.position.y = -0.06
    topper.add(band)
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.22, 8), mat)
      spike.position.set(Math.cos(ang) * 0.21, 0.1, Math.sin(ang) * 0.21)
      topper.add(spike)
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 10), mat)
      tip.position.set(Math.cos(ang) * 0.21, 0.22, Math.sin(ang) * 0.21)
      topper.add(tip)
    }
  } else {
    // Classic 3D faceted star topper
    const starGeo = new THREE.ExtrudeGeometry(createStarShape(0.36, 0.145, 5), {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.035,
      bevelSize: 0.025,
      bevelSegments: 2,
    })
    starGeo.center()
    topper.add(new THREE.Mesh(starGeo, mat))
    const crossGeo = new THREE.ExtrudeGeometry(createStarShape(0.24, 0.095, 5), {
      depth: 0.05,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.015,
      bevelSegments: 1,
    })
    crossGeo.center()
    const crossStar = new THREE.Mesh(crossGeo, mat)
    crossStar.rotation.y = Math.PI / 2
    topper.add(crossStar)
  }

  starGroup.add(topper)
}

export function applyTreeStyle(rig: TreeRig, treeStyle: TreeStyleId) {
  const styleMeta = TREE_STYLE_OPTIONS.find((s) => s.id === treeStyle) ?? TREE_STYLE_OPTIONS[0]
  const s = styleMeta.radiusScale
  // Scale foliage, golden garland wire, fairy lights, and hit cone TOGETHER so nothing ever clips!
  rig.foliageGroup.scale.set(s, 1, s)
  rig.garlandMesh.scale.set(s, 1, s)
  rig.lightsGroup.scale.set(s, 1, s)
  rig.hitSurface.scale.set(s, 1, s)
}

export function applyTreeTheme(
  rig: TreeRig,
  theme: ThemeMode,
  treeColor: TreeColorId = 'pine',
  customTreeHex?: string | null,
) {
  rig.skirtMaterial.color.set(theme === 'dark' ? '#3d1920' : '#f0e7d8')
  rig.floorRingMaterial.color.set(theme === 'dark' ? '#1b362b' : '#d2c7b6')
  rig.floorRingMaterial.opacity = theme === 'dark' ? 0.52 : 0.42
  rig.snowMaterial.opacity = theme === 'dark' ? 0.68 : 0.92
  const colorMeta = TREE_COLOR_OPTIONS.find((c) => c.id === treeColor) ?? TREE_COLOR_OPTIONS[0]
  const shades = customTreeHex
    ? buildShadesFromHex(customTreeHex)
    : theme === 'dark'
      ? colorMeta.darkShades
      : colorMeta.lightShades
  rig.foliageMaterials.forEach((mat, i) => {
    mat.color.set(shades[i] ?? shades[0])
  })
}

const goldCapMaterial = new THREE.MeshStandardMaterial({
  color: '#d9b15f',
  metalness: 0.85,
  roughness: 0.24,
})

const hookMaterial = new THREE.MeshStandardMaterial({
  color: '#e6c57a',
  metalness: 0.86,
  roughness: 0.28,
})

let sharedBackTex: THREE.CanvasTexture | null = null
function getBackTexture(): THREE.CanvasTexture {
  if (!sharedBackTex) sharedBackTex = createBackCardTexture()
  return sharedBackTex
}

export function buildOrnamentObject(
  kind: OrnamentKind,
  colorHex: string,
  size: OrnamentSize,
): THREE.Group {
  const group = new THREE.Group()
  const scale = SIZE_MULTIPLIERS[size]

  // Gold hook ring centered at (0, 0, 0) so it wraps DIRECTLY around the yellow garland wire!
  const wireClasp = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.008, 8, 18), hookMaterial)
  wireClasp.rotation.y = Math.PI / 2
  group.add(wireClasp)

  // Hang body below the clasp pivot so swinging looks physically real
  const bodyGroup = new THREE.Group()
  bodyGroup.position.y = -0.145
  group.add(bodyGroup)

  // Short gold connecting link from wire clasp down to ornament cap
  const link = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.055, 6), hookMaterial)
  link.position.y = -0.028
  group.add(link)

  if (kind === 'bauble') {
    const mat = new THREE.MeshPhysicalMaterial({
      color: colorHex,
      roughness: 0.18,
      metalness: 0.32,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
    })
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.115, 22, 18), mat)
    ball.castShadow = true
    bodyGroup.add(ball)
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.042, 0.046, 12), goldCapMaterial)
    cap.position.y = 0.11
    bodyGroup.add(cap)
  } else if (kind === 'bow') {
    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      roughness: 0.72,
      metalness: 0.06,
    })
    const loopL = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.028, 10, 20), mat)
    loopL.position.set(-0.078, 0.02, 0.015)
    loopL.scale.set(1.1, 0.78, 0.55)
    loopL.rotation.z = 0.25
    bodyGroup.add(loopL)
    const loopR = loopL.clone()
    loopR.position.x = 0.078
    loopR.rotation.z = -0.25
    bodyGroup.add(loopR)

    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 12), mat)
    knot.position.set(0, 0.02, 0.024)
    bodyGroup.add(knot)

    const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.18, 0.014), mat)
    tailL.position.set(-0.055, -0.09, 0.01)
    tailL.rotation.z = -0.26
    bodyGroup.add(tailL)
    const tailR = tailL.clone()
    tailR.position.x = 0.055
    tailR.rotation.z = 0.26
    bodyGroup.add(tailR)
  } else if (kind === 'star') {
    const geo = new THREE.ExtrudeGeometry(createStarShape(0.135, 0.058, 5), {
      depth: 0.036,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.008,
      bevelSegments: 2,
    })
    geo.center()
    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.24,
      metalness: 0.84,
      roughness: 0.22,
    })
    const star = new THREE.Mesh(geo, mat)
    bodyGroup.add(star)
  } else if (kind === 'bell') {
    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      metalness: 0.82,
      roughness: 0.25,
    })
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.115, 0.16, 18), mat)
    body.position.y = 0.01
    bodyGroup.add(body)
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 10), mat)
    dome.position.y = 0.09
    bodyGroup.add(dome)
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.112, 0.014, 8, 22), mat)
    rim.rotation.x = Math.PI / 2
    rim.position.y = -0.07
    bodyGroup.add(rim)
    const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 10), goldCapMaterial)
    clapper.position.y = -0.095
    bodyGroup.add(clapper)
  } else if (kind === 'snowflake') {
    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.22,
      metalness: 0.4,
      roughness: 0.24,
    })
    for (let i = 0; i < 3; i++) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.022, 0.018), mat)
      arm.rotation.z = (i * Math.PI) / 3
      bodyGroup.add(arm)
      for (const side of [-1, 1]) {
        const barb = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.016, 0.016), mat)
        const angle = (i * Math.PI) / 3
        barb.position.set(
          Math.cos(angle) * side * 0.078,
          Math.sin(angle) * side * 0.078,
          0,
        )
        barb.rotation.z = angle + 0.78
        bodyGroup.add(barb)
      }
    }
  } else if (kind === 'candy') {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.14, 0),
      new THREE.Vector3(0, 0.06, 0),
      new THREE.Vector3(0.025, 0.125, 0),
      new THREE.Vector3(0.075, 0.13, 0),
      new THREE.Vector3(0.105, 0.08, 0),
    ])
    const geo = new THREE.TubeGeometry(curve, 24, 0.026, 10, false)
    const tex = createCandyCaneTexture(colorHex)
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.28,
      metalness: 0.12,
    })
    const cane = new THREE.Mesh(geo, mat)
    cane.position.x = -0.04
    bodyGroup.add(cane)
  }

  bodyGroup.scale.setScalar(scale)
  return group
}

export function buildPolaroidObject(
  dataUrl: string,
  size: OrnamentSize,
  loader: THREE.TextureLoader,
): THREE.Group {
  const group = new THREE.Group()
  const scale = SIZE_MULTIPLIERS[size]

  // Gold wire clasp ring centered at (0, 0, 0) wrapped right around the yellow garland line!
  const wireClasp = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.0085, 8, 18), goldCapMaterial)
  wireClasp.rotation.y = Math.PI / 2
  group.add(wireClasp)

  // Tiny gold binder clip pinching the top of the Polaroid directly below the wire clasp
  const clip = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.056, 0.036), goldCapMaterial)
  clip.position.set(0, -0.046, 0.006)
  group.add(clip)

  // Hang Polaroid frame DOWN from the clip pivot so there is zero floating string in the air!
  const hangGroup = new THREE.Group()
  const frameW = 0.42
  const frameH = 0.5
  hangGroup.position.set(0, -0.068 - (frameH * scale) / 2, 0.012)
  hangGroup.scale.setScalar(scale)
  group.add(hangGroup)

  const cardMat = new THREE.MeshStandardMaterial({
    color: '#faf5ec',
    roughness: 0.72,
    metalness: 0.02,
  })
  const card = new THREE.Mesh(new THREE.BoxGeometry(frameW, frameH, 0.016), cardMat)
  card.castShadow = true
  card.receiveShadow = true
  hangGroup.add(card)

  // Photo face mapped cleanly on front via offscreen canvas so SVG & JPG/PNG always render crisply in WebGL
  const photoMat = new THREE.MeshStandardMaterial({
    color: '#ede6d8',
    roughness: 0.32,
    metalness: 0.04,
  })
  const img = new Image()
  img.crossOrigin = 'anonymous'
  img.onload = () => {
    const texCanvas = document.createElement('canvas')
    texCanvas.width = 256
    texCanvas.height = 256
    const tctx = texCanvas.getContext('2d')
    if (tctx) {
      tctx.fillStyle = '#faf5ec'
      tctx.fillRect(0, 0, 256, 256)
      tctx.drawImage(img, 0, 0, 256, 256)
      const canvasTex = new THREE.CanvasTexture(texCanvas)
      canvasTex.colorSpace = THREE.SRGBColorSpace
      canvasTex.anisotropy = 4
      canvasTex.needsUpdate = true
      photoMat.map = canvasTex
      photoMat.emissiveMap = canvasTex
      photoMat.emissive = new THREE.Color('#ffffff')
      photoMat.emissiveIntensity = 0.28
      photoMat.color.set('#ffffff')
      photoMat.needsUpdate = true
    } else {
      loader.load(dataUrl, (texture) => {
        texture.colorSpace = THREE.SRGBColorSpace
        photoMat.map = texture
        photoMat.color.set('#ffffff')
        photoMat.needsUpdate = true
      })
    }
  }
  img.src = dataUrl

  const photoPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.355, 0.355), photoMat)
  photoPlane.position.set(0, 0.044, 0.0095)
  hangGroup.add(photoPlane)

  // Warm card back with gold heart seal
  const backMat = new THREE.MeshStandardMaterial({
    map: getBackTexture(),
    roughness: 0.78,
  })
  const backPlane = new THREE.Mesh(new THREE.PlaneGeometry(frameW - 0.004, frameH - 0.004), backMat)
  backPlane.rotation.y = Math.PI
  backPlane.position.z = -0.0092
  hangGroup.add(backPlane)

  return group
}

export function createDecorationMesh(
  decoration: TreeDecoration,
  photoDataUrl: string | undefined,
  loader: THREE.TextureLoader,
): THREE.Group {
  const wrapper = new THREE.Group()
  wrapper.userData.decorationId = decoration.id
  wrapper.userData.category = decoration.category

  const inner =
    decoration.category === 'photo' && photoDataUrl
      ? buildPolaroidObject(photoDataUrl, decoration.size, loader)
      : buildOrnamentObject(
          decoration.kind ?? 'bauble',
          decoration.color ?? '#c84b59',
          decoration.size,
        )

  // Propagate decorationId to every child mesh so raycast picking finds it reliably
  inner.traverse((child) => {
    child.userData.decorationId = decoration.id
    child.userData.category = decoration.category
  })

  wrapper.add(inner)
  wrapper.position.set(decoration.position.x, decoration.position.y, decoration.position.z)

  // Orient facing outward from the tree axis so photos and bows face the viewer around all 360°
  const outward = new THREE.Vector3(decoration.normal.x, 0, decoration.normal.z)
  if (outward.lengthSq() > 0.0001) {
    outward.normalize()
    const yaw = Math.atan2(outward.x, outward.z)
    wrapper.rotation.y = yaw
  }
  wrapper.rotation.z = decoration.tiltZ
  return wrapper
}
