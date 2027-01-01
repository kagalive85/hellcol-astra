import type { Journey, Cue } from './game.ts'
import type { Preferences } from './input.ts'

declare global {
  interface Window { ninthAudio?:Record<string,string> }
}

const samples=['limboMusic','hunt','rail','blast','wail','whistle','bell'] as const
type Sample=typeof samples[number]
interface Loop { source:AudioBufferSourceNode; gain:GainNode }

/** Defers AudioContext creation to a user gesture. The simulation also works fully muted. */
export class Soundscape {
  private ctx?:AudioContext
  private master?:GainNode
  private mix?:GainNode
  private air?:AudioBuffer
  private loaded=new Map<Sample, AudioBuffer>()
  private loops=new Map<Sample,Loop>()
  private prefs:Preferences

  constructor(prefs:Preferences) { this.prefs=prefs }
  start() {
    if(!window.AudioContext)return
    if(!this.ctx){
      try {
        const a=this.ctx=new AudioContext()
        const limiter=a.createDynamicsCompressor()
        limiter.threshold.value=-9;limiter.ratio.value=6
        this.master=a.createGain()
        this.mix=a.createGain()
        this.mix.connect(this.master).connect(limiter).connect(a.destination)
        this.air=a.createBuffer(1,a.sampleRate*2,a.sampleRate)
        const arr=this.air.getChannelData(0)
        for(let i=0;i<arr.length;i++)arr[i]=Math.random()*2-1
        for(const name of samples)this.load(a,name)
      }catch{return}
    }
    if(this.ctx.state==='suspended')void this.ctx.resume().catch(()=>{})
    this.level()
    this.mix?.gain.setTargetAtTime(1,this.ctx.currentTime,.08)
  }
  private async load(ctx:AudioContext,id:Sample) {
    try {
      const name=id+'.mp3'
      const file=await fetch(window.ninthAudio?.[name]??import.meta.env.BASE_URL+'audio/'+name)
      if(!file.ok) return
      const buffer=await ctx.decodeAudioData(await file.arrayBuffer())
      this.loaded.set(id,buffer)
      if(id==='limboMusic'||id==='hunt'||id==='rail'){
        const source=ctx.createBufferSource(),gain=ctx.createGain()
        source.buffer=buffer;source.loop=true;gain.gain.value=0
        source.connect(gain).connect(this.mix!)
        source.start()
        this.loops.set(id,{source,gain})
      }
    }catch{/* A missing sample should never halt the game. */}
  }
  level(){
    if(this.ctx&&this.master)this.master.gain.setTargetAtTime(this.prefs.muted?0:this.prefs.volume/100,this.ctx.currentTime,.035)
  }
  hush() { if(this.ctx)this.mix?.gain.setTargetAtTime(0,this.ctx.currentTime,.076) }
  update(game:Journey) {
    if(!this.ctx)return
    const t=this.ctx.currentTime
    for(const [name,loop] of this.loops){
      if(name==='rail'){
        loop.source.playbackRate.setTargetAtTime(.33+game.speed/18,t,.17)
        loop.gain.gain.setTargetAtTime(game.speed/26,t,.19)
      }else if(name==='hunt')loop.gain.gain.setTargetAtTime(game.danger?.356:0,t,.375)
      else loop.gain.gain.setTargetAtTime(game.danger?.052:.7,t,.41)
    }
  }
  private sample(name:Sample,volume:number,rate=1) {
    const b=this.loaded.get(name)
    if(!this.ctx||!b||!this.mix)return
    const src=this.ctx.createBufferSource(),g=this.ctx.createGain()
    g.gain.value=volume
    src.buffer=b;src.playbackRate.value=rate
    src.connect(g).connect(this.mix)
    src.start()
  }
  // Filtered contact noise for moving mechanisms, the boots and pressure valve.
  private noise(f:number,duration:number,level:number,wait=0,q=1,end=f*.36) {
    const a=this.ctx
    if(!a||!this.air||!this.mix)return
    const s=a.createBufferSource(),filter=a.createBiquadFilter(),g=a.createGain()
    const time=a.currentTime+wait
    s.buffer=this.air;s.loop=true
    filter.type='bandpass'
    filter.frequency.setValueAtTime(f,time)
    filter.frequency.exponentialRampToValueAtTime(end,time+duration)
    filter.Q.value=q
    g.gain.setValueAtTime(0,time)
    g.gain.linearRampToValueAtTime(level,time+.009)
    g.gain.exponentialRampToValueAtTime(.0001,time+duration)
    s.connect(filter).connect(g).connect(this.mix)
    s.start(time,Math.random()*.6);s.stop(time+duration+.01)
  }
  play(cue:Cue) {
    if(this.prefs.muted||!this.ctx)return
    switch(cue) {
      case 'bell':
        this.sample('bell',.78,.69);this.sample('bell',.52,.345);this.noise(1350,1.8,.19,.1,2,1890)
        break
      case 'fire': this.sample('blast',.95,.88+Math.random()*.114);this.noise(126,.34,2.1);break
      case 'reload':
        this.noise(1700,.149,.39)
        this.noise(470,.16,.51,.07,5)
        for(const t of [.44,.75]){
          this.noise(4620,.26,.33,t,8.6,3250);this.noise(660,.145,.38,t+.094)
        }
        break
      case 'close':this.noise(846,.18,.57);this.noise(276,.21,.73,.036);break
      case 'step':this.noise(186+Math.random()*90,.158,.51);this.noise(800,.087,.114,.024);break
      case 'alert':this.sample('wail',.58,.72+.14*Math.random());break
      case 'harm':this.noise(200,.72,2.3);this.noise(650,.25,.4);break
      case 'kill':this.sample('wail',.44,1.36);this.noise(235,.41,1.24);break
      case 'hit':this.noise(854,.185,.77);break
      case 'take':this.noise(2100,.37,.41,0,6,3960);this.noise(1300,.21,.26,.05);break
      case 'danger':this.sample('wail',.49,.435);this.noise(207,.91,2.2,0,4,606);break
      case 'steam':this.noise(3200,2.3,.265,0,.5,781);this.noise(264,1.41,.79);break
      case 'unlock':this.noise(384,.74,.94);this.noise(1454,.72,.44,.27);this.sample('bell',.42,.35);break
      case 'whistle':this.sample('whistle',.81);break
      case 'dash':this.noise(1462,.49,.24);break
      case 'thud':this.noise(112,.71,2.3);break
      case 'dry':this.noise(1400,.05,.27)
    }
  }
}
