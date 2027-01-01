import type { Journey } from './game.ts'
import { find, icon, formatTime } from './hud.ts'
import { notes } from './layout.ts'
import type { Preferences } from './input.ts'
import { random } from './texture.ts'

export type Page =
  | 'main'
  | 'loading'
  | 'controls'
  | 'options'
  | 'pause'
  | 'play'
  | 'fell'
  | 'won'
  | 'upgrade'
  | 'quit'
  | 'error'
  | 'journal'
export type Command =
  Page | 'begin' | 'back' | 'sound' | 'full' | 'resume' | 'retry' | 'chime' | 'iron' | 'retryLoad'
function primary(action: Command, label: string) {
  return '<button class="primary" data-go="' + action + '"><span>' + label + '</span></button>'
}
function link(action: Command, label: string, glyph = '') {
  return '<button class="link" data-go="' + action + '">' + (glyph ? icon(glyph) : '') + label + '</button>'
}
const back = link('back', 'Back', 'back')
function heading(kicker: string, title: string) {
  return '<div class="kicker">' + kicker + '</div><h2>' + title + '</h2>'
}
function para(text: string, cls = '') {
  return '<p class="' + cls + '">' + text + '</p>'
}
const choice = (id: string, name: string, info: string, glyph: string) =>
  '<button data-go="' + id + '">' + icon(glyph) + '<b>' + name + '</b><span>' + info + '</span></button>'
