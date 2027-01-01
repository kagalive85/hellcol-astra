import { clamp, clearShot, distance, move, notes, place, point, waypoint } from './layout.ts'
import type { Point } from './layout.ts'

export type Phase =
  'approach' | 'platform' | 'fuse' | 'signal' | 'return' | 'boss' | 'depart' | 'escape' | 'clear'
export type Kind = 'shade' | 'husk' | 'master'
export type Upgrade = 'chime' | 'iron'
export type Enemy = Point & {
  id: number
  kind: Kind
  health: number
  maxHealth: number
  age: number
  flash: number
  cooldown: number
  stun: number
  attack: number
  routeTime: number
  via: Point | null
}
export type Impact = Point & { type: 'impact' | 'death' | 'resist' | 'blast'; y: number; hot: boolean }
export type Cue =
  | 'fire'
  | 'reload'
  | 'close'
  | 'dry'
  | 'hit'
  | 'kill'
  | 'bell'
  | 'alert'
  | 'harm'
  | 'step'
  | 'take'
  | 'unlock'
  | 'danger'
  | 'steam'
  | 'whistle'
  | 'thud'
  | 'dash'
export type GameEvent = Impact | { type: 'audio'; cue: Cue } | { type: 'title'; top: string; main: string }
export type Control = {
  forward: number
  side: number
  aim: boolean
  run: boolean
  shoot: boolean
  reload?: boolean
  interact?: boolean
  bell?: boolean
  dodge?: boolean
}
export const idle = (): Control => ({ forward: 0, side: 0, aim: false, run: false, shoot: false })
export const EYE = 1.56
export const CARGO = 16
export const STOP_TIME = 10
export const RELOAD = 1.35
export const DODGE_TIME = 2.25
export const BELL_TIME = 5.5
const facing = (a: Point, b: Point) => Math.atan2(b.x - a.x, a.z - b.z)
const wrap = (v: number) => Math.atan2(Math.sin(v), Math.cos(v))
export const isSpirit = (kind: Kind) => kind !== 'husk'
export const chapter = {
  approach: 'Inbound',
  platform: 'Mercy Halt',
  fuse: 'The ticket hall',
  signal: 'The relay',
  return: 'The platform',
  boss: 'The Stationmaster',
  depart: 'All aboard',
  escape: 'Outbound',
  clear: 'Circle I',
}
export type Item = 'fuse' | 'signal' | 'throttle' | 'chest' | 'note'
export type Action = { id: Item; label: string; pos: Point; index?: number }
export type Difficulty = 'story' | 'standard' | 'dire'
type Checkpoint = {
  stage: 'approach' | 'fuse' | 'boss' | 'escape'
  kills: number
  tickets: number[]
  shots: number
  hits: number
  time: number
  upgrade: Upgrade | null
}
type Mark = Point & { timer: number; size: number }
const inSeal = (p: Point, m: Mark) => distance(p, m) < m.size

export class Journey {
  difficulty: Difficulty = 'standard'
  phase: Phase = 'approach'
  elapsed = 0
  stageTime = 0
  player = { x: 0, z: 12.2, yaw: 0, pitch: 0, health: 100 }
  enemies: Enemy[] = []
  events: GameEvent[] = []
  marks: Mark[] = []
  rounds = 2
  reserve = CARGO
  reloadTime = 0
  reloadLength = RELOAD
  fireTime = 0
  recoil = 0
  hitTime = 0
  hitKind: 'kill' | 'hit' | 'immune' | '' = ''
  damageTime = 0
  harmAngle = 0
  private queuedBell = false
  immuneTime = 0
  bellActive = 0
  bellCooldown = 0
  ringAge = 60
  dodgeTime = 0
  dashAge = 60
  dash = point(0, 0)
  aim = 0
  gait = 0
  motion = 0
  step = 0
  kills = 0
  shots = 0
  hits = 0
  tickets: number[] = []
  retries = 0
  upgrade: Upgrade | null = null
  choice = false
  text = ''
  textTime = 0
  narrative = ''
  narrativeTime = 0
  trainDistance = 0
  private serial = 0
  private firstSpawn = false
  private escort = 0
  private lastBellHint = -10
  private lastDamage = -10
  private bossWave = false
  private checkpoint: Checkpoint = {
    stage: 'approach',
    kills: 0,
    tickets: [],
    shots: 0,
    hits: 0,
    time: 0,
    upgrade: null,
  }

