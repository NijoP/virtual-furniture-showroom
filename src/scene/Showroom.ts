import * as THREE from 'three'
import type { ViewId } from '../data/catalog'
import { buildItems } from './items'
import type { BuiltItem } from './items'
import { ROOM, buildEnvironment, buildRoom } from './room'
import { markerTexture } from './kit'
import type { V3 } from './kit'

export type Mode = 'orbit' | 'walk'

const VIEWS: Record<ViewId, { pos: V3; target: V3 }> = {
  entrance: { pos: [0, 1.65, 13.1], target: [0, 1.6, 8.1] },
  living: { pos: [-3.0, 1.75, 10.9], target: [-6.9, 0.75, 6.8] },
  curtains: { pos: [3.4, 1.75, 0.9], target: [10.8, 1.75, -0.7] },
  dining: { pos: [-2.9, 1.85, 2.9], target: [-6.9, 1.0, -0.4] },
  bedroom: { pos: [-3.6, 1.75, -8.8], target: [-7.0, 0.75, -12.4] },
  rugs: { pos: [2.9, 2.2, 12.0], target: [7.6, 0.7, 7.2] },
  office: { pos: [4.6, 1.75, -7.2], target: [8.7, 0.9, -10.3] },
  overview: { pos: [13, 16.5, 18.5], target: [0.3, 0, 1.2] },
}
const EYE = 1.6
const AIR_MIN = new THREE.Vector3(-45, 0.5, -45)
const AIR_MAX = new THREE.Vector3(45, 50, 45)
const BOX_MIN = new THREE.Vector3(0.35 - ROOM.hx, 0.25, 0.35 - ROOM.hz)
const BOX_MAX = new THREE.Vector3(ROOM.hx - 0.35, ROOM.h - 0.25, ROOM.hz - 0.35)
const MOVE_KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']
const { clamp } = THREE.MathUtils

interface Glide { t: number; dur: number; p0: THREE.Vector3; p1: THREE.Vector3; t0: THREE.Vector3; t1: THREE.Vector3 }

export interface ShowroomOptions {
  onSelect: (id: string | null) => void
  onHover?: (id: string | null, x: number, y: number) => void
}

export class Showroom {
  private container: HTMLElement
  private opts: ShowroomOptions
  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(52, 1, 0.1, 140)
  private env: THREE.WebGLRenderTarget
  private ceiling: THREE.Object3D
  /** Outside the shell (the dollhouse overview), so room clamps are relaxed. */
  private aerial = false
  private items: BuiltItem[]
  private applySwatch: (id: string, hex: string) => void
  private spots: THREE.Sprite[] = []
  private hoverRing: THREE.Mesh
  private selectRing: THREE.Mesh
  private observer: ResizeObserver
  private abort = new AbortController()
  private frame = 0
  private last = performance.now()
  private calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  private mode: Mode = 'orbit'
  private pos = new THREE.Vector3(...VIEWS.entrance.pos)
  private target = new THREE.Vector3(...VIEWS.entrance.target)
  private radius = 1
  private theta = 0
  private phi = 1
  private yaw = 0
  private pitch = 0
  private glide: Glide | null = null

  private pointers = new Map<number, { x: number; y: number }>()
  private moved = 0
  private multi = false
  private keys = new Set<string>()
  private ray = new THREE.Raycaster()
  private hoverAt: { x: number; y: number } | null = null
  private hovered: string | null = null
  private selected: string | null = null

  constructor(container: HTMLElement, opts: ShowroomOptions) {
    this.container = container
    this.opts = opts
    const r = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    this.renderer = r
    r.outputColorSpace = THREE.SRGBColorSpace
    r.toneMapping = THREE.ACESFilmicToneMapping
    r.toneMappingExposure = 1.05
    r.shadowMap.enabled = true
    // three 0.188 removed PCFSoftShadowMap; PCFShadowMap is the soft filter now.
    r.shadowMap.type = THREE.PCFShadowMap
    const el = r.domElement
    el.style.cssText = 'display:block;width:100%;height:100%;touch-action:none;outline:none'
    container.appendChild(el)

    this.scene.background = new THREE.Color('#F5F0E8')
    this.env = buildEnvironment(r)
    this.scene.environment = this.env.texture
    this.scene.environmentIntensity = 0.34
    this.ceiling = buildRoom(this.scene, window.innerWidth < 768 ? 2048 : 4096)
    const built = buildItems(this.scene)
    this.items = built.items
    this.applySwatch = built.setSwatch

    const marker = new THREE.SpriteMaterial({ map: markerTexture(), transparent: true, depthWrite: false, toneMapped: false })
    for (const it of this.items) {
      const s = new THREE.Sprite(marker)
      s.position.copy(it.spot)
      s.renderOrder = 10
      s.userData.itemId = it.id
      this.spots.push(s)
      this.scene.add(s)
    }
    this.hoverRing = this.makeRing(0.55)
    this.selectRing = this.makeRing(0.95)

    // Nothing in the room moves, so the shadow map is rendered once.
    r.shadowMap.autoUpdate = false
    r.shadowMap.needsUpdate = true

    const sig = { signal: this.abort.signal }
    el.addEventListener('pointerdown', this.onDown, sig)
    el.addEventListener('pointermove', this.onMove, sig)
    el.addEventListener('pointerup', this.onUp, sig)
    el.addEventListener('pointercancel', this.onCancel, sig)
    el.addEventListener('pointerleave', () => { this.hoverAt = null; this.setHover(null, 0, 0) }, sig)
    el.addEventListener('wheel', this.onWheel, { ...sig, passive: false })
    el.addEventListener('contextmenu', (e) => e.preventDefault(), sig)
    window.addEventListener('keydown', this.onKey, sig)
    window.addEventListener('keyup', (e) => { this.keys.delete(e.code) }, sig)
    window.addEventListener('blur', () => this.keys.clear(), sig)

    this.observer = new ResizeObserver(() => this.resize())
    this.observer.observe(container)
    this.resize()
    this.sync()
    this.frame = requestAnimationFrame(this.tick)
  }

