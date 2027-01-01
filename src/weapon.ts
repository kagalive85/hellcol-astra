import * as T from 'three'
import { group, half, halo, luminous } from './meshes.ts'
import { block, combine, ellipsoid, finishMetal, hoop, pipe } from './model.ts'
import { clamp } from './layout.ts'
import type { Journey } from './game.ts'

const iron = finishMetal(0x555b5e, 'iron', 48, 0x9ea7ab)
const blue = finishMetal(0x202833, 'iron', 39, 0x7c918e)
const brass = finishMetal(0xe4a955, 'iron', 61, 0xfee5a1)
const leather = finishMetal(0x623c2d, 'leather', 21, 0x51382e)
const strap = finishMetal(0x39291f, 'grain', 17, 0x665247)
const wood = finishMetal(0x9a4a21, 'grain', 14, 0x865025)
const coat = finishMetal(0x283035, 'grain', 9, 0x373c45)
const red = finishMetal(0x95211c, 'grain')
const sight = luminous(0xffcd6d)

function receiver(r: T.Group) {
  block(r, wood, [0, -0.013, 0.118], [0.083, 0.114, 0.295])
  block(r, iron, [0, 0.018, 0.018], [0.112, 0.071, 0.155])
  block(r, brass, [0, 0.052, 0.017], [0.065, 0.011, 0.139])
  for (const s of [-1, 1]) {
    pipe(r, iron, [s * 0.03, 0.038, -0.041], [s * 0.028, 0.027, 0.118], 0.033, 0.026, 18)
    pipe(r, blue, [s * 0.032, 0.048, -0.044], [s * 0.032, 0.057, 0.045], 0.018, 0.016)
    block(r, iron, [s * 0.03, 0.069, 0.017], [0.019, 0.026, 0.054], [-0.2, 0, 0])
    pipe(r, brass, [s * 0.023, 0.04, 0.032], [s * 0.025, 0.085, 0.085], 0.008, 0.009)
    block(r, blue, [s * 0.027, 0.085, 0.087], [0.023, 0.009, 0.025], [-0.7, 0, 0])
    for (let j = 0; j < 5; j++)
      block(r, brass, [s * 0.057, 0.006, -0.028 + j * 0.022], [0.002, 0.033, 0.005], [-0.546, 0, 0])
    hoop(r, brass, [s * 0.06, 0.026, 0.048], 0.022, 0.0022, [0, half, 0])
    pipe(r, brass, [s * 0.061, 0.027, 0.024], [s * 0.062, 0.027, 0.062], 0.0018)
    ellipsoid(r, brass, [s * 0.06, 0.026, 0.048], [0.004, 0.008, 0.008])
  }
  // Tang, top lever, hammers and fore-end hinge.
  pipe(r, brass, [-0.062, -0.012, -0.043], [0.062, -0.012, -0.043], 0.018)
  pipe(r, blue, [0, 0.052, 0.026], [0, 0.079, 0.091], 0.011, 0.009)
  ellipsoid(r, iron, [0, 0.083, 0.095], [0.013, 0.007, 0.026])
  hoop(r, blue, [0, -0.034, 0.017], 0.041, 0.004, [0, half, 0])
  pipe(r, brass, [0, -0.007, 0.022], [0, -0.059, 0.002], 0.004, 0.003)
  combine(r)
}
function makeBarrels(g: T.Group) {
  for (const s of [-1, 1]) {
    const x = 0.031 * s
    pipe(g, iron, [x, 0.04, 0.001], [x, 0.04, -0.747], 0.031, 0.023, 24)
    pipe(g, blue, [x, 0.04, -0.008], [x, 0.04, -0.215], 0.032, 0.029, 20)
    pipe(g, blue, [x, 0.04, -0.749], [x, 0.04, -0.756], 0.024, 0.024, 22)
    pipe(g, brass, [x, 0.04, 0.002], [x, 0.04, -0.009], 0.032, 0.032, 18)
    pipe(g, blue, [x, 0.04, 0.004], [x, 0.04, 0.002], 0.024, 0.024, 16)
    for (const z of [-0.028, -0.054, -0.224, -0.236, -0.639, -0.711]) {
      const radius = 0.0324 + z * 0.011
      pipe(g, brass, [x, 0.04, z], [x, 0.04, z - 0.006], radius, radius, 20)
    }
    for (let i = 0; i < 7; i++) {
      const z = -0.072 - i * 0.019
      block(g, brass, [x, 0.0709 + i * -0.00026, z], [0.013, 0.0017, 0.013], [0, 0.782, 0])
    }
  }
  block(g, blue, [0, 0.061, -0.381], [0.017, 0.013, 0.745])
  block(g, brass, [0, 0.068, -0.376], [0.003, 0.002, 0.716])
  block(g, iron, [0, 0.072, -0.716], [0.01, 0.012, 0.021])
  ellipsoid(g, sight, [0, 0.081, -0.716], [0.006, 0.004, 0.008])
  ellipsoid(g, wood, [0, -0.004, -0.329], [0.058, 0.045, 0.25])
  for (let j = 0; j < 10; j++) {
    const z = -0.174 - j * 0.029
    pipe(g, wood, [0, -0.001, z], [0, -0.001, z - 0.012], 0.056, 0.057, 18)
  }
  for (const z of [-0.146, -0.48]) pipe(g, brass, [0, 0, z], [0, 0, z - 0.009], 0.052, 0.052, 18)
  combine(g)
}
function gripAt(parent: T.Group) {
  const g = group(parent, -0.008, -0.036, -0.351)
  ellipsoid(g, leather, [0, -0.019, 0], [0.077, 0.041, 0.089], [0, 0.19, 0.18])
  for (let i = 0; i < 4; i++) {
    const z = -0.066 + i * 0.037
    const y = -0.003 + (i % 2) * 0.006
    pipe(g, leather, [0.018, -0.039, z], [0.053, y, z - 0.004], 0.019, 0.017)
    pipe(g, leather, [0.053, y, z - 0.004], [0.049, 0.036, z - 0.011], 0.017, 0.014)
    ellipsoid(g, leather, [0.047, 0.038, z - 0.013], [0.016, 0.02, 0.017])
    ellipsoid(g, strap, [-0.055, -0.011, z], [0.025, 0.027, 0.018])
  }
  pipe(g, leather, [-0.053, -0.027, 0.033], [-0.072, 0.046, 0.021], 0.031, 0.023)
  pipe(g, leather, [-0.071, 0.05, 0.03], [-0.068, 0.068, -0.038], 0.024, 0.019)
  ellipsoid(g, leather, [-0.067, 0.066, -0.038], [0.02, 0.02, 0.02])
  pipe(g, strap, [-0.048, -0.021, 0.046], [-0.14, -0.111, 0.169], 0.054, 0.061)
  pipe(g, coat, [-0.099, -0.076, 0.119], [-0.344, -0.326, 0.458], 0.082, 0.114, 16)
  for (let i = 0; i < 3; i++) {
    const x = -0.096 - i * 0.009,
      y = -0.073 - i * 0.009,
      z = 0.109 + i * 0.012
    pipe(g, i === 1 ? brass : strap, [x, y, z], [x - 0.009, y - 0.009, z + 0.013], 0.075, 0.081, 16)
  }
  combine(g)
}
export function createWeapon() {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(60, 1, 0.005, 6)
  const root = group(scene)
  const pivot = group(root, 0, -0.012, -0.047)
  receiver(root)
  makeBarrels(pivot)
  gripAt(pivot)
  const shells = [-1, 1].map((s) => {
    const shell = group(pivot, s * 0.031, 0.04, 0.005)
    pipe(shell, red, [0, 0, -0.074], [0, 0, 0], 0.022, 0.022, 16)
    pipe(shell, brass, [0, 0, -0.011], [0, 0, 0.001], 0.024, 0.024, 18)
    pipe(shell, blue, [0, 0, 0.001], [0, 0, 0.002], 0.011, 0.011, 12)
    pipe(shell, brass, [0, 0, 0.002], [0, 0, 0.003], 0.007)
    combine(shell)
    return shell
  })
  const hand = group(root, 0.019, -0.032, 0.142)
  ellipsoid(hand, leather, [0.02, 0.013, 0], [0.072, 0.077, 0.084])
  pipe(hand, coat, [0.037, 0, 0], [0.165, -0.188, 0.167], 0.074, 0.106)
  for (let j = 0; j < 3; j++)
    ellipsoid(hand, leather, [-0.056, 0.012 - j * 0.018, -0.016 - j * 0.011], [0.015, 0.032, 0.027])
  combine(hand)
  const fire = group(pivot, 0, 0.039, -0.817)
  halo(fire, 0, 0, 0, 0xff8927, 0.813, 1)
  halo(fire, 0, 0, 0, 0xfff6b5, 0.319, 1)
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4
    pipe(
      fire,
      luminous(0xffda65),
      [0, 0, 0],
      [0.106 * Math.cos(a), 0.091 * Math.sin(a), -0.068],
      0.035,
      0.001,
      5,
    )
  }
  combine(fire)
  const kick = new T.PointLight(0xff902b, 0, 2, 1)
  kick.position.set(-0.25, 0.3, -0.79)
  const key = new T.DirectionalLight(0xffc38b, 1.77)
  key.position.set(-1, 3, 1)
  const rim = new T.DirectionalLight(0x9fdfff, 2.24)
  rim.position.set(1, 1, -2)
  const glimmer = new T.PointLight(0x64dcff, 0, 2, 0.9)
  glimmer.position.set(-0.42, 0.11, -0.77)
  scene.add(new T.HemisphereLight(0xe2efff, 0x91755c, 0.96), key, rim, kick, glimmer)
  function update(game: Journey, aspect: number, motion: number) {
    const aim = game.aim,
      t = game.elapsed,
      walk = game.motion * motion
    if (camera.aspect !== aspect) {
      camera.aspect = aspect
      camera.fov = aspect < 1 ? 66 : 56
      camera.updateProjectionMatrix()
    }
    const u = game.reloadTime > 0 ? 1 - game.reloadTime / game.reloadLength : 0
    const open = Math.min(1, u * 4, (1 - u) * 4)
    const recoil = game.recoil
    const rise = Math.sin(u * Math.PI)
    const angle = clamp(game.damageTime * 3, 0, 1)
    root.position.set(
      (0.218 - 0.218 * aim) * Math.min(1, aspect) +
        0.013 * Math.sin(game.gait) * walk +
        0.002 * Math.sin(t * 1.6) -
        rise * 0.075,
      -0.207 +
        aim * 0.083 +
        0.008 * Math.cos(game.gait * 2) * walk +
        0.004 * Math.sin(t * 2.67) * motion +
        recoil * 0.037 +
        rise * 0.071 -
        angle * 0.034,
      -0.349 - aim * 0.031 + recoil * 0.118 - rise * 0.109,
    )
    root.rotation.set(
      0.04 -
        aim * 0.043 +
        recoil * 0.207 +
        rise * 0.28 -
        motion * 0.29 * Math.max(0, 0.211 - game.dashAge) * 4,
      0.139 * (1 - aim) + 0.087 * rise,
      -0.034 * (1 - aim) + rise * 0.505 + walk * 0.018 * Math.sin(game.gait),
      'YXZ',
    )
    pivot.rotation.x = -open * 0.752
    shells.forEach((s, i) => {
      const slide = clamp((u - 0.34 - i * 0.12) * 4.35, 0, 1)
      s.visible = slide > 0 || u === 0
      s.position.z = 0.006 + 0.191 * (1 - slide)
      if (!u) s.position.z = 0.006
    })
    fire.visible = recoil > 0.39
    kick.intensity = recoil * 2.55
    glimmer.intensity = Math.max(0, 1 - game.ringAge) * 1.31
  }
  return { scene, camera, update }
}
