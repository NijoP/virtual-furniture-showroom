import * as THREE from 'three'

export type V3 = [number, number, number]

/** Collects parts and merges them into one mesh per material, to keep draw calls low. */
export class Builder {
  base = new THREE.Matrix4()
  private parts = new Map<THREE.Material, THREE.BufferGeometry[]>()

  add(mat: THREE.Material, geo: THREE.BufferGeometry, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], s: V3 = [1, 1, 1]) {
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(...p),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)),
      new THREE.Vector3(...s),
    ).premultiply(this.base)
    let g = geo
    if (geo.index) { g = geo.toNonIndexed(); geo.dispose() }
    g.applyMatrix4(m)
    const list = this.parts.get(mat)
    if (list) list.push(g)
    else this.parts.set(mat, [g])
  }

  build(group: THREE.Object3D) {
    this.parts.forEach((list, mat) => {
      const merged = new THREE.BufferGeometry()
      for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2]] as const) {
        const total = list.reduce((n, g) => n + g.getAttribute(name).count * size, 0)
        const out = new Float32Array(total)
        let o = 0
        for (const g of list) {
          const a = g.getAttribute(name).array
          out.set(a, o)
          o += a.length
        }
        merged.setAttribute(name, new THREE.BufferAttribute(out, size))
      }
      list.forEach((g) => g.dispose())
      const mesh = new THREE.Mesh(merged, mat)
      mesh.castShadow = !mat.transparent
      mesh.receiveShadow = true
      group.add(mesh)
    })
    this.parts.clear()
  }
}

/** Box with rounded edges; `puff` bulges the top and bottom faces, for cushions. */
export function rbox(w: number, h: number, d: number, r = 0.03, puff = 0): THREE.BufferGeometry {
  const mid = puff > 0 ? 6 : 1
  const n = 4 + mid
  const g = new THREE.BoxGeometry(1, 1, 1, n, n, n)
  const rad = Math.min(r, w / 2, h / 2, d / 2)
  const place = (t: number, half: number) => {
    const i = Math.round((t + 0.5) * n)
    const inner = half - rad
    if (i === 0) return -half
    if (i === 1) return -inner - rad * 0.414
    if (i === n) return half
    if (i === n - 1) return inner + rad * 0.414
    return -inner + (2 * inner * (i - 2)) / mid
  }
  const pos = g.getAttribute('position')
  const nor = g.getAttribute('normal')
  const hx = w / 2, hy = h / 2, hz = d / 2
  const p = new THREE.Vector3(), c = new THREE.Vector3(), nn = new THREE.Vector3()
  for (let i = 0; i < pos.count; i++) {
    p.set(place(pos.getX(i), hx), place(pos.getY(i), hy), place(pos.getZ(i), hz))
    c.set(
      THREE.MathUtils.clamp(p.x, rad - hx, hx - rad),
      THREE.MathUtils.clamp(p.y, rad - hy, hy - rad),
      THREE.MathUtils.clamp(p.z, rad - hz, hz - rad),
    )
    nn.copy(p).sub(c).normalize()
    p.copy(c).addScaledVector(nn, rad)
    if (puff > 0) {
      const fx = 1 - (p.x / hx) ** 2, fz = 1 - (p.z / hz) ** 2
      const up = Math.abs(nn.y)
      p.y += (p.y / hy) * puff * fx * fz
      nn.x += up * puff * ((2 * p.x) / (hx * hx)) * fz
      nn.z += up * puff * ((2 * p.z) / (hz * hz)) * fx
      nn.normalize()
    }
    pos.setXYZ(i, p.x, p.y, p.z)
    nor.setXYZ(i, nn.x, nn.y, nn.z)
  }
  return g
}

export const cyl = (rt: number, rb: number, h: number, seg = 16) => new THREE.CylinderGeometry(rt, rb, h, seg)
export const ball = (r: number, a = 16, b = 12) => new THREE.SphereGeometry(r, a, b)

/** Hanging pleated cloth, slightly wider towards the hem. */
export function pleats(w: number, h: number, folds: number, amp: number): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(w, h, folds * 8, 6)
  const p = g.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / w + 0.5
    const down = 0.5 - p.getY(i) / h
    p.setZ(i, Math.sin(u * folds * Math.PI * 2) * amp * (0.7 + 0.5 * down) + Math.sin(u * 9 + down * 3) * amp * 0.25 * down)
    p.setX(i, p.getX(i) * (1 + 0.05 * down))
  }
  g.computeVertexNormals()
  return g
}

function canvasTexture(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, rx = 1, ry = 1) {
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  const c = el.getContext('2d')
  if (c) draw(c)
  const t = new THREE.CanvasTexture(el)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(rx, ry)
  t.anisotropy = 8
  return t
}

const rnd = (a: number, b: number) => a + Math.random() * (b - a)