  goTo(view: ViewId): void {
    this.select(null)
    const v = VIEWS[view]
    const p = new THREE.Vector3(...v.pos), t = new THREE.Vector3(...v.target)
    const air = view === 'overview' && this.mode === 'orbit'
    if (air && this.camera.aspect < 1) p.sub(t).multiplyScalar(1.5).add(t)
    this.startGlide(p, t, air)
  }

  focusItem(id: string): void {
    const it = this.items.find((i) => i.id === id)
    if (!it) return
    this.select(id)
    // Three-quarter hero angle: back off until the bounding sphere fits the narrower field of view.
    const half = THREE.MathUtils.degToRad(this.camera.fov / 2)
    const fit = Math.min(half, Math.atan(Math.tan(half) * this.camera.aspect))
    const dist = Math.max((it.radius * 0.92) / Math.sin(fit), 1.5)
    const { yaw, elev } = it.place
    const dir = new THREE.Vector3(Math.sin(yaw) * Math.cos(elev), Math.sin(elev), Math.cos(yaw) * Math.cos(elev))
    this.startGlide(dir.multiplyScalar(dist).add(it.center), it.center.clone())
  }

  setSwatch(id: string, hex: string): void {
    this.applySwatch(id, hex)
  }

  setMode(mode: Mode): void {
    if (mode === this.mode) return
    const dir = this.target.clone().sub(this.pos).normalize()
    this.mode = mode
    this.keys.clear()
    if (mode === 'walk') {
      dir.y = clamp(dir.y, -0.25, 0.25)
      const p = this.pos.clone().setY(EYE)
      this.startGlide(p, p.clone().addScaledVector(dir, 3))
    } else {
      this.glide = null
      this.target.copy(this.pos).addScaledVector(dir, 3).clamp(BOX_MIN, BOX_MAX)
      this.sync()
    }
  }

  dispose(): void {
    cancelAnimationFrame(this.frame)
    this.abort.abort()
    this.observer.disconnect()
    const seen = new Set<{ dispose: () => void }>()
    this.scene.traverse((o) => {
      if (o instanceof THREE.Light) o.dispose()
      if (!(o instanceof THREE.Mesh || o instanceof THREE.Sprite)) return
      seen.add(o.geometry)
      if (o instanceof THREE.InstancedMesh) o.dispose()
      const m = o.material as THREE.Material
      seen.add(m)
      for (const v of Object.values(m)) if (v instanceof THREE.Texture) seen.add(v)
    })
    seen.forEach((d) => d.dispose())
    this.env.dispose()
    this.scene.clear()
    this.renderer.dispose()
    this.renderer.forceContextLoss()
    this.renderer.domElement.remove()
  }

