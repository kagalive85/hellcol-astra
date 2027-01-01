import { economy } from './performance.ts'
import * as T from 'three'
import { canvasMap, glowMap, label, surface } from './texture.ts'
import type { Surface } from './texture.ts'

export const iron = 0x414548,
  coal = 0x25272c,
  gold = 0xd99a4d,
  bronze = 0x98592b,
  walnut = 0x803f25
export const tau = Math.PI * 2,
  half = Math.PI / 2
export type XYZ = [number, number, number]
export type Paint = number | [number, Surface] | T.Texture
const unit = new T.BoxGeometry()
const quad = new T.PlaneGeometry()
const sphere = new T.SphereGeometry(1, 12, 8)
const simpleSphere = new T.SphereGeometry(1, 7, 5)
const quat = new T.Quaternion(),
  matrix = new T.Matrix4(),
  v = new T.Vector3(),
  n = new T.Vector3(),
  axisY = new T.Vector3(0, 1, 0)
const tmp = new T.Vector3(),
  scale = new T.Vector3(),
  euler = new T.Euler()
const prims = new Map<string, T.BufferGeometry>()
function primary(id: string, fn: () => T.BufferGeometry) {
  if (!prims.has(id)) prims.set(id, fn())
  return prims.get(id)!
}
export const flashPoint = new T.Vector3()
export const handFlash = { value: 0 }
export const pulse = { value: 0 }
export const waveOrigin = new T.Vector3()
export const waveRadius = { value: -10 }
let white: T.Texture
const mats = new Map<string, T.ShaderMaterial>()
function matFor(texture: Surface | T.Texture | 'flat') {
  const key = typeof texture === 'string' ? texture : texture.uuid
  if (mats.has(key)) return mats.get(key)!
  if (!white)
    white = canvasMap(2, 2, (c) => {
      c.fillStyle = 'white'
      c.fillRect(0, 0, 2, 2)
    })
  const map = typeof texture === 'string' ? (texture === 'flat' ? white : surface(texture)) : texture
  // Ambient, moon and lamp falloff are baked at mesh assembly. Only the player's
  // light, the bell wave and the muzzle flash need to change during the journey.
  const m = new T.ShaderMaterial({
    uniforms: {
      tex: { value: map },
      flash: handFlash,
      flashPos: { value: flashPoint },
      wave: waveRadius,
      origin: { value: waveOrigin },
      shine: { value: texture === 'iron' ? 0.55 : texture === 'pave' ? 0.25 : 0.1 },
      beat: pulse,
    },
    vertexShader: `
      attribute vec3 color;
      attribute vec3 ambient;
      varying vec3 baseColor,litColor;
      varying vec2 coord;
      varying vec3 localNormal,toEye;
      varying float heat,ring;
      uniform vec3 flashPos,origin;
      uniform float flash,wave;
      void main(){
        vec4 wp = modelMatrix * vec4(position,1.);
        toEye = cameraPosition-wp.xyz;
        localNormal = mat3(modelMatrix)*normal;
        coord=uv; baseColor=color;litColor=ambient;
        vec3 hotspot=flashPos-wp.xyz;
        heat=flash*16.0/max(1.,dot(hotspot,hotspot));
        ring=max(0.,1.-abs(distance(wp.xyz,origin)-wave)*.6);
        gl_Position=projectionMatrix*viewMatrix*wp;
      }`,
    fragmentShader: `
      uniform sampler2D tex;
      uniform float shine,beat;
      varying vec2 coord;
      varying vec3 baseColor,litColor,localNormal,toEye;
      varying float heat,ring;
      void main(){
        vec3 v=normalize(toEye);
        vec3 n=normalize(localNormal);
        float len=length(toEye);
        vec3 painted=texture2D(tex,coord).rgb*baseColor;
        float facing=max(.0,dot(v,n));
        vec3 halfVec=normalize(v+vec3(-.32,.82,.47));
        float spec=pow(max(0.,dot(n,halfVec)),24.)*.36+pow(1.-facing,4.)*.078;
        float light=.19*facing/(1.+len*len*.15);
        vec3 col=painted*(litColor+vec3(.68,.86,1.)*light+heat*vec3(1.,.43,.12));
        float k=min(1.,.35*length(col));
        col=pow(col,vec3(1.09))*mix(vec3(.72,.82,.94),vec3(1.),k);
        col+=vec3(.53,.72,.9)*spec*shine;
        col+=vec3(.12,.55,.64)*(ring*.64+beat*.12);
        col=mix(col,vec3(.052,.12,.137),1.-exp(-len*len*.00077));
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,
  })
  if (economy) {
    m.vertexShader = `
      attribute vec3 color;
      attribute vec3 ambient;
      varying vec3 tint;
      varying vec2 coord;
      varying vec4 mist;
      uniform vec3 flashPos,origin;
      uniform float flash,wave,beat;
      void main(){
        vec4 wp = modelMatrix * vec4(position,1.);
        vec3 v=cameraPosition-wp.xyz;
        float d=dot(v,v);
        coord=uv;
        float light=.16*max(0.,dot(normalize(v),normal))/(1.+d*.12);
        float heat=flash*12./max(1.,d);
        float ring=max(0.,1.-abs(distance(wp.xyz,origin)-wave)*.55);
        vec3 rgb=ambient+vec3(.6,.85,1.)*light+heat*vec3(1.,.45,.13);
        float fog=clamp(d*.00056,0.,1.);
        tint=color*rgb*vec3(.57,.69,.85)*(1.-fog);
        mist=vec4(vec3(.052,.12,.137)*fog+vec3(.12,.55,.64)*(ring*.59+beat*.09),1.);
        gl_Position=projectionMatrix*viewMatrix*wp;
      }`
    m.fragmentShader = `
      uniform sampler2D tex;
      varying vec2 coord;
      varying vec3 tint;
      varying vec4 mist;
      void main(){
        vec3 val=texture2D(tex,coord).rgb*tint+mist.rgb;
        gl_FragColor=vec4(sqrt(max(vec3(0.),val)),1.);
      }`
  }
  mats.set(key, m)
  return m
}
type Batch = {
  pos: number[]
  normal: number[]
  uv: number[]
  color: number[]
  index: number[]
  paint: Surface | T.Texture | 'flat'
}
let glow: T.Texture
const sprites = new Map<string, T.SpriteMaterial>()
export function halo(
  parent: T.Object3D,
  x: number,
  y: number,
  z: number,
  color: number,
  size: number,
  alpha = 0.6,
  aspect = 1,
) {
  if (!glow) glow = glowMap()
  const key = color + '_' + alpha
  if (!sprites.has(key))
    sprites.set(
      key,
      new T.SpriteMaterial({
        map: glow,
        color,
        blending: T.AdditiveBlending,
        depthWrite: false,
        transparent: true,
        opacity: alpha,
        fog: false,
      }),
    )
  const s = new T.Sprite(sprites.get(key))
  s.position.set(x, y, z)
  s.scale.set(size, size * aspect, 1)
  parent.add(s)
  return s
}
const flatMaterials = new Map<number, T.MeshBasicMaterial>()
export function luminous(c: number) {
  if (!flatMaterials.has(c)) flatMaterials.set(c, new T.MeshBasicMaterial({ color: c }))
  return flatMaterials.get(c)!
}
export function mesh<G extends T.BufferGeometry, M extends T.Material>(
  parent: T.Object3D,
  geometry: G,
  material: M,
  x = 0,
  y = 0,
  z = 0,
) {
  const item = new T.Mesh(geometry, material)
  item.position.set(x, y, z)
  parent.add(item)
  return item
}
export function group(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  parent.add(g)
  return g
}

export class Builder {
  group = new T.Group()
  lamps: { x: number; y: number; z: number; color: T.Color; range: number }[] = []
  private batches = new Map<string, Batch>()
  sky = 0.64
  add(
    g: T.BufferGeometry,
    paint: Paint,
    x: number,
    y: number,
    z: number,
    sx = 1,
    sy = 1,
    sz = 1,
    rot: XYZ | T.Quaternion = [0, 0, 0],
    uvScale = [1, 1],
    tileSize = 0,
  ) {
    const ink = paint instanceof T.Texture ? 0xffffff : typeof paint === 'number' ? paint : paint[0]
    const type = paint instanceof T.Texture ? paint : typeof paint === 'number' ? 'flat' : paint[1]
    const key = typeof type === 'string' ? type : type.uuid
    let b = this.batches.get(key)
    if (!b) {
      b = { pos: [], normal: [], uv: [], color: [], index: [], paint: type }
      this.batches.set(key, b)
    }
    const color = new T.Color(ink)
    const q = rot instanceof T.Quaternion ? rot : quat.setFromEuler(euler.set(...rot))
    matrix.compose(tmp.set(x, y, z), q, scale.set(sx, sy, sz))
    const offset = b.pos.length / 3,
      a = g.attributes
    for (let i = 0; i < a.position.count; i++) {
      v.fromBufferAttribute(a.position, i).applyMatrix4(matrix)
      n.fromBufferAttribute(a.normal, i).divide(scale).normalize().applyQuaternion(q)
      b.pos.push(v.x, v.y, v.z)
      b.normal.push(n.x, n.y, n.z)
      b.color.push(color.r, color.g, color.b)
      if (tileSize && Math.abs(a.normal.getY(i)) > 0.5)
        b.uv.push((a.uv.getX(i) * sx) / tileSize, (a.uv.getY(i) * sz) / tileSize)
      else b.uv.push(a.uv.getX(i) * uvScale[0], a.uv.getY(i) * uvScale[1])
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) b.index.push(offset + g.index.getX(i))
    else for (let i = 0; i < a.position.count; i++) b.index.push(offset + i)
  }
  box(x: number, y: number, z: number, w: number, h: number, d: number, paint: Paint, rot?: XYZ) {
    const span = economy ? (Math.min(w, h, d) < 0.16 ? 6 : 2.2) : 1.22
    const sx = Math.ceil(Math.min(24, w / span)),
      sy = Math.ceil(Math.min(18, h / span)),
      sz = Math.ceil(Math.min(30, d / span))
    const geometry =
      sx + sy + sz === 3 ? unit : primary('box' + [sx, sy, sz], () => new T.BoxGeometry(1, 1, 1, sx, sy, sz))
    const tile = Array.isArray(paint) ? paint[1] : ''
    const size = tile === 'brick' ? 2.7 : tile === 'pave' ? 2.8 : tile === 'timber' ? 1.9 : 3.5
    const uv =
      tile && tile !== 'leather'
        ? [Math.max(0.14, h < 0.24 ? w : Math.max(w, d)) / size, Math.max(0.14, h < 0.24 ? d : h) / size]
        : [1, 1]
    if (tile === 'velvet') uv[0] = 1
    this.add(geometry, paint, x, y, z, w, h, d, rot, uv, tile === 'pave' || tile === 'timber' ? size : 0)
  }
  orb(x: number, y: number, z: number, w: number, h: number, d: number, paint: Paint) {
    this.add(economy ? simpleSphere : sphere, paint, x, y, z, w, h, d)
  }
  rod(a: XYZ, b: XYZ, r: number, paint: Paint, sides = 10, tip = r) {
    if (economy) sides = sides < 12 ? 5 : Math.ceil(sides * 0.56)
    const len = tmp.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).length()
    const cyl = primary('rod' + [sides, tip / r], () => new T.CylinderGeometry(tip / r, 1, 1, sides))
    this.add(
      cyl,
      paint,
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      (a[2] + b[2]) / 2,
      r,
      len,
      r,
      quat.setFromUnitVectors(axisY, tmp.normalize()),
    )
  }
  ring(
    x: number,
    y: number,
    z: number,
    r: number,
    pipe: number,
    paint: Paint,
    rot: XYZ = [0, 0, 0],
    arc = tau,
  ) {
    const g = primary(
      'ring' + [pipe / r, arc],
      () =>
        new T.TorusGeometry(
          1,
          pipe / r,
          economy ? 4 : 6,
          arc === tau ? (economy ? 16 : 28) : economy ? 10 : 16,
          arc,
        ),
    )
    this.add(g, paint, x, y, z, r, r, r, rot)
  }
  face(map: T.Texture, x: number, y: number, z: number, w: number, h: number, yaw = 0, pitch = 0) {
    this.add(quad, map, x, y, z, w, h, 1, [pitch, yaw, 0])
  }
  sign(name: string, x: number, y: number, z: number, w: number, h: number, yaw = 0, background?: string) {
    this.box(x, y, z, w + 0.09, h + 0.09, 0.092, [bronze, 'iron'], [0, yaw, 0])
    this.face(
      label(name, 1024, Math.round((1024 * h) / w), background),
      x + Math.sin(yaw) * 0.048,
      y,
      z + Math.cos(yaw) * 0.048,
      w,
      h,
      yaw,
    )
  }
  light(x: number, y: number, z: number, power = 1, range = 4, color = 0xffab69) {
    this.lamps.push({ x, y, z, color: new T.Color(color).multiplyScalar(power), range })
  }
  finish() {
    for (const b of this.batches.values()) {
      const baked = new Float32Array(b.pos.length)
      const plaque = b.paint instanceof T.Texture
      for (let j = 0; j < b.pos.length; j += 3) {
        const x = b.pos[j],
          y = b.pos[j + 1],
          z = b.pos[j + 2]
        const nx = b.normal[j],
          ny = b.normal[j + 1],
          nz = b.normal[j + 2]
        const moon = this.sky * (0.23 + 0.43 * Math.max(0, ny * 0.8 - nx * 0.4 + nz * 0.3))
        const ao = y < 0.1 && ny < 0.3 ? 0.56 : 1
        let r = moon * 0.5,
          g = moon * 0.69,
          bl = moon * 0.96
        for (const l of this.lamps) {
          const dx = l.x - x,
            dy = l.y - y,
            dz = l.z - z
          const d = dx * dx + dy * dy + dz * dz
          if (d > l.range * l.range) continue
          const scatter =
            ((1 - d / (l.range * l.range)) *
              (0.26 + Math.max(0, dx * nx + dy * ny + dz * nz) / Math.sqrt(d + 0.05))) /
            (0.85 + d * 0.5)
          r += l.color.r * scatter * 0.44
          g += l.color.g * scatter * 0.49
          bl += l.color.b * scatter * 0.51
        }
        baked[j] = r * ao + (plaque ? 0.85 : 0)
        baked[j + 1] = g * ao + (plaque ? 0.78 : 0)
        baked[j + 2] = bl * ao + (plaque ? 0.65 : 0)
      }
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute(b.pos, 3))
      geo.setAttribute('normal', new T.Float32BufferAttribute(b.normal, 3))
      geo.setAttribute('color', new T.Float32BufferAttribute(b.color, 3))
      geo.setAttribute('uv', new T.Float32BufferAttribute(b.uv, 2))
      geo.setAttribute('ambient', new T.BufferAttribute(baked, 3))
      geo.setIndex(b.index)
      mesh(this.group, geo, matFor(b.paint))
    }
    this.batches.clear()
    return this.group
  }
}
