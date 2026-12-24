import * as THREE from 'three'
import { CATALOG } from '../data/catalog'
import type { Kind } from '../data/catalog'
import { Builder, ball, boucleTexture, contactTexture, cyl, grainTexture, juteTexture, pleats, rbox, weaveTexture, woolTexture } from './kit'
import type { V3 } from './kit'

export interface Placement {
  pos: V3
  rot: number
  /** Hero camera: world yaw it stands at, and elevation. */
  yaw: number
  elev: number
}

const Q = Math.PI / 2
export const WINDOWS_Z = [-2.9, 0, 2.9]

const at = (x: number, z: number, rot: number, yaw: number, elev = 0.3): Placement => ({ pos: [x, 0, z], rot, yaw, elev })
export const PLACE: Record<Kind, Placement> = {
  // Living: front left
  sofa: at(-6.2, 5.8, 0, 0.75, 0.32),
  coffeeTable: at(-5.9, 7.7, 0, 1.3, 0.55),
  loungeChair: at(-6.4, 9.8, Math.PI, Math.PI - 0.6),
  arcLamp: at(-8.1, 5.5, 1.1, 0.7, 0.06),
  tvConsole: at(-10.74, 8.6, Q, 1.25, 0.25),
  // Curtain wall: mid right
  curtain: at(10.8, WINDOWS_Z[0], -Q, -1.25, 0.02),
  sheer: at(10.8, WINDOWS_Z[1], -Q, -1.85, 0.02),
  blinds: at(10.8, WINDOWS_Z[2], -Q, -1.25, 0.02),
  swatchStand: at(6.6, 2.5, -0.6, -0.3, 0.12),
  // Dining: mid left
  diningTable: at(-6.4, 0, 0, 0.65, 0.4),
  sideboard: at(-10.72, 0, Q, 1.2),
  pendants: at(-6.4, 0, 0, 0.6, -0.08),
  planters: at(-3.7, -2.7, 0.4, 0.6, 0.35),
  // Bedroom: back left
  bed: at(-6.6, -12.75, 0, 0.65, 0.36),
  nightstand: at(-6.6, -13.62, 0, 0.35, 0.25),
  mirror: at(-10.82, -9.4, Q, 1.1, 0.05),
  // Rugs: front right
  juteRug: at(4.2, 7.5, 0, -0.7, 0.7),
  woolRug: at(7.2, 9.5, 0, -0.9, 0.65),
  rugRack: at(9.2, 5.5, 0, -0.45, 0.08),
  cushions: at(10.85, 9.2, -Q, -1.2, 0.1),
  // Office: back right
  desk: at(7.2, -9.6, -Q, -1.05, 0.35),
  officeChair: at(8.35, -9.5, -Q - 0.35, -0.45, 0.25),
  bookshelf: at(10.78, -9.4, -Q, -1.2, 0.08),
  fiddleLeaf: at(9.7, -12.7, 0, -0.7, 0.12),
}

export interface BuiltItem {
  id: string
  group: THREE.Group
  place: Placement
  center: THREE.Vector3
  radius: number
  spot: THREE.Vector3
  ringPos: THREE.Vector3
  ringSize: THREE.Vector2
}

/** Arched outline standing on y = 0. */
function arch(w: number, h: number) {
  const s = new THREE.Shape()
  s.moveTo(-w / 2, 0)
  s.lineTo(w / 2, 0)
  s.lineTo(w / 2, h - w / 2)
  s.absarc(0, h - w / 2, w / 2, 0, Math.PI, false)
  s.lineTo(-w / 2, 0)
  return s
}

