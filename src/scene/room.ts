import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { Builder, asData, ball, brickTexture, cyl, floorTexture, grainTexture, plasterTexture, rbox, skyTexture, travertineTexture, weaveTexture } from './kit'
import type { V3 } from './kit'
import { WINDOWS_Z } from './items'

/** Half extents and height. The glass entrance is at +z, the brick feature wall at -z. */
export const ROOM = { hx: 11, hz: 14, h: 4.2 }
const AISLE = 2.2

/** Builds the shell and lights; returns the ceiling group, which hides in the aerial view. */
export function buildRoom(scene: THREE.Scene, shadowSize: number) {
  const { hx, hz, h } = ROOM
  const Q = Math.PI / 2
  const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o)
  const ceiling = new THREE.Group()
  scene.add(ceiling)
  const plane = (w: number, d: number, mat: THREE.Material, p: V3, r: V3, parent: THREE.Object3D = scene) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat)
    m.position.set(...p)
    m.rotation.set(...r)
    m.receiveShadow = true
    parent.add(m)
  }

  const oakMap = floorTexture()
  const oak = std({ color: '#d6bd9c', map: oakMap, roughnessMap: asData(oakMap), roughness: 0.85 })
  const stoneMap = travertineTexture()
  const stone = std({ color: '#e6d6be', map: stoneMap, roughnessMap: asData(stoneMap), roughness: 0.42 })
  const plaster = std({ color: '#F5EBDC', map: plasterTexture(), roughness: 0.96 })
  const side = hx - AISLE
  for (const s of [-1, 1]) plane(hz * 2, side, oak, [s * (AISLE + side / 2), 0, 0], [-Q, 0, Q])
  plane(AISLE * 2, hz * 2, stone, [0, 0, 0], [-Q, 0, 0])
  plane(hz * 2, h, plaster, [hx, h / 2, 0], [0, -Q, 0])
  plane(hz * 2, h, plaster, [-hx, h / 2, 0], [0, Q, 0])
  plane(hx * 2, h, plaster, [0, h / 2, hz], [0, Math.PI, 0])
  plane(hx * 2, h, std({ color: '#fff0e6', map: brickTexture(), roughness: 0.95 }), [0, h / 2, -hz], [0, 0, 0])
  plane(hx * 2, hz * 2, std({ color: '#FBF8F2', roughness: 1 }), [0, h, 0], [Q, 0, 0], ceiling)

  const grain = grainTexture()
  const trim = std({ color: '#FFFCF6', roughness: 0.6 })
  const bronze = std({ color: '#3a322b', roughness: 0.4, metalness: 0.6 })
  const brass = std({ color: '#a98b5a', roughness: 0.3, metalness: 0.85 })
  const teak = std({ color: '#96643c', roughness: 0.55, map: grain })
  const beam = std({ color: '#b98a5c', roughness: 0.7, map: grain })
  const lamp = new THREE.MeshBasicMaterial({ color: '#fff0d2' })
  const cove = new THREE.MeshBasicMaterial({ color: '#ffd9a0' })
  const sky = new THREE.MeshBasicMaterial({ map: skyTexture(), toneMapped: false })

  // Fixed shell details
  const b = new Builder()
  for (const s of [-1, 1]) {
    b.add(trim, new THREE.BoxGeometry(0.025, 0.12, hz * 2), [s * (hx - 0.012), 0.06, 0])
    b.add(brass, new THREE.BoxGeometry(0.03, 0.006, hz * 2), [s * AISLE, 0.002, 0])
    // Bay dividers: slatted teak screen by the wall, low plinth towards the aisle
    for (const z of [-4.5, 4.5]) {
      for (let i = 0; i < 24; i++) b.add(teak, new THREE.BoxGeometry(0.035, 3.3, 0.09), [s * (8.1 + i * 0.123), 1.75, z])
      b.add(teak, rbox(2.94, 0.1, 0.16, 0.01), [s * 9.52, 0.05, z])
      b.add(teak, rbox(2.94, 0.06, 0.16, 0.01), [s * 9.52, 3.43, z])
      b.add(trim, rbox(2.5, 0.28, 0.42, 0.02), [s * 6.75, 0.14, z])
      b.add(teak, rbox(2.54, 0.035, 0.46, 0.01), [s * 6.75, 0.297, z])
    }
  }
  // Slatted panel with a halo, closing the view down the promenade
  b.add(cove, new THREE.BoxGeometry(4.1, 3.3, 0.02), [0, 1.85, 0.03 - hz])
  b.add(bronze, new THREE.BoxGeometry(3.94, 3.14, 0.04), [0, 1.85, 0.07 - hz])
  for (let i = 0; i < 36; i++) b.add(teak, new THREE.BoxGeometry(0.055, 3.14, 0.06), [-1.92 + i * 0.1097, 1.85, 0.12 - hz])
  b.add(teak, rbox(3.2, 0.42, 0.5, 0.02), [0, 0.21, 0.45 - hz])

  // Plain area rugs that ground the living and bedroom groups (dressing, not catalogue items)
  const rug = std({ color: '#b9a48a', roughness: 1, map: weaveTexture() })
  b.add(rug, new THREE.BoxGeometry(4.6, 0.012, 5.2), [-6.2, 0.006, 7.9])
  b.add(rug, new THREE.BoxGeometry(4.2, 0.012, 2.6), [-6.6, 0.006, -11.5])
  b.add(rug, new THREE.BoxGeometry(3, 0.012, 3), [7.8, 0.006, -9.6])

  // Glazed entrance
  b.add(sky, new THREE.PlaneGeometry(10, 3.3), [0, 1.65, hz - 0.01], [0, Math.PI, 0])
  for (const x of [-5, -3.2, -1.3, 0, 1.3, 3.2, 5]) b.add(bronze, rbox(0.07, 3.3, 0.08, 0.008), [x, 1.65, hz - 0.05])
  for (const y of [0.05, 2.55, 3.32]) b.add(bronze, rbox(10.07, 0.08, 0.08, 0.008), [0, y, hz - 0.05])
  for (const x of [-0.16, 0.16]) b.add(brass, cyl(0.018, 0.018, 0.9, 12), [x, 1.15, hz - 0.13])

  // Curtain-wall windows
  for (const z of WINDOWS_Z) {
    b.add(sky, new THREE.PlaneGeometry(1.7, 3.1), [hx - 0.01, 1.85, z], [0, -Q, 0])
    for (const s of [-1, 1]) {
      b.add(trim, rbox(0.07, 3.24, 0.07, 0.008), [hx - 0.03, 1.85, z + s * 0.87])
      b.add(trim, rbox(0.07, 0.07, 1.8, 0.008), [hx - 0.03, 1.85 + s * 1.58, z])
    }
    b.add(trim, rbox(0.04, 3.1, 0.035, 0.006), [hx - 0.025, 1.85, z])
    b.add(trim, rbox(0.04, 0.035, 1.7, 0.006), [hx - 0.025, 2.5, z])
  }
  const shell = new THREE.Group()
  b.build(shell)
  scene.add(shell)
  for (const m of shell.children) if (m instanceof THREE.Mesh && (m.material === sky || m.material === cove)) m.castShadow = false

  // Ceiling: beams, skylights over the aisle, cove glow, track spots, aisle globes
  const c = new Builder()
  const STEP = 28 / 12
  for (let i = 0; i <= 12; i++) c.add(beam, rbox(hx * 2, 0.26, 0.17, 0.015), [0, h - 0.13, -hz + i * STEP])
  for (const s of [-1, 1]) {
    c.add(beam, rbox(0.2, 0.3, hz * 2, 0.015), [s * (AISLE + 0.3), h - 0.17, 0])
    c.add(cove, new THREE.BoxGeometry(0.05, 0.03, hz * 2), [s * (hx - 0.3), h - 0.34, 0])
    c.add(trim, new THREE.BoxGeometry(0.04, 0.14, hz * 2), [s * (hx - 0.36), h - 0.35, 0])
    c.add(bronze, new THREE.BoxGeometry(0.04, 0.03, hz * 2 - 1), [s * 5.4, h - 0.3, 0])
    for (let i = 0; i < 12; i++) {
      const z = -hz + (i + 0.5) * STEP
      c.add(bronze, cyl(0.045, 0.05, 0.17, 14), [s * 5.4, h - 0.42, z], [0, 0, s * 0.35])
      c.add(lamp, cyl(0.04, 0.04, 0.008, 14), [s * (5.4 + 0.031), h - 0.505, z], [0, 0, s * 0.35])
    }
  }
  for (let i = 1; i < 12; i += 2) c.add(sky, new THREE.PlaneGeometry(3.4, 1.7), [0, h - 0.01, -hz + (i + 0.5) * STEP], [Q, 0, 0])
  for (let i = 0; i < 5; i++) {
    const z = 8.2 - i * 4.67, y = i % 2 ? 2.95 : 3.15
    c.add(lamp, ball(0.17, 24, 16), [0, y, z])
    c.add(brass, cyl(0.05, 0.07, 0.07, 16), [0, y + 0.19, z])
    c.add(brass, cyl(0.006, 0.006, h - y - 0.2, 6), [0, (h + y + 0.2) / 2, z])
  }
  c.build(ceiling)
  for (const m of ceiling.children) m.castShadow = m instanceof THREE.Mesh && m.material === beam

  // Roof between the skylights: drawn only into the shadow map, so sun falls in bands.
  const roof = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })
  const r = new Builder()
  for (let i = 0; i < 12; i += 2) r.add(roof, new THREE.BoxGeometry(hx * 2, 0.05, STEP), [0, h + 0.1, -hz + (i + 0.5) * STEP])
  r.build(scene)

  scene.add(new THREE.HemisphereLight('#fff6e8', '#c9a27a', 0.85))
  const sun = new THREE.DirectionalLight('#ffd9a2', 2.5)
  sun.position.set(11, 19, 7)
  sun.castShadow = true
  sun.shadow.mapSize.set(shadowSize, shadowSize)
  sun.shadow.bias = -0.0005
  sun.shadow.normalBias = 0.03
  sun.shadow.radius = 3
  const cam = sun.shadow.camera
  cam.left = -18; cam.right = 18; cam.top = 17; cam.bottom = -17; cam.near = 4; cam.far = 45
  scene.add(sun, sun.target)
  const fill = new THREE.DirectionalLight('#ffe9d0', 0.4)
  fill.position.set(-4, 5, 10)
  scene.add(fill)
  return ceiling
}

export function buildEnvironment(renderer: THREE.WebGLRenderer) {
  const s = new RoomEnvironment()
  const gen = new THREE.PMREMGenerator(renderer)
  const target = gen.fromScene(s, 0.04)
  gen.dispose()
  s.dispose()
  return target
}
