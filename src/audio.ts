import type { Journey, Cue } from './game.ts'
import type { Preferences } from './input.ts'

declare global {
  interface Window {
    ninthAudio?: Record<string, string>
  }
}

const samples = ['limboMusic', 'hunt', 'rail', 'blast', 'wail', 'whistle', 'bell'] as const
type Sample = (typeof samples)[number]
interface Loop {
  source: AudioBufferSourceNode
  gain: GainNode
}

/** Defers AudioContext creation to a user gesture. The simulation also works fully muted. */
export class Soundscape {
  private ctx?: AudioContext
  private master?: GainNode
  private mix?: GainNode
  private air?: AudioBuffer
  private loaded = new Map<Sample, AudioBuffer>()
  private loops = new Map<Sample, Loop>()
  private prefs: Preferences

  constructor(prefs: Preferences) {
    this.prefs = prefs
  }
  start() {
    if (!window.AudioContext) return
    if (!this.ctx) {
      try {
        const a = (this.ctx = new AudioContext())
        const limiter = a.createDynamicsCompressor()
        limiter.threshold.value = -9
        limiter.ratio.value = 6
        this.master = a.createGain()
        this.mix = a.createGain()
        this.mix.connect(this.master).connect(limiter).connect(a.destination)
        this.air = a.createBuffer(1, a.sampleRate * 2, a.sampleRate)
        const arr = this.air.getChannelData(0)
        for (let i = 0; i < arr.length; i++) arr[i] = Math.random() * 2 - 1
        for (const name of samples) this.load(a, name)
      } catch {
        return
      }
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {})
    this.level()
    this.mix?.gain.setTargetAtTime(1, this.ctx.currentTime, 0.08)
  }
  private async load(ctx: AudioContext, id: Sample) {
    try {
      const name = id + '.mp3'
      const file = await fetch(window.ninthAudio?.[name] ?? import.meta.env.BASE_URL + 'audio/' + name)
      if (!file.ok) return
      const buffer = await ctx.decodeAudioData(await file.arrayBuffer())
      this.loaded.set(id, buffer)
      if (id === 'limboMusic' || id === 'hunt' || id === 'rail') {
        const source = ctx.createBufferSource(),
          gain = ctx.createGain()
        source.buffer = buffer
        source.loop = true
        gain.gain.value = 0
        source.connect(gain).connect(this.mix!)
        source.start()
        this.loops.set(id, { source, gain })
      }
    } catch {
      /* A missing sample should never halt the game. */
    }
  }
  level() {
    if (this.ctx && this.master)
      this.master.gain.setTargetAtTime(
        this.prefs.muted ? 0 : this.prefs.volume / 100,
        this.ctx.currentTime,
        0.035,
      )
  }
  hush() {
    if (this.ctx) this.mix?.gain.setTargetAtTime(0, this.ctx.currentTime, 0.076)
  }
  update(game: Journey) {
    if (!this.ctx) return
    const t = this.ctx.currentTime
    for (const [name, loop] of this.loops) {
      if (name === 'rail') {
        loop.source.playbackRate.setTargetAtTime(0.33 + game.speed / 18, t, 0.17)
        loop.gain.gain.setTargetAtTime(game.speed / 26, t, 0.19)
      } else if (name === 'hunt') loop.gain.gain.setTargetAtTime(game.danger ? 0.356 : 0, t, 0.375)
      else loop.gain.gain.setTargetAtTime(game.danger ? 0.052 : 0.7, t, 0.41)
    }
  }
  private sample(name: Sample, volume: number, rate = 1) {
    const b = this.loaded.get(name)
    if (!this.ctx || !b || !this.mix) return
    const src = this.ctx.createBufferSource(),
      g = this.ctx.createGain()
    g.gain.value = volume
    src.buffer = b
    src.playbackRate.value = rate
    src.connect(g).connect(this.mix)
    src.start()
  }
  // Filtered contact noise for moving mechanisms, the boots and pressure valve.
  private noise(f: number, duration: number, level: number, wait = 0, q = 1, end = f * 0.36) {
    const a = this.ctx
    if (!a || !this.air || !this.mix) return
    const s = a.createBufferSource(),
      filter = a.createBiquadFilter(),
      g = a.createGain()
    const time = a.currentTime + wait
    s.buffer = this.air
    s.loop = true
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(f, time)
    filter.frequency.exponentialRampToValueAtTime(end, time + duration)
    filter.Q.value = q
    g.gain.setValueAtTime(0, time)
    g.gain.linearRampToValueAtTime(level, time + 0.009)
    g.gain.exponentialRampToValueAtTime(0.0001, time + duration)
    s.connect(filter).connect(g).connect(this.mix)
    s.start(time, Math.random() * 0.6)
    s.stop(time + duration + 0.01)
  }
  play(cue: Cue) {
    if (this.prefs.muted || !this.ctx) return
    switch (cue) {
      case 'bell':
        this.sample('bell', 0.78, 0.69)
        this.sample('bell', 0.52, 0.345)
        this.noise(1350, 1.8, 0.19, 0.1, 2, 1890)
        break
      case 'fire':
        this.sample('blast', 0.95, 0.88 + Math.random() * 0.114)
        this.noise(126, 0.34, 2.1)
        break
      case 'reload':
        this.noise(1700, 0.149, 0.39)
        this.noise(470, 0.16, 0.51, 0.07, 5)
        for (const t of [0.44, 0.75]) {
          this.noise(4620, 0.26, 0.33, t, 8.6, 3250)
          this.noise(660, 0.145, 0.38, t + 0.094)
        }
        break
      case 'close':
        this.noise(846, 0.18, 0.57)
        this.noise(276, 0.21, 0.73, 0.036)
        break
      case 'step':
        this.noise(186 + Math.random() * 90, 0.158, 0.51)
        this.noise(800, 0.087, 0.114, 0.024)
        break
      case 'alert':
        this.sample('wail', 0.58, 0.72 + 0.14 * Math.random())
        break
      case 'harm':
        this.noise(200, 0.72, 2.3)
        this.noise(650, 0.25, 0.4)
        break
      case 'kill':
        this.sample('wail', 0.44, 1.36)
        this.noise(235, 0.41, 1.24)
        break
      case 'hit':
        this.noise(854, 0.185, 0.77)
        break
      case 'take':
        this.noise(2100, 0.37, 0.41, 0, 6, 3960)
        this.noise(1300, 0.21, 0.26, 0.05)
        break
      case 'danger':
        this.sample('wail', 0.49, 0.435)
        this.noise(207, 0.91, 2.2, 0, 4, 606)
        break
      case 'steam':
        this.noise(3200, 2.3, 0.265, 0, 0.5, 781)
        this.noise(264, 1.41, 0.79)
        break
      case 'unlock':
        this.noise(384, 0.74, 0.94)
        this.noise(1454, 0.72, 0.44, 0.27)
        this.sample('bell', 0.42, 0.35)
        break
      case 'whistle':
        this.sample('whistle', 0.81)
        break
      case 'dash':
        this.noise(1462, 0.49, 0.24)
        break
      case 'thud':
        this.noise(112, 0.71, 2.3)
        break
      case 'dry':
        this.noise(1400, 0.05, 0.27)
    }
  }
}
