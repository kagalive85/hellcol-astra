import test from 'node:test'
import assert from 'node:assert/strict'
import { Journey, BELL_TIME, idle } from '../src/game.ts'
import { clearShot, distance, move, point, walkable } from '../src/layout.ts'

const tick = 1 / 90
function advance(game, seconds, keys = {}) {
  for (let i = 0; i < Math.round(seconds / tick); i++) game.tick(tick, { ...idle(), ...keys })
}
function press(game, keys) {
  game.tick(tick, { ...idle(), ...keys })
}
function aim(game, target, y = 1.4) {
  const p = game.player
  p.yaw = Math.atan2(target.x - p.x, p.z - target.z)
  p.pitch = Math.atan2(y - 1.56, distance(p, target))
}
function travel(j, x, z) {
  const to = point(x, z),
    start = point(j.player.x, j.player.z)
  aim(j, to, 1.56)
  advance(j, distance(j.player, to) / 3.85, { forward: 1 })
  assert.ok(distance(j.player, to) < 0.09, JSON.stringify({ from: start, to, at: j.player, phase: j.phase }))
}
function fight(j) {
  let timeout = 0
  while (j.enemies.length && !j.dead && timeout++ < 90 * 40) {
    const enemy = j.enemies.find((e) => e.kind === 'husk' && distance(e, j.player) < 3) || j.enemies[0]
    aim(j, enemy, enemy.kind === 'master' ? 2.7 : 1.6)
    const spirit = enemy.kind !== 'husk'
    press(j, { aim: true, shoot: !spirit || j.bellActive > 0, bell: spirit && j.bellCooldown <= 0 })
  }
  assert.ok(!j.dead, 'player died while shooting in ' + j.phase)
  assert.equal(j.enemies.length, 0, 'enemy stuck in ' + j.phase)
}
function land(j) {
  advance(j, 3.1)
  assert.equal(j.phase, 'approach')
  assert.equal(j.enemies.length, 1)
  assert.ok(j.stationOffset < 0)
  fight(j)
  advance(j, 7)
  assert.equal(j.phase, 'platform')
  assert.equal(j.stationOffset, 0)
}
function reachBoss(j) {
  land(j)
  travel(j, 0, 4.65)
  travel(j, 6.4, 4.65)
  assert.equal(j.phase, 'fuse')
  fight(j)
  travel(j, 6.4, 6.79)
  travel(j, 24.6, 6.79)
  travel(j, 24.6, 9)
  assert.equal(j.action()?.id, 'fuse')
  press(j, { interact: true })
  assert.equal(j.phase, 'signal')
  travel(j, 24.8, 2.4)
  travel(j, 21.3, 2.4)
  fight(j)
  travel(j, 21.3, -5.5)
  travel(j, 25.55, -5.5)
  travel(j, 25.55, -10)
  assert.equal(j.action()?.id, 'signal')
  press(j, { interact: true })
  assert.equal(j.phase, 'return')
  travel(j, 25.55, -5.61)
  travel(j, 12.55, -5.61)
  assert.equal(j.phase, 'boss')
}
function reachEngine(j) {
  reachBoss(j)
  fight(j)
  advance(j, 0.1)
  assert.equal(j.phase, 'depart')
  travel(j, 7.5, -5.61)
  travel(j, 7.5, -0.2)
  travel(j, 0.49, -0.2)
  assert.equal(j.action()?.id, 'throttle')
  press(j, { interact: true })
  assert.ok(j.choice)
  const time = j.elapsed
  advance(j, 3)
  assert.equal(j.elapsed, time)
}
function escape(j, upgrade) {
  j.leave(upgrade)
  assert.equal(j.phase, 'escape')
  for (let i = 0; i < 30 && j.phase !== 'clear'; i++) {
    advance(j, 0.9)
    fight(j)
  }
  assert.equal(j.phase, 'clear')
  assert.equal(j.upgrade, upgrade)
  assert.ok(j.kills >= 9)
  assert.ok(j.shots >= j.hits)
}
for (const [upgrade, difficulty] of [
  ['iron', 'standard'],
  ['chime', 'standard'],
  ['iron', 'story'],
  ['chime', 'dire'],
]) {
  test('entire descent with ' + upgrade + ' on ' + difficulty + ' using movement and interactions', () => {
    const j = new Journey()
    j.difficulty = difficulty
    reachEngine(j)
    escape(j, upgrade)
  })
}
test('no walking through carriage walls, closed doors, columns or beyond the platform', () => {
  for (const [z, unlocked] of [
    [4.65, false],
    [3.1, true],
    [-0.2, false],
    [11, false],
  ]) {
    const p = point(0, z)
    move(p, 20, 0, unlocked)
    assert.ok(p.x < 1.6)
    assert.ok(walkable(p, unlocked))
  }
  const p = point(0, 4.65)
  move(p, 4, 0, true)
  assert.ok(p.x > 3.9)
  move(p, 0, 60, true)
  assert.ok(p.z < 16.7)
  assert.equal(clearShot(point(1, 12), point(5, 12)), false)
  assert.equal(clearShot(point(0, 4), point(5, 4)), true)
  assert.equal(clearShot(point(12, 2.5), point(22, 2.5)), false)
  assert.equal(clearShot(point(12, -5.5), point(22, -5.5)), true)
})
test('ghost ignores an unbound shot, the bell creates a limited window, then auto reloads', () => {
  const j = new Journey()
  advance(j, 4)
  const hp = j.enemies[0].health
  press(j, { shoot: true })
  assert.equal(j.enemies[0].health, hp)
  assert.equal(j.hitKind, 'immune')
  advance(j, 0.5)
  press(j, { bell: true, shoot: true })
  assert.equal(j.enemies.length, 0)
  assert.equal(j.rounds, 0)
  assert.equal(j.bellActive, BELL_TIME)
  advance(j, 2)
  assert.equal(j.rounds, 2)
  assert.equal(j.reserve, 14)
  advance(j, 4)
  assert.equal(j.bellActive, 0)
  assert.ok(j.bellCooldown > 0)
})
test('empty reserve has a slow recovery, even away from the supply locker', () => {
  const j = new Journey()
  j.rounds = j.reserve = 0
  advance(j, 2)
  assert.equal(j.rounds, 0)
  advance(j, 2)
  assert.equal(j.rounds, 2)
  assert.equal(j.reserve, 0)
})
test('a lost ticket can be picked up only once and survives the station checkpoint', () => {
  const j = new Journey()
  travel(j, 0, 10.23)
  assert.equal(j.action()?.id, 'note')
  press(j, { interact: true })
  assert.equal(j.action(), null)
  land(j)
  travel(j, 0, 4.65)
  travel(j, 6.25, 4.65)
  advance(j, 45)
  assert.ok(j.dead)
  j.restart()
  assert.equal(j.retries, 1)
  assert.equal(j.phase, 'platform')
  assert.equal(j.player.health, 100)
  assert.deepEqual(j.tickets, [0])
})
test('station and departure retries rebuild their encounters and preserve the chosen upgrade', () => {
  const j = new Journey()
  reachBoss(j)
  advance(j, 40)
  assert.ok(j.dead)
  j.restart()
  assert.equal(j.phase, 'boss')
  assert.ok(j.master)
  assert.equal(j.marks.length, 0)
  fight(j)
  advance(j, 0.08)
  travel(j, 8, 0)
  travel(j, 0.52, 0)
  press(j, { interact: true })
  j.leave('chime')
  advance(j, 40)
  assert.ok(j.dead)
  j.restart()
  assert.equal(j.phase, 'escape')
  assert.equal(j.upgrade, 'chime')
  assert.equal(j.retries, 2)
  advance(j, 4)
  assert.equal(j.enemies.length, 1)
})
test('a dodge traverses a danger seal before impact', () => {
  const j = new Journey()
  reachBoss(j)
  advance(j, 1.34)
  assert.equal(j.marks.length, 1)
  const m = j.marks[0]
  assert.equal(j.sealTime, m.timer)
  j.player.yaw = -Math.PI / 2
  press(j, { forward: 1, dodge: true })
  advance(j, 0.28)
  assert.ok(distance(m, j.player) > m.size)
  assert.equal(j.sealTime, 0)
  advance(j, 1.7)
  assert.equal(j.player.health, 100)
})

test('pressing just before a bell recharge queues one ring, and an early press does not', () => {
  const j = new Journey()
  j.bellCooldown = 1.6
  press(j, { bell: true })
  advance(j, 1.62)
  assert.equal(j.bellActive, 0)
  j.bellCooldown = 0.4
  press(j, { bell: true })
  advance(j, 0.44)
  assert.ok(j.bellActive > 5)
  assert.ok(j.bellCooldown > 8)
  assert.equal(j.events.filter((e) => e.cue === 'bell').length, 1)
})

test('both doors allow travel in both directions only at a stop', () => {
  for (const z of [4.65, -0.2]) {
    const p = point(0, z)
    move(p, 3.2, 0, false)
    assert.ok(p.x < 1.6)
    move(p, 1.75, 0, true)
    assert.ok(p.x > 3.2)
    move(p, -3, 0, true)
    assert.ok(p.x < 0.5)
  }
})