  get dead() {
    return this.player.health <= 0
  }
  get docked() {
    return this.phase !== 'approach' && this.phase !== 'escape' && this.phase !== 'clear'
  }
  get speed() {
    if (this.phase === 'approach') return 12 * clamp((STOP_TIME - this.stageTime) / 6, 0, 1)
    return this.phase === 'escape' || this.phase === 'clear' ? clamp(this.stageTime * 2.2, 0, 17) : 0
  }
  get stationOffset() {
    if (this.phase === 'approach') {
      const t = Math.max(0, STOP_TIME - this.stageTime)
      return -(t < 6 ? t * t : 36 + (t - 6) * 12)
    }
    if (this.phase === 'escape') {
      const t = this.stageTime,
        k = 17 / 2.2
      return t < k ? 1.1 * t * t : 1.1 * k * k + (t - k) * 17
    }
    return this.phase === 'clear' ? 500 : 0
  }
  get bellPeriod() {
    return this.upgrade === 'chime' ? 5.7 : this.difficulty === 'story' ? 7 : 9
  }
  get master() {
    return this.enemies.find((e) => e.kind === 'master')
  }
  get sealTime() {
    return this.marks.find((m) => inSeal(this.player, m))?.timer ?? 0
  }
  get danger() {
    return this.phase === 'boss' || this.phase === 'escape'
  }
  get goal(): string {
    switch (this.phase) {
      case 'approach':
      case 'escape':
        if (this.enemies.some((e) => isSpirit(e.kind)) && !this.bellActive)
          return this.bellCooldown > 0 ? 'Dodge until the bell recharges' : 'Ring the bell to bind the dead'
        if (this.enemies.length)
          return this.phase === 'approach' ? 'Shoot the bound ghost' : 'Defend the train'
        return this.phase === 'approach' ? 'Ride to Mercy Halt' : 'Survive the crossing'
      case 'platform':
        return 'Step onto the platform'
      case 'fuse':
        return 'Take the fuse from the ticket hall'
      case 'signal':
        return 'Restore the signal'
      case 'return':
        return 'Return to the platform'
      case 'boss':
        return 'Banish the Stationmaster'
      case 'depart':
        return 'Start the locomotive'
      case 'clear':
        return 'Limbo cleared'
    }
  }
  get target(): Point | null {
    const p = this.player
    switch (this.phase) {
      case 'platform':
        return p.z < 2 ? point(3, -0.2) : place.exit
      case 'fuse':
        return p.x < 13.5 ? place.south : p.z < 0.25 ? place.arch : place.fuse
      case 'signal':
        return p.x < 13.5 ? place.north : p.z > 0.85 ? place.arch : place.signal
      case 'return':
        return p.z > 0.85 ? place.arch : place.north
      case 'depart': {
        if (p.x > 14.25) return p.z > 0.55 ? place.south : place.north
        if (p.x > 2.2) return point(0.5, p.z > 3 ? 4.65 : -0.2)
        return place.throttle
      }
      case 'boss':
        return this.master ?? null
      case 'approach':
      case 'escape':
        return this.enemies[0] ?? null
      default:
        return null
    }
  }
  action(): Action | null {
    const p = this.player,
      near = (pos: Point, r: number) => distance(p, pos) <= r && clearShot(p, pos)
    if (this.phase === 'fuse' && near(place.fuse, 2.2))
      return { id: 'fuse', label: 'Take signal fuse', pos: place.fuse }
    if (this.phase === 'signal' && near(place.signal, 2.4))
      return { id: 'signal', label: 'Install fuse', pos: place.signal }
    if (this.phase === 'depart' && near(place.throttle, 2.3))
      return { id: 'throttle', label: 'Prepare to depart', pos: place.throttle }
    if (near(place.chest, 1.85)) return { id: 'chest', label: 'Replenish health & shells', pos: place.chest }
    const i = notes.findIndex((n, i) => !this.tickets.includes(i) && near(n, 1.8))
    if (i !== -1 && this.phase !== 'escape' && (i === 0 || this.docked))
      return { id: 'note', label: 'Collect lost ticket', pos: notes[i], index: i }
    return null
  }
  private audio(cue: Cue) {
    this.events.push({ type: 'audio', cue })
  }
  private announce(top: string, main: string) {
    this.events.push({ type: 'title', top, main })
  }
  private tip(t: string, d = 2.2) {
    this.text = t
    this.textTime = d
  }
  private say(t: string, d = 4) {
    this.narrative = t
    this.narrativeTime = d
  }
  private enter(phase: Phase) {
    this.phase = phase
    this.stageTime = 0
    this.textTime = 0
  }
  private save(stage: Checkpoint['stage']) {
    this.checkpoint = {
      stage,
      kills: this.kills,
      tickets: [...this.tickets],
      shots: this.shots,
      hits: this.hits,
      time: this.elapsed,
      upgrade: this.upgrade,
    }
  }
  restart() {
    const { checkpoint: c, difficulty, retries } = this
    Object.assign(this, new Journey())
    this.difficulty = difficulty
    this.retries = retries + 1
    this.checkpoint = c
    this.kills = c.kills
    this.hits = c.hits
    this.shots = c.shots
    this.upgrade = c.upgrade
    this.elapsed = c.time
    this.tickets = [...c.tickets]
    if (c.stage === 'fuse') {
      this.enter('platform')
      Object.assign(this.player, { x: 0, z: 4.65, yaw: Math.PI / 2 })
    }
    if (c.stage === 'boss') {
      Object.assign(this.player, { x: 10, z: -4.8, yaw: -0.34 })
      this.startBoss()
    }
    if (c.stage === 'escape') this.leave(c.upgrade!)
  }
  private spawn(kind: Kind, x: number, z: number) {
    const hp =
      (kind === 'master' ? 615 : kind === 'husk' ? 114 : 74) *
      (this.difficulty === 'story' ? 0.72 : this.difficulty === 'dire' ? 1.22 : 1)
    this.enemies.push({
      x,
      z,
      id: ++this.serial,
      kind,
      health: hp,
      maxHealth: hp,
      age: 0,
      flash: 0,
      cooldown: 1,
      stun: 0,
      attack: 0,
      routeTime: 0,
      via: null,
    })
    this.audio('alert')
  }
  private interact() {
    const action = this.action()
    if (!action) {
      this.tip('Move closer to interact', 1.2)
      return
    }
    switch (action.id) {
      case 'chest':
        this.audio('take')
        this.player.health = 100
        this.reserve = CARGO
        this.rounds = 2
        this.reloadTime = 0
        this.tip('Health and ammunition restored')
        break
      case 'note': {
        const index = action.index!
        this.tickets.push(index)
        this.audio('take')
        this.tip(notes[index].title + '  ·  ' + this.tickets.length + ' / 3', 3)
        this.say(notes[index].line, 6)
        this.player.health = Math.min(100, this.player.health + 20)
        this.reserve = Math.min(CARGO, this.reserve + 4)
        break
      }
      case 'fuse':
        this.audio('take')
        this.enter('signal')
        this.tip('Brass fuse recovered   ·   +6 shells')
        this.reserve = Math.min(CARGO, this.reserve + 6)
        this.spawn('husk', 20, -2.8)
        this.spawn('shade', 25.5, -5)
        break
      case 'signal':
        this.audio('unlock')
        this.enter('return')
        this.say('The signal is green. Why is the platform empty?')
        this.enemies = []
        this.marks = []
        this.restock()
        this.announce('Signal restored', 'Last call')
        break
      case 'throttle':
        this.choice = true
        break
    }
  }
  private restock() {
    this.player.health = 100
    this.reserve = CARGO
    this.rounds = 2
    this.reloadTime = 0
    this.bellCooldown = 0
    this.bellActive = 0
    this.fireTime = 0
    this.queuedBell = false
  }
  private startBoss() {
    this.enter('boss')
    this.narrativeTime = 0
    this.save('boss')
    this.spawn('master', place.boss.x, place.boss.z)
    this.tip('Ring the bell. Aim for the mask.', 3)
  }
  leave(upgrade: Upgrade) {
    if (!this.choice && this.checkpoint.stage !== 'escape') return
    this.choice = false
    this.upgrade = upgrade
    Object.assign(this.player, { x: 0, z: 0, yaw: Math.PI, pitch: 0 })
    this.restock()
    this.enter('escape')
    this.save('escape')
    this.audio('whistle')
    this.announce('Mercy Halt', 'Departure')
    this.say('There’s something on the roof.', 2.8)
  }