  private makeRing(opacity: number) {
    const m = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1, 72),
      new THREE.MeshBasicMaterial({ color: '#E6B455', transparent: true, opacity, depthWrite: false, toneMapped: false }),
    )
    m.rotation.x = -Math.PI / 2
    m.visible = false
    this.scene.add(m)
    return m
  }

  private showRing(ring: THREE.Mesh, id: string | null) {
    const it = id ? this.items.find((i) => i.id === id) : undefined
    ring.visible = !!it
    if (!it) return
    ring.position.copy(it.ringPos)
    ring.scale.set(it.ringSize.x, it.ringSize.y, 1)
  }

  private select(id: string | null) {
    this.selected = id
    this.showRing(this.selectRing, id)
    if (this.hovered === id) this.showRing(this.hoverRing, null)
  }

  private setHover(id: string | null, x: number, y: number) {
    if (id || this.hovered) this.opts.onHover?.(id, id ? x : 0, id ? y : 0)
    if (id === this.hovered) return
    this.hovered = id
    this.renderer.domElement.style.cursor = id ? 'pointer' : 'grab'
    this.showRing(this.hoverRing, id === this.selected ? null : id)
  }

  private startGlide(p1: THREE.Vector3, t1: THREE.Vector3, air = false) {
    if (this.mode === 'walk') p1.y = EYE
    if (!air) p1.clamp(BOX_MIN, BOX_MAX)
    this.glide = { t: 0, dur: this.calm ? 0.01 : 1.1, p0: this.pos.clone(), p1, t0: this.target.clone(), t1 }
  }

  /** Derive orbit and look angles from the current position and target. */
  private sync() {
    this.aerial = this.pos.y > BOX_MAX.y + 0.05
    const o = this.pos.clone().sub(this.target)
    this.radius = Math.max(o.length(), 0.01)
    this.theta = Math.atan2(o.x, o.z)
    this.phi = Math.acos(clamp(o.y / this.radius, -1, 1))
    this.yaw = Math.atan2(-o.x, -o.z)
    this.pitch = Math.asin(clamp(-o.y / this.radius, -1, 1))
  }

  private applyOrbit() {
    this.radius = clamp(this.radius, 0.9, this.aerial ? 60 : 24)
    this.phi = clamp(this.phi, 0.12, this.aerial ? 1.35 : 1.75)
    const min = this.aerial ? AIR_MIN : BOX_MIN, max = this.aerial ? AIR_MAX : BOX_MAX
    const s = Math.sin(this.phi)
    const d = new THREE.Vector3(s * Math.sin(this.theta), Math.cos(this.phi), s * Math.cos(this.theta))
    // Shorten the arm where it would leave the room.
    let len = this.radius
    for (const k of ['x', 'y', 'z'] as const) {
      if (d[k] > 1e-5) len = Math.min(len, (max[k] - this.target[k]) / d[k])
      else if (d[k] < -1e-5) len = Math.min(len, (min[k] - this.target[k]) / d[k])
    }
    this.pos.copy(this.target).addScaledVector(d, Math.max(len, 0.05))
  }

  private applyLook() {
    this.pitch = clamp(this.pitch, -1.2, 1.2)
    this.pos.clamp(BOX_MIN, BOX_MAX)
    const c = Math.cos(this.pitch)
    this.target.set(Math.sin(this.yaw) * c, Math.sin(this.pitch), Math.cos(this.yaw) * c).multiplyScalar(3).add(this.pos)
  }

  private walk(forward: number, side: number) {
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw)
    this.pos.x += s * forward - c * side
    this.pos.z += c * forward + s * side
    this.applyLook()
  }

  private pan(dx: number, dy: number) {
    const k = (this.radius * 1.1) / Math.max(this.container.clientHeight, 1)
    const right = new THREE.Vector3().setFromMatrixColumn(this.camera.matrix, 0)
    const up = new THREE.Vector3().setFromMatrixColumn(this.camera.matrix, 1)
    this.target.addScaledVector(right, -dx * k).addScaledVector(up, dy * k)
    this.target.x = clamp(this.target.x, 0.6 - ROOM.hx, ROOM.hx - 0.6)
    this.target.y = clamp(this.target.y, this.aerial ? 0 : 0.3, 3)
    this.target.z = clamp(this.target.z, 0.6 - ROOM.hz, ROOM.hz - 0.6)
    this.applyOrbit()
  }

  private pick(x: number, y: number): string | null {
    const b = this.renderer.domElement.getBoundingClientRect()
    this.ray.setFromCamera(new THREE.Vector2(((x - b.left) / b.width) * 2 - 1, 1 - ((y - b.top) / b.height) * 2), this.camera)
    const spot = this.ray.intersectObjects(this.spots, false)[0]
    const hit = this.ray.intersectObjects(this.items.map((i) => i.group), true)[0]
    if (spot && (!hit || spot.distance < hit.distance)) return spot.object.userData.itemId as string
    let o: THREE.Object3D | null = hit?.object ?? null
    while (o) {
      if (o.userData.itemId) return o.userData.itemId as string
      o = o.parent
    }
    return null
  }

  private onDown = (e: PointerEvent) => {
    this.renderer.domElement.setPointerCapture(e.pointerId)
    if (this.pointers.size === 0) { this.moved = 0; this.multi = false }
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (this.pointers.size > 1) this.multi = true
  }

  private onMove = (e: PointerEvent) => {
    const p = this.pointers.get(e.pointerId)
    if (!p) {
      if (e.pointerType === 'mouse') this.hoverAt = { x: e.clientX, y: e.clientY }
      return
    }
    const dx = e.clientX - p.x, dy = e.clientY - p.y
    const pts = [...this.pointers.values()]
    const gap = () => (pts.length < 2 ? 0 : Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y))
    const before = gap()
    p.x = e.clientX
    p.y = e.clientY
    this.moved += Math.hypot(dx, dy)
    if (this.moved < 6) return
    this.hoverAt = null
    this.setHover(null, 0, 0)
    if (this.glide) { this.glide = null; this.sync() }

    if (pts.length >= 2) {
      const after = gap()
      if (this.mode === 'walk') this.walk(-dy * 0.008, 0)
      else {
        if (before > 0 && after > 0) this.radius *= before / after
        this.pan(dx / 2, dy / 2)
      }
    } else if (this.mode === 'walk') {
      this.yaw += dx * 0.004
      this.pitch += dy * 0.004
      this.applyLook()
    } else if (e.buttons & 2) {
      this.pan(dx, dy)
    } else {
      this.theta -= dx * 0.005
      this.phi -= dy * 0.005
      this.applyOrbit()
    }
  }

  private onUp = (e: PointerEvent) => {
    if (!this.pointers.delete(e.pointerId)) return
    if (this.pointers.size > 0 || this.multi || this.moved >= 6 || e.button !== 0) return
    const id = this.pick(e.clientX, e.clientY)
    if (!id) return
    this.focusItem(id)
    this.opts.onSelect(id)
  }

  private onCancel = (e: PointerEvent) => {
    this.pointers.delete(e.pointerId)
    this.multi = true
  }

  private onWheel = (e: WheelEvent) => {
    e.preventDefault()
    if (this.glide) { this.glide = null; this.sync() }
    const d = clamp(e.deltaY * (e.deltaMode === 1 ? 30 : 1), -120, 120)
    if (this.mode === 'walk') this.walk(-d * 0.004, 0)
    else {
      this.radius *= Math.exp(d * 0.0012)
      this.applyOrbit()
      // Do not bank zoom-out beyond the wall.
      this.radius = Math.max(0.9, Math.min(this.radius, this.pos.distanceTo(this.target)))
    }
  }

  private onKey = (e: KeyboardEvent) => {
    if (this.mode !== 'walk' || e.ctrlKey || e.metaKey || e.altKey || !MOVE_KEYS.includes(e.code)) return
    if (e.target instanceof HTMLElement && e.target.closest('input,textarea,select,[contenteditable]')) return
    e.preventDefault()
    this.keys.add(e.code)
  }

  private resize() {
    const w = Math.max(this.container.clientWidth, 1), h = Math.max(this.container.clientHeight, 1)
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, w < 768 ? 1.5 : 2))
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / h
    this.camera.fov = w / h < 1 ? 68 : 52
    this.camera.updateProjectionMatrix()
  }

  private tick = (now: number) => {
    this.frame = requestAnimationFrame(this.tick)
    const dt = Math.min(Math.max(now - this.last, 0) / 1000, 0.05)
    this.last = now

    if (this.keys.size > 0) {
      if (this.glide) { this.glide = null; this.sync() }
      const on = (a: string, b: string) => (this.keys.has(a) || this.keys.has(b) ? 1 : 0)
      const f = on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown')
      const s = on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft')
      const k = (3.2 * dt) / Math.max(Math.hypot(f, s), 1)
      this.walk(f * k, s * k)
    }
    const g = this.glide
    if (g) {
      g.t = Math.min(g.t + dt / g.dur, 1)
      const e = g.t < 0.5 ? 4 * g.t ** 3 : 1 - (2 - 2 * g.t) ** 3 / 2
      this.pos.lerpVectors(g.p0, g.p1, e)
      this.target.lerpVectors(g.t0, g.t1, e)
      if (g.t >= 1) { this.glide = null; this.sync() }
    }
    this.camera.position.copy(this.pos)
    this.camera.lookAt(this.target)
    this.camera.updateMatrixWorld()
    // Seen from above, the roof lifts off.
    this.ceiling.visible = this.pos.y < ROOM.h - 0.1

    if (this.hoverAt && this.pointers.size === 0) {
      this.setHover(this.pick(this.hoverAt.x, this.hoverAt.y), this.hoverAt.x, this.hoverAt.y)
      this.hoverAt = null
    }
    const time = now / 1000
    this.spots.forEach((s, i) => {
      if (!this.calm) s.position.y = this.items[i].spot.y + Math.sin(time * 1.8 + i) * 0.035
      const size = clamp(s.position.distanceTo(this.pos) * 0.036, 0.13, 0.9)
      s.scale.setScalar(s.userData.itemId === this.hovered ? size * 1.3 : size)
    })
    this.renderer.render(this.scene, this.camera)
  }
}