export const floorTexture = () => canvasTexture(1024, 1024, (c) => {
  const rows = 8, ph = 1024 / rows
  for (let r = 0; r < rows; r++) {
    const split = ((r * 377) % 900) + 60
    for (const [x, w] of [[split - 1024, 1024], [split, 1024]]) {
      c.save()
      c.beginPath()
      c.rect(x, r * ph, w, ph)
      c.clip()
      c.fillStyle = `hsl(${rnd(32, 36)} ${rnd(36, 44)}% ${rnd(66, 73)}%)`
      c.fillRect(x, r * ph, w, ph)
      for (let i = 0; i < 34; i++) {
        c.strokeStyle = `rgba(110,74,38,${rnd(0.04, 0.16)})`
        c.lineWidth = rnd(0.6, 2)
        const y = r * ph + rnd(0, ph), k = rnd(-8, 8)
        c.beginPath()
        c.moveTo(x, y)
        c.bezierCurveTo(x + w * 0.3, y + k, x + w * 0.6, y - k, x + w, y)
        c.stroke()
      }
      c.strokeStyle = 'rgba(70,44,22,.5)'
      c.lineWidth = 2
      c.strokeRect(x, r * ph, w, ph)
      c.restore()
    }
  }
}, 11.7, 3.7)

export const grainTexture = () => canvasTexture(256, 256, (c) => {
  c.fillStyle = '#f4f0ea'
  c.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 70; i++) {
    c.strokeStyle = `rgba(60,40,25,${rnd(0.05, 0.22)})`
    c.lineWidth = rnd(0.5, 2)
    const y = rnd(0, 256), k = rnd(-9, 9)
    c.beginPath()
    c.moveTo(0, y)
    c.bezierCurveTo(80, y + k, 170, y - k, 256, y)
    c.stroke()
  }
})

export const weaveTexture = () => canvasTexture(128, 128, (c) => {
  for (let y = 0; y < 128; y += 4) for (let x = 0; x < 128; x += 4) {
    const v = ((x + y) / 4) % 2 ? rnd(236, 255) : rnd(212, 236)
    c.fillStyle = `rgb(${v},${v},${v})`
    c.fillRect(x, y, 4, 4)
  }
}, 4, 4)

export const brickTexture = () => canvasTexture(512, 512, (c) => {
  c.fillStyle = '#87463a'
  c.fillRect(0, 0, 512, 512)
  const bw = 128, bh = 42.67
  for (let r = 0; r < 12; r++) for (let i = -1; i < 4; i++) {
    c.fillStyle = `hsl(${10 + ((i + 4) % 4)} ${43 + (r % 3) * 2}% ${37 + ((r * 7 + ((i + 4) % 4) * 5) % 5)}%)`
    c.fillRect(i * bw + (r % 2) * 64 + 2, r * bh + 2, bw - 4, bh - 4)
  }
}, 11, 2)

export const juteTexture = () => canvasTexture(1024, 1024, (c) => {
  c.fillStyle = '#a89a86'
  c.fillRect(0, 0, 1024, 1024)
  for (let r = 10; r < 512; r += 20) {
    const n = Math.max(6, Math.round((r * Math.PI * 2) / 22))
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2
      const v = rnd(222, 255)
      c.save()
      c.translate(512 + Math.cos(a) * r, 512 + Math.sin(a) * r)
      c.rotate(a + Math.PI / 2 + ((r / 10) % 4 < 2 ? 0.45 : -0.45))
      c.fillStyle = `rgb(${v},${v - 5},${v - 14})`
      c.beginPath()
      c.ellipse(0, 0, 13, 7.5, 0, 0, Math.PI * 2)
      c.fill()
      c.restore()
    }
  }
})

export const woolTexture = () => canvasTexture(512, 768, (c) => {
  c.fillStyle = '#fbf8f2'
  c.fillRect(0, 0, 512, 768)
  c.strokeStyle = '#a8503c'
  c.lineWidth = 12
  c.strokeRect(24, 24, 464, 720)
  c.lineWidth = 4
  c.strokeRect(92, 92, 328, 584)
  c.fillStyle = '#a8503c'
  const dia = (x: number, y: number, s: number) => {
    c.beginPath()
    c.moveTo(x, y - s); c.lineTo(x + s, y); c.lineTo(x, y + s); c.lineTo(x - s, y)
    c.fill()
  }
  for (let i = 0; i <= 10; i++) { dia(58 + i * 39.6, 58, 14); dia(58 + i * 39.6, 710, 14) }
  for (let i = 1; i < 16; i++) { dia(58, 58 + i * 40.75, 14); dia(454, 58 + i * 40.75, 14) }
  c.strokeStyle = 'rgba(120,90,70,.38)'
  c.lineWidth = 5
  for (const s of [60, 110, 160]) {
    c.beginPath()
    c.moveTo(256, 384 - s * 1.5); c.lineTo(256 + s * 0.9, 384); c.lineTo(256, 384 + s * 1.5); c.lineTo(256 - s * 0.9, 384)
    c.closePath()
    c.stroke()
  }
  for (let y = 0; y < 768; y += 3) {
    c.fillStyle = `rgba(70,50,30,${rnd(0.01, 0.07)})`
    c.fillRect(0, y, 512, 1.5)
  }
})

