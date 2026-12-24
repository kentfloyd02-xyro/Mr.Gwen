import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import {
  getTreeStyleScale,
  hasDecorationOverlap,
  snapPointToTreeLine,
} from '../../data/catalog'
import type {
  CameraCommand,
  GiftThemeId,
  InteractionMode,
  LightAnimationId,
  LightingMode,
  OrnamentKind,
  OrnamentSize,
  PhotoMemory,
  ThemeMode,
  TopperKind,
  TreeColorId,
  TreeDecoration,
  TreeStyleId,
  Vec3,
} from '../../types/tree'
import {
  applyLightingMode,
  applyTreeStyle,
  applyTreeTheme,
  buildOrnamentObject,
  createDecorationMesh,
  createTreeRig,
  populateGiftBoxes,
  populateTopper,
  updateChristmasTrain,
  type TreeRig,
} from './treeGeometry'

interface ChristmasTreeSceneProps {
  theme: ThemeMode
  lighting: LightingMode
  lightAnimation: LightAnimationId
  lightSpeed: number
  treeStyle: TreeStyleId
  treeColor: TreeColorId
  customTreeHex?: string | null
  topperKind: TopperKind
  topperColor: string
  giftTheme: GiftThemeId
  trainEnabled: boolean
  decorations: TreeDecoration[]
  photos: PhotoMemory[]
  mode: InteractionMode
  selectedOrnament: OrnamentKind
  selectedColor: string
  selectedSize: OrnamentSize
  selectedPhotoId: string | null
  autoRotate: boolean
  cameraCommand: CameraCommand | null
  onPlaceDecoration: (pos: Vec3, normal: Vec3) => void
  onOverlapAttempt: () => void
  onSelectDecoration: (decoration: TreeDecoration) => void
  onZoomChange: (percent: number) => void
  snapshotTrigger: number
  onSnapshotReady: (dataUrl: string) => void
}

const DEFAULT_CAM_POS = new THREE.Vector3(0, 2.9, 8.6)
const DEFAULT_TARGET = new THREE.Vector3(0, 2.45, 0)
const MIN_DIST = 2.15
const MAX_DIST = 11.8

