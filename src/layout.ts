/** Metres. Forward on the train is -Z. The engine stays in local space as the station rolls past. */
export type Point = { x: number; z: number }
export type Rect = [x0: number, z0: number, x1: number, z1: number]
export const point = (x: number, z: number): Point => ({ x, z })
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
export const clamp = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n))
export const inRect = (p: Point, r: Rect, margin = 0) =>
  p.x >= r[0] - margin && p.x <= r[2] + margin && p.z >= r[1] - margin && p.z <= r[3] + margin

export const train: Rect = [-1.84, -2.7, 1.84, 15]
export const platform: Rect = [2, -15.7, 13.9, 16.7]
export const hall: Rect = [13.9, -12, 28, 14]
export const doors = [-0.2, 4.65]
export const gateWidth = 2.5
export const exits: Rect[] = doors.map((z) => [1.05, z - gateWidth / 2, 2.8, z + gateWidth / 2])
export const halls: Rect[] = [
  [13.08, -7.3, 14.72, -3.9],
  [13.08, 4.7, 14.72, 8.1],
]
export const benches = [-9.8, 0.35, 11.4]
export const columns = [-13.5, -8.9, -2.9, 2.9, 9.3, 14.6]
export const coachSeats = [7, 9.15, 11.3, 13.45]
export const trainProps: Rect[] = [
  ...coachSeats.flatMap<Rect>((z) => [
    [-1.84, z - 0.5, -0.83, z + 0.5],
    [0.83, z - 0.5, 1.84, z + 0.5],
  ]),
  [-1.84, 3.2, -1.02, 5.4],
  [-1.84, 1.86, -1, 2.12],
  [1, 1.86, 1.84, 2.12],
  [-1.84, -2.7, 1.84, -2.12],
]
export const partitions: Rect[] = [
  [13.55, -15.7, 14.25, -7.3],
  [13.55, -3.9, 14.25, 4.7],
  [13.55, 8.1, 14.25, 16.7],
  [13.9, 0.25, 19.1, 0.85],
  [23.3, 0.25, 28, 0.85],
]
export const hallCrates: Rect[] = [
  [17, 9.2, 19.5, 10.65],
  [21.65, 4.45, 23.35, 6.05],
  [17, -3.55, 18.5, -2],
  [22, -8.4, 23.35, -6.9],
]
export const desk: Rect = [25.65, 6, 27.95, 12.65]
export const panel: Rect = [24.35, -12, 27.8, -10.85]
export const props: Rect[] = [
  ...columns.map<Rect>((z) => [4.2, z - 0.22, 4.64, z + 0.22]),
  ...benches.map<Rect>((z) => [10.95, z - 1.62, 11.9, z + 1.62]),
  ...hallCrates,
  desk,
  panel,
  ...partitions,
]
export const place = {
  fuse: point(25.86, 9),
  signal: point(25.7, -10.78),
  throttle: point(0.78, -2.03),
  chest: point(-1.01, 4.32),
  exit: point(2.8, 4.65),
  north: point(13.87, -5.6),
  south: point(13.87, 6.4),
  arch: point(21.2, 0.55),
  boss: point(7.6, -11.5),
}
export const notes = [
  {
    ...point(-1.32, 10.23),
    title: 'The guard’s punch',
    line: 'I punched two tickets for my wife. One for the seat, one for the shadow that sat beside her.',
  },
  {
    ...point(18.2, 9.95),
    title: 'Unclaimed luggage',
    line: 'Every year her little suitcase comes round again. Every year it gets heavier.',
  },
  {
    ...point(11.16, -9.8),
    title: 'A return fare',
    line: 'The clerk sold me a return ticket. When I turned it over, the date was the day I died.',
  },
]
export function walkable(p: Point, docked: boolean, radius = 0.29): boolean {
  const onTrain = inRect(p, train, -radius)
  if (onTrain && !trainProps.some((r) => inRect(p, r, radius))) return true
  if (!docked) return false
  if (exits.some((r) => inRect(p, r, -radius))) return true
  if (!inRect(p, platform, -radius) && !inRect(p, hall, -radius) && !halls.some((r) => inRect(p, r, -radius)))
    return false
  return !props.some((r) => inRect(p, r, radius))
}
export function move(p: Point, dx: number, dz: number, docked: boolean) {
  // Substeps keep even a fast sidestep from tunnelling through a pillar.
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.12))
  for (let j = 0; j < steps; j++) {
    if (walkable(point(p.x + dx / steps, p.z), docked)) p.x += dx / steps
    if (walkable(point(p.x, p.z + dz / steps), docked)) p.z += dz / steps
  }
}