export const skyTexture = () => canvasTexture(64, 256, (c) => {
  const g = c.createLinearGradient(0, 0, 0, 256)
  g.addColorStop(0, '#fff6e2')
  g.addColorStop(0.6, '#fffdf6')
  g.addColorStop(0.8, '#eef0d8')
  g.addColorStop(1, '#cbd6ad')
  c.fillStyle = g
  c.fillRect(0, 0, 64, 256)
})

export const markerTexture = () => canvasTexture(128, 128, (c) => {
  const g = c.createRadialGradient(64, 64, 4, 64, 64, 62)
  g.addColorStop(0, 'rgba(255,236,205,.75)')
  g.addColorStop(1, 'rgba(255,214,160,0)')
  c.fillStyle = g
  c.fillRect(0, 0, 128, 128)
  c.strokeStyle = '#fffaf0'
  c.lineWidth = 6
  c.beginPath()
  c.arc(64, 64, 32, 0, Math.PI * 2)
  c.stroke()
  c.fillStyle = '#9E3B2E'
  c.beginPath()
  c.arc(64, 64, 14, 0, Math.PI * 2)
  c.fill()
})

/** Same canvas read as linear data, so roughness follows the grain. */
export function asData(t: THREE.CanvasTexture) {
  const d = new THREE.CanvasTexture(t.image as HTMLCanvasElement)
  d.colorSpace = THREE.NoColorSpace
  d.wrapS = d.wrapT = THREE.RepeatWrapping
  d.repeat.copy(t.repeat)
  return d
}

export const travertineTexture = () => canvasTexture(1024, 1024, (c) => {
  for (let i = 0; i < 4; i++) {
    const x = (i % 2) * 512, y = i > 1 ? 512 : 0
    c.save()
    c.beginPath()
    c.rect(x, y, 512, 512)
    c.clip()
    c.fillStyle = `hsl(${rnd(34, 38)} ${rnd(28, 36)}% ${rnd(80, 84)}%)`
    c.fillRect(x, y, 512, 512)
    for (let k = 0; k < 60; k++) {
      c.strokeStyle = k % 3 ? `rgba(160,125,85,${rnd(0.04, 0.14)})` : `rgba(255,250,238,${rnd(0.1, 0.3)})`
      c.lineWidth = rnd(1, 9)
      const v = y + rnd(0, 512)
      c.beginPath()
      c.moveTo(x, v)
      c.bezierCurveTo(x + 170, v + rnd(-22, 22), x + 340, v + rnd(-22, 22), x + 512, v + rnd(-10, 10))
      c.stroke()
    }
    for (let k = 0; k < 90; k++) {
      c.fillStyle = `rgba(120,90,58,${rnd(0.1, 0.32)})`
      c.beginPath()
      c.ellipse(x + rnd(0, 512), y + rnd(0, 512), rnd(1, 7), rnd(0.6, 1.8), 0, 0, 7)
      c.fill()
    }
    c.strokeStyle = 'rgba(120,96,70,.55)'
    c.lineWidth = 3
    c.strokeRect(x, y, 512, 512)
    c.restore()
  }
}, 2, 12.7)

export const plasterTexture = () => canvasTexture(256, 256, (c) => {
  c.fillStyle = '#fbfaf8'
  c.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 260; i++) {
    c.fillStyle = `rgba(150,130,105,${rnd(0.01, 0.035)})`
    c.beginPath()
    c.ellipse(rnd(20, 236), rnd(20, 236), rnd(4, 20), rnd(3, 12), rnd(0, 3), 0, 7)
    c.fill()
  }
}, 6, 2)

export const boucleTexture = () => canvasTexture(256, 256, (c) => {
  c.fillStyle = '#dcdcdc'
  c.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 2600; i++) {
    const v = rnd(196, 255)
    c.strokeStyle = `rgb(${v},${v},${v})`
    c.lineWidth = 2.4
    c.beginPath()
    c.arc(rnd(0, 256), rnd(0, 256), rnd(2, 5), rnd(0, 6), rnd(6, 10))
    c.stroke()
  }
}, 2, 2)

export const contactTexture = () => canvasTexture(128, 128, (c) => {
  c.shadowColor = 'rgba(40,24,12,1)'
  c.shadowBlur = 26
  c.shadowOffsetX = 400
  c.fillRect(28 - 400, 28, 72, 72)
})