export function ChristmasTreeScene({
  theme,
  lighting,
  lightAnimation,
  lightSpeed,
  treeStyle,
  treeColor,
  customTreeHex,
  topperKind,
  topperColor,
  giftTheme,
  trainEnabled,
  decorations,
  photos,
  mode,
  selectedOrnament,
  selectedColor,
  selectedSize,
  selectedPhotoId,
  autoRotate,
  cameraCommand,
  onPlaceDecoration,
  onOverlapAttempt,
  onSelectDecoration,
  onZoomChange,
  snapshotTrigger,
  onSnapshotReady,
}: ChristmasTreeSceneProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [webglError, setWebglError] = useState(false)

  // Live refs so the animation/event loop stays mount-stable without re-creating the renderer
  const rigRef = useRef<TreeRig | null>(null)
  const decorGroupRef = useRef<THREE.Group | null>(null)
  const previewGroupRef = useRef<THREE.Group | null>(null)
  const snapRingRef = useRef<THREE.Mesh | null>(null)
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null)
  const controlsRef = useRef<OrbitControls | null>(null)
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null)
  const sceneRef = useRef<THREE.Scene | null>(null)
  const loaderRef = useRef<THREE.TextureLoader>(new THREE.TextureLoader())
  const meshesMapRef = useRef<
    Map<
      string,
      {
        group: THREE.Group
        baseRotZ: number
        birth: number
        key: string
        swingZ: number
        velZ: number
        swingX: number
        velX: number
        phase: number
      }
    >
  >(new Map())

  const lightingRef = useRef(lighting)
  const lightAnimRef = useRef(lightAnimation)
  const lightSpeedRef = useRef(lightSpeed)
  const trainEnabledRef = useRef(trainEnabled)
  const modeRef = useRef(mode)
  const styleScaleRef = useRef(getTreeStyleScale(treeStyle))
  const selectedSizeRef = useRef(selectedSize)
  const selectedPhotoIdRef = useRef(selectedPhotoId)
  const decorationsRef = useRef(decorations)
  const onPlaceRef = useRef(onPlaceDecoration)
  const onOverlapRef = useRef(onOverlapAttempt)
  const onSelectRef = useRef(onSelectDecoration)
  const onZoomChangeRef = useRef(onZoomChange)
  const onSnapshotRef = useRef(onSnapshotReady)
  const autoRotateRef = useRef(autoRotate)

  const camGoalRef = useRef<
    | { mode: 'orbit'; radius: number; phi: number; theta: number; target: THREE.Vector3 }
    | { mode: 'focus'; pos: THREE.Vector3; target: THREE.Vector3 }
    | null
  >(null)
  const lastZoomReportRef = useRef<number>(-1)

  useEffect(() => { lightingRef.current = lighting }, [lighting])
  useEffect(() => { lightAnimRef.current = lightAnimation }, [lightAnimation])
  useEffect(() => { lightSpeedRef.current = lightSpeed }, [lightSpeed])
  useEffect(() => { trainEnabledRef.current = trainEnabled }, [trainEnabled])
  useEffect(() => { modeRef.current = mode }, [mode])
  useEffect(() => { styleScaleRef.current = getTreeStyleScale(treeStyle) }, [treeStyle])
  useEffect(() => { selectedSizeRef.current = selectedSize }, [selectedSize])
  useEffect(() => { selectedPhotoIdRef.current = selectedPhotoId }, [selectedPhotoId])
  useEffect(() => { decorationsRef.current = decorations }, [decorations])
  useEffect(() => { onPlaceRef.current = onPlaceDecoration }, [onPlaceDecoration])
  useEffect(() => { onOverlapRef.current = onOverlapAttempt }, [onOverlapAttempt])
  useEffect(() => { onSelectRef.current = onSelectDecoration }, [onSelectDecoration])
  useEffect(() => { onZoomChangeRef.current = onZoomChange }, [onZoomChange])
  useEffect(() => { onSnapshotRef.current = onSnapshotReady }, [onSnapshotReady])
  useEffect(() => {
    autoRotateRef.current = autoRotate
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate
    }
  }, [autoRotate])

  // Initialize Three.js scene once
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        preserveDrawingBuffer: true,
        powerPreference: 'high-performance',
      })
    } catch {
      setWebglError(true)
      return
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(container.clientWidth, container.clientHeight)
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.12
    container.appendChild(renderer.domElement)
    rendererRef.current = renderer

    const scene = new THREE.Scene()
    sceneRef.current = scene

    const initialAspect = container.clientWidth / Math.max(1, container.clientHeight)
    const camera = new THREE.PerspectiveCamera(initialAspect < 0.7 ? 46 : 40, initialAspect, 0.1, 60)
    // Pull camera back automatically on portrait phones/tablets so the entire tree, gifts & train fit cleanly!
    const getResponsiveDistance = (aspect: number) => {
      if (aspect < 0.58) return 12.6
      if (aspect < 0.85) return 11.2
      if (aspect < 1.1) return 9.6
      return DEFAULT_CAM_POS.length()
    }
    const startDist = getResponsiveDistance(initialAspect)
    if (initialAspect < 1.1) {
      camera.position.set(0, 3.05, startDist)
    } else {
      camera.position.copy(DEFAULT_CAM_POS)
    }
    cameraRef.current = camera

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.target.copy(DEFAULT_TARGET)
    controls.enableDamping = true
    controls.dampingFactor = 0.065
    controls.enablePan = false
    // Disable scroll-wheel zoom so normal page scrolling down to the pixel bouquet is NEVER trapped!
    // Users can still pinch-zoom on trackpads/touch, use the sleek +/- zoom buttons or slider,
    // or hold Ctrl/Cmd + scroll to zoom up close smoothly.
    controls.enableZoom = false
    controls.minDistance = MIN_DIST
    controls.maxDistance = MAX_DIST
    controls.minPolarAngle = Math.PI * 0.2
    controls.maxPolarAngle = Math.PI * 0.52
    controls.autoRotate = autoRotateRef.current
    controls.autoRotateSpeed = 0.65
    controls.update()
    controlsRef.current = controls

    // Cancel camera tween if user starts dragging manually
    controls.addEventListener('start', () => {
      camGoalRef.current = null
    })

    // Studio three-point holiday lighting
    const hemi = new THREE.HemisphereLight('#fff4de', '#1e352d', 0.9)
    scene.add(hemi)

    const keyLight = new THREE.DirectionalLight('#ffe4b5', 1.55)
    keyLight.position.set(5, 7.5, 6.5)
    keyLight.castShadow = true
    keyLight.shadow.mapSize.width = 1024
    keyLight.shadow.mapSize.height = 1024
    keyLight.shadow.camera.near = 1
    keyLight.shadow.camera.far = 22
    keyLight.shadow.bias = -0.0005
    scene.add(keyLight)

    const rimLight = new THREE.DirectionalLight('#a8d8c5', 0.72)
    rimLight.position.set(-5.5, 4.2, -5.5)
    scene.add(rimLight)

    const warmFill = new THREE.PointLight('#f5bc69', 1.2, 11, 1.8)
    warmFill.position.set(0, 1.8, 3.8)
    scene.add(warmFill)

    // Tree rig
    const rig = createTreeRig(theme, treeStyle, treeColor, giftTheme, customTreeHex)
    rigRef.current = rig
    scene.add(rig.root)

    // Decoration container
    const decorGroup = new THREE.Group()
    decorGroupRef.current = decorGroup
    scene.add(decorGroup)

    // Ghost placement preview group
    const previewGroup = new THREE.Group()
    previewGroup.visible = false
    previewGroupRef.current = previewGroup
    scene.add(previewGroup)

    // Luminous clasp-bead marker that snaps directly onto the yellow spiral garland wire while decorating
    const snapRingGeo = new THREE.SphereGeometry(0.055, 16, 16)
    const snapRingMat = new THREE.MeshBasicMaterial({
      color: '#ffd978',
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    })
    const snapRing = new THREE.Mesh(snapRingGeo, snapRingMat)
    snapRing.visible = false
    snapRingRef.current = snapRing
    scene.add(snapRing)

    const raycaster = new THREE.Raycaster()
    const pointer = new THREE.Vector2()
    let downX = 0
    let downY = 0

    const updatePointer = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect()
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1
    }

    const handlePointerDown = (e: PointerEvent) => {
      downX = e.clientX
      downY = e.clientY
    }

    const tintPreview = (blocked: boolean) => {
      previewGroup.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          const mat = child.material
          if (mat instanceof THREE.MeshStandardMaterial || mat instanceof THREE.MeshPhysicalMaterial) {
            mat.emissive.set(blocked ? '#ff4d5a' : '#2a220d')
            mat.emissiveIntensity = blocked ? 0.85 : 0.15
            mat.opacity = blocked ? 0.45 : 0.72
          } else if (mat instanceof THREE.MeshBasicMaterial) {
            mat.color.set(blocked ? '#ff6470' : '#fff5df')
            mat.opacity = blocked ? 0.55 : 0.65
          }
        }
      })
      snapRingMat.color.set(blocked ? '#ff6470' : '#f2c96f')
    }

    const handlePointerMove = (e: PointerEvent) => {
      if (modeRef.current === 'explore' || modeRef.current === 'tree') {
        previewGroup.visible = false
        snapRing.visible = false
        renderer.domElement.style.cursor = 'grab'
        return
      }
      if (modeRef.current === 'photo' && !selectedPhotoIdRef.current) {
        previewGroup.visible = false
        snapRing.visible = false
        renderer.domElement.style.cursor = 'not-allowed'
        return
      }
      updatePointer(e)
      raycaster.setFromCamera(pointer, camera)
      const hits = raycaster.intersectObject(rig.hitSurface, false)
      if (hits.length > 0) {
        const category = modeRef.current === 'photo' ? 'photo' : 'ornament'
        const snapped = snapPointToTreeLine(hits[0].point, category, styleScaleRef.current)
        const basePos = {
          x: snapped.position.x / styleScaleRef.current,
          y: snapped.position.y,
          z: snapped.position.z / styleScaleRef.current,
        }
        const blocked = hasDecorationOverlap(
          basePos,
          category,
          selectedSizeRef.current,
          decorationsRef.current,
        )

        previewGroup.position.set(snapped.position.x, snapped.position.y, snapped.position.z)
        const yaw = Math.atan2(snapped.normal.x, snapped.normal.z)
        previewGroup.rotation.set(0, yaw, 0)
        previewGroup.visible = true

        // Place glowing clasp bead RIGHT on the yellow spiral garland wire
        snapRing.position.set(snapped.position.x, snapped.position.y, snapped.position.z)
        snapRing.visible = true

        tintPreview(blocked)
        renderer.domElement.style.cursor = blocked ? 'not-allowed' : 'crosshair'
      } else {
        previewGroup.visible = false
        snapRing.visible = false
        renderer.domElement.style.cursor = 'grab'
      }
    }

    const handlePointerLeave = () => {
      previewGroup.visible = false
      snapRing.visible = false
    }

    const handlePointerUp = (e: PointerEvent) => {
      // Distinguish genuine click/tap from orbit drag
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY)
      if (dist > 6) return

      updatePointer(e)
      raycaster.setFromCamera(pointer, camera)

      // In explore/tree mode (or when clicking directly on an existing photo), allow inspecting it up close!
      if (modeRef.current === 'explore' || modeRef.current === 'tree') {
        const hits = raycaster.intersectObjects(decorGroup.children, true)
        if (hits.length > 0) {
          const decId = hits[0].object.userData.decorationId as string | undefined
          if (decId) {
            const match = decorationsRef.current.find((d) => d.id === decId)
            if (match) {
              onSelectRef.current(match)
              return
            }
          }
        }
        return
      }

      // Placement mode: snap strictly onto the nearest branch ring line & prevent any overlap
      const hits = raycaster.intersectObject(rig.hitSurface, false)
      if (hits.length > 0) {
        const category = modeRef.current === 'photo' ? 'photo' : 'ornament'
        const snapped = snapPointToTreeLine(hits[0].point, category, styleScaleRef.current)
        // Store normalized (styleScale=1.0) x/z so switching tree styles keeps Polaroids square & glued to the wire!
        const basePos = {
          x: snapped.position.x / styleScaleRef.current,
          y: snapped.position.y,
          z: snapped.position.z / styleScaleRef.current,
        }
        const blocked = hasDecorationOverlap(
          basePos,
          category,
          selectedSizeRef.current,
          decorationsRef.current,
        )
        if (blocked) {
          onOverlapRef.current()
          return
        }
        onPlaceRef.current(basePos, snapped.normal)
      }
    }

    // Ctrl/Cmd + Wheel zooms smoothly without hijacking normal page scroll
    const handleWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return
      e.preventDefault()
      camGoalRef.current = null
      const offset = camera.position.clone().sub(controls.target)
      const factor = e.deltaY > 0 ? 1.12 : 0.89
      const nextLen = THREE.MathUtils.clamp(offset.length() * factor, MIN_DIST, MAX_DIST)
      offset.setLength(nextLen)
      camera.position.copy(controls.target).add(offset)
    }

    // Native two-finger pinch-to-zoom on mobile/tablets (does not trap single-finger scroll/orbit)
    let pinchStartDist = 0
    let pinchStartRadius = 0
    const getTouchDist = (t1: Touch, t2: Touch) =>
      Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY)

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        camGoalRef.current = null
        controls.enabled = false
        pinchStartDist = getTouchDist(e.touches[0], e.touches[1])
        pinchStartRadius = camera.position.distanceTo(controls.target)
      }
    }

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2 && pinchStartDist > 0) {
        e.preventDefault()
        const dist = getTouchDist(e.touches[0], e.touches[1])
        const scale = pinchStartDist / Math.max(10, dist)
        const nextLen = THREE.MathUtils.clamp(pinchStartRadius * scale, MIN_DIST, MAX_DIST)
        const offset = camera.position.clone().sub(controls.target)
        offset.setLength(nextLen)
        camera.position.copy(controls.target).add(offset)
      }
    }

    const handleTouchEnd = (e: TouchEvent) => {
      if (e.touches.length < 2) {
        pinchStartDist = 0
        controls.enabled = true
      }
    }

    renderer.domElement.addEventListener('pointerdown', handlePointerDown)
    renderer.domElement.addEventListener('pointermove', handlePointerMove)
    renderer.domElement.addEventListener('pointerleave', handlePointerLeave)
    renderer.domElement.addEventListener('pointerup', handlePointerUp)
    renderer.domElement.addEventListener('wheel', handleWheel, { passive: false })
    renderer.domElement.addEventListener('touchstart', handleTouchStart, { passive: true })
    renderer.domElement.addEventListener('touchmove', handleTouchMove, { passive: false })
    renderer.domElement.addEventListener('touchend', handleTouchEnd, { passive: true })
    renderer.domElement.addEventListener('touchcancel', handleTouchEnd, { passive: true })

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return
      const w = container.clientWidth
      const h = Math.max(1, container.clientHeight)
      const aspect = w / h
      camera.aspect = aspect
      camera.fov = aspect < 0.7 ? 46 : 40
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    })
    resizeObserver.observe(container)

    const clock = new THREE.Clock()
    let rafId = 0
    let lastFrameTime = performance.now() / 1000
    const initSph = new THREE.Spherical().setFromVector3(
      camera.position.clone().sub(controls.target),
    )
    let prevCamTheta = initSph.theta
    let prevCamPhi = initSph.phi

    const animate = () => {
      rafId = requestAnimationFrame(animate)
      const elapsed = clock.getElapsedTime()
      const nowSec = performance.now() / 1000
      const dt = Math.min(0.05, Math.max(0.001, nowSec - lastFrameTime))
      lastFrameTime = nowSec

      // Smooth camera transition (spherical orbit keeps zoom distance rock-steady!)
      if (camGoalRef.current) {
        if (camGoalRef.current.mode === 'orbit') {
          const goal = camGoalRef.current
          controls.target.lerp(goal.target, 0.1)
          const curOffset = camera.position.clone().sub(controls.target)
          const curSph = new THREE.Spherical().setFromVector3(curOffset)
          // Shortest angular delta around the 360° circle
          let dTheta = goal.theta - curSph.theta
          while (dTheta > Math.PI) dTheta -= Math.PI * 2
          while (dTheta < -Math.PI) dTheta += Math.PI * 2

          curSph.theta += dTheta * 0.11
          curSph.phi += (goal.phi - curSph.phi) * 0.11
          curSph.radius += (goal.radius - curSph.radius) * 0.11
          camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(curSph))

          if (
            Math.abs(dTheta) < 0.004 &&
            Math.abs(goal.phi - curSph.phi) < 0.004 &&
            Math.abs(goal.radius - curSph.radius) < 0.02
          ) {
            camGoalRef.current = null
          }
        } else {
          camera.position.lerp(camGoalRef.current.pos, 0.09)
          controls.target.lerp(camGoalRef.current.target, 0.1)
          if (
            camera.position.distanceTo(camGoalRef.current.pos) < 0.04 &&
            controls.target.distanceTo(camGoalRef.current.target) < 0.04
          ) {
            camGoalRef.current = null
          }
        }
      }

      controls.update()

      // Measure live 360° rotation + vertical tilt velocity so every hanging Polaroid & ornament sways noticeably!
      const liveSph = new THREE.Spherical().setFromVector3(
        camera.position.clone().sub(controls.target),
      )
      let dCamTheta = liveSph.theta - prevCamTheta
      while (dCamTheta > Math.PI) dCamTheta -= Math.PI * 2
      while (dCamTheta < -Math.PI) dCamTheta += Math.PI * 2
      const dCamPhi = liveSph.phi - prevCamPhi
      prevCamTheta = liveSph.theta
      prevCamPhi = liveSph.phi
      const angularVel = THREE.MathUtils.clamp(dCamTheta / dt, -6.5, 6.5)
      const tiltVel = THREE.MathUtils.clamp(dCamPhi / dt, -4.0, 4.0)

      // Report zoom percentage smoothly only when it changes by 1%+
      const currentDist = liveSph.radius
      const normalized = 1 - (currentDist - MIN_DIST) / (MAX_DIST - MIN_DIST)
      const zoomPct = Math.round(THREE.MathUtils.clamp(normalized, 0, 1) * 100)
      if (Math.abs(zoomPct - lastZoomReportRef.current) >= 1) {
        lastZoomReportRef.current = zoomPct
        onZoomChangeRef.current(zoomPct)
      }

      // Animate fairy lights with selected pattern & speed (always running!)
      applyLightingMode(
        rig,
        lightingRef.current,
        elapsed,
        lightAnimRef.current,
        lightSpeedRef.current,
      )

      // Gentle star topper shimmer, drifting snowfall, and lively ornament sway (always running!)
      rig.starGroup.rotation.y = Math.sin(elapsed * 0.55) * 0.22
      const pulse = 1.44 + Math.sin(elapsed * 2.2) * 0.18
      rig.starHalo.scale.set(pulse, pulse, 1)

      // Drifting snowfall
      const attr = rig.snowPoints.geometry.getAttribute('position') as THREE.BufferAttribute
      const arr = attr.array as Float32Array
      for (let i = 0; i < arr.length; i += 3) {
        arr[i + 1] -= 0.011
        arr[i] += Math.sin(elapsed * 0.8 + i) * 0.0022
        if (arr[i + 1] < 0) arr[i + 1] = 8
      }
      attr.needsUpdate = true

      // Lively spring-pendulum sway physics on every ornament & mini Polaroid pinned to the yellow line!
      const stiffness = 19.0
      const damping = 2.4
      meshesMapRef.current.forEach((entry) => {
        const age = nowSec - entry.birth
        if (age >= 0 && age < 0.45) {
          const p = Math.min(1, age / 0.34)
          const elastic = 1 + Math.sin(p * Math.PI) * 0.2 * (1 - p)
          const s = p < 1 ? p * elastic : 1
          entry.group.scale.setScalar(Math.max(0.05, s))
        } else {
          entry.group.scale.setScalar(1)
        }

        // Responsive inertial swing whenever the user moves/spins the tree + gentle breeze
        const breezeZ = Math.sin(elapsed * 1.65 + entry.phase) * 0.052
        const breezeX = Math.cos(elapsed * 1.28 + entry.phase * 1.3) * 0.032
        const inertiaZ = angularVel * (0.52 + (Math.abs(entry.phase) % 0.3))
        const inertiaX = Math.abs(angularVel) * 0.2 + tiltVel * 0.6

        const forceZ = -stiffness * entry.swingZ - damping * entry.velZ + inertiaZ * 8.4
        entry.velZ += forceZ * dt
        entry.swingZ += entry.velZ * dt
        entry.swingZ = THREE.MathUtils.clamp(entry.swingZ, -0.62, 0.62)

        const forceX = -stiffness * entry.swingX - damping * entry.velX + inertiaX * 6.5
        entry.velX += forceX * dt
        entry.swingX += entry.velX * dt
        entry.swingX = THREE.MathUtils.clamp(entry.swingX, -0.4, 0.4)

        entry.group.rotation.z = entry.baseRotZ + entry.swingZ + breezeZ
        entry.group.rotation.x = entry.swingX + breezeX
      })

      // Update charming miniature Christmas train circling the base
      updateChristmasTrain(rig.trainRig, dt, trainEnabledRef.current)

      renderer.render(scene, camera)
    }

    animate()

    return () => {
      cancelAnimationFrame(rafId)
      resizeObserver.disconnect()
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown)
      renderer.domElement.removeEventListener('pointermove', handlePointerMove)
      renderer.domElement.removeEventListener('pointerleave', handlePointerLeave)
      renderer.domElement.removeEventListener('pointerup', handlePointerUp)
      renderer.domElement.removeEventListener('wheel', handleWheel)
      renderer.domElement.removeEventListener('touchstart', handleTouchStart)
      renderer.domElement.removeEventListener('touchmove', handleTouchMove)
      renderer.domElement.removeEventListener('touchend', handleTouchEnd)
      renderer.domElement.removeEventListener('touchcancel', handleTouchEnd)
      // Clear cached decoration mesh map so React StrictMode remounts re-populate cleanly
      meshesMapRef.current.clear()
      controls.dispose()
      snapRingGeo.dispose()
      snapRingMat.dispose()
      rig.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Sync theme & tree color (preset or custom hex) changes onto the 3D tree
  useEffect(() => {
    if (rigRef.current) {
      applyTreeTheme(rigRef.current, theme, treeColor, customTreeHex)
    }
  }, [theme, treeColor, customTreeHex])

  // Sync tree style silhouette AND smoothly reposition every decoration onto the scaled garland wire!
  useEffect(() => {
    const scale = getTreeStyleScale(treeStyle)
    if (rigRef.current) {
      applyTreeStyle(rigRef.current, treeStyle)
    }
    const map = meshesMapRef.current
    decorationsRef.current.forEach((dec) => {
      const entry = map.get(dec.id)
      if (entry) {
        entry.group.position.set(
          dec.position.x * scale,
          dec.position.y,
          dec.position.z * scale,
        )
      }
    })
  }, [treeStyle])

  // Sync gift box theme underneath the tree
  useEffect(() => {
    if (rigRef.current) {
      populateGiftBoxes(rigRef.current.giftsGroup, giftTheme)
    }
  }, [giftTheme])

  // Sync tree topper shape & color live
  useEffect(() => {
    if (rigRef.current) {
      populateTopper(rigRef.current.starGroup, topperKind, topperColor)
    }
  }, [topperKind, topperColor])

  // Rebuild translucent hover preview object when user switches ornament/photo/size/color
  useEffect(() => {
    const previewGroup = previewGroupRef.current
    if (!previewGroup) return
    while (previewGroup.children.length > 0) {
      previewGroup.remove(previewGroup.children[0])
    }
    if (mode === 'ornament') {
      const ghost = buildOrnamentObject(selectedOrnament, selectedColor, selectedSize)
      ghost.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          const mat = child.material
          if (mat instanceof THREE.MeshStandardMaterial || mat instanceof THREE.MeshPhysicalMaterial) {
            mat.transparent = true
            mat.opacity = 0.62
          }
        }
      })
      previewGroup.add(ghost)
    } else if (mode === 'photo' && selectedPhotoId) {
      const frame = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.5, 0.016),
        new THREE.MeshBasicMaterial({
          color: '#fff5df',
          transparent: true,
          opacity: 0.58,
          wireframe: false,
        }),
      )
      const s = selectedSize === 'sm' ? 0.78 : 1.02
      frame.scale.setScalar(s)
      previewGroup.add(frame)
    }
  }, [mode, selectedOrnament, selectedColor, selectedSize, selectedPhotoId])

  // Reconcile placed decorations incrementally without flickering unchanged items
  useEffect(() => {
    const decorGroup = decorGroupRef.current
    if (!decorGroup) return
    const map = meshesMapRef.current
    const activeIds = new Set(decorations.map((d) => d.id))

    // Remove deleted items
    map.forEach((entry, id) => {
      if (!activeIds.has(id)) {
        decorGroup.remove(entry.group)
        map.delete(id)
      }
    })

    // Add new or changed items
    const isInitialLoad = map.size === 0
    decorations.forEach((dec) => {
      const photo = dec.photoId ? photos.find((p) => p.id === dec.photoId) : undefined
      const key = `${dec.category}-${dec.kind ?? ''}-${dec.color ?? ''}-${dec.size}-${photo?.dataUrl.slice(0, 32) ?? ''}-${dec.position.x.toFixed(2)}`
      const existing = map.get(dec.id)
      if (existing && existing.key === key) return
      if (existing) {
        decorGroup.remove(existing.group)
      }
      const meshGroup = createDecorationMesh(dec, photo?.dataUrl, loaderRef.current)
      // Keep Polaroids perfectly square & ornaments round while pinned to the scaled garland wire!
      const s = styleScaleRef.current
      meshGroup.position.set(dec.position.x * s, dec.position.y, dec.position.z * s)
      decorGroup.add(meshGroup)
      map.set(dec.id, {
        group: meshGroup,
        baseRotZ: dec.tiltZ,
        birth: isInitialLoad ? -10 : performance.now() / 1000,
        key,
        swingZ: 0,
        velZ: isInitialLoad ? 0 : 1.15,
        swingX: 0,
        velX: 0,
        phase: (dec.position.x * 7.3 + dec.position.y * 5.1 + dec.position.z * 3.7) % (Math.PI * 2),
      })
    })
  }, [decorations, photos])

  // Respond to camera control dock commands (rotate, angle presets, zoom, reset, focus photo)
  useEffect(() => {
    if (!cameraCommand || !cameraRef.current || !controlsRef.current) return
    const camera = cameraRef.current
    const controls = controlsRef.current
    const offset = camera.position.clone().sub(controls.target)
    const spherical = new THREE.Spherical().setFromVector3(offset)

    if (cameraCommand.type === 'reset') {
      const defSph = new THREE.Spherical().setFromVector3(
        DEFAULT_CAM_POS.clone().sub(DEFAULT_TARGET),
      )
      camGoalRef.current = {
        mode: 'orbit',
        radius: defSph.radius,
        phi: defSph.phi,
        theta: defSph.theta,
        target: DEFAULT_TARGET.clone(),
      }
    } else if (cameraCommand.type === 'rotate' && cameraCommand.value !== undefined) {
      camGoalRef.current = {
        mode: 'orbit',
        radius: spherical.radius,
        phi: spherical.phi,
        theta: spherical.theta + cameraCommand.value,
        target: DEFAULT_TARGET.clone(),
      }
    } else if (cameraCommand.type === 'angle' && cameraCommand.angle !== undefined) {
      // Orbit smoothly around the outside of the tree at the exact current zoom distance
      camGoalRef.current = {
        mode: 'orbit',
        radius: spherical.radius,
        phi: Math.PI * 0.44,
        theta: cameraCommand.angle,
        target: DEFAULT_TARGET.clone(),
      }
    } else if (cameraCommand.type === 'zoomDelta' && cameraCommand.value !== undefined) {
      camGoalRef.current = {
        mode: 'orbit',
        radius: THREE.MathUtils.clamp(spherical.radius + cameraCommand.value, MIN_DIST, MAX_DIST),
        phi: spherical.phi,
        theta: spherical.theta,
        target: controls.target.clone(),
      }
    } else if (cameraCommand.type === 'zoomTo' && cameraCommand.value !== undefined) {
      const normalized = THREE.MathUtils.clamp(cameraCommand.value / 100, 0, 1)
      camGoalRef.current = {
        mode: 'orbit',
        radius: MAX_DIST - normalized * (MAX_DIST - MIN_DIST),
        phi: spherical.phi,
        theta: spherical.theta,
        target: controls.target.clone(),
      }
    } else if (cameraCommand.type === 'focusPoint' && cameraCommand.point) {
      const targetPt = new THREE.Vector3(
        cameraCommand.point.x,
        cameraCommand.point.y,
        cameraCommand.point.z,
      )
      const normalDir = cameraCommand.normal
        ? new THREE.Vector3(cameraCommand.normal.x, 0.08, cameraCommand.normal.z).normalize()
        : targetPt.clone().setY(0).normalize()
      const focusCamPos = targetPt.clone().addScaledVector(normalDir, 2.15)
      focusCamPos.y = Math.max(1.2, targetPt.y + 0.14)
      camGoalRef.current = { mode: 'focus', pos: focusCamPos, target: targetPt }
    }
  }, [cameraCommand])

  // Export clean PNG snapshot on request
  useEffect(() => {
    if (snapshotTrigger === 0 || !rendererRef.current || !sceneRef.current || !cameraRef.current) {
      return
    }
    rendererRef.current.render(sceneRef.current, cameraRef.current)
    try {
      const dataUrl = rendererRef.current.domElement.toDataURL('image/png')
      onSnapshotRef.current(dataUrl)
    } catch {
      // ignore export errors
    }
  }, [snapshotTrigger])

  if (webglError) {
    return (
      <div className="flex h-full w-full items-center justify-center p-6 text-center">
        <div className="glass-panel max-w-sm rounded-3xl p-6">
          <p className="font-serif text-lg text-[var(--fg)]">3D preview unavailable</p>
          <p className="mt-2 text-sm text-[var(--fg-muted)]">
            This browser does not currently allow WebGL rendering. Scroll down to see the pixel bouquet surprise.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div
      ref={containerRef}
      className="h-full w-full touch-none select-none"
      aria-label="Interactive 3D Christmas tree canvas. Drag to rotate 360 degrees."
    />
  )
}
