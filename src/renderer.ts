import { softwareRenderer, selectDetail } from './performance.ts'
import * as T from 'three'
import { EYE, isSpirit } from './game.ts'
import type { Impact, Journey } from './game.ts'
import { clamp, clearShot, distance } from './layout.ts'
import { flashPoint, handFlash, pulse, waveOrigin, waveRadius } from './meshes.ts'
import { createOutside } from './outside.ts'
import { createStation } from './station.ts'
import { createTrain } from './train.ts'
import { monster, warningCircle } from './monsters.ts'
import { createWeapon } from './weapon.ts'

type Quality = 'low' | 'auto' | 'high'
export type GraphicsOptions = { quality: Quality; calm: boolean }
function debris(parent: T.Object3D) {
  const max = 288
  const geo = new T.BufferGeometry(),
    pos = new Float32Array(max * 3),
    colors = new Float32Array(max * 3)
  const velocity = new Float32Array(max * 3),
    life = new Float32Array(max)
  geo.setAttribute('position', new T.BufferAttribute(pos, 3))
  geo.setAttribute('color', new T.BufferAttribute(colors, 3))
  const particles = new T.Points(
    geo,
    new T.PointsMaterial({
      size: 0.074,
      vertexColors: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      opacity: 0.91,
    }),
  )
  particles.frustumCulled = false
  parent.add(particles)
  let cursor = 0
  const rnd = () => Math.random() - 0.5
  function emit(e: Impact) {
    const number = e.type === 'death' ? 96 : e.type === 'blast' ? 71 : 28
    for (let i = 0; i < number; i++) {
      const k = cursor++ % max,
        j = 3 * k
      pos[j] = e.x + rnd() * 0.54
      pos[j + 1] = e.y + rnd() * 0.49
      pos[j + 2] = e.z + rnd() * 0.54
      velocity[j] = rnd() * 5
      velocity[j + 1] = Math.random() * 4.53
      velocity[j + 2] = rnd() * 5
      life[k] = 0.25 + Math.random() * 0.66
      colors[j] = e.hot ? 1 : 0.21
      colors[j + 1] = e.hot ? 0.29 : 0.72
      colors[j + 2] = e.hot ? 0.034 : 1
    }
    geo.attributes.color.needsUpdate = true
  }
  function update(dt: number) {
    let any = false
    for (let k = 0; k < max; k++) {
      const j = k * 3
      if (life[k] <= 0) {
        pos[j + 1] = -50
        continue
      }
      any = true
      life[k] -= dt
      for (let h = 0; h < 3; h++) pos[j + h] += velocity[j + h] * dt
      velocity[j + 1] -= dt * 6.43
    }
    particles.visible = any
    if (any) geo.attributes.position.needsUpdate = true
  }
  return { emit, update }
}
export function createWorld(canvas: HTMLCanvasElement, preferDetail = false) {
  const renderer = new T.WebGLRenderer({
    canvas,
    powerPreference: 'high-performance',
    antialias: false,
    alpha: false,
  })
  const software = softwareRenderer(renderer)
  selectDetail(software && !preferDetail)
  renderer.autoClear = false
  renderer.setClearColor(0x19353c)
  const scene = new T.Scene()
  scene.fog = new T.FogExp2(0x557781, 0.029)
  const camera = new T.PerspectiveCamera(70, 1, 0.042, 171)
  camera.rotation.order = 'YXZ'
  const sky = new T.HemisphereLight(0xd9efff, 0xbd8068, 1.66)
  const sun = new T.DirectionalLight(0xffe1bd, 2.17)
  sun.position.set(-0.44, 1, 0.58)
  const back = new T.DirectionalLight(0x70baf9, 1.6)
  back.position.set(1, 1, -1)
  const shot = new T.PointLight(0xff9b43, 0, 9, 1.5)
  scene.add(sky, sun, back, shot)
  const outside = createOutside(scene, camera)
  const station = createStation(scene)
  const train = createTrain(scene)
  const gun = createWeapon()
  const ash = debris(scene)
  const monsters = new Map<number, ReturnType<typeof monster>>()
  const marks = new Map<object, ReturnType<typeof warningCircle>>()
  let w = 0,
    h = 0,
    scale = 1,
    autoScale = software ? 0.62 : 1,
    average = 0,
    counter = 0
  function resize(quality: Quality) {
    const width = canvas.clientWidth,
      height = canvas.clientHeight
    const size =
      quality === 'low' ? 0.66 : quality === 'high' ? Math.min(window.devicePixelRatio, 1.65) : autoScale
    const pixels = quality === 'high' ? 3700000 : software ? (quality === 'low' ? 88000 : 155000) : 1950000
    const mod = Math.min(size, Math.sqrt(pixels / (width * height)))
    if (!width || !height || (w === width && h === height && mod === scale)) return
    scale = mod
    w = width
    h = height
    renderer.setSize(Math.round(width * mod), Math.round(height * mod), false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
  }
  function update(game: Journey, dt: number, options: GraphicsOptions) {
    if (!software && dt > 0 && options.quality === 'auto') {
      average += dt
      counter++
      if (counter >= 45) {
        const ms = (average * 1000) / counter
        if (ms > 29) autoScale = Math.max(0.55, autoScale - 0.13)
        if (ms < 18) autoScale = Math.min(1, autoScale + 0.09)
        average = 0
        counter = 0
      }
    }
    resize(options.quality)
    const p = game.player,
      t = game.elapsed
    const motion = options.calm ? 0 : 1
    const rumble = game.speed * 0.0013 * motion
    const buck = game.recoil * motion * 0.039
    camera.position.set(
      p.x,
      EYE + motion * game.motion * 0.027 * Math.sin(game.gait * 2) + rumble * Math.sin(t * 18),
      p.z,
    )
    camera.rotation.set(
      p.pitch + buck + rumble * 0.14 * Math.sin(t * 18),
      -p.yaw,
      motion * (0.007 * Math.sin(game.gait) * game.motion + game.damageTime * 0.026 * Math.cos(t * 24)),
      'YXZ',
    )
    camera.fov =
      (camera.aspect < 0.92 ? 81 : 70) - game.aim * 18 + motion * Math.max(0, 0.22 - game.dashAge) * 30
    camera.updateProjectionMatrix()
    gun.update(game, camera.aspect, motion)
    camera.getWorldDirection(flashPoint).multiplyScalar(0.56).add(camera.position)
    handFlash.value = game.recoil * (options.calm ? 0.29 : 1)
    shot.position.copy(flashPoint)
    shot.intensity = handFlash.value * 8
    if (game.ringAge < 0.13) waveOrigin.copy(camera.position)
    waveRadius.value = game.ringAge * 18
    pulse.value = clamp(1 - game.ringAge, 0, 1)
    outside(game)
    station(game)
    train(game)
    for (const [k, model] of monsters) {
      if (!game.enemies.some((e) => e.id === k)) {
        model.dispose()
        monsters.delete(k)
      }
    }
    for (const e of game.enemies) {
      if (!monsters.has(e.id)) monsters.set(e.id, monster(scene, e.kind))
      monsters.get(e.id)!.pose(e, game)
    }
    for (const [key, c] of marks) {
      if (!game.marks.some((m) => m === key)) {
        c.dispose()
        marks.delete(key)
      }
    }
    for (const m of game.marks) {
      if (!marks.has(m)) marks.set(m, warningCircle(scene, m.x, m.z, m.size))
      marks.get(m)!.update(m.timer)
    }
    ash.update(dt)
    renderer.clear()
    renderer.render(scene, camera)
    renderer.clearDepth()
    renderer.render(gun.scene, gun.camera)
  }
  function marker(game: Journey) {
    const target = game.target,
      p = game.player
    if (!target || (game.action() && distance(game.action()!.pos, target) < 0.2)) return null
    const threat = game.phase === 'approach' || game.phase === 'escape' || game.phase === 'boss'
    const boss = game.phase === 'boss'
    const spot = new T.Vector3(target.x, boss ? 3.91 : threat ? 2.45 : 1.97, target.z)
    const behind = spot.clone().applyMatrix4(camera.matrixWorldInverse).z > 0
    const projected = spot.project(camera)
    const x = behind ? (projected.x > 0 ? 0.034 : 0.966) : clamp(0.5 + projected.x * 0.5, 0.034, 0.966)
    const y = behind ? 0.49 : clamp(0.5 - projected.y * 0.5, 0.145, 0.82)
    const off = behind || Math.abs(projected.x) > 0.93
    const away = distance(p, target)
    if (threat && !off && away < 4) return null
    return { x, y, distance: Math.ceil(away), off, threat }
  }
  function targetHint(game: Journey) {
    const p = game.player
    let angle = Infinity,
      danger = Infinity,
      bind = false
    for (const e of game.enemies) {
      const d = distance(p, e)
      const rel = Math.atan2(e.x - p.x, p.z - e.z) - p.yaw
      if (d < 8 && d < danger && Math.cos(rel) < 0.51) {
        danger = d
        angle = rel
      }
      if (d < 18 && Math.cos(rel) > 0.942 && clearShot(p, e) && isSpirit(e.kind) && !game.bellActive)
        bind = true
    }
    return { angle, bind }
  }
  return { update, marker, targetHint, emit: ash.emit }
}
export type World = ReturnType<typeof createWorld>
