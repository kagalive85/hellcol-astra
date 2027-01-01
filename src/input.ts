import type { Control, Journey } from './game.ts'
import { clamp, clearShot } from './layout.ts'

export interface Preferences {
  volume: number
  muted: boolean
  sensitivity: number
  calm: boolean
  quality: 'auto' | 'high' | 'low'
  difficulty: 'story' | 'standard' | 'dire'
  invert: boolean
  assist: boolean
}
export function loadPreferences(): Preferences {
  const defaults: Preferences = {
    volume: 72,
    muted: false,
    sensitivity: 50,
    calm: matchMedia('(prefers-reduced-motion: reduce)').matches,
    quality: 'auto',
    difficulty: 'standard',
    invert: false,
    assist: true,
  }
  try {
    const saved = JSON.parse(localStorage.getItem('ninth.preferences') || '{}')
    const prefs = { ...defaults, ...saved }
    for (const key of ['volume', 'sensitivity'] as const)
      if (!Number.isFinite(prefs[key]) || prefs[key] < 0 || prefs[key] > 100) prefs[key] = defaults[key]
    return prefs
  } catch {
    return defaults
  }
}
export function savePreferences(p: Preferences) {
  try {
    localStorage.setItem('ninth.preferences', JSON.stringify(p))
  } catch {
    /* Private browsing can restrict storage. */
  }
  document.body.classList.toggle('calm', p.calm)
}

const actions: Record<string, string> = {
  KeyF: 'bell',
  KeyQ: 'bell',
  KeyE: 'interact',
  KeyR: 'reload',
  Space: 'dodge',
  Enter: 'shoot',
  KeyZ: 'aim',
}
const movement = [
  'KeyW',
  'KeyS',
  'KeyA',
  'KeyD',
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'ShiftLeft',
  'ShiftRight',
]
export class Controls {
  touch = matchMedia('(pointer:coarse)').matches
  freeLook = false
  private captured = false
  private held = new Set<string>()
  private press = new Set<string>()
  private keys = new Set<string>()
  private stick = document.querySelector<HTMLElement>('#stick')!
  private axis = { forward: 0, side: 0 }
  private dx = 0
  private dy = 0
  private lookPointer: number | null = null
  private previous = { x: 0, y: 0 }
  private canvas: HTMLCanvasElement
  private prefs: Preferences
  private pause: () => void

