import { Journey } from './game.ts'
import { Soundscape } from './audio.ts'
import { createHud, find } from './hud.ts'
import { Controls, loadPreferences, savePreferences } from './input.ts'
import { menuIcons, addEmbers, paintMenu } from './menu.ts'
import type { Page, Command } from './menu.ts'
import type { World } from './renderer.ts'

const canvas = find<HTMLCanvasElement>('#world')
const prefs = loadPreferences()
const sound = new Soundscape(prefs)
const hud = createHud()
let current: Page = 'main'
let previous: Page = 'main'
let game: Journey | null = null
let world: World | undefined
let request = 0
let last = 0
let frameTime = 0
const controls = new Controls(
  canvas,
  prefs,
  () => (current === 'play' ? game : null),
  () => {
    if (current === 'play') show('pause')
  },
)

function show(page: Page) {
  current = page
  if (page !== 'play') {
    controls.unlock()
    cancelAnimationFrame(request)
    if (page !== 'loading') sound.hush()
  }
  if (page === 'main') game = null
  paintMenu(page, game, prefs, controls.touch)
  if (page === 'play') {
    sound.start()
    controls.capture()
    last = performance.now()
    frameTime = 0
    request = requestAnimationFrame(loop)
  }
}
function notice(text: string) {
  const region = find('#menuNotice')
  region.hidden = false
  region.textContent = text
  window.setTimeout(() => {
    region.hidden = true
  }, 3500)
}
async function firstRun() {
  show('loading')
  controls.capture()
  sound.start()
  try {
    const [{ createWorld }] = await Promise.all([
      import('./renderer.ts'),
      document.fonts.load('700 28px Cinzel'),
    ])
    world = createWorld(canvas, prefs.quality === 'high')
    if (game) world.update(game, 0, prefs)
    if (current !== 'loading') return
    show('play')
    if (!controls.touch && !navigator.userActivation?.isActive && !document.pointerLockElement)
      controls.freeLook = true
  } catch (e) {
    console.error('Could not start the 3D scene.', e)
    show('error')
  }
}
function loop(time: number) {
  if (!game || current !== 'play' || !world) return
  const dt = Math.max(0, Math.min(0.1, (time - last) / 1000))
  last = time
  // Update at a fixed 90 Hz. Consume one-shot actions exactly once per press.
  frameTime += dt
  const step = 1 / 90
  while (frameTime >= step) {
    game.tick(step, controls.read(game, step))
    frameTime -= step
  }
  for (const event of game.events) {
    if (event.type === 'audio') sound.play(event.cue)
    else if (event.type === 'title') hud.announce(event.top, event.main)
    else world.emit(event)
  }
  game.events.length = 0
  sound.update(game)
  world.update(game, dt, prefs)
  hud.paint(game, dt, controls, world)
  if (game.choice) show('upgrade')
  else if (game.dead) show('fell')
  else if (game.phase === 'clear') show('won')
  else request = requestAnimationFrame(loop)
}
async function command(action: Command) {
  switch (action) {
    case 'full':
      try {
        if (document.fullscreenElement) await document.exitFullscreen()
        else await document.documentElement.requestFullscreen()
      } catch {
        notice('Full screen is unavailable in this view.')
      }
      return
    case 'sound':
      prefs.muted = !prefs.muted
      const mute = document.querySelector<HTMLInputElement>('input[name="muted"]')
      if (mute) mute.checked = prefs.muted
      apply()
      return
    case 'begin':
      if (current === 'loading' || current === 'play') return
      game = new Journey()
      game.difficulty = prefs.difficulty
      hud.announce('', '')
      if (!world) await firstRun()
      else show('play')
      return
    case 'back':
      show(previous)
      return
    case 'options':
    case 'controls':
    case 'journal':
    case 'quit':
      previous = current
      show(action)
      return
    case 'resume':
      if (game && world) show('play')
      return
    case 'retry':
      if (game) {
        game.restart()
        hud.announce('', '')
        show('play')
      }
      return
    case 'retryLoad':
      location.reload()
      return
    case 'iron':
    case 'chime':
      if (game) {
        game.leave(action)
        show('play')
      }
      return
    default:
      show(action)
  }
}
function apply() {
  savePreferences(prefs)
  menuIcons(prefs)
  sound.level()
  if (game) game.difficulty = prefs.difficulty
}
find('#begin').dataset.go = 'begin'
find('#fullBtn').dataset.go = 'full'
find('#fullBtn').hidden = !document.fullscreenEnabled
find('#soundBtn').dataset.go = 'sound'
find('#pauseBtn').addEventListener('click', () => show('pause'))
document.addEventListener('fullscreenchange', () => menuIcons(prefs))
canvas.addEventListener('webglcontextlost', (event) => {
  event.preventDefault()
  show('error')
})
find('#menu').addEventListener('click', (e) => {
  const button = (e.target as Element).closest<HTMLElement>('[data-go]')
  if (button && button.dataset.go) void command(button.dataset.go as Command)
})
find('#panel').addEventListener('input', (e) => {
  const input = e.target as HTMLInputElement
  if (!Object.hasOwn(prefs, input.name)) return
  const item = input.name
  if (input.type === 'checkbox') Object.assign(prefs, { [item]: input.checked })
  else if (input.type === 'range') {
    Object.assign(prefs, { [item]: input.valueAsNumber })
    input.nextElementSibling!.textContent = input.value
  } else Object.assign(prefs, { [item]: input.value })
  apply()
})
document.addEventListener(
  'pointerdown',
  (e) => {
    if (e.pointerType === 'touch') controls.enableTouch()
  },
  { passive: true },
)
document.addEventListener('keydown', (e) => {
  if (e.defaultPrevented || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
  if (e.key === 'Escape' && current !== 'play') {
    if (['controls', 'options', 'journal', 'quit'].includes(current)) show(previous)
    else if (current === 'pause') show('play')
  }
  if (e.key === 'Enter' && current === 'main' && document.activeElement === document.body)
    void command('begin')
})
addEmbers()
apply()
show('main')
