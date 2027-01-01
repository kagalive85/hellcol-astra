import { economy } from './performance.ts'
import * as T from 'three'
import { Builder, bronze, coal, group, halo, iron, mesh } from './meshes.ts'
import { canvasMap, random } from './texture.ts'
import type { Journey } from './game.ts'

function skyline(parent: T.Object3D) {
  const map = new T.TextureLoader().load(import.meta.env.BASE_URL + 'art/limbo.webp')
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = T.MirroredRepeatWrapping
  const sky = mesh(
    parent,
    new T.SphereGeometry(122, economy ? 24 : 56, economy ? 12 : 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { sky: { value: map } },
      vertexShader: `varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `uniform sampler2D sky;
      varying vec3 ray;
      void main(){
        vec3 dir=normalize(ray);
        vec2 coord=vec2(atan(dir.x,-dir.z)/3.14159265+.26,.495+dir.y*.892);
        vec3 tint=texture2D(sky,coord).rgb;
        tint=mix(tint,vec3(.012,.032,.046),smoothstep(.77,1.,coord.y));
        tint=mix(tint,vec3(.015,.037,.046),1.-smoothstep(-.1,.37,coord.y));
        gl_FragColor=vec4(tint*1.14,1.);
        #include <colorspace_fragment>
      }`,
    }),
  )
  sky.renderOrder = 100
  return sky
}
function smogMap() {
  const rnd = random(31)
  return canvasMap(128, 128, (c) => {
    for (let i = 0; i < 188; i++) {
      const a = rnd() * Math.PI * 2,
        r = Math.sqrt(rnd()) * 41
      const x = 64 + Math.sin(a) * r,
        y = 64 + Math.cos(a) * r
      const gradient = c.createRadialGradient(x, y, 0, x, y, rnd() * 10 + 12)
      gradient.addColorStop(0, 'rgba(255,255,255,' + (0.26 - 0.0049 * r) + ')')
      gradient.addColorStop(1, 'rgba(255,255,255,0)')
      c.fillStyle = gradient
      c.fillRect(x - 22, y - 22, 44, 44)
    }
  })
}
export function createOutside(parent: T.Object3D, camera: T.Camera) {
  const sky = skyline(parent)
  const r = random(1446)
  const b = new Builder()
  b.sky = 0.73
  b.box(0, -1.602, 0, 4.13, 0.421, 36, [0x68615a, 'stone'])
  for (const x of [-1.254, 1.254]) b.box(x, -1.313, 0, 0.185, 0.135, 36, [iron, 'iron'])
  for (let i = 0; i < 36; i++) b.box(0, -1.381, i - 17.5, 3.27, 0.126, 0.271, [0x774734, 'timber'])
  for (let d = 0; d < 3; d++) {
    const z = d * 12 - 14
    for (const dir of [-1, 1]) {
      const x = dir * (dir === 1 ? 33 : 7)
      b.box(x, -4, z, 1.12, 22, 1.12, [0x4c5455, 'brick'])
      b.box(x, 7.24, z, 1.57, 0.49, 1.57, [iron, 'iron'])
      b.rod([x, 7.485, z], [x, 11, z], 0.54, coal, 8, 0.004)
      for (let j = -1; j < 2; j++) b.box(x, 4.47 + j * 0.263, z, 1.31, 0.144, 1.32, [iron, 'iron'])
      b.box(x, -1.53, z, 1.75, 1.14, 1.75, [0x564f47, 'stone'])
      if (dir === -1) {
        b.rod([x, 3, z], [x + 2, 3, z], 0.068, bronze)
        b.rod([x, 1.362, z], [x + 1.98, 3, z], 0.049, iron)
        b.rod([x + 1.84, 2.271, z], [x + 1.84, 2.961, z], 0.178, 0xffca7e, 8)
        halo(b.group, x + 2.12, 2.65, z, 0xff8b39, 2.98, 0.77)
        b.light(x + 2.19, 2.65, z, 6.5)
      }
    }
  }
  const base = b.finish()
  const repeat = Array.from({ length: 4 }, () => {
    const item = base.clone()
    parent.add(item)
    return item
  })
  const cloud = smogMap()
  const fog = new T.SpriteMaterial({
    map: cloud,
    color: 0x6192a1,
    opacity: 0.21,
    depthWrite: false,
    blending: T.AdditiveBlending,
    fog: false,
  })
  const fogs = Array.from({ length: economy ? 7 : 22 }, (_, j) => {
    const sheet = new T.Sprite(fog)
    const w = 13 + r() * 27
    sheet.scale.set(w, w * (0.31 + r() * 0.12), 1)
    sheet.position.set(j % 3 ? -10 + r() * 5 : 35, -2 + r() * 5, 0)
    parent.add(sheet)
    return sheet
  })
  const smoke = new T.SpriteMaterial({
    map: cloud,
    color: 0x212425,
    opacity: 0.61,
    depthWrite: false,
    fog: false,
  })
  const puffs = Array.from({ length: economy ? 6 : 14 }, () => {
    const item = new T.Sprite(smoke)
    parent.add(item)
    return item
  })
  const grit = group(parent)
  const pos = new Float32Array(3 * 380)
  for (let j = 0; j < pos.length; j += 3) {
    pos[j] = r() * 38 - 7
    pos[j + 1] = r() * 7
    pos[j + 2] = r() * 37 - 18
  }
  const flecks = new T.BufferGeometry()
  flecks.setAttribute('position', new T.BufferAttribute(pos, 3))
  const motes = new T.Points(
    flecks,
    new T.PointsMaterial({
      color: 0xffda97,
      size: 0.023,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    }),
  )
  motes.frustumCulled = false
  grit.add(motes)
  return (game: Journey) => {
    sky.position.copy(camera.position)
    const dist = game.trainDistance,
      t = game.elapsed
    repeat.forEach((item, i) => {
      item.position.z = (dist % 36) + (i - 2) * 36
      item.visible = !economy || (Math.abs(item.position.z - game.player.z) < 37 && game.player.x < 16)
    })
    fogs.forEach((item, i) => {
      item.visible = !economy || game.player.x < 12
      item.position.z = ((i * 17.49 + dist + t * 0.33) % 74) - 37
    })
    puffs.forEach((item, i) => {
      item.visible = !economy || game.player.x < 11
      const a = (i / puffs.length + t * 0.28) % 1
      const w = 1.1 + 7 * a
      item.scale.set(w, w, 1)
      item.position.set(-a * 4 + Math.sin(i) * a, 4.09 + a * 8, -10.79 + a * (3.05 + game.speed * 0.97))
    })
    grit.position.set(Math.sin(t) * 0.27, Math.cos(t * 0.59) * 0.37, Math.cos(t * 0.62) * 0.84)
  }
}