  private script(dt: number) {
    const p = this.player,
      t = this.stageTime
    switch (this.phase) {
      case 'approach':
        if (t <= dt) {
          this.audio('whistle')
          this.announce('Circle I', 'Limbo')
        }
        if (t > 2.45 && !this.firstSpawn) {
          this.firstSpawn = true
          this.spawn('shade', 0, p.z > 6 ? 2.6 : 13.7)
          this.bellCooldown = 0
        }
        if (t >= STOP_TIME && this.enemies.length === 0) {
          this.audio('steam')
          this.enter('platform')
          this.save('fuse')
          this.announce('End of the line', 'Mercy Halt')
          this.say('Signal’s dead. There’s a spare fuse in the ticket hall.', 4.5)
        }
        break
      case 'platform':
        if (p.x > 2.23) {
          this.enter('fuse')
          this.spawn('husk', 8.3, 13)
          this.spawn('shade', 19.7, 5.5)
          this.tip('The masked dead bleed without the bell.', 3.2)
        }
        break
      case 'return':
        if (p.x < 12.95) this.startBoss()
        break
      case 'boss':
        if (!this.master) {
          this.enemies = []
          this.marks = []
          this.enter('depart')
          this.audio('unlock')
          this.announce('Line clear', 'Return to the cab')
          this.say('The throttle will take us down. I hope there’s a way back up.')
        }
        break
      case 'escape': {
        const wave = [
          { t: 2.9, z: 12.5, k: 'shade' },
          { t: 6.8, z: 13.5, k: 'husk' },
          { t: 9.2, z: 10.5, k: 'shade' },
          { t: 12.9, z: 14, k: 'husk' },
        ] as const
        const next = wave[this.escort]
        if (next && t >= next.t) {
          this.spawn(next.k, 0, p.z > 7 ? (p.z > 10 ? 0 : 14) : next.z)
          this.escort++
        }
        if (t > 17 && !this.enemies.length) {
          this.audio('whistle')
          this.enter('clear')
        }
        break
      }
    }
  }