/** Line vs. axis-aligned walls. Low cover doesn't stop a standing shot. */
export function intersects(a: Point, b: Point, r: Rect) {
  let near = 0,
    far = 1
  for (const [start, delta, min, max] of [
    [a.x, b.x - a.x, r[0], r[2]],
    [a.z, b.z - a.z, r[1], r[3]],
  ]) {
    if (Math.abs(delta) < 1e-6) {
      if (start < min || start > max) return false
    } else {
      const t0 = (min - start) / delta,
        t1 = (max - start) / delta
      near = Math.max(near, Math.min(t0, t1))
      far = Math.min(far, Math.max(t0, t1))
      if (near > far) return false
    }
  }
  return true
}
const walls: Rect[] = [
  ...partitions,
  [-1.86, -2.8, 1.85, -2.55],
  [-1.86, 14.9, 1.85, 15.2],
  [1.75, -12, 1.95, -1.45],
  [1.75, 1.05, 1.95, 3.4],
  [1.75, 5.9, 1.95, 15],
  [13.8, -12.3, 28, -12],
  [13.8, 14, 28, 14.3],
]
export const clearShot = (a: Point, b: Point) => !walls.some((r) => intersects(a, b, r))

/** Precompute routes between doorways for enemies with solid bodies. */
const nodes = [
  ...doors.flatMap((z) => [point(0.25, z), point(3.25, z), point(6, z)]),
  point(0, 8),
  point(0, 13.9),
  point(7, -12),
  point(7, 13),
  point(8, 0),
  ...[-5.65, 6.6].flatMap((z) => [point(9, z), point(15.5, z), point(19.9, z)]),
  point(21.2, 2),
  point(21.2, -0.9),
  point(24.4, 3),
  point(24.7, 8),
  point(21, 12),
  point(20.5, -10),
  point(25.4, -9.6),
  point(25.3, -4.6),
  point(15.6, -10),
  point(15.5, 12),
]
function canTravel(a: Point, b: Point) {
  const n = Math.ceil(distance(a, b) * 5)
  for (let j = 1; j < n; j++) {
    if (!walkable(point(a.x + ((b.x - a.x) * j) / n, a.z + ((b.z - a.z) * j) / n), true)) return false
  }
  return true
}
const paths = nodes.map((a) => nodes.map((b) => (canTravel(a, b) ? distance(a, b) : Infinity)))
for (let k = 0; k < nodes.length; k++)
  for (let i = 0; i < nodes.length; i++)
    for (let j = 0; j < nodes.length; j++) paths[i][j] = Math.min(paths[i][j], paths[i][k] + paths[k][j])
export function waypoint(a: Point, b: Point) {
  if (canTravel(a, b)) return b
  const destinations = nodes.map((p) => (canTravel(p, b) ? distance(p, b) : Infinity))
  let score = Infinity,
    via = b
  for (let i = 0; i < nodes.length; i++) {
    const d = distance(a, nodes[i])
    if (d < 0.3 || !canTravel(a, nodes[i])) continue
    for (let j = 0; j < nodes.length; j++) {
      const cost = d + paths[i][j] + destinations[j]
      if (cost < score) {
        via = nodes[i]
        score = cost
      }
    }
  }
  return via
}
