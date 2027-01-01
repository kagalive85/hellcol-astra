import { waitingRoom } from './passengers.ts'
import { economy } from './performance.ts'
import * as T from 'three'
import {
  Builder,
  bronze,
  coal,
  gold,
  group,
  half,
  halo,
  iron,
  luminous,
  mesh,
  tau,
  walnut,
} from './meshes.ts'
import { benches, columns, hallCrates, notes, partitions, place } from './layout.ts'
import { dial, label, random } from './texture.ts'
import { lantern } from './train.ts'
import type { Journey } from './game.ts'

function arch(b: Builder, x: number, y: number, z: number, r: number) {
  for (const k of [-1, 1]) {
    const s = z + r * k
    b.box(x, y / 2, s, 0.694, y, 0.48, [0x828580, 'stone'])
    b.rod([x - 0.39, 0, s], [x - 0.39, y, s], 0.129, [0x888880, 'stone'])
    for (const h of [0.29, y - 0.14, y + 0.034]) b.box(x - 0.18, h, s, 1.17, 0.188, 0.77, [0x7c796d, 'stone'])
  }
  b.ring(x, y, z, r, 0.245, [0x918775, 'stone'], [0, -half, 0], Math.PI)
  b.ring(x - 0.188, y, z, r - 0.06, 0.072, bronze, [0, -half, 0], Math.PI)
  b.ring(x - 0.098, y, z, r + 0.245, 0.086, [0x786d61, 'stone'], [0, -half, 0], Math.PI)
  b.box(x - 0.07, y + r + 0.04, z, 0.82, 0.93, 0.49, [0xa3967b, 'stone'])
}
function gothicWindow(b: Builder, x: number, y: number, z: number, h: number, w: number, dir = -1) {
  const ax = x + dir * 0.02
  b.box(x, y + h / 2, z, 0.08, h, w, [0x273e47, 'iron'])
  for (const k of [-1, 1]) {
    const zz = z + k * w * 0.23
    b.box(ax, y + h * 0.44, zz, 0.08, h * 0.817, w * 0.34, 0x9ab5b8)
    b.ring(ax + dir * 0.046, y + h * 0.7, zz, w * 0.175, 0.042, bronze, [0, half, 0])
    for (const dx of [-1, 1])
      b.rod(
        [ax + dir * 0.041, y + h * 0.52, zz],
        [ax + dir * 0.041, y + h * 0.69, zz + w * 0.168 * dx],
        0.024,
        bronze,
        5,
      )
    b.rod([ax + dir * 0.043, y, zz], [ax + dir * 0.043, y + h * 0.83, zz], 0.021, bronze, 6)
    b.box(ax + dir * 0.041, y + h * 0.315, zz, 0.067, 0.058, w * 0.36, bronze)
  }
  b.ring(ax, y + h * 0.86, z, w * 0.165, 0.039, bronze, [0, half, 0])
  b.box(x, y - 0.047, z, 0.33, 0.159, w + 0.23, [0x888477, 'stone'])
  b.light(x + dir * 0.45, y + h * 0.5, z, 1.7, 4, 0x93d5ff)
}
function luggage(b: Builder, x: number, y: number, z: number, w: number, d: number, h: number, tint: number) {
  b.box(x, y + h / 2, z, w, h, d, [tint, 'grain'])
  for (const q of [-1, 1]) {
    b.box(x + w * q * 0.298, y + h / 2, z, 0.062, h + 0.016, d + 0.028, [bronze, 'iron'])
    b.box(x, y + h * 0.741, z, 0.255, 0.123, d + 0.027, bronze)
    b.box(x + q * w * 0.192, y + h + 0.041, z, 0.04, 0.14, 0.04, iron)
  }
  b.box(x, y + h + 0.115, z, w * 0.43, 0.058, 0.055, bronze)
  b.box(x, y + h * 0.7, z, w + 0.018, 0.029, d + 0.018, coal)
}
function platformAndHall(b: Builder, interior: Builder) {
  b.box(7.94, -0.491, 0.5, 11.88, 0.982, 32.4, [0x989488, 'pave'])
  b.box(21, -0.512, 1, 14.2, 1.024, 26, [0x92877b, 'pave'])
  b.box(2.415, 0.009, 0.5, 0.108, 0.019, 32.37, [0xeab75e, 'iron'])
  b.box(2.624, 0.009, 0.5, 0.026, 0.019, 32.37, bronze)
  for (const z of [-15.535, 16.54]) {
    for (let i = 0; i < 33; i++) {
      const x = 2.11 + i * 0.351
      b.rod([x, 0, z], [x, 1.27, z], 0.033, [iron, 'iron'], 6)
      if (i % 4 === 0) b.rod([x, 1.202, z], [x, 1.49, z], 0.086, bronze, 5, 0.003)
    }
    for (const h of [0.17, 1, 1.22]) b.box(7.94, h, z, 11.8, 0.072, 0.073, [iron, 'iron'])
    lantern(b, 7.44, 1.74, z, 1.512)
  }
  for (const z of columns) {
    b.rod([4.42, 0, z], [4.42, 5.85, z], 0.198, [0x43514f, 'iron'], 10, 0.119)
    for (const h of [0.143, 0.47, 0.975, 3.97, 4.15, 5.55]) {
      const w = h < 0.5 ? 0.32 : h > 5 ? 0.37 : 0.219
      b.rod([4.42, h - 0.073, z], [4.42, h + 0.073, z], w, [bronze, 'iron'], 10)
    }
    for (const d of [-1, 1]) {
      b.rod([4.42, 4.07, z], [4.42, 5.745, z + d * 1.44], 0.073, iron)
      b.rod([4.42, 4.16, z], [4.42 + d * 1.5, 5.745, z], 0.07, iron)
    }
    b.rod([1.33, 5.82, z], [9, 7.32, z], 0.148, iron)
    b.rod([9, 7.32, z], [14, 5.82, z], 0.148, iron)
    b.box(7.43, 5.77, z, 12.84, 0.142, 0.19, [0x4b5855, 'iron'])
    b.rod([9, 5.8, z], [9, 7.3, z], 0.072, bronze)
    for (let i = 0; i < 6; i++) {
      const x = 6 + i * 0.96
      b.rod([x, 5.8, z], [x + 0.66, 6.661, z], 0.038, iron, 6)
      b.rod([x + 0.66, 6.661, z], [x + 0.96, 5.8, z], 0.038, iron, 6)
    }
    b.box(5.1, 3.94, z, 1.52, 0.061, 0.061, [bronze, 'iron'])
    lantern(b, 5.77, 3.02, z, 1.61, 0.93)
    b.light(6.4, 1.54, z, 2.21, 4.8)
  }
  for (const x of [1.47, 4.42, 7, 9, 11, 13.7]) b.box(x, 5.85, 0.5, 0.143, 0.233, 32.36, [iron, 'iron'])
  // A glass roof with missing panes leaves the skyline in view.
  for (let i = 0; i < 22; i++) {
    const z = -15 + i * 1.46
    if (i % 4) b.box(5.165, 6.613, z, 7.76, 0.062, 1.35, [0x37484d, 'iron'], [0, 0, 0.194])
    if (i % 6 > 1) b.box(11.5, 6.614, z, 5.206, 0.069, 1.34, [0x344348, 'iron'], [0, 0, -0.28])
    b.box(5.165, 6.665, z + 0.686, 7.86, 0.085, 0.078, bronze, [0, 0, 0.194])
    b.box(11.528, 6.64, z + 0.686, 5.231, 0.085, 0.078, bronze, [0, 0, -0.28])
  }
  for (const [x, z, x2, z2] of partitions) {
    b.box((x + x2) / 2, 4.12, (z + z2) / 2, x2 - x, 8.24, z2 - z, [0x89665b, 'brick'])
    for (const h of [0.17, 0.39, 1.08, 4.32, 6.67])
      b.box((x + x2) / 2, h, (z + z2) / 2, x2 - x + 0.116, 0.12, z2 - z + 0.129, [0x7f786e, 'stone'])
  }
  for (const z of [-5.6, 6.4]) {
    b.box(13.9, 6.053, z, 0.7, 4.42, 3.4, [0x785649, 'brick'])
    for (const x of [13.57, 14.26]) arch(b, x, 2.43, z, 1.814)
    b.sign(z > 0 ? 'TICKET HALL' : 'SIGNAL ROOM', 12.93, 3.75, z, 3.51, 0.628, -half)
    lantern(b, 13.88, 3.04, z, 1.26, 1)
  }
  b.box(21.2, 6.18, 0.55, 4.2, 4.16, 0.61, [0x795749, 'brick'])
  for (const z of [0.18, 0.921]) b.sign('MERCY   •   HALT', 21.2, 4.38, z, 4.55, 0.618, z < 0.2 ? Math.PI : 0)
  for (const z of [-10.4, -1.56, 2.25, 11.49]) gothicWindow(b, 13.48, 1.26, z, 3.18, 2.2)
  for (const z of benches) {
    for (let i = 0; i < 5; i++) {
      b.box(11.06 + i * 0.167, 0.568, z, 0.14, 0.093, 3.31, [walnut, 'grain'])
      b.box(11.831, 0.71 + i * 0.173, z, 0.083, 0.14, 3.31, [walnut, 'grain'])
    }
    for (const d of [-1, 1]) {
      const k = z + d * 1.4
      for (const x of [11.1, 11.717]) b.rod([x, 0, k], [x, 0.88, k], 0.051, coal)
      b.box(11.469, 0.89, k, 0.973, 0.101, 0.076, bronze)
      b.box(11.83, 0.77, k, 0.074, 1.5, 0.071, iron)
    }
    lantern(b, 12.85, 3.21, z, 1.29, 2.31)
  }
  b = interior
  for (const z of [-12.193, 14.19]) {
    b.box(21, 4, z, 14.46, 8, 0.378, [0x7a6155, 'brick'])
    b.box(21, 1.05, z, 14.5, 2.1, 0.478, [0x493a30, 'timber'])
    for (const y of [0.18, 1.96, 2.16, 5.64, 5.86]) b.box(21, y, z, 14.6, 0.083, 0.54, bronze)
    b.sign(
      z < 0 ? 'SIGNAL CONTROL' : 'ALL FARES FINAL',
      20.73,
      3.12,
      z + (z > 0 ? -0.35 : 0.35),
      5.2,
      0.814,
      z > 0 ? Math.PI : 0,
    )
    for (const x of [16, 21, 25.5]) lantern(b, x, 4.6, z + (z > 0 ? -0.63 : 0.63), 1.54, 3.2)
  }
  b.box(28.24, 4, 1, 0.48, 8, 26.45, [0x906855, 'brick'])
  b.box(21, 7.98, 1, 14, 0.173, 26, [0x523c2e, 'timber'])
  for (let i = 0; i < 7; i++) {
    const z = i * 3.94 - 10.8
    gothicWindow(b, 27.947, 2.16, z, 4.78, 2.32)
    b.box(21, 7.61, z, 14, 0.42, 0.41, [0x665a54, 'timber'])
    for (const x of [14.51, 27.64]) {
      b.box(x, 3.9, z + 0.9, 0.45, 7.84, 0.4, [0x8a7561, 'stone'])
      for (const y of [0.29, 1.715, 4.35, 7.214]) b.box(x, y, z + 0.9, 0.567, 0.207, 0.583, bronze)
    }
  }
  for (const z of [-5.6, 6.4]) {
    for (const y of [4.63, 5.11]) b.ring(21, y, z, 1.858, 0.07, bronze, [half, 0, 0])
    for (let j = 0; j < 8; j++) {
      const x = 21 + Math.cos((j * tau) / 8) * 1.858,
        zz = z + Math.sin((j * tau) / 8) * 1.858
      b.rod([21, 7.92, z], [x, 5.12, zz], 0.029, iron, 6)
      lantern(b, x, 4.46, zz, 0.88, 0.67)
    }
    b.light(21, 2.39, z, 4, 7.8)
  }
  b.box(25.531, 1.865, -11.486, 3.61, 3.71, 1.142, [0x354843, 'iron'])
  for (const x of [24.18, 24.93, 25.686, 26.42, 27.1]) {
    b.box(x, 1.681, -10.899, 0.623, 2.763, 0.125, [0x495551, 'iron'])
    for (const y of [1.3, 1.754, 2.21, 2.66]) {
      b.box(x, y, -10.79, 0.214, 0.353, 0.124, [coal, 'iron'])
      for (const d of [-1, 1]) b.box(x, y + d * 0.116, -10.705, 0.262, 0.046, 0.144, gold)
    }
  }
  b.sign('RELAY    01', 25.55, 3.25, -10.77, 2.95, 0.569)
  b.light(25.6, 2.05, -9.5, 4, 4.8)
  b.box(26.83, 0.494, 9.325, 2.33, 0.988, 6.65, [walnut, 'timber'])
  b.box(26.71, 1.075, 9.325, 2.64, 0.164, 6.89, [0x7b4834, 'grain'])
  for (let i = 0; i < 8; i++) {
    const z = 6.36 + i * 0.854
    b.box(25.657, 0.53, z, 0.06, 0.749, 0.72, [0x4a2416, 'grain'])
    b.rod([26.895, 1.12, z], [26.895, 3.121, z], 0.049, bronze)
  }
  b.sign('TICKETS', 26.74, 3.2, 9, 4.17, 0.731, -half)
  for (const z of [7.14, 11.23]) lantern(b, 26.315, 1.485, z, 1.02)
  const rng = random(9)
  for (const [x, z, x2, z2] of hallCrates) {
    const w = x2 - x,
      d = z2 - z
    b.box(x + w / 2, 0.455, z + d / 2, w, 0.91, d, [0x855137, 'timber'])
    for (const xx of [x + 0.146, x2 - 0.146])
      b.box(xx, 0.46, z + d / 2, 0.123, 0.954, d + 0.056, [iron, 'iron'])
    const top = z > 8 ? 0.427 : 0.815
    luggage(b, x + w * 0.575, 0.951, z + d / 2, w * 0.644, d * 0.603, top, rng() > 0.5 ? 0x803827 : 0x444944)
  }
  for (let i = 0; i < 68; i++) {
    const x = 5 + rng() * 21,
      z = -11 + rng() * 24
    b.box(x, 0.016 + rng() * 0.004, z, 0.25, 0.009, 0.36, [0xc9b995, 'stone'], [0, rng() * tau, 0])
  }
}
function stationClock(b: Builder, x: number, y: number, z: number) {
  b.rod([x - 0.28, y, z], [x + 0.28, y, z], 1.004, [bronze, 'iron'], 32)
  for (const dir of [-1, 1]) {
    const clock = mesh(
      b.group,
      new T.CircleGeometry(0.925, 48),
      new T.MeshBasicMaterial({ map: dial(true) }),
      x + dir * 0.29,
      y,
      z,
    )
    clock.rotation.y = dir * half
    b.ring(x + dir * 0.294, y, z, 0.947, 0.077, gold, [0, half, 0])
  }
  b.rod([x, y + 1, z], [x, 5.88, z], 0.065, bronze)
  b.orb(x, y - 1.041, z, 0.124, 0.173, 0.124, bronze)
  b.light(x - 0.46, y, z, 4.6, 4.8)
  halo(b.group, x - 0.4, y, z, 0xffc26f, 3.52, 0.22)
}
export function createStation(parent: T.Object3D) {
  const root = group(parent)
  const crowd = waitingRoom(root)
  const b = new Builder()
  b.sky = 0.81
  const inside = new Builder()
  inside.sky = 0.81
  platformAndHall(b, inside)
  const rooms = inside.finish()
  root.add(rooms)
  stationClock(b, 12.55, 4.21, 0.42)
  for (const z of [-1.37, 2.158]) {
    b.rod([12.73, 2.42, z], [12.73, 5.89, z], 0.036, bronze, 6)
    b.rod([12.71, 2.14, z], [13.85, 2.14, z], 0.045, iron, 6)
  }
  b.sign('MERCY  HALT', 12.65, 2.14, 0.387, 4.76, 0.826, -half, '#132d2b')
  for (const z of [-8.15, 9.31]) {
    b.rod([4.42, 2.79, z], [4.42, 5.84, z], 0.047, iron, 6)
    b.sign('1', 4.368, 2.779, z, 0.738, 0.813, -half)
    b.sign('1', 4.47, 2.779, z, 0.738, 0.813, half)
  }
  root.add(b.finish())
  const f = new Builder()
  const w = place.fuse
  f.rod([0, -0.224, 0], [0, 0.224, 0], 0.087, 0xffd558, 12)
  for (const j of [-1, 1]) f.rod([0, 0.148 * j, 0], [0, 0.245 * j, 0], 0.12, gold, 12)
  for (let i = 0; i < 4; i++) f.ring(0, i * 0.067 - 0.113, 0, 0.093, 0.012, bronze, [half, 0, 0])
  f.light(-0.31, 0, 0, 4, 1)
  halo(f.group, 0, 0, 0, 0xffbd39, 1.54, 0.81)
  const fuse = f.finish()
  root.add(fuse)
  const socket = mesh(root, new T.SphereGeometry(0.16), luminous(0xf23215), 25.68, 1.77, -10.45)
  const red = halo(root, 25.68, 1.77, -10.336, 0xff2911, 1.435, 0.72)
  const green = halo(root, 25.68, 1.77, -10.336, 0x4efb91, 1.436, 0.78)
  const tickets = notes.map((n, i) => {
    const g = group(i === 0 ? parent : root, n.x, [1.194, 1.606, 0.813][i], n.z)
    const m = new T.MeshBasicMaterial({
      map: label('IX  •  IX', 451, 217, '#cfa663', '#56331d'),
      side: T.DoubleSide,
    })
    mesh(g, new T.PlaneGeometry(0.353, 0.168), m)
    halo(g, 0, 0, 0, 0xffca65, 0.886, 0.68)
    return g
  })
  return (game: Journey) => {
    root.position.z = game.stationOffset
    crowd(game)
    root.visible = Math.abs(root.position.z) < 56
    const p = game.player
    const heading = Math.sin(p.yaw)
    if (economy) {
      // Obscured from the coach by the platform walls, apart from side-on views through exits.
      rooms.visible = p.x > 5.5 || heading > 0.24
      root.visible = root.visible && (p.x > 2 || heading > -0.73)
    }
    const t = game.elapsed
    fuse.position.set(w.x, 1.567 + 0.052 * Math.sin(t * 2.8), w.z)
    fuse.visible = ['approach', 'platform', 'fuse'].includes(game.phase)
    fuse.rotation.z = 0.277 * Math.cos(t)
    const restored = !fuse.visible && game.phase !== 'signal'
    green.visible = restored
    red.visible = !restored
    socket.material = luminous(restored ? 0x63ff97 : 0xfc4121)
    for (let i = 0; i < tickets.length; i++) {
      tickets[i].rotation.set(0.2, t * 1.325, 0.2)
      tickets[i].visible = !game.tickets.includes(i) && game.phase !== 'escape'
    }
  }
}