  private ring() {
    if (this.bellCooldown > 0) {
      this.queuedBell = this.bellCooldown <= 0.48
      this.tip(this.queuedBell ? 'Bell primed' : 'Bell recharging · ' + this.bellCooldown.toFixed(1) + 's', 1)
      return
    }
    this.queuedBell = false
    this.bellActive = BELL_TIME
    this.bellCooldown = this.bellPeriod
    this.ringAge = 0
    this.audio('bell')
    this.textTime = 0
    for (const e of this.enemies) {
      e.stun = e.kind === 'master' ? 0.62 : 1.12
      e.attack = 0
      e.cooldown = Math.max(0.5, e.cooldown)
    }
  }
  private reload() {
    if (this.rounds === 2 || this.reloadTime > 0 || this.fireTime > 0.17) return
    if (this.reserve === 0 && this.rounds > 0) return
    // Emergency pair keeps the station completable even after every supply is spent.
    this.reloadLength = this.reserve > 0 ? RELOAD : 3.8
    this.reloadTime = this.reloadLength
    if (!this.reserve) this.tip('Scavenging the last pair of shells', 3)
    this.audio('reload')
  }
  private fire() {
    if (this.reloadTime > 0 || this.fireTime > 0) return
    if (!this.rounds) {
      this.reload()
      return
    }
    const p = this.player
    this.shots++
    this.rounds--
    this.recoil = 1
    this.fireTime = 0.45
    this.audio('fire')
    const ordered = [...this.enemies].sort((a, b) => distance(a, p) - distance(b, p))
    for (const e of ordered) {
      const d = distance(p, e),
        boss = e.kind === 'master'
      const a = wrap(facing(p, e) - p.yaw)
      const radius = boss ? 1.04 : 0.45
      const width = radius + d * (this.aim > 0.5 ? 0.059 : 0.096)
      const y = EYE + Math.tan(p.pitch) * d
      const side = Math.abs(Math.sin(a) * d)
      if (
        Math.abs(a) > 1.3 ||
        side > width ||
        y < 0.14 - d * 0.05 ||
        y > (boss ? 3.6 : 2.1) + d * 0.06 ||
        d > 32 ||
        !clearShot(p, e)
      )
        continue
      const hit = { x: e.x, z: e.z, y, hot: e.kind !== 'shade' }
      if (isSpirit(e.kind) && this.bellActive <= 0) {
        this.hitKind = 'immune'
        this.hitTime = 0.26
        this.events.push({ type: 'resist', ...hit })
        this.tip(this.bellCooldown ? 'Wait for the bell' : 'Ring the bell to make it solid')
        break
      }
      const range = clamp(1 - Math.max(0, d - 7) * (this.aim > 0.5 ? 0.025 : 0.045), 0.35, 1)
      const precise = side < width * 0.68
      const headshot = precise && y > (boss ? 2.42 : 1.55)
      const damage =
        (this.upgrade === 'iron' ? 185 : 102) * range * (precise ? 1 : 0.76) * (headshot ? 1.48 : 1)
      this.hits++
      e.health -= damage
      e.flash = 0.18
      if (!boss) {
        e.stun = 0.36
        e.attack = 0
      }
      this.hitTime = 0.22
      this.hitKind = e.health <= 0 ? 'kill' : 'hit'
      this.events.push({ type: e.health <= 0 ? 'death' : 'impact', ...hit })
      if (e.health <= 0) {
        this.audio('kill')
        this.kills++
        this.enemies = this.enemies.filter((m) => m !== e)
      } else this.audio('hit')
      break
    }
  }
  private harm(amount: number, source: Point) {
    if (this.immuneTime > 0 || this.dashAge < 0.25 || this.dead) return
    this.harmAngle = wrap(facing(this.player, source) - this.player.yaw)
    this.player.health = Math.max(
      0,
      this.player.health -
        Math.ceil(amount * (this.difficulty === 'story' ? 0.48 : this.difficulty === 'dire' ? 1.42 : 1)),
    )
    this.lastDamage = this.elapsed
    this.damageTime = 0.5
    this.immuneTime = 0.84
    this.audio('harm')
  }
  private threats(dt: number) {
    const p = this.player
    for (const e of this.enemies) {
      e.age += dt
      e.flash = Math.max(0, e.flash - dt)
      e.stun = Math.max(0, e.stun - dt)
      e.cooldown = Math.max(0, e.cooldown - dt)
      if (e.stun > 0 || e.age < 0.85) continue
      const boss = e.kind === 'master'
      const d = distance(p, e)
      if (boss) {
        if (!this.bossWave && e.health < e.maxHealth * 0.52) {
          this.bossWave = true
          this.spawn('husk', 7.25, 10)
          this.tip('A porter joins the hunt', 2.3)
        }
        if (e.cooldown <= 0) {
          this.marks.push({ x: p.x, z: p.z, timer: 1.7, size: 1.84 })
          this.audio('danger')
          e.cooldown = e.health < e.maxHealth * 0.5 ? 3.8 : 4.6
          e.attack = 1.7
        }
        e.attack = Math.max(0, e.attack - dt)
        if (d > 3.2 && !e.attack) {
          e.x = clamp(e.x + ((p.x - e.x) / d) * dt * 1.7, 5.4, 9.8)
          e.z = clamp(e.z + ((p.z - e.z) / d) * dt * 1.7, -13, 14)
        } else if (d < 1.5) this.harm(19, e)
        continue
      }
      if (e.attack > 0) {
        e.attack = Math.max(0, e.attack - dt)
        if (!e.attack) {
          if (d < 2.05 && clearShot(p, e)) this.harm(e.kind === 'husk' ? 21 : 16, e)
          this.audio('thud')
          e.cooldown = 1.2
        }
        continue
      }
      if (d < 1.38 && clearShot(p, e)) {
        if (!e.cooldown) e.attack = 0.62
        continue
      }
      const speed =
        (this.phase === 'approach' ? 1.18 : e.kind === 'shade' ? 1.6 : 2.13) *
        (this.difficulty === 'dire' ? 1.2 : 1)
      if (e.kind === 'shade') {
        e.x += ((p.x - e.x) * dt * speed) / (d || 1)
        e.z += ((p.z - e.z) * dt * speed) / (d || 1)
      } else {
        e.routeTime -= dt
        if (!e.via || e.routeTime <= 0 || distance(e, e.via) < 0.27) {
          e.routeTime = 0.42
          e.via = waypoint(e, p)
        }
        const div = distance(e, e.via) || 1
        move(e, ((e.via.x - e.x) * dt * speed) / div, ((e.via.z - e.z) * dt * speed) / div, this.docked)
      }
    }
    for (const m of this.marks) {
      m.timer -= dt
      if (m.timer <= 0) {
        if (inSeal(p, m)) this.harm(28, m)
        this.events.push({ type: 'blast', x: m.x, y: 0.08, z: m.z, hot: true })
        this.audio('thud')
      }
    }
    this.marks = this.marks.filter((m) => m.timer > 0)
    if (
      this.phase !== 'approach' &&
      this.enemies.some((e) => e.kind === 'shade' && distance(e, p) < 7) &&
      this.elapsed - this.lastBellHint > 10 &&
      !this.bellCooldown &&
      this.textTime <= 0
    ) {
      this.tip('Ring the bell to bind nearby ghosts', 2.15)
      this.lastBellHint = this.elapsed
    }
  }

