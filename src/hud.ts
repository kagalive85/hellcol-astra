import { BELL_TIME, DODGE_TIME, isSpirit } from './game.ts'
import type { Journey } from './game.ts'
import type { World } from './renderer.ts'
import type { Controls } from './input.ts'
import { clamp } from './layout.ts'

export const find = <E extends HTMLElement = HTMLElement>(selector: string) =>
  document.querySelector<E>(selector)!
export const icon = (id: string) => '<svg aria-hidden="true"><use href="#' + id + '"/></svg>'
const set = (node: HTMLElement, content: string) => {
  if (node.textContent !== content) node.textContent = content
}
const key = (name: string) => '<kbd>' + name + '</kbd>'
const hint = (text: string) => '<span>' + text + '</span>'
const newHint = (node: HTMLElement, content: string) => {
  if (node.dataset.last !== content) {
    node.innerHTML = content
    node.dataset.last = content
  }
}
export function formatTime(t: number) {
  return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(Math.floor(t % 60)).padStart(2, '0')
}
export function createHud() {
  const mission = find('#mission'),
    announcement = find('#announce'),
    title = find('#announce .big'),
    sub = find('#announce .kicker')
  const blood = find('#blood'),
    health = find('#health'),
    dodge = find('#dodge span'),
    bind = find('#bellHint'),
    charge = find('#charge')
  const mag = find('#mag'),
    spares = find('#spares'),
    loader = find('#loader i'),
    rHint = find('#rHint')
  const boss = find('#boss'),
    hp = find('#boss i'),
    hurt = find('#hurt'),
    echo = find('#echo')
  const action = find('#action'),
    tip = find('#tip'),
    caption = find('#caption'),
    help = find('#helpbar'),
    interact = find('#touchUse')
  const shells = document.querySelectorAll<SVGElement>('#cartridges svg')
  const mark = find('#beacon'),
    label = find('#beacon span'),
    alarm = find('#incoming'),
    hit = find('#hitmarker'),
    reticle = find('#crosshair'),
    feedback = find('#feedback')
  let duration = 0

  function announce(a: string, b: string) {
    set(title, b)
    set(sub, a)
    duration = b ? 2.55 : 0
  }
  function paint(j: Journey, dt: number, controls: Controls, world: World) {
    const p = j.player
    duration -= dt
    announcement.hidden = duration <= 0 || j.phase === 'boss'
    announcement.style.opacity = String(clamp(duration * 1.69, 0, 1))
    set(mission, j.goal)
    const target = world.marker(j)
    mark.hidden = !target
    if (target) {
      mark.style.left = target.x * 100 + '%'
      mark.style.top = target.y * 100 + '%'
      mark.classList.toggle('off', target.off)
      mark.classList.toggle('left', target.off && target.x < 0.5)
      mark.classList.toggle('enemy', target.threat)
      set(label, target.threat ? '' : target.distance + ' m')
    }
    const hints = world.targetHint(j)
    alarm.hidden = !Number.isFinite(hints.angle) && !j.damageTime
    if (!alarm.hidden) alarm.style.transform = 'rotate(' + (j.damageTime ? j.harmAngle : hints.angle) + 'rad)'
    const touch = controls.touch
    const ready = j.bellCooldown <= 0
    const active = j.bellActive > 0
    const spirit = j.enemies.some((e) => isSpirit(e.kind))
    const needBell = hints.bind && ready
    const seconds = active ? j.bellActive : j.bellCooldown
    const bellKey = touch ? 'Tap bell' : key('F') + ' Bell ready'
    charge.classList.toggle('ready', spirit && ready)
    const text = active
      ? 'Bound · ' + seconds.toFixed(1) + 's'
      : ready
        ? bellKey
        : 'Bell · ' + seconds.toFixed(1) + 's'
    newHint(bind, text)
    charge.style.setProperty(
      '--percent',
      (active ? j.bellActive / BELL_TIME : 1 - j.bellCooldown / j.bellPeriod) * 100 + '%',
    )
    charge.style.setProperty('--bar', active ? '#91e4e7' : ready ? '#ffd482' : '#b79562')
    blood.style.transform = 'scaleX(' + p.health * 0.01 + ')'
    set(health, '' + Math.ceil(p.health))
    newHint(dodge, j.dodgeTime > 0 ? 'Dodge · ' + j.dodgeTime.toFixed(1) + 's' : key('Space') + ' Dodge')
    dodge.style.opacity = String(1 - j.dodgeTime / (DODGE_TIME * 2))
    set(mag, String(j.rounds))
    set(spares, String(j.reserve).padStart(2, '0'))
    shells.forEach((s, i) => (s.style.opacity = i < j.rounds ? '1' : '.26'))
    newHint(
      rHint,
      j.reloadTime > 0
        ? j.reloadLength > 2
          ? 'Scavenging…'
          : 'Reloading…'
        : j.rounds < 2
          ? key('R') + ' Reload'
          : 'Double barrel',
    )
    loader.style.transform = 'scaleX(' + (1 - j.reloadTime / j.reloadLength) + ')'
    const master = j.master
    boss.hidden = !master
    if (master) hp.style.transform = 'scaleX(' + clamp(master.health / master.maxHealth, 0, 1) + ')'
    hurt.style.opacity = String(Math.min(1, j.damageTime * 1.8 + Math.max(0, 0.32 - p.health / 90)))
    echo.style.opacity = String(clamp(1 - j.ringAge * 1.44, 0, 1))
    const item = j.action()
    action.hidden = interact.hidden = !item
    if (item) newHint(action, (touch ? '' : key('E') + ' ') + item.label)
    // Keep the warning in sight even while looking up at the Stationmaster.
    const seal = j.sealTime
    tip.classList.toggle('danger', seal > 0)
    tip.hidden = !seal && j.textTime <= 0
    if (!tip.hidden)
      set(tip, seal ? 'Leave the seal  ·  ' + (Math.ceil(seal * 10) / 10).toFixed(1) + 's' : j.text)
    caption.hidden = j.narrativeTime <= 0
    if (!caption.hidden) set(caption, '“' + j.narrative + '”')
    reticle.style.setProperty('--spread', 9 - j.aim * 3 + j.recoil * 8 + j.motion * 2 + 'px')
    reticle.style.color = needBell ? '#98e3ef' : '#fff2ce'
    hit.style.color = j.hitKind === 'kill' ? '#f86e45' : j.hitKind === 'immune' ? '#92d2f1' : '#fff7ce'
    hit.style.opacity = String(clamp(j.hitTime * 9, 0, 1))
    set(
      feedback,
      needBell
        ? touch
          ? 'Tap bell to bind'
          : '[ F ]  Bind spirit'
        : hints.bind
          ? 'Bell in ' + j.bellCooldown.toFixed(1) + 's'
          : j.hitTime > 0 && j.hitKind === 'kill'
            ? 'Banished'
            : '',
    )
    let intro = ''
    if (!touch && j.phase === 'approach') {
      if (j.enemies.length)
        intro = hint(key('F') + ' Bind') + hint(key('LMB') + ' Fire') + hint(key('R') + ' Reload')
      else
        intro =
          hint(key('W A S D') + ' Move') +
          hint(controls.freeLook ? 'Right-drag to look' : 'Mouse to look') +
          hint(key('Esc') + ' Pause')
    }
    if (!touch && j.phase === 'platform' && j.stageTime < 6)
      intro = hint(key('W A S D') + ' Move') + hint(key('E') + ' Interact') + hint(key('Shift') + ' Sprint')
    if (!touch && j.phase === 'escape' && spirit && ready)
      intro = hint(key('F') + ' Bind') + hint(key('LMB') + ' Fire')
    newHint(help, intro)
  }
  return { paint, announce }
}