  constructor(
    canvas: HTMLCanvasElement,
    prefs: Preferences,
    current: () => Journey | null,
    pause: () => void,
  ) {
    this.canvas = canvas
    this.pause = pause
    this.prefs = prefs
    document.body.classList.toggle('touch', this.touch)
    document.addEventListener('keydown', (e) => {
      if (!current() || e.ctrlKey || e.altKey || e.metaKey) return
      if (e.code === 'Escape' || e.code === 'KeyP') {
        e.preventDefault()
        if (!e.repeat) this.pause()
        return
      }
      if (!(e.code in actions) && !movement.includes(e.code)) return
      e.preventDefault()
      if (e.repeat) return
      this.keys.add(e.code)
      if (e.code in actions) this.down(actions[e.code])
    })
    document.addEventListener('keyup', (e) => {
      this.keys.delete(e.code)
      if (e.code in actions) this.up(actions[e.code])
    })
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && current()) this.pause()
    })
    window.addEventListener('blur', () => {
      if (current()) this.pause()
    })
    document.addEventListener('pointerlockchange', () => {
      if (document.pointerLockElement === canvas) {
        if (!current() && document.querySelector('#menu')?.getAttribute('data-screen') !== 'loading') {
          document.exitPointerLock()
          return
        }
        this.captured = true
        this.freeLook = false
        this.dx = 0
        this.dy = 0
      } else if (this.captured) {
        this.captured = false
        if (current()) this.pause()
      }
    })
    document.addEventListener('pointerlockerror', () => {
      this.freeLook = true
    })
    document.addEventListener('mousemove', (e) => {
      if (current() && document.pointerLockElement === canvas) {
        this.dx += e.movementX
        this.dy += e.movementY
      }
    })
    canvas.addEventListener('contextmenu', (e) => e.preventDefault())
    // A second mouse button does not generate pointerdown while the first is held.
    canvas.addEventListener('mousedown', (e) => {
      if (!current()) return
      if (e.button === 0) {
        this.down('shoot')
        if (this.freeLook && !this.captured) this.capture()
      }
      if (e.button === 2 && this.captured) this.down('aim')
    })
    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.up('shoot')
      if (e.button === 2) this.up('aim')
    })
    canvas.addEventListener('pointerdown', (e) => {
      if (!current()) return
      if (e.pointerType === 'touch') this.enableTouch()
      if (e.pointerType === 'mouse' && document.pointerLockElement === canvas) return
      if (e.pointerType === 'touch') e.preventDefault()
      if (this.lookPointer !== null) return
      this.lookPointer = e.pointerId
      this.previous.x = e.clientX
      this.previous.y = e.clientY
      canvas.setPointerCapture(e.pointerId)
    })
    canvas.addEventListener('pointermove', (e) => {
      if (!current() || e.pointerId !== this.lookPointer || this.captured) return
      const multiplier = e.pointerType === 'touch' ? 1.86 : 1.2
      this.dx += multiplier * (e.clientX - this.previous.x)
      this.dy += multiplier * (e.clientY - this.previous.y)
      this.previous = { x: e.clientX, y: e.clientY }
    })
    const release = (e: PointerEvent) => {
      if (this.lookPointer === e.pointerId) this.lookPointer = null
      if (e.type === 'pointercancel' && e.pointerType === 'mouse') {
        this.up('shoot')
        this.up('aim')
      }
    }
    window.addEventListener('pointerup', release)
    window.addEventListener('pointercancel', release)
    let stickId: number | null = null
    const updateStick = (e: PointerEvent) => {
      if (stickId !== e.pointerId) return
      const rect = this.stick.getBoundingClientRect(),
        r = rect.width * 0.365
      const ax = (e.clientX - rect.left - rect.width * 0.5) / r,
        az = (e.clientY - rect.top - rect.height * 0.5) / r
      const mag = Math.max(1, Math.hypot(ax, az))
      this.axis.side = ax / mag
      this.axis.forward = -az / mag
      this.stick.firstElementChild!.setAttribute(
        'style',
        'transform:translate(' + this.axis.side * r + 'px,' + -this.axis.forward * r + 'px)',
      )
    }
    this.stick.addEventListener('pointerdown', (e) => {
      if (!current() || stickId !== null) return
      this.stick.setPointerCapture(e.pointerId)
      stickId = e.pointerId
      updateStick(e)
    })
    this.stick.addEventListener('pointermove', updateStick)
    this.stick.addEventListener('lostpointercapture', () => {
      stickId = null
      this.resetStick()
    })
    document.querySelectorAll<HTMLElement>('#touch [data-key]').forEach((button) => {
      const action = button.dataset.key!
      button.addEventListener('pointerdown', (e) => {
        if (!current()) return
        e.preventDefault()
        button.setPointerCapture(e.pointerId)
        if (action === 'aim' && this.held.has('aim')) this.up('aim')
        else this.down(action)
        button.classList.toggle('pressed', this.held.has(action))
      })
      button.addEventListener('lostpointercapture', () => {
        if (action !== 'aim') {
          this.up(action)
          button.classList.remove('pressed')
        }
      })
    })
  }
  private down(key: string) {
    this.held.add(key)
    this.press.add(key)
  }
  private up(key: string) {
    this.held.delete(key)
  }
  private resetStick() {
    this.axis.forward = 0
    this.axis.side = 0
    this.stick.firstElementChild!.removeAttribute('style')
  }
  enableTouch() {
    this.touch = true
    document.body.classList.add('touch')
  }
  capture() {
    if (this.touch || this.captured || document.pointerLockElement === this.canvas) return
    if (!this.canvas.requestPointerLock) {
      this.freeLook = true
      return
    }
    try {
      this.canvas.requestPointerLock()?.catch(() => {
        this.freeLook = true
      })
    } catch {
      this.freeLook = true
    }
  }
  unlock() {
    this.captured = false
    if (document.pointerLockElement === this.canvas) document.exitPointerLock()
    this.dx = this.dy = 0
    this.lookPointer = null
    this.held.clear()
    this.keys.clear()
    this.press.clear()
    this.resetStick()
    document.querySelectorAll('#touch .pressed').forEach((b) => b.classList.remove('pressed'))
  }
  read(game: Journey, dt: number): Control {
    const key = (code: string) => Number(this.keys.has(code))
    const axis = (a: string, b: string) => key(a) - key(b)
    const aim = this.held.has('aim')
    const speed = (0.55 + this.prefs.sensitivity * 0.015) * 0.00183 * (aim ? 0.62 : 1)
    const p = game.player
    let yaw = this.dx * speed + axis('ArrowRight', 'ArrowLeft') * dt * (aim ? 1.06 : 2.1)
    let pitch = -this.dy * speed + axis('ArrowUp', 'ArrowDown') * dt * 1.45
    if (this.prefs.assist && (this.touch || aim)) {
      const enemy = game.enemies.find((e) => {
        const angle = Math.atan2(e.x - p.x, p.z - e.z)
        return Math.cos(angle - p.yaw) > 0.986 && clearShot(p, e)
      })
      if (enemy) {
        yaw *= 0.73
        pitch *= 0.73
        const a = Math.atan2(enemy.x - p.x, p.z - enemy.z) - p.yaw
        yaw += Math.sin(a) * Math.min(1, dt * 2.3)
        if (Math.abs(p.pitch) < 0.19) p.pitch *= 1 - dt * 1.85
      }
    }
    p.yaw += yaw
    p.pitch = clamp(p.pitch + (this.prefs.invert ? -pitch : pitch), -1.39, 1.39)
    this.dx = 0
    this.dy = 0
    const state: Control = {
      forward: axis('KeyW', 'KeyS') + this.axis.forward,
      side: axis('KeyD', 'KeyA') + this.axis.side,
      aim,
      run: !!key('ShiftLeft') || !!key('ShiftRight'),
      shoot: this.held.has('shoot') || this.press.has('shoot'),
      reload: this.press.has('reload'),
      bell: this.press.has('bell'),
      interact: this.press.has('interact'),
      dodge: this.press.has('dodge'),
    }
    this.press.clear()
    return state
  }
}
