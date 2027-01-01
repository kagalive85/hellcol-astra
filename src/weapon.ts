import * as T from 'three'
import { group, half, halo, luminous } from './meshes.ts'
import { block, combine, ellipsoid, finishMetal, hoop, pipe } from './model.ts'
import { clamp } from './layout.ts'
import type { Journey } from './game.ts'

const iron=finishMetal(0x555b5e,'iron',48,0x9ea7ab)
const blue=finishMetal(0x202833,'iron',39,0x7c918e)
const brass=finishMetal(0xe4a955,'iron',61,0xfee5a1)
const leather=finishMetal(0x623c2d,'leather',21,0x51382e)
const strap=finishMetal(0x39291f,'grain',17,0x665247)
const wood=finishMetal(0x9a4a21,'grain',14,0x865025)
const coat=finishMetal(0x283035,'grain',9,0x373c45)
const red=finishMetal(0x95211c,'grain')
const sight=luminous(0xffcd6d)

function receiver(r:T.Group) {
  block(r,wood,[0,-.013,.118],[.083,.114,.295])
  block(r,iron,[0,.018,.018],[.112,.071,.155])
  block(r,brass,[0,.052,.017],[.065,.011,.139])
  for(const s of [-1,1]){
    pipe(r,iron,[s*.03,.038,-.041],[s*.028,.027,.118],.033,.026,18)
    pipe(r,blue,[s*.032,.048,-.044],[s*.032,.057,.045],.018,.016)
    block(r,iron,[s*.03,.069,.017],[.019,.026,.054],[-.2,0,0])
    pipe(r,brass,[s*.023,.04,.032],[s*.025,.085,.085],.008,.009)
    block(r,blue,[s*.027,.085,.087],[.023,.009,.025],[-.7,0,0])
    for(let j=0;j<5;j++)block(r,brass,[s*.057,.006,-.028+j*.022],[.002,.033,.005],[-.546,0,0])
    hoop(r,brass,[s*.06,.026,.048],.022,.0022,[0,half,0])
    pipe(r,brass,[s*.061,.027,.024],[s*.062,.027,.062],.0018)
    ellipsoid(r,brass,[s*.06,.026,.048],[.004,.008,.008])
  }
  // Tang, top lever, hammers and fore-end hinge.
  pipe(r,brass,[-.062,-.012,-.043],[.062,-.012,-.043],.018)
  pipe(r,blue,[0,.052,.026],[0,.079,.091],.011,.009)
  ellipsoid(r,iron,[0,.083,.095],[.013,.007,.026])
  hoop(r,blue,[0,-.034,.017],.041,.004,[0,half,0])
  pipe(r,brass,[0,-.007,.022],[0,-.059,.002],.004,.003)
  combine(r)
}
function makeBarrels(g:T.Group){
  for(const s of [-1,1]){
    const x=.031*s
    pipe(g,iron,[x,.04,.001],[x,.04,-.747],.031,.023,24)
    pipe(g,blue,[x,.04,-.008],[x,.04,-.215],.032,.029,20)
    pipe(g,blue,[x,.04,-.749],[x,.04,-.756],.024,.024,22)
    pipe(g,brass,[x,.04,.002],[x,.04,-.009],.032,.032,18)
    pipe(g,blue,[x,.04,.004],[x,.04,.002],.024,.024,16)
    for(const z of [-.028,-.054,-.224,-.236,-.639,-.711]){
      const radius=.0324+z*.011
      pipe(g,brass,[x,.04,z],[x,.04,z-.006],radius,radius,20)
    }
    for(let i=0;i<7;i++){
      const z=-.072-i*.019
      block(g,brass,[x,.0709+i*-.00026,z],[.013,.0017,.013],[0,.782,0])
    }
  }
  block(g,blue,[0,.061,-.381],[.017,.013,.745])
  block(g,brass,[0,.068,-.376],[.003,.002,.716])
  block(g,iron,[0,.072,-.716],[.01,.012,.021])
  ellipsoid(g,sight,[0,.081,-.716],[.006,.004,.008])
  ellipsoid(g,wood,[0,-.004,-.329],[.058,.045,.25])
  for(let j=0;j<10;j++){
    const z=-.174-j*.029
    pipe(g,wood,[0,-.001,z],[0,-.001,z-.012],.056,.057,18)
  }
  for(const z of [-.146,-.48])pipe(g,brass,[0,0,z],[0,0,z-.009],.052,.052,18)
  combine(g)
}
function gripAt(parent:T.Group) {
  const g=group(parent,-.008,-.036,-.351)
  ellipsoid(g,leather,[0,-.019,0],[.077,.041,.089],[0,.19,.18])
  for(let i=0;i<4;i++){
    const z=-.066+i*.037
    const y=-.003+(i%2)*.006
    pipe(g,leather,[.018,-.039,z],[.053,y,z-.004],.019,.017)
    pipe(g,leather,[.053,y,z-.004],[.049,.036,z-.011],.017,.014)
    ellipsoid(g,leather,[.047,.038,z-.013],[.016,.02,.017])
    ellipsoid(g,strap,[-.055,-.011,z],[.025,.027,.018])
  }
  pipe(g,leather,[-.053,-.027,.033],[-.072,.046,.021],.031,.023)
  pipe(g,leather,[-.071,.05,.03],[-.068,.068,-.038],.024,.019)
  ellipsoid(g,leather,[-.067,.066,-.038],[.02,.02,.02])
  pipe(g,strap,[-.048,-.021,.046],[-.14,-.111,.169],.054,.061)
  pipe(g,coat,[-.099,-.076,.119],[-.344,-.326,.458],.082,.114,16)
  for(let i=0;i<3;i++){
    const x=-.096-i*.009,y=-.073-i*.009,z=.109+i*.012
    pipe(g,i===1?brass:strap,[x,y,z],[x-.009,y-.009,z+.013],.075,.081,16)
  }
  combine(g)
}
export function createWeapon(){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.005,6)
  const root=group(scene)
  const pivot=group(root,0,-.012,-.047)
  receiver(root)
  makeBarrels(pivot)
  gripAt(pivot)
  const shells=[-1,1].map(s=>{
    const shell=group(pivot,s*.031,.04,.005)
    pipe(shell,red,[0,0,-.074],[0,0,0],.022,.022,16)
    pipe(shell,brass,[0,0,-.011],[0,0,.001],.024,.024,18)
    pipe(shell,blue,[0,0,.001],[0,0,.002],.011,.011,12)
    pipe(shell,brass,[0,0,.002],[0,0,.003],.007)
    combine(shell)
    return shell
  })
  const hand=group(root,.019,-.032,.142)
  ellipsoid(hand,leather,[.02,.013,0],[.072,.077,.084])
  pipe(hand,coat,[.037,0,0],[.165,-.188,.167],.074,.106)
  for(let j=0;j<3;j++)ellipsoid(hand,leather,[-.056,.012-j*.018,-.016-j*.011],[.015,.032,.027])
  combine(hand)
  const fire=group(pivot,0,.039,-.817)
  halo(fire,0,0,0,0xff8927,.813,1)
  halo(fire,0,0,0,0xfff6b5,.319,1)
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4
    pipe(fire,luminous(0xffda65),[0,0,0],[.106*Math.cos(a),.091*Math.sin(a),-.068],.035,.001,5)
  }
  combine(fire)
  const kick=new T.PointLight(0xff902b,0,2,1);kick.position.set(-.25,.3,-.79)
  const key=new T.DirectionalLight(0xffc38b,1.77);key.position.set(-1,3,1)
  const rim=new T.DirectionalLight(0x9fdfff,2.24);rim.position.set(1,1,-2)
  const glimmer=new T.PointLight(0x64dcff,0,2,.9);glimmer.position.set(-.42,.11,-.77)
  scene.add(new T.HemisphereLight(0xe2efff,0x91755c,.96),key,rim,kick,glimmer)
  function update(game:Journey,aspect:number,motion:number) {
    const aim=game.aim, t=game.elapsed,walk=game.motion*motion
    if(camera.aspect!==aspect){
      camera.aspect=aspect
      camera.fov=aspect<1?66:56
      camera.updateProjectionMatrix()
    }
    const u=game.reloadTime>0 ? 1-game.reloadTime/game.reloadLength : 0
    const open=Math.min(1,u*4,(1-u)*4)
    const recoil=game.recoil
    const rise=Math.sin(u*Math.PI)
    const angle=clamp(game.damageTime*3,0,1)
    root.position.set((.218-.218*aim)*Math.min(1,aspect)+.013*Math.sin(game.gait)*walk+.002*Math.sin(t*1.6)-rise*.075,
      -.207+aim*.083+.008*Math.cos(game.gait*2)*walk+.004*Math.sin(t*2.67)*motion+recoil*.037+rise*.071-angle*.034,
      -.349-aim*.031+recoil*.118-rise*.109)
    root.rotation.set(.04-aim*.043+recoil*.207+rise*.28-motion*.29*Math.max(0,.211-game.dashAge)*4,.139*(1-aim)+.087*rise,
      -.034*(1-aim)+rise*.505+walk*.018*Math.sin(game.gait), 'YXZ')
    pivot.rotation.x=-open*.752
    shells.forEach((s,i)=>{
      const slide=clamp((u-.34-i*.12)*4.35,0,1)
      s.visible=slide>0||u===0
      s.position.z=.006+.191*(1-slide)
      if(!u)s.position.z=.006
    })
    fire.visible=recoil>.39
    kick.intensity=recoil*2.55
    glimmer.intensity=Math.max(0,1-game.ringAge)*1.31
  }
  return {scene,camera,update}
}