export function buildItems(scene: THREE.Scene) {
  const grain = grainTexture()
  const weave = weaveTexture()
  const boucle = boucleTexture()
  const wool = woolTexture()
  const feet: THREE.Matrix4[] = []
  const recolour = new Map<string, { mat: THREE.MeshStandardMaterial; f: number }[]>()
  const std = (color: string, roughness = 0.8, o: THREE.MeshStandardMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, ...o })

  const darkWood = std('#4b3223', 0.55, { map: grain })
  const brass = std('#a98b5a', 0.32, { metalness: 0.85 })
  const linen = std('#e4dac7', 0.95, { map: weave })
  const leaf = std('#5c7a4a', 0.75)
  const leafDark = std('#3e5c3c', 0.75)
  const soil = std('#3b2a20', 1)
  const dark = std('#2b2826', 0.45, { metalness: 0.5 })
  const teal = std('#2e6468', 0.85, { map: weave })
  const mustard = std('#c49a3a', 0.85, { map: weave })
  const rust = std('#a4503c', 0.85, { map: weave })
  const shade = std('#f3e3c4', 0.9, { side: THREE.DoubleSide, emissive: '#ffb765', emissiveIntensity: 0.6 })
  const bulb = std('#fff2d8', 1, { emissive: '#ffd9a0', emissiveIntensity: 2.5 })
  const glass = std('#e8eeee', 0.03, { metalness: 1, envMapIntensity: 1.8 })

  const items: BuiltItem[] = CATALOG.map((item) => {
    const place = PLACE[item.kind]
    const group = new THREE.Group()
    group.userData.itemId = item.id
    group.position.set(...place.pos)
    group.rotation.y = place.rot
    const b = new Builder()
    const mats: { mat: THREE.MeshStandardMaterial; f: number }[] = []
    recolour.set(item.id, mats)
    /** Soft contact shadow under a footprint, in the item's own axes. */
    group.updateMatrixWorld()
    const foot = (x: number, z: number, w: number, d: number, grow = 1.75) => {
      feet.push(new THREE.Matrix4().makeTranslation(x, 0.016, z).multiply(new THREE.Matrix4().makeScale(w * grow, 1, d * grow)).premultiply(group.matrixWorld))
    }
    const main = (roughness: number, o: THREE.MeshStandardMaterialParameters = {}, f = 1) => {
      const mat = std('#ffffff', roughness, o)
      mats.push({ mat, f })
      return mat
    }

    const tub = (m: THREE.Material) => {
      // Curved back: two concentric shells, capped by a rolled rim.
      const arc = Math.PI * 1.15, start = Math.PI - arc / 2
      b.add(m, new THREE.CylinderGeometry(0.39, 0.33, 0.52, 28, 1, true, start, arc), [0, 0.46, 0])
      b.add(m, new THREE.CylinderGeometry(0.29, 0.27, 0.52, 28, 1, true, start, arc), [0, 0.46, 0])
      b.add(m, new THREE.TorusGeometry(0.34, 0.052, 10, 32, arc), [0, 0.72, 0], [Q, 0, arc / 2 + Q + Math.PI - arc])
      for (const s of [-1, 1]) {
        const a = Math.PI + (s * arc) / 2
        b.add(m, new THREE.CapsuleGeometry(0.052, 0.46, 4, 10), [Math.sin(a) * 0.325, 0.48, Math.cos(a) * 0.325])
      }
      b.add(m, cyl(0.33, 0.29, 0.16, 28), [0, 0.27, 0.02])
      b.add(m, ball(0.31, 24, 14), [0, 0.38, 0.04], [0, 0, 0], [1, 0.3, 1])
      for (let i = 0; i < 4; i++) {
        const a = i * Q + Q / 2
        b.add(darkWood, cyl(0.02, 0.014, 0.2, 10), [Math.cos(a) * 0.22, 0.1, Math.sin(a) * 0.22])
      }
    }

    switch (item.kind) {
      case 'sofa': {
        const o = { map: boucle, bumpMap: boucle, bumpScale: 1.2 }
        const m = main(0.96, o)
        const seat = main(0.96, o, 1.06)
        foot(0, 0, 2.9, 0.98, 1.5)
        foot(-0.95, 0.85, 1, 0.75, 1.6)
        b.add(m, rbox(2.9, 0.26, 0.96, 0.07), [0, 0.25, 0])
        b.add(m, rbox(1.0, 0.26, 0.8, 0.07), [-0.95, 0.25, 0.82])
        b.add(m, rbox(2.9, 0.52, 0.22, 0.09), [0, 0.51, -0.38])
        b.add(m, rbox(0.22, 0.42, 0.96, 0.09), [1.34, 0.41, 0])
        b.add(m, rbox(0.22, 0.42, 1.3, 0.09), [-1.34, 0.41, 0.17])
        b.add(seat, rbox(0.8, 0.18, 1.46, 0.07, 0.02), [-0.82, 0.45, 0.46])
        for (const x of [0.01, 0.82]) b.add(seat, rbox(0.8, 0.18, 0.74, 0.07, 0.02), [x, 0.45, 0.1])
        for (const x of [-0.82, 0.01, 0.82]) b.add(seat, rbox(0.76, 0.18, 0.44, 0.08, 0.05), [x, 0.68, -0.2], [Q - 0.22, 0, 0])
        b.add(rust, rbox(0.42, 0.08, 0.42, 0.04, 0.05), [-1.02, 0.7, 0.02], [Q - 0.4, 0.1, 0.12])
        b.add(teal, rbox(0.4, 0.08, 0.4, 0.04, 0.05), [0.98, 0.7, 0.02], [Q - 0.4, 0, -0.1])
        for (const [x, z] of [[1.3, 0.38], [1.3, -0.38], [-1.3, -0.38], [-1.3, 1.1], [-0.55, 1.1]]) b.add(darkWood, cyl(0.026, 0.018, 0.13, 10), [x, 0.065, z])
        break
      }
      case 'coffeeTable': {
        const m = main(0.38, { map: grain })
        for (const [x, z, r, h] of [[-0.25, 0, 0.45, 0.4], [0.42, 0.22, 0.3, 0.31]]) {
          foot(x, z, r * 2, r * 2, 1.5)
          b.add(m, cyl(r, r, 0.028, 48), [x, h - 0.014, z])
          b.add(m, cyl(r, r * 0.92, 0.024, 48), [x, h - 0.04, z])
          for (let i = 0; i < 3; i++) {
            const a = i * 2.094 + 0.4
            b.add(m, cyl(0.03, 0.02, h - 0.05, 12), [x + Math.cos(a) * r * 0.68, (h - 0.05) / 2, z + Math.sin(a) * r * 0.68])
          }
        }
        b.add(linen, rbox(0.26, 0.03, 0.19, 0.008), [-0.35, 0.415, 0.08], [0, 0.4, 0])
        b.add(teal, rbox(0.22, 0.025, 0.16, 0.008), [-0.35, 0.4425, 0.08], [0, 0.6, 0])
        b.add(brass, cyl(0.07, 0.045, 0.06, 24), [0.42, 0.34, 0.22])
        break
      }
      case 'loungeChair': {
        const m = main(0.72, { map: weave, side: THREE.DoubleSide })
        for (const s of [-1, 1]) {
          const x = s * 0.95
          foot(x, 0, 0.78, 0.78, 1.5)
          b.base = new THREE.Matrix4().makeRotationY(-s * 0.3).setPosition(x, 0, 0)
          tub(m)
        }
        b.base = new THREE.Matrix4()
        break
      }
      case 'arcLamp': {
        const m = main(0.32, { metalness: 0.7 })
        foot(0, 0, 0.36, 0.36)
        b.add(m, cyl(0.17, 0.18, 0.05, 32), [0, 0.025, 0])
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0.04, 0), new THREE.Vector3(0, 1.1, 0), new THREE.Vector3(0, 1.75, 0.3),
          new THREE.Vector3(0, 1.97, 0.85), new THREE.Vector3(0, 1.84, 1.32), new THREE.Vector3(0, 1.68, 1.45),
        ])
        b.add(m, new THREE.TubeGeometry(curve, 40, 0.014, 8))
        b.add(shade, new THREE.CylinderGeometry(0.1, 0.21, 0.22, 32, 1, true), [0, 1.57, 1.45])
        b.add(bulb, ball(0.05), [0, 1.55, 1.45])
        const glow = new THREE.PointLight('#ffb76b', 6, 5, 2)
        glow.position.set(0, 1.4, 1.45)
        group.add(glow)
        break
      }
      case 'sheer':
      case 'curtain': {
        const sheer = item.kind === 'sheer'
        const m = main(0.95, sheer
          ? { side: THREE.DoubleSide, transparent: true, opacity: 0.68, depthWrite: false }
          : { side: THREE.DoubleSide, map: weave })
        foot(0, 0.06, 2.4, 0.3, 1.5)
        const w = sheer ? 1.12 : 0.74
        const x = sheer ? 0.56 : 0.8
        for (const s of [-1, 1]) b.add(m, pleats(w, 3.6, sheer ? 9 : 6, sheer ? 0.035 : 0.055), [s * x, 1.84, 0.06])
        b.add(brass, cyl(0.018, 0.018, 2.5, 12), [0, 3.7, 0.06], [0, 0, Q])
        for (const s of [-1, 1]) {
          b.add(brass, ball(0.035), [s * 1.25, 3.7, 0.06])
          b.add(brass, rbox(0.03, 0.03, 0.24, 0.005), [s * 1.17, 3.7, -0.04])
        }
        for (let i = 0; i < 12; i++) {
          const rx = (i % 6) / 5 - 0.5
          b.add(brass, new THREE.TorusGeometry(0.024, 0.005, 6, 14), [(i < 6 ? -x : x) + rx * w * 0.94, 3.685, 0.06], [0, Q, 0])
        }
        if (!sheer) for (const s of [-1, 1]) b.add(brass, rbox(0.76, 0.04, 0.2, 0.015), [s * x, 1.2, 0.06])
        break
      }
      case 'blinds': {
        const m = main(0.5, { map: grain })
        b.add(m, rbox(1.86, 0.1, 0.09, 0.01), [0, 3.55, 0.04])
        for (let i = 0; i < 48; i++) b.add(m, new THREE.BoxGeometry(1.8, 0.006, 0.058), [0, 3.45 - i * 0.065, 0.04], [0.5, 0, 0])
        b.add(m, rbox(1.8, 0.035, 0.06, 0.008), [0, 0.32, 0.04])
        for (const x of [-0.62, 0.62]) b.add(linen, new THREE.BoxGeometry(0.03, 3.2, 0.003), [x, 1.92, 0.074])
        b.add(linen, cyl(0.004, 0.004, 1.5, 6), [0.84, 2.7, 0.09])
        break
      }
      case 'juteRug': {
        const m = main(1, { map: juteTexture() })
        foot(0, 0, 2.2, 2.2, 1.3)
        b.add(m, cyl(1.1, 1.1, 0.022, 64), [0, 0.011, 0])
        b.add(m, new THREE.TorusGeometry(1.085, 0.018, 8, 72), [0, 0.016, 0], [Q, 0, 0])
        break
      }
      case 'woolRug': {
        const m = main(1, { map: wool })
        foot(0, 0, 2, 3, 1.3)
        b.add(m, new THREE.BoxGeometry(2, 0.02, 3), [0, 0.01, 0])
        for (let i = 0; i < 50; i++) for (const s of [-1, 1]) {
          b.add(linen, new THREE.BoxGeometry(0.012, 0.006, 0.07), [-0.98 + i * 0.04, 0.005, s * 1.53])
        }
        break
      }
      case 'cushions': {
        const tones = [main(0.92, { map: weave }), linen, main(0.92, { map: weave }, 0.66), main(0.92, { map: weave }, 1.2)]
        foot(0, 0.1, 2.7, 0.4, 1.4)
        b.add(darkWood, rbox(2.7, 2.5, 0.04, 0.01), [0, 1.35, -0.1])
        for (let r = 0; r < 4; r++) {
          const y = 0.3 + r * 0.6
          b.add(darkWood, rbox(2.7, 0.04, 0.34, 0.01), [0, y, 0.08])
          for (let i = 0; i < 5; i++) {
            const mat = tones[(i * 3 + r * 2 + (r > 1 ? 1 : 0)) % 4]
            b.add(mat, rbox(0.44, 0.08, 0.44, 0.035, 0.05), [-1.06 + i * 0.53, y + 0.245, 0.08], [Q - 0.2, 0, ((i + r) % 3 - 1) * 0.05])
          }
        }
        b.add(darkWood, rbox(2.7, 0.04, 0.34, 0.01), [0, 2.62, 0.08])
        for (const x of [-1.35, 1.35]) b.add(darkWood, rbox(0.04, 2.64, 0.34, 0.01), [x, 1.32, 0.08])
        break
      }
      case 'diningTable': {
        const m = main(0.42, { map: grain })
        foot(0, 0, 2.1, 1.6, 1.45)
        b.add(m, rbox(1.9, 0.045, 0.95, 0.02), [0, 0.7375, 0])
        b.add(m, rbox(1.66, 0.07, 0.72, 0.01), [0, 0.68, 0])
        for (const x of [-0.84, 0.84]) for (const z of [-0.37, 0.37]) b.add(m, cyl(0.038, 0.024, 0.71, 12), [x, 0.355, z])
        b.add(linen, cyl(0.15, 0.09, 0.08, 28), [0, 0.8, 0])
        for (const x of [-0.6, 0, 0.6]) for (const s of [-1, 1]) {
          b.add(linen, cyl(0.13, 0.09, 0.014, 28), [x, 0.768, s * 0.3])
          b.base = new THREE.Matrix4().makeRotationY(s > 0 ? Math.PI : 0).setPosition(x, 0, s * 0.7)
          b.add(linen, rbox(0.46, 0.08, 0.45, 0.035, 0.012), [0, 0.45, 0])
          b.add(linen, rbox(0.44, 0.34, 0.06, 0.028), [0, 0.76, -0.22], [-0.12, 0, 0])
          for (const lx of [-0.18, 0.18]) {
            b.add(m, cyl(0.018, 0.012, 0.42, 8), [lx, 0.21, 0.17])
            b.add(m, cyl(0.018, 0.012, 0.66, 8), [lx, 0.33, -0.2])
          }
          b.base = new THREE.Matrix4()
        }
        break
      }
      case 'sideboard': {
        const m = main(0.55, { map: grain })
        const door = main(0.5, { map: grain }, 1.07)
        b.add(m, rbox(1.8, 0.55, 0.43, 0.015), [0, 0.465, -0.01])
        foot(0, 0, 1.8, 0.45)
        for (let i = 0; i < 48; i++) if (i % 16) b.add(door, cyl(0.017, 0.017, 0.48, 8), [-0.88 + i * 0.0374, 0.465, 0.205])
        for (const x of [-0.8, 0.8]) for (const z of [-0.16, 0.16]) b.add(brass, cyl(0.014, 0.01, 0.19, 10), [x, 0.095, z])
        b.add(linen, cyl(0.05, 0.08, 0.24, 24), [-0.6, 0.86, 0])
        b.add(darkWood, rbox(0.28, 0.04, 0.2, 0.006), [0.5, 0.76, 0])
        b.add(linen, rbox(0.24, 0.035, 0.18, 0.006), [0.5, 0.7975, 0], [0, 0.2, 0])
        break
      }
      case 'planters': {
        const m = main(0.28, { side: THREE.DoubleSide })
        const pots: [number, number, number, number][] = [[-0.34, -0.1, 0.55, 0.19], [0.16, -0.2, 0.4, 0.17], [0.1, 0.3, 0.28, 0.15]]
        pots.forEach(([x, z, h, r], k) => {
          foot(x, z, r * 2, r * 2, 1.6)
          const prof = ([[0, 0], [0.62, 0], [0.86, 0.25], [1, 0.6], [0.9, 0.92], [0.94, 1], [0.84, 1], [0.8, 0.85]] as const)
            .map(([a, y]) => new THREE.Vector2(a * r, y * h))
          b.add(m, new THREE.LatheGeometry(prof, 28), [x, 0, z])
          b.add(soil, cyl(r * 0.82, r * 0.82, 0.01, 20), [x, h * 0.88, z])
          const count = 11 - k * 2
          for (let i = 0; i < count; i++) {
            const a = i * 2.4, tilt = 0.18 + (i / count) * 0.75, len = (0.3 - k * 0.05) * (1 - i * 0.02)
            const dir = new THREE.Vector3(Math.sin(tilt) * Math.sin(a), Math.cos(tilt), Math.sin(tilt) * Math.cos(a))
            b.base = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(tilt, a, 0, 'YXZ'))
              .setPosition(x + dir.x * len, h * 0.88 + dir.y * len, z + dir.z * len)
            b.add(i % 2 ? leaf : leafDark, ball(1, 8, 8), [0, 0, 0], [0, 0, 0], [0.05, len, 0.012])
          }
          b.base = new THREE.Matrix4()
        })
        break
      }
      case 'tvConsole': {
        const m = main(0.45, { map: grain })
        const slat = main(0.45, { map: grain }, 1.15)
        foot(0, 0, 2, 0.42)
        b.add(m, rbox(2, 0.4, 0.4, 0.015), [0, 0.3, 0])
        for (let i = 0; i < 52; i++) b.add(slat, new THREE.BoxGeometry(0.02, 0.34, 0.02), [-0.944 + i * 0.037, 0.3, 0.21])
        for (const x of [-0.88, 0.88]) for (const z of [-0.14, 0.14]) b.add(brass, cyl(0.016, 0.012, 0.1, 10), [x, 0.05, z])
        b.add(dark, rbox(1.5, 0.85, 0.035, 0.01), [0, 1.35, -0.2])
        b.add(linen, cyl(0.05, 0.08, 0.26, 24), [-0.8, 0.63, 0])
        b.add(rust, rbox(0.26, 0.05, 0.19, 0.008), [0.76, 0.525, 0])
        break
      }
      case 'swatchStand': {
        const main1 = main(0.92, { map: weave, side: THREE.DoubleSide })
        const main2 = main(0.92, { map: weave, side: THREE.DoubleSide }, 0.7)
        foot(0, 0, 1.2, 0.45)
        for (const s of [-1, 1]) {
          b.add(brass, cyl(0.014, 0.014, 1.7, 10), [s * 0.6, 0.85, 0])
          b.add(brass, cyl(0.012, 0.012, 0.46, 10), [s * 0.6, 0.02, 0], [Q, 0, 0])
        }
        for (const y of [0.22, 1.68]) b.add(brass, cyl(0.014, 0.014, 1.2, 10), [0, y, 0], [0, 0, Q])
        const cloth = [main1, linen, main2, teal, main1, mustard, main2]
        cloth.forEach((mat, i) => b.add(mat, rbox(0.145, 1.2 - (i % 3) * 0.1, 0.022, 0.008), [-0.48 + i * 0.16, 1.06 + (i % 3) * 0.05, (i % 2) * 0.03], [0, 0.3, 0]))
        break
      }
      case 'pendants': {
        const m = main(0.28, { metalness: 0.8, side: THREE.DoubleSide })
        const prof = [[0.02, 0.16], [0.06, 0.155], [0.11, 0.125], [0.145, 0.07], [0.16, 0]].map(([x, y]) => new THREE.Vector2(x, y))
        for (const [x, y, z] of [[-0.55, 1.95, 0.05], [0, 1.7, -0.06], [0.55, 2.12, 0.06]]) {
          b.add(m, new THREE.LatheGeometry(prof, 32), [x, y, z])
          b.add(m, cyl(0.02, 0.025, 0.06, 12), [x, y + 0.18, z])
          b.add(bulb, ball(0.045), [x, y + 0.05, z])
          b.add(dark, cyl(0.004, 0.004, 4.1 - y - 0.2, 6), [x, (4.1 + y + 0.2) / 2, z])
        }
        const glow = new THREE.PointLight('#ffc27e', 7, 6, 2)
        glow.position.set(0, 1.6, 0)
        group.add(glow)
        break
      }
      case 'bed': {
        const o = { map: boucle, bumpMap: boucle, bumpScale: 1 }
        const m = main(0.95, o)
        const throwMat = main(0.95, { map: weave }, 0.78)
        const sheet = std('#f6f1e7', 0.95, { map: weave })
        foot(0, 0, 1.95, 2.15, 1.45)
        b.add(darkWood, rbox(1.7, 0.1, 1.9, 0.01), [0, 0.05, 0])
        b.add(m, rbox(1.95, 0.22, 2.12, 0.06), [0, 0.2, 0.02])
        for (let i = 0; i < 5; i++) b.add(m, rbox(0.42, 0.9, 0.16, 0.06), [-0.82 + i * 0.41, 0.66, -1.02])
        b.add(sheet, rbox(1.8, 0.24, 2.0, 0.08), [0, 0.42, 0.04])
        b.add(linen, rbox(1.92, 0.16, 1.36, 0.07, 0.025), [0, 0.5, 0.38])
        b.add(sheet, rbox(1.9, 0.07, 0.3, 0.03), [0, 0.585, -0.3])
        b.add(throwMat, rbox(1.97, 0.19, 0.5, 0.05), [0, 0.515, 0.72])
        for (const x of [-0.45, 0.45]) {
          b.add(sheet, rbox(0.76, 0.12, 0.48, 0.05, 0.05), [x, 0.74, -0.76], [0.95, 0, 0])
          b.add(linen, rbox(0.7, 0.1, 0.44, 0.05, 0.05), [x, 0.73, -0.6], [0.85, 0, 0])
        }
        b.add(throwMat, rbox(0.55, 0.09, 0.32, 0.04, 0.05), [0, 0.71, -0.44], [0.8, 0, 0])
        break
      }
      case 'nightstand': {
        const m = main(0.45, { map: grain })
        for (const x of [-1.4, 1.4]) {
          foot(x, 0, 0.5, 0.4)
          b.add(m, rbox(0.5, 0.36, 0.4, 0.02), [x, 0.35, 0])
          b.add(m, rbox(0.45, 0.24, 0.02, 0.008), [x, 0.36, 0.205])
          b.add(brass, ball(0.014, 10, 8), [x, 0.36, 0.225])
          for (const lx of [-0.19, 0.19]) for (const lz of [-0.14, 0.14]) b.add(m, cyl(0.016, 0.011, 0.18, 8), [x + lx, 0.09, lz])
          b.add(teal, ball(0.09, 20, 14), [x, 0.63, 0], [0, 0, 0], [1, 1.1, 1])
          b.add(brass, cyl(0.01, 0.01, 0.1, 8), [x, 0.76, 0])
          b.add(shade, new THREE.CylinderGeometry(0.1, 0.16, 0.2, 28, 1, true), [x, 0.88, 0])
          b.add(bulb, ball(0.035), [x, 0.86, 0])
        }
        const glow = new THREE.PointLight('#ffb76b', 2.2, 5, 2)
        glow.position.set(0, 1.4, 0.7)
        group.add(glow)
        break
      }
      case 'mirror': {
        const m = main(0.3, { metalness: 0.75 })
        foot(0, 0.08, 0.8, 0.2)
        b.base = new THREE.Matrix4().makeRotationX(-0.05).setPosition(0, 0, 0.1)
        b.add(m, new THREE.ExtrudeGeometry(arch(0.8, 1.9), { depth: 0.03, bevelEnabled: false, curveSegments: 28 }))
        b.add(glass, new THREE.ShapeGeometry(arch(0.75, 1.85), 28), [0, 0.025, 0.032])
        b.base = new THREE.Matrix4()
        break
      }
      case 'rugRack': {
        const o = { map: wool }
        const cloth = [main(1, o), linen, main(1, o, 0.68), main(1, o, 1.12), teal]
        foot(0, 0, 2.9, 0.8, 1.4)
        const tiers: [number, number, number[]][] = [[-0.3, 2.65, [-0.95, 0, 0.95]], [0.12, 1.75, [-0.5, 0.5]]]
        let n = 0
        for (const [z, h, xs] of tiers) {
          for (const s of [-1, 1]) {
            b.add(dark, rbox(0.045, h, 0.045, 0.008), [s * 1.45, h / 2, z])
            b.add(dark, rbox(0.05, 0.04, 0.5, 0.008), [s * 1.45, 0.02, z])
          }
          b.add(brass, cyl(0.02, 0.02, 2.95, 12), [0, h, z], [0, 0, Q])
          for (const x of xs) {
            const mat = cloth[n++ % cloth.length], len = h - 0.25
            b.add(mat, rbox(0.84, len, 0.016, 0.006), [x, h - len / 2, z + 0.03])
            b.add(mat, rbox(0.84, len * 0.7, 0.016, 0.006), [x, h - len * 0.35, z - 0.03])
            b.add(mat, cyl(0.036, 0.036, 0.84, 14), [x, h, z], [0, 0, Q])
          }
        }
        break
      }
      case 'desk': {
        const m = main(0.42, { map: grain })
        foot(0, 0, 1.6, 0.75, 1.5)
        b.add(m, rbox(1.6, 0.04, 0.75, 0.014), [0, 0.73, 0])
        b.add(m, rbox(1.5, 0.3, 0.02, 0.006), [0, 0.55, 0.28])
        b.add(m, rbox(0.42, 0.52, 0.6, 0.012), [0.55, 0.44, 0])
        for (let i = 0; i < 3; i++) {
          b.add(m, rbox(0.39, 0.155, 0.02, 0.006), [0.55, 0.27 + i * 0.17, -0.305])
          b.add(brass, rbox(0.12, 0.012, 0.016, 0.004), [0.55, 0.3 + i * 0.17, -0.322])
        }
        for (const x of [-0.73, 0.73]) for (const z of [-0.3, 0.3]) b.add(m, cyl(0.026, 0.018, 0.71, 12), [x, 0.355, z])
        b.add(dark, rbox(0.34, 0.014, 0.24, 0.005), [-0.1, 0.758, -0.08])
        b.add(dark, rbox(0.34, 0.22, 0.01, 0.004), [-0.1, 0.865, 0.06], [0.22, 0, 0])
        b.add(brass, cyl(0.07, 0.075, 0.02, 24), [-0.6, 0.76, 0.15])
        b.add(brass, cyl(0.007, 0.007, 0.36, 8), [-0.6, 0.94, 0.15])
        b.add(shade, new THREE.CylinderGeometry(0.05, 0.11, 0.12, 24, 1, true), [-0.6, 1.13, 0.15])
        b.add(rust, rbox(0.24, 0.04, 0.17, 0.006), [0.5, 0.77, 0.1], [0, 0.3, 0])
        break
      }
      case 'officeChair': {
        const m = main(0.88, { map: weave })
        foot(0, 0, 0.66, 0.66, 1.4)
        for (let i = 0; i < 5; i++) {
          const a = i * 1.2566
          b.add(dark, rbox(0.045, 0.03, 0.3, 0.01), [Math.sin(a) * 0.16, 0.09, Math.cos(a) * 0.16], [0, a, 0])
          b.add(dark, ball(0.032, 10, 8), [Math.sin(a) * 0.3, 0.034, Math.cos(a) * 0.3])
        }
        b.add(dark, cyl(0.026, 0.03, 0.34, 14), [0, 0.26, 0])
        b.add(m, rbox(0.52, 0.1, 0.5, 0.045, 0.015), [0, 0.48, 0.02])
        b.add(dark, rbox(0.07, 0.34, 0.03, 0.01), [0, 0.6, -0.27], [-0.12, 0, 0])
        b.add(m, rbox(0.48, 0.1, 0.56, 0.045, 0.02), [0, 0.8, -0.27], [Q - 0.12, 0, 0])
        for (const s of [-1, 1]) {
          b.add(dark, rbox(0.03, 0.22, 0.03, 0.008), [s * 0.29, 0.58, 0])
          b.add(m, rbox(0.06, 0.04, 0.28, 0.018), [s * 0.29, 0.7, 0.02])
        }
        break
      }
      case 'bookshelf': {
        const m = main(0.5, { map: grain })
        foot(0, 0, 1.2, 0.34)
        for (const x of [-0.585, 0, 0.585]) b.add(m, rbox(0.03, 2, 0.34, 0.006), [x, 1, 0])
        b.add(m, rbox(1.16, 1.98, 0.012, 0.004), [0, 1, -0.16])
        const spines = [rust, linen, teal, darkWood, mustard]
        for (let r = 0; r < 6; r++) {
          const y = 0.06 + r * 0.384
          b.add(m, rbox(1.18, 0.028, 0.34, 0.006), [0, y, 0])
          if (r === 5) break
          for (const s of [0, 1]) {
            const x0 = s ? 0.04 : -0.55
            if ((r + s) % 3 === 2) {
              b.add(r % 2 ? brass : linen, r % 2 ? ball(0.09, 18, 14) : cyl(0.06, 0.09, 0.22, 22), [x0 + 0.26, y + (r % 2 ? 0.105 : 0.125), 0.02])
              continue
            }
            let x = x0
            for (let i = 0; i < 9; i++) {
              const w = 0.026 + ((i * 7 + r * 3) % 4) * 0.007, h = 0.2 + ((i * 5 + r * 2 + s) % 5) * 0.018
              b.add(spines[(i * 2 + r + s) % 5], new THREE.BoxGeometry(w, h, 0.2), [x + w / 2, y + 0.014 + h / 2, 0.02])
              x += w + 0.003
            }
          }
        }
        break
      }
      case 'fiddleLeaf': {
        const m = main(0.7)
        foot(0, 0, 0.46, 0.46)
        b.add(m, cyl(0.21, 0.17, 0.46, 32), [0, 0.23, 0])
        b.add(m, new THREE.TorusGeometry(0.205, 0.018, 8, 32), [0, 0.46, 0], [Q, 0, 0])
        for (let i = 0; i < 26; i++) {
          const a = (i / 26) * Math.PI * 2
          b.add(m, cyl(0.016, 0.014, 0.45, 6), [Math.sin(a) * 0.195, 0.225, Math.cos(a) * 0.195], [Math.cos(a) * 0.085, 0, -Math.sin(a) * 0.085])
        }
        b.add(soil, cyl(0.19, 0.19, 0.01, 24), [0, 0.465, 0])
        b.add(darkWood, cyl(0.014, 0.022, 1.0, 8), [0, 0.95, 0], [0, 0, 0.03])
        for (let i = 0; i < 30; i++) {
          const a = i * 2.4, t = i / 29, y = 0.85 + t * 0.72, tilt = 1.25 - t * 0.85, len = 0.15 - t * 0.03
          const d = new THREE.Vector3(Math.sin(tilt) * Math.sin(a), Math.cos(tilt), Math.sin(tilt) * Math.cos(a))
          b.base = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(tilt, a, 0, 'YXZ'))
            .setPosition(d.x * (len + 0.05), y + d.y * len, d.z * (len + 0.05))
          b.add(i % 3 ? leaf : leafDark, ball(1, 10, 8), [0, 0, 0], [0, 0, 0], [0.085, len, 0.01])
        }
        b.base = new THREE.Matrix4()
        break
      }
    }
    b.build(group)
    scene.add(group)

    const box = new THREE.Box3().setFromObject(group)
    const center = box.getCenter(new THREE.Vector3())
    const size = box.getSize(new THREE.Vector3())
    const hanging = box.min.y > 1.5
    if (hanging) { center.y = box.min.y + 0.35; size.y = 0.8 }
    const spot = new THREE.Vector3(center.x, box.max.y + 0.22, center.z)
    if (hanging) spot.y = box.min.y - 0.14
    else if (box.max.y > 2.3) {
      // Tall wall pieces carry the marker in front, at eye level.
      spot.y = 1.6
      const reach = (Math.abs(Math.sin(place.rot)) > 0.5 ? size.x : size.z) / 2 + 0.2
      spot.x += Math.sin(place.rot) * reach
      spot.z += Math.cos(place.rot) * reach
    }
    return {
      id: item.id, group, place, center, spot,
      radius: size.length() / 2,
      ringPos: new THREE.Vector3(center.x, hanging ? box.min.y : 0.04, center.z),
      ringSize: new THREE.Vector2(Math.max(size.x * 0.62 + 0.1, 0.42), Math.max(size.z * 0.62 + 0.1, 0.42)),
    }
  })

  const contactGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Q)
  const contact = new THREE.InstancedMesh(
    contactGeo,
    new THREE.MeshBasicMaterial({ map: contactTexture(), transparent: true, opacity: 0.6, depthWrite: false }),
    feet.length,
  )
  feet.forEach((m, i) => contact.setMatrixAt(i, m))
  contact.frustumCulled = false
  scene.add(contact)

  const setSwatch = (id: string, hex: string) => {
    recolour.get(id)?.forEach(({ mat, f }) => { mat.color.set(hex).multiplyScalar(f) })
  }
  CATALOG.forEach((i) => setSwatch(i.id, i.swatches[0].hex))
  return { items, setSwatch }
}
