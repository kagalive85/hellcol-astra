import * as T from 'three'
import { group, luminous, mesh } from './meshes.ts'
import { combine, ellipsoid, finishMetal, pipe } from './model.ts'
import { random } from './texture.ts'
import { clamp } from './layout.ts'
import type { Journey } from './game.ts'

/** A memory on the adjoining platform, beyond the fenced, playable area. */
export function waitingRoom(parent: T.Group) {
  const groupRoot = group(parent)
  const coat = finishMetal(0x162126, 'grain', 4, 0x172832)
  const bone = finishMetal(0x978970, 'stone', 12, 0x2f2b23)
  const eye = luminous(0xffdfa6)
  const rng = random(77)
  const passengers = [-1, 1].map((dir) => {
    const row = group(groupRoot)
    const profiles = [0, 1, 2].map((cut) => {
      const figure = new T.Group()
      const width = 0.21 + cut * 0.027
      pipe(figure, coat, [0, 0.01, 0], [0, 0.811, 0], width * 1.39, width * 0.78, 8)
      pipe(figure, coat, [0, 0.806, 0], [0, 1.401, 0.021], width * 0.782, width, 9)
      ellipsoid(figure, coat, [0, 1.369, 0], [width * 1.32, 0.139, 0.153])
      ellipsoid(figure, coat, [0, 1.663, -0.025], [0.175, 0.229, 0.183])
      ellipsoid(figure, bone, [0, 1.631, 0.051], [0.138, 0.18, 0.131])
      for (const s of [-1, 1]) {
        ellipsoid(figure, coat, [s * 0.063, 1.64, 0.175], [0.047, 0.054, 0.029])
        ellipsoid(figure, eye, [s * 0.063, 1.64, 0.204], [0.014, 0.009, 0.009])
        pipe(figure, coat, [s * width, 1.36, 0], [s * width * 1.12, 0.689, 0.05], 0.082, 0.061, 6)
        pipe(figure, bone, [s * width * 1.12, 0.74, 0.05], [s * width, 0.531, 0.11], 0.052, 0.019, 5)
      }
      if (cut !== 1) {
        pipe(figure, coat, [0, 1.741, 0.013], [0, 1.774, 0.013], 0.26, 0.26, 10)
        pipe(figure, coat, [0, 1.74, 0], [0, 1.96 + cut * 0.047, 0], 0.16, 0.17, 10)
      }
      combine(figure)
      return figure
    })
    // Instancing allows the queue to deepen without a separate draw for every face.
    const batches: T.InstancedMesh[] = []
    const pose = new T.Object3D()
    for (const f of profiles) {
      const copies = f.children.map((child) => {
        const original = child as T.Mesh
        const batch = new T.InstancedMesh(original.geometry, original.material, 4)
        batch.frustumCulled = false
        row.add(batch)
        batches.push(batch)
        return batch
      })
      for (let i = 0; i < 4; i++) {
        const height = 0.86 + rng() * 0.31
        pose.position.set((rng() - 0.5) * 7.5, 0, 0.54 * i * dir)
        pose.rotation.y = dir > 0 ? Math.PI : 0
        pose.scale.set(0.98, height, 0.96)
        pose.updateMatrix()
        for (const c of copies) c.setMatrixAt(i, pose.matrix)
      }
    }
    const ground = mesh(row, new T.BoxGeometry(9.46, 0.52, 3.15), coat, 0, -0.271, dir * 0.96)
    ground.renderOrder = 1
    row.position.set(7.75, 0, dir === 1 ? 21.86 : -20.96)
    return { row, dir, batches, seen: false, advanced: false }
  })
  return (game: Journey) => {
    const p = game.player
    if (game.phase === 'approach' && game.stageTime < 1)
      for (const crowd of passengers) {
        crowd.seen = crowd.advanced = false
        crowd.row.position.z = crowd.dir === 1 ? 21.86 : -20.96
      }
    groupRoot.visible = ['approach', 'platform', 'fuse', 'signal'].includes(game.phase)
    if (!groupRoot.visible) return
    for (const crowd of passengers) {
      const { dir, row } = crowd
      const dx = row.position.x - p.x,
        dz = row.position.z + game.stationOffset - p.z
      const dot = (dx * Math.sin(p.yaw) - dz * Math.cos(p.yaw)) / Math.hypot(dx, dz)
      const around = p.x > 2 && p.x < 13.5
      if (around && dot > 0.87) crowd.seen = true
      if (crowd.seen && dot < -0.26 && !crowd.advanced) {
        crowd.advanced = true
        row.position.z = dir === 1 ? 17.46 : -16.54
      }
      row.rotation.y = clamp(Math.atan2(-dx, Math.abs(dz)) * -dir, -1, 1) * 0.063
      row.visible = dot > -0.68 && p.x < 17.8
      for (const batch of crowd.batches) batch.count = game.phase === 'signal' ? 1 : 4
    }
  }
}
