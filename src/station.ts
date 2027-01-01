import { waitingRoom } from './passengers.ts'
import { economy } from './performance.ts'
import * as T from 'three'
import { Builder, bronze, coal, gold, group, half, halo, iron, luminous, mesh, tau, walnut } from './meshes.ts'
import { benches, columns, hallCrates, notes, partitions, place } from './layout.ts'
import { dial, label, random } from './texture.ts'
import { lantern } from './train.ts'
import type { Journey } from './game.ts'

function arch(b:Builder,x:number,y:number,z:number,r:number) {
  for (const k of [-1,1]) {
    const s=z+r*k
    b.box(x, y/2, s,.694,y,.48,[0x828580,'stone'])
    b.rod([x-.39,0,s],[x-.39,y,s],.129,[0x888880,'stone'])
    for (const h of [.29,y-.14,y+.034]) b.box(x-.18,h,s,1.17,.188,.77,[0x7c796d,'stone'])
  }
  b.ring(x,y,z,r,.245,[0x918775,'stone'],[0,-half,0],Math.PI)
  b.ring(x-.188,y,z,r-.06,.072,bronze,[0,-half,0],Math.PI)
  b.ring(x-.098,y,z,r+.245,.086,[0x786d61,'stone'],[0,-half,0],Math.PI)
  b.box(x-.07,y+r+.04,z,.82,.93,.49,[0xa3967b,'stone'])
}
function gothicWindow(b:Builder,x:number,y:number,z:number,h:number,w:number,dir=-1){
  const ax=x+dir*.02
  b.box(x,y+h/2,z,.08,h,w,[0x273e47,'iron'])
  for(const k of [-1,1]){
    const zz=z+k*w*.23
    b.box(ax,y+h*.44,zz,.08,h*.817,w*.34,0x9ab5b8)
    b.ring(ax+dir*.046,y+h*.7,zz,w*.175,.042,bronze,[0,half,0])
    for(const dx of [-1,1])b.rod([ax+dir*.041,y+h*.52,zz],[ax+dir*.041,y+h*.69,zz+w*.168*dx],.024,bronze,5)
    b.rod([ax+dir*.043,y,zz],[ax+dir*.043,y+h*.83,zz],.021,bronze,6)
    b.box(ax+dir*.041,y+h*.315,zz,.067,.058,w*.36,bronze)
  }
  b.ring(ax,y+h*.86,z,w*.165,.039,bronze,[0,half,0])
  b.box(x,y-.047,z,.33,.159,w+.23,[0x888477,'stone'])
  b.light(x+dir*.45,y+h*.5,z,1.7,4,0x93d5ff)
}
function luggage(b:Builder,x:number,y:number,z:number,w:number,d:number,h:number,tint:number) {
  b.box(x,y+h/2,z,w,h,d,[tint,'grain'])
  for(const q of [-1,1]) {
    b.box(x+w*q*.298,y+h/2,z,.062,h+.016,d+.028,[bronze,'iron'])
    b.box(x,y+h*.741,z,.255,.123,d+.027,bronze)
    b.box(x+q*w*.192,y+h+.041,z,.04,.14,.04,iron)
  }
  b.box(x,y+h+.115,z,w*.43,.058,.055,bronze)
  b.box(x,y+h*.7,z,w+.018,.029,d+.018,coal)
}
function platformAndHall(b:Builder,interior:Builder) {
  b.box(7.94,-.491,.5,11.88,.982,32.4,[0x989488,'pave'])
  b.box(21,-.512,1,14.2,1.024,26,[0x92877b,'pave'])
  b.box(2.415,.009,.5,.108,.019,32.37,[0xeab75e,'iron'])
  b.box(2.624,.009,.5,.026,.019,32.37,bronze)
  for(const z of [-15.535,16.54]){
    for(let i=0;i<33;i++){
      const x=2.11+i*.351
      b.rod([x,0,z],[x,1.27,z],.033,[iron,'iron'],6)
      if(i%4===0)b.rod([x,1.202,z],[x,1.49,z],.086,bronze,5,.003)
    }
    for(const h of [.17,1,1.22])b.box(7.94,h,z,11.8,.072,.073,[iron,'iron'])
    lantern(b,7.44,1.74,z,1.512)
  }
  for(const z of columns) {
    b.rod([4.42,0,z],[4.42,5.85,z],.198,[0x43514f,'iron'],10,.119)
    for(const h of [.143,.47,.975,3.97,4.15,5.55]) {
      const w=h<.5?.32:h>5?.37:.219
      b.rod([4.42,h-.073,z],[4.42,h+.073,z],w,[bronze,'iron'],10)
    }
    for(const d of [-1,1]) {
      b.rod([4.42,4.07,z],[4.42,5.745,z+d*1.44],.073,iron)
      b.rod([4.42,4.16,z],[4.42+d*1.5,5.745,z],.07,iron)
    }
    b.rod([1.33,5.82,z],[9,7.32,z],.148,iron)
    b.rod([9,7.32,z],[14,5.82,z],.148,iron)
    b.box(7.43,5.77,z,12.84,.142,.19,[0x4b5855,'iron'])
    b.rod([9,5.8,z],[9,7.3,z],.072,bronze)
    for(let i=0;i<6;i++){
      const x=6+i*.96
      b.rod([x,5.8,z],[x+.66,6.661,z],.038,iron,6)
      b.rod([x+.66,6.661,z],[x+.96,5.8,z],.038,iron,6)
    }
    b.box(5.1,3.94,z,1.52,.061,.061,[bronze,'iron'])
    lantern(b,5.77,3.02,z,1.61,.93)
    b.light(6.4,1.54,z,2.21,4.8)
  }
  for(const x of [1.47,4.42,7,9,11,13.7])b.box(x,5.85,.5,.143,.233,32.36,[iron,'iron'])
  // A glass roof with missing panes leaves the skyline in view.
  for(let i=0;i<22;i++){
    const z=-15+i*1.46
    if(i%4)b.box(5.165,6.613,z,7.76,.062,1.35,[0x37484d,'iron'],[0,0,.194])
    if(i%6>1)b.box(11.5,6.614,z,5.206,.069,1.34,[0x344348,'iron'],[0,0,-.28])
    b.box(5.165,6.665,z+.686,7.86,.085,.078,bronze,[0,0,.194])
    b.box(11.528,6.64,z+.686,5.231,.085,.078,bronze,[0,0,-.28])
  }
  for(const [x,z,x2,z2] of partitions) {
    b.box((x+x2)/2,4.12,(z+z2)/2,x2-x,8.24,z2-z,[0x89665b,'brick'])
    for(const h of [.17,.39,1.08,4.32,6.67])b.box((x+x2)/2,h,(z+z2)/2,x2-x+.116,.12,z2-z+.129,[0x7f786e,'stone'])
  }
  for(const z of [-5.6,6.4]) {
    b.box(13.9,6.053,z,.7,4.42,3.4,[0x785649,'brick'])
    for(const x of [13.57,14.26])arch(b,x,2.43,z,1.814)
    b.sign(z>0?'TICKET HALL':'SIGNAL ROOM',12.93,3.75,z,3.51,.628,-half)
    lantern(b,13.88,3.04,z,1.26,1)
  }
  b.box(21.2,6.18,.55,4.2,4.16,.61,[0x795749,'brick'])
  for(const z of [.18,.921])b.sign('MERCY   •   HALT',21.2,4.38,z,4.55,.618,z<.2?Math.PI:0)
  for(const z of [-10.4,-1.56,2.25,11.49])gothicWindow(b,13.48,1.26,z,3.18,2.2)
  for(const z of benches){
    for(let i=0;i<5;i++){
      b.box(11.06+i*.167,.568,z,.14,.093,3.31,[walnut,'grain'])
      b.box(11.831,.71+i*.173,z,.083,.14,3.31,[walnut,'grain'])
    }
    for(const d of [-1,1]){
      const k=z+d*1.4
      for(const x of [11.1,11.717]) b.rod([x,0,k],[x,.88,k],.051,coal)
      b.box(11.469,.89,k,.973,.101,.076,bronze)
      b.box(11.83,.77,k,.074,1.5,.071,iron)
    }
    lantern(b,12.85,3.21,z,1.29,2.31)
  }
  b=interior
  for(const z of [-12.193,14.19]){
    b.box(21,4,z,14.46,8,.378,[0x7a6155,'brick'])
    b.box(21,1.05,z,14.5,2.1,.478,[0x493a30,'timber'])
    for(const y of [.18,1.96,2.16,5.64,5.86]) b.box(21,y,z,14.6,.083,.54,bronze)
    b.sign(z<0?'SIGNAL CONTROL':'ALL FARES FINAL',20.73,3.12,z+(z>0?-.35:.35),5.2,.814,z>0?Math.PI:0)
    for(const x of [16,21,25.5])lantern(b,x,4.6,z+(z>0?-.63:.63),1.54,3.2)
  }
  b.box(28.24,4,1,.48,8,26.45,[0x906855,'brick'])
  b.box(21,7.98,1,14,.173,26,[0x523c2e,'timber'])
  for(let i=0;i<7;i++) {
    const z=i*3.94-10.8
    gothicWindow(b,27.947,2.16,z,4.78,2.32)
    b.box(21,7.61,z,14,.42,.41,[0x665a54,'timber'])
    for(const x of [14.51,27.64]){
      b.box(x,3.9,z+.9,.45,7.84,.4,[0x8a7561,'stone'])
      for(const y of [.29,1.715,4.35,7.214])b.box(x,y,z+.9,.567,.207,.583,bronze)
    }
  }
  for(const z of [-5.6,6.4]){
    for(const y of [4.63,5.11])b.ring(21,y,z,1.858,.07,bronze,[half,0,0])
    for(let j=0;j<8;j++){
      const x=21+Math.cos(j*tau/8)*1.858,zz=z+Math.sin(j*tau/8)*1.858
      b.rod([21,7.92,z],[x,5.12,zz],.029,iron,6)
      lantern(b,x,4.46,zz,.88,.67)
    }
    b.light(21,2.39,z,4,7.8)
  }
  b.box(25.531,1.865,-11.486,3.61,3.71,1.142,[0x354843,'iron'])
  for(const x of [24.18,24.93,25.686,26.42,27.1]){
    b.box(x,1.681,-10.899,.623,2.763,.125,[0x495551,'iron'])
    for(const y of [1.3,1.754,2.21,2.66]) {
      b.box(x,y,-10.79,.214,.353,.124,[coal,'iron'])
      for(const d of [-1,1]) b.box(x,y+d*.116,-10.705,.262,.046,.144,gold)
    }
  }
  b.sign('RELAY    01',25.55,3.25,-10.77,2.95,.569)
  b.light(25.6,2.05,-9.5,4,4.8)
  b.box(26.83,.494,9.325,2.33,.988,6.65,[walnut,'timber'])
  b.box(26.71,1.075,9.325,2.64,.164,6.89,[0x7b4834,'grain'])
  for(let i=0;i<8;i++){
    const z=6.36+i*.854
    b.box(25.657,.53,z,.06,.749,.72,[0x4a2416,'grain'])
    b.rod([26.895,1.12,z],[26.895,3.121,z],.049,bronze)
  }
  b.sign('TICKETS',26.74,3.2,9,4.17,.731,-half)
  for(const z of [7.14,11.23])lantern(b,26.315,1.485,z,1.02)
  const rng=random(9)
  for(const [x,z,x2,z2] of hallCrates){
    const w=x2-x,d=z2-z
    b.box(x+w/2,.455,z+d/2,w,.91,d,[0x855137,'timber'])
    for(const xx of [x+.146,x2-.146])b.box(xx,.46,z+d/2,.123,.954,d+.056,[iron,'iron'])
    const top=z>8?.427:.815
    luggage(b,x+w*.575,.951,z+d/2,w*.644,d*.603,top,rng()>.5?0x803827:0x444944)
  }
  for (let i=0;i<68;i++) {
    const x=5+rng()*21,z=-11+rng()*24
    b.box(x,.016+rng()*.004,z,.25,.009,.36,[0xc9b995,'stone'],[0,rng()*tau,0])
  }
}
function stationClock(b:Builder,x:number,y:number,z:number) {
  b.rod([x-.28,y,z],[x+.28,y,z],1.004,[bronze,'iron'],32)
  for(const dir of [-1,1]) {
    const clock=mesh(b.group,new T.CircleGeometry(.925,48),new T.MeshBasicMaterial({map:dial(true)}),x+dir*.29,y,z)
    clock.rotation.y=dir*half
    b.ring(x+dir*.294,y,z,.947,.077,gold,[0,half,0])
  }
  b.rod([x,y+1,z],[x,5.88,z],.065,bronze)
  b.orb(x,y-1.041,z,.124,.173,.124,bronze)
  b.light(x-.46,y,z,4.6,4.8)
  halo(b.group,x-.4,y,z,0xffc26f,3.52,.22)
}
export function createStation(parent:T.Object3D) {
  const root=group(parent)
  const crowd=waitingRoom(root)
  const b=new Builder()
  b.sky=.81
  const inside=new Builder()
  inside.sky=.81
  platformAndHall(b,inside)
  const rooms=inside.finish()
  root.add(rooms)
  stationClock(b,12.55,4.21,.42)
  for(const z of [-1.37,2.158]){
    b.rod([12.73,2.42,z],[12.73,5.89,z],.036,bronze,6)
    b.rod([12.71,2.14,z],[13.85,2.14,z],.045,iron,6)
  }
  b.sign('MERCY  HALT',12.65,2.14,.387,4.76,.826,-half,'#132d2b')
  for(const z of [-8.15,9.31]){
    b.rod([4.42,2.79,z],[4.42,5.84,z],.047,iron,6)
    b.sign('1',4.368,2.779,z,.738,.813,-half)
    b.sign('1',4.47,2.779,z,.738,.813,half)
  }
  root.add(b.finish())
  const f=new Builder()
  const w=place.fuse
  f.rod([0,-.224,0],[0,.224,0],.087,0xffd558,12)
  for (const j of [-1,1])f.rod([0,.148*j,0],[0,.245*j,0],.12,gold,12)
  for(let i=0;i<4;i++)f.ring(0,i*.067-.113,0,.093,.012,bronze,[half,0,0])
  f.light(-.31,0,0,4,1)
  halo(f.group,0,0,0,0xffbd39,1.54,.81)
  const fuse=f.finish();root.add(fuse)
  const socket=mesh(root,new T.SphereGeometry(.16),luminous(0xf23215),25.68,1.77,-10.45)
  const red=halo(root,25.68,1.77,-10.336,0xff2911,1.435,.72)
  const green=halo(root,25.68,1.77,-10.336,0x4efb91,1.436,.78)
  const tickets=notes.map((n,i)=>{
    const g=group(i===0?parent:root,n.x,[1.194,1.606,.813][i],n.z)
    const m=new T.MeshBasicMaterial({map:label('IX  •  IX',451,217,'#cfa663','#56331d'),side:T.DoubleSide})
    mesh(g,new T.PlaneGeometry(.353,.168),m)
    halo(g,0,0,0,0xffca65,.886,.68)
    return g
  })
  return (game:Journey)=>{
    root.position.z=game.stationOffset
    crowd(game)
    root.visible=Math.abs(root.position.z)<56
    const p=game.player
    const heading=Math.sin(p.yaw)
    if(economy){
      // Obscured from the coach by the platform walls, apart from side-on views through exits.
      rooms.visible=p.x>5.5||heading>.24
      root.visible=root.visible&&(p.x>2||heading>-.73)
    }
    const t=game.elapsed
    fuse.position.set(w.x,1.567+.052*Math.sin(t*2.8),w.z)
    fuse.visible=['approach','platform','fuse'].includes(game.phase)
    fuse.rotation.z=.277*Math.cos(t)
    const restored=!fuse.visible&&game.phase!=='signal'
    green.visible=restored;red.visible=!restored
    socket.material=luminous(restored?0x63ff97:0xfc4121)
    for(let i=0;i<tickets.length;i++){
      tickets[i].rotation.set(.2,t*1.325,.2)
      tickets[i].visible=!game.tickets.includes(i)&&game.phase!=='escape'
    }
  }
}
