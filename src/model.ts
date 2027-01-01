import { economy } from './performance.ts'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { mesh } from './meshes.ts'
import type { XYZ } from './meshes.ts'
import type { Surface } from './texture.ts'
import { surface } from './texture.ts'

export const up = new T.Vector3(0, 1, 0)
export function finishMetal(color: number, pattern?: Surface, shine = 27, specular = 0x515350) {
  return new T.MeshPhongMaterial({
    color,
    shininess: shine,
    specular,
    map: pattern ? surface(pattern) : null,
  })
}
export function block(
  parent: T.Object3D,
  material: T.Material,
  center: XYZ,
  size: XYZ,
  rot: XYZ = [0, 0, 0],
) {
  const item = mesh(parent, new T.BoxGeometry(...size), material, ...center)
  item.rotation.set(...rot)
  return item
}
export function ellipsoid(
  parent: T.Object3D,
  material: T.Material,
  center: XYZ,
  size: XYZ,
  rot: XYZ = [0, 0, 0],
) {
  const item = mesh(parent, new T.SphereGeometry(1, economy ? 9 : 14, economy ? 6 : 10), material, ...center)
  item.scale.set(...size)
  item.rotation.set(...rot)
  return item
}
export function pipe(
  parent: T.Object3D,
  material: T.Material,
  a: XYZ,
  b: XYZ,
  r1: number,
  r2 = r1,
  sides = 12,
) {
  const delta = new T.Vector3(...b).sub(new T.Vector3(...a))
  const item = mesh(
    parent,
    new T.CylinderGeometry(r2, r1, delta.length(), economy ? Math.max(4, Math.round(0.58 * sides)) : sides),
    material,
  )
  item.position.set((a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5, (a[2] + b[2]) * 0.5)
  item.quaternion.setFromUnitVectors(up, delta.normalize())
  return item
}
export function hoop(
  parent: T.Object3D,
  material: T.Material,
  center: XYZ,
  radius: number,
  width: number,
  rot: XYZ = [0, 0, 0],
  arc = Math.PI * 2,
) {
  const m = mesh(
    parent,
    new T.TorusGeometry(radius, width, economy ? 4 : 6, economy ? 18 : 36, arc),
    material,
    ...center,
  )
  m.rotation.set(...rot)
  return m
}
/** Combine rigid details on each moving part without freezing the joints. */
export function combine(g: T.Group) {
  const parts = new Map<T.Material, T.BufferGeometry[]>()
  for (const m of [...g.children]) {
    if (!(m instanceof T.Mesh) || Array.isArray(m.material)) continue
    m.updateMatrix()
    const geo = m.geometry as T.BufferGeometry
    geo.applyMatrix4(m.matrix)
    if (!parts.has(m.material)) parts.set(m.material, [])
    parts.get(m.material)!.push(geo)
    m.removeFromParent()
  }
  for (const [mat, geos] of parts) {
    if (geos.length === 1) mesh(g, geos[0], mat)
    else {
      const joined = mergeGeometries(geos)
      if (joined) mesh(g, joined, mat)
      for (const geo of geos) geo.dispose()
    }
  }
}