function controls(touch: boolean) {
  const rows = touch
    ? [
        ['Walk', 'Left stick'],
        ['Look', 'Swipe'],
        ['Shoot', 'Fire'],
        ['Aim', 'Crosshair'],
        ['Bind ghosts', 'Bell'],
        ['Interact', 'Use'],
        ['Dodge', 'Chevrons'],
        ['Load shells', 'Reload'],
      ]
    : [
        ['Move', 'W A S D'],
        ['Look', 'Mouse'],
        ['Fire', 'Left click'],
        ['Aim', 'Right click'],
        ['Ring bell', 'F'],
        ['Interact', 'E'],
        ['Reload', 'R'],
        ['Sprint', 'Shift'],
        ['Dodge', 'Space'],
        ['Pause', 'Esc'],
      ]
  const desc = touch
    ? 'Turn your phone sideways for a wider view.'
    : 'Without mouse capture, right-drag to look. You can also aim with the arrow keys and fire with Enter.'
  return (
    heading('Field guide', 'Controls') +
    '<div class="rows twocol">' +
    rows.map(([name, key]) => '<div>' + name + '<kbd>' + key + '</kbd></div>').join('') +
    '</div>' +
    para(
      'Ring the bell to make ghosts solid for 5.5 seconds. Masked porters can always be shot. Step out of the Stationmaster’s red seal.',
    ) +
    para(desc, 'fine') +
    back
  )
}
function settings(p: Preferences) {
  const range = (id: 'volume' | 'sensitivity', name: string) =>
    '<label>' +
    name +
    '<span><input type="range" name="' +
    id +
    '" min="0" max="100" value="' +
    p[id] +
    '"><output>' +
    p[id] +
    '</output></span></label>'
  const toggle = (id: 'calm' | 'assist' | 'invert' | 'muted', name: string) =>
    '<label>' + name + '<input name="' + id + '" type="checkbox" ' + (p[id] ? 'checked' : '') + '></label>'
  const select = (id: 'quality' | 'difficulty', name: string, values: string[]) =>
    '<label>' +
    name +
    '<select name="' +
    id +
    '">' +
    values
      .map(
        (v) =>
          '<option value="' +
          v +
          '" ' +
          (p[id] === v ? 'selected' : '') +
          '>' +
          v[0].toUpperCase() +
          v.slice(1) +
          '</option>',
      )
      .join('') +
    '</select></label>'
  return (
    heading('Preferences', 'Settings') +
    '<div class="rows">' +
    select('difficulty', 'Difficulty', ['story', 'standard', 'dire']) +
    select('quality', 'Resolution', ['auto', 'low', 'high']) +
    range('sensitivity', 'Look speed') +
    range('volume', 'Volume') +
    toggle('muted', 'Mute audio') +
    toggle('invert', 'Invert vertical look') +
    toggle('assist', 'Aim assist') +
    toggle('calm', 'Reduce motion') +
    '</div>' +
    para('Changes apply immediately. Auto adjusts resolution to keep the train moving.', 'fine') +
    back
  )
}
function record(j: Journey) {
  return (
    '<div class="record"><span>' +
    formatTime(j.elapsed) +
    '<small>Time</small></span><span>' +
    j.kills +
    '<small>Banished</small></span><span>' +
    j.tickets.length +
    ' / 3<small>Tickets</small></span></div>'
  )
}
export function paintMenu(page: Page, j: Journey | null, p: Preferences, touch: boolean) {
  const menu = find('#menu'),
    main = find('#mainMenu'),
    panel = find('#panel')
  menu.hidden = page === 'play'
  menu.dataset.screen = page
  menu.classList.toggle('live', !!j && page !== 'main' && page !== 'loading')
  main.hidden = page !== 'main'
  panel.hidden = page === 'main' || page === 'play'
  find('#hud').hidden = page !== 'play'
  find('#utility').hidden = page === 'loading'
  if (page === 'play') return
  panel.classList.toggle('wide', ['controls', 'won', 'upgrade', 'journal'].includes(page))
  let body = ''
  if (page === 'controls') body = controls(touch)
  if (page === 'options') body = settings(p)
  if (page === 'loading')
    body =
      '<div class="spin crest">' +
      icon('wheel') +
      '</div>' +
      heading('Circle I', 'Boarding…') +
      para('When the dead walk the aisle, ring the bell.', 'story')
  if (page === 'error')
    body =
      heading('Signal lost', 'Unable to board') +
      para('The 3D scene needs WebGL 2 and hardware acceleration. Check your browser settings and reload.') +
      primary('retryLoad', 'Reload') +
      link('main', 'Back to title')
  if (j) {
    if (page === 'pause')
      body =
        heading('Mercy Halt', 'Paused') +
        para(j.goal, 'story') +
        primary('resume', 'Resume') +
        link('controls', 'Controls', 'keys') +
        link('options', 'Settings', 'gear') +
        link('journal', 'Lost tickets · ' + j.tickets.length + ' of 3', 'ticket') +
        link('quit', 'Return to title')
    if (page === 'quit')
      body =
        heading('Leaving Limbo', 'End journey?') +
        para('Your current checkpoint and collected tickets will be lost.') +
        primary('main', 'End journey') +
        back
    if (page === 'upgrade')
      body =
        heading('Cab workshop', 'Choose an upgrade') +
        para('One relic will fit the engine. Make it count on the way out.', 'story') +
        '<div class="upgrades">' +
        choice(
          'chime',
          'Silver bell',
          'Recharge the bell in under six seconds. Keep the spirits bound.',
          'bell',
        ) +
        choice('iron', 'Iron shot', 'Load heavy shells for 81% more damage per shot.', 'shell') +
        '</div>' +
        para('Choosing a relic starts the train.', 'fine')
    if (page === 'fell')
      body =
        heading('Circle I', 'Lost in Limbo') +
        para(
          j.phase === 'boss'
            ? 'Ring the bell, aim high and move when the floor turns red.'
            : 'Bind the blue spirits with your bell before opening fire.',
          'story',
        ) +
        record(j) +
        primary('retry', 'Retry checkpoint') +
        link('main', 'Return to title')
    if (page === 'won')
      body =
        heading('Circle I · Complete', 'Limbo cleared') +
        para(
          'As the wheels pick up speed, someone knocks on the outside of your window. Below the glass, the first winds of the second circle begin to howl.',
          'story',
        ) +
        record(j) +
        para('Next stop · Circle II, Lust  —  end of prototype', 'fine') +
        primary('begin', 'Play again') +
        link('journal', 'Lost tickets', 'ticket') +
        link('main', 'Return to title')
    if (page === 'journal')
      body =
        heading('Passenger archive', 'Lost tickets') +
        notes
          .map((n, i) =>
            j.tickets.includes(i)
              ? para(n.title, 'small') + para('“' + n.line + '”', 'story')
              : para('Ticket ' + (i + 1) + '  ·  Missing', 'fine'),
          )
          .join('') +
        back
  }
  panel.innerHTML = body
  menu.scrollTop = 0
}
export function menuIcons(p: Preferences) {
  const fullscreen = !!document.fullscreenElement
  for (const [id, on, label, offLabel, a, b] of [
    ['soundBtn', p.muted, 'Unmute audio', 'Mute audio', 'mute', 'sound'],
    ['fullBtn', fullscreen, 'Exit full screen', 'Full screen', 'collapse', 'expand'],
  ] as const) {
    const button = find('#' + id)
    button.title = on ? label : offLabel
    button.setAttribute('aria-label', button.title)
    button.querySelector('use')!.setAttribute('href', '#' + (on ? a : b))
  }
}
export function addEmbers() {
  const sparks = find('#embers')
  const rng = random(23)
  for (let i = 0; i < 53; i++) {
    const flake = document.createElement('i')
    const size = rng() * 2 + 0.93
    flake.style.cssText =
      'left:' +
      (rng() * 93 + 5) +
      '%;width:' +
      size +
      'px;height:' +
      size * 0.74 +
      'px;--rise:-' +
      (24 + rng() * 59) +
      'vh;--drift:-' +
      (3 + rng() * 18) +
      'vw;--d:' +
      (4 + rng() * 10) +
      's;--delay:-' +
      rng() * 14 +
      's'
    sparks.append(flake)
  }
}