  tick(dt: number, input: Control) {
    if (this.dead || this.choice || this.phase === 'clear') return
    this.elapsed += dt
    this.stageTime += dt
    this.trainDistance += dt * this.speed
    const p = this.player
    this.ringAge += dt
    this.dashAge += dt
    this.recoil *= Math.exp(-dt * 11)
    const timers = [
      'fireTime',
      'hitTime',
      'damageTime',
      'immuneTime',
      'bellActive',
      'bellCooldown',
      'dodgeTime',
      'textTime',
      'narrativeTime',
    ] as const
    for (const key of timers) this[key] = Math.max(0, this[key] - dt)
    this.script(dt)
    if (this.reloadTime > 0) {
      this.reloadTime = Math.max(0, this.reloadTime - dt)
      if (!this.reloadTime) {
        const load = this.reserve ? Math.min(this.reserve, 2 - this.rounds) : 2
        this.rounds += load
        this.reserve = Math.max(0, this.reserve - load)
        this.audio('close')
      }
    }
    if (input.interact) this.interact()
    if (this.choice) return
    if (input.bell || (this.queuedBell && this.bellCooldown === 0)) this.ring()
    if (input.reload || (!this.rounds && this.fireTime <= 0)) this.reload()
    const ads = input.aim && !this.reloadTime
    this.aim += ((ads ? 1 : 0) - this.aim) * (1 - Math.exp(-dt * 14))
    if (input.shoot) this.fire()
    const run = input.run && !ads
    const mag = Math.max(1, Math.hypot(input.forward, input.side))
    const sin = Math.sin(p.yaw),
      cos = Math.cos(p.yaw)
    const dx = (input.forward * sin + input.side * cos) / mag
    const dz = (input.side * sin - input.forward * cos) / mag
    const speed = ads ? 2.2 : run ? 6.35 : 3.85
    if (input.dodge && this.dodgeTime === 0) {
      this.dodgeTime = DODGE_TIME
      this.dashAge = 0
      this.dash = dx || dz ? point(dx, dz) : point(-sin, cos)
      this.audio('dash')
    }
    const prev = point(p.x, p.z)
    if (this.dashAge < 0.21) move(p, this.dash.x * dt * 14, this.dash.z * dt * 14, this.docked)
    else move(p, dt * speed * dx, dt * speed * dz, this.docked)
    const travel = distance(prev, p)
    this.gait += travel * 2.5
    this.motion += (clamp(travel / dt / 4, 0, 1.4) - this.motion) * (1 - Math.exp(-dt * 12))
    this.step += travel
    if (this.step >= 1.62) {
      this.step = 0
      this.audio('step')
    }
    this.threats(dt)
    if (!this.dead && p.health < 45 && this.elapsed - this.lastDamage > 7 && this.difficulty !== 'dire')
      p.health = Math.min(45, p.health + dt * 3.25)
  }
}
