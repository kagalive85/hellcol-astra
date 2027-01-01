import { economy } from './performance.ts'
import * as T from 'three'

export type Surface = 'timber' | 'iron' | 'leather' | 'stone' | 'pave' | 'brick' | 'velvet' | 'grain'
export function random(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
export function canvasMap(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const c = canvas.getContext('2d')!
  draw(c)
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = economy ? 1 : 4
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  return tex
}
export function glowMap() {
  return canvasMap(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    ;[
      [0, 1],
      [0.13, 0.64],
      [0.32, 0.28],
      [0.7, 0.055],
      [1, 0],
    ].forEach(([t, v]) => g.addColorStop(t, 'rgba(255,255,255,' + v + ')'))
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
}
function speckle(c: CanvasRenderingContext2D, rng: () => number, strength: number) {
  const { width: w, height: h } = c.canvas
  const data = c.getImageData(0, 0, w, h)
  for (let j = 0; j < w * h * 4; j += 4) {
    const value = (rng() - 0.55) * strength
    for (let k = 0; k < 3; k++) data.data[j + k] += value
  }
  c.putImageData(data, 0, 0)
}
const tileCache = new Map<string, T.Texture>()
export function surface(kind: Surface) {
  if (tileCache.has(kind)) return tileCache.get(kind)!
  const rng = random(1717)
  const t = canvasMap(512, 512, (c) => {
    c.fillStyle = '#e2e2e2'
    c.fillRect(0, 0, 512, 512)
    if (kind === 'timber' || kind === 'grain') {
      if (kind === 'timber')
        for (let i = 0; i < 7; i++) {
          const x = (i * 512) / 7
          c.fillStyle = 'rgba(60,25,7,' + rng() * 0.19 + ')'
          c.fillRect(x, 0, 73, 512)
          c.fillStyle = '#312620'
          c.fillRect(x, 0, 2.7, 512)
          c.fillStyle = '#fff4da'
          c.fillRect(x + 3, 0, 1.5, 512)
          const y = Math.floor(rng() * 460) + 20
          c.fillStyle = '#594232'
          c.fillRect(x, y, 73, 2.1)
          for (const yy of [y - 4, y + 5])
            for (const xx of [x + 10, x + 64]) {
              c.beginPath()
              c.arc(xx, yy, 1.6, 0, Math.PI * 2)
              c.fill()
            }
        }
      for (let i = 0; i < 2100; i++) {
        const x = rng() * 512,
          y = rng() * 670 - 160
        c.strokeStyle = rng() < 0.8 ? 'rgba(44,27,20,' + rng() * 0.16 + ')' : 'rgba(255,232,205,.32)'
        c.lineWidth = 0.25 + rng() * 1.7
        c.beginPath()
        c.moveTo(x, y)
        c.bezierCurveTo(x + Math.cos(x * 0.27) * 7, y + 45, x - 4, y + 120, x, y + 130 * rng() + 40)
        c.stroke()
      }
    } else if (kind === 'brick' || kind === 'pave') {
      const rows = kind === 'brick' ? 10 : 4,
        cols = kind === 'brick' ? 5 : 4
      const w = 512 / cols,
        h = 512 / rows
      c.fillStyle = '#484743'
      c.fillRect(0, 0, 512, 512)
      for (let j = 0; j < rows; j++)
        for (let i = -1; i < cols; i++) {
          const x = w * (i + (j % 2) * 0.5) + 2,
            y = j * h + 2,
            b = rng() * 43 + 175
          c.fillStyle = 'rgb(' + b + ',' + (b - 4) + ',' + (b - 8) + ')'
          c.beginPath()
          c.roundRect(x, y, w - 4, h - 4, 2 + rng() * 6)
          c.fill()
          c.strokeStyle = '#928e86'
          c.lineWidth = 1.6
          c.stroke()
          c.fillStyle = 'rgba(255,249,239,.73)'
          c.fillRect(x + 3, y, w - 10, 2)
          c.fillStyle = 'rgba(49,42,41,.29)'
          c.fillRect(x + 2, y + 3, 2, h - 8)
          for (let i = 0; i < 12; i++) {
            c.fillStyle = 'rgba(71,61,52,.28)'
            c.fillRect(x + w * rng(), rng() < 0.5 ? y : y + h - 6, 2 + rng() * 7, rng() * 5)
          }
        }
    } else if (kind === 'velvet') {
      c.fillStyle = '#842322'
      c.fillRect(0, 0, 512, 512)
      for (const x of [0, 512]) {
        for (const d of [4, 9, 28, 42, 51, 64]) {
          c.fillStyle = d % 2 ? '#d7ad61' : '#532222'
          c.fillRect(x ? 512 - d : d, 0, 3, 512)
        }
      }
      for (let x = 0; x <= 512; x += 64)
        for (let z = 0; z <= 512; z += 64) {
          const size = (x + z) % 128 ? 9 : 28
          c.save()
          c.translate(x, z)
          c.rotate(Math.PI / 4)
          c.strokeStyle = '#cf9756'
          c.lineWidth = size < 10 ? 3 : 1.75
          c.strokeRect(-size, -size, size * 2, size * 2)
          c.strokeStyle = '#470f19'
          c.strokeRect(-size - 3, -size - 3, 2 * size + 6, 2 * size + 6)
          c.fillStyle = '#daaa65'
          c.fillRect(-3, -3, 6, 6)
          c.restore()
        }
    } else if (kind === 'leather') {
      c.fillStyle = '#c3bcb2'
      c.fillRect(0, 0, 512, 512)
      for (let i = -6; i < 6; i++)
        for (const sign of [-1, 1]) {
          c.lineWidth = 5.8
          c.strokeStyle = '#9a887d'
          c.beginPath()
          c.moveTo(0, i * 128)
          c.lineTo(512, i * 128 + sign * 512)
          c.stroke()
          c.strokeStyle = '#f1ede3'
          c.lineWidth = 1.75
          c.stroke()
        }
      for (let x = 0; x <= 512; x += 64)
        for (let y = x % 128; y <= 512; y += 128) {
          const g = c.createRadialGradient(x, y, 1, x, y, 28)
          g.addColorStop(0, '#453f3e')
          g.addColorStop(0.3, '#776762')
          g.addColorStop(1, '#77676200')
          c.fillStyle = g
          c.fillRect(x - 28, y - 28, 56, 56)
          c.fillStyle = '#efdfbd'
          c.beginPath()
          c.arc(x, y, 3, 0, Math.PI * 2)
          c.fill()
        }
    }
    for (let i = 0; i < 1300; i++) {
      c.fillStyle = 'rgba(28,19,16,' + 0.075 * rng() + ')'
      c.beginPath()
      c.ellipse(
        512 * rng(),
        512 * rng(),
        rng() * 14 + 1,
        rng() * (kind === 'iron' ? 2 : 14),
        rng() * Math.PI,
        0,
        Math.PI * 2,
      )
      c.fill()
    }
    if (kind === 'iron' || kind === 'stone')
      for (let i = 0; i < 750; i++) {
        c.strokeStyle = rng() > 0.5 ? 'rgba(20,15,8,.27)' : 'rgba(255,253,229,.43)'
        c.lineWidth = rng() * 2 + 0.15
        const x = rng() * 512,
          y = rng() * 512
        c.beginPath()
        c.moveTo(x, y)
        c.lineTo(x + rng() * 30, y + rng() * 8 - 4)
        c.stroke()
      }
    speckle(c, rng, kind === 'stone' || kind === 'pave' ? 46 : 27)
  })
  tileCache.set(kind, t)
  return t
}
export function label(text: string, w = 1024, h = 192, base = '#101d20', ink = '#f1d097') {
  const key = text + base + ink + w + h
  if (tileCache.has(key)) return tileCache.get(key)!
  const tex = canvasMap(w, h, (c) => {
    c.fillStyle = base
    c.fillRect(0, 0, w, h)
    c.strokeStyle = ink
    c.lineWidth = 4
    c.strokeRect(7, 7, w - 14, h - 14)
    c.lineWidth = 1.6
    c.strokeRect(16, 16, w - 32, h - 32)
    c.fillStyle = ink
    for (const x of [20, w - 20])
      for (const y of [20, h - 20]) {
        c.save()
        c.translate(x, y)
        c.rotate(Math.PI / 4)
        c.fillRect(-6, -6, 12, 12)
        c.restore()
      }
    c.font = '700 ' + h * 0.55 + 'px Cinzel,serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(text, w / 2, h * 0.55, w - 69)
    speckle(c, random(21), 32)
  })
  tileCache.set(key, tex)
  return tex
}
export function dial(clock = false) {
  const key = clock ? 'clock' : 'dial'
  if (tileCache.has(key)) return tileCache.get(key)!
  const tex = canvasMap(512, 512, (c) => {
    const g = c.createRadialGradient(256, 256, 10, 256, 256, 255)
    g.addColorStop(0, '#fff6d8')
    g.addColorStop(0.82, '#d1b074')
    g.addColorStop(1, '#846335')
    c.fillStyle = g
    c.fillRect(0, 0, 512, 512)
    c.translate(256, 256)
    c.strokeStyle = '#39271d'
    c.fillStyle = '#251817'
    for (const radius of [236, 231, 173, 165, 44]) {
      c.lineWidth = radius === 231 ? 5 : 1.8
      c.beginPath()
      c.arc(0, 0, radius, 0, 2 * Math.PI)
      c.stroke()
    }
    for (let k = 0; k < 60; k++) {
      c.rotate(Math.PI / 30)
      if (k % 5 !== 4) c.fillRect(-2, -225, 4, 10)
      else {
        c.font = '700 36px Cinzel,serif'
        c.textAlign = 'center'
        const number = clock
          ? ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'][(k + 1) / 5 - 1]
          : '' + (k + 1) * 2
        c.fillText(number, 0, -183)
      }
    }
    c.font = '700 23px Cinzel,serif'
    c.textAlign = 'center'
    c.fillText(clock ? 'MERCY' : 'STEAM', 0, 87)
    c.rotate(0.4)
    c.fillRect(-5, -175, 10, 209)
    c.rotate(-2.3)
    c.fillRect(-9, -113, 18, 137)
    c.beginPath()
    c.arc(0, 0, 18, 0, 2 * Math.PI)
    c.fill()
    speckle(c, random(281), 21)
  })
  tileCache.set(key, tex)
  return tex
}
