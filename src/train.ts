import { economy } from './performance.ts'
import * as T from 'three'
import { Builder, bronze, coal, gold, group, half, halo, iron, luminous, mesh, tau, walnut } from './meshes.ts'
import { coachSeats, doors, gateWidth, place } from './layout.ts'
import { dial } from './texture.ts'
import type { Journey } from './game.ts'

export function lantern(b:Builder,x:number,y:number,z:number,s=1,suspended=0) {
  const rad=.115*s
  b.rod([x,y-.16*s,z],[x,y+.16*s,z],rad,0xfff0ad,6)
  for(const dy of [-.17,.17])b.rod([x,y+dy*s-.035*s,z],[x,y+dy*s+.035*s,z],rad*1.38,bronze,8)
  b.rod([x,y+.2*s,z],[x,y+.31*s,z],rad*1.28,coal,8,.055*s)
  if(suspended)b.rod([x,y+.28*s,z],[x,y+suspended,z],.02*s,coal,6)
  for (let j=0;j<4;j++){
    const dx=Math.sin(j*half)*rad,dz=Math.cos(j*half)*rad
    b.rod([x+dx,y-.16*s,z+dz],[x+dx,y+.16*s,z+dz],.012*s,bronze,5)
  }
  b.light(x,y,z,4.2*s,4.6*s)
  halo(b.group,x,y,z,0xff993b,1.85*s,.6)
  halo(b.group,x,y,z,0xffdd7c,.68*s,.86)
}
function bench(b:Builder,x:number,z:number){
  const dir=Math.sign(x)
  b.box(x,.23,z,1,.42,.88,[walnut,'timber'])
  b.box(x,.5,z,1,.17,1,[0x9d3933,'leather'])
  b.box(x,.925,z+.405,.99,.79,.19,[0x8e322c,'leather'],[-.1,0,0])
  b.box(x,1.33,z+.44,1.04,.09,.196,[0x72381c,'grain'])
  for(const u of [-1,1]) {
    b.box(x+u*.52,.51,z,.067,.46,.95,walnut)
    b.rod([x+u*.52,.74,z-.51],[x+u*.52,.74,z+.53],.05,bronze,8)
    b.orb(x+u*.52,.74,z-.5,.065,.065,.065,gold)
  }
  b.rod([x-dir*.52,.07,z+.41],[x-dir*.52,1.39,z+.41],.036,gold,8)
}
function carriage(b:Builder) {
  b.box(0,-.18,6.12,3.76,.347,17.8,[0xa36542,'timber'])
  b.box(0,.004,8.6,1.34,.014,12.7,[0xffffff,'velvet'])
  b.box(0,3.27,6.13,3.9,.28,18.11,[0x814633,'timber'])
  b.box(0,3.43,6.13,3.28,.2,18.12,[coal,'iron'])
  for(let i=0;i<10;i++) {
    const z=-2.48+i*1.92
    b.box(0,3.065,z,3.7,.14,.115,[walnut,'grain'])
    b.box(0,2.991,z,3.36,.021,.105,bronze)
    for(const side of [-1,1])
      b.box(side*1.6,2.77,z,.09,.73,.115,[bronze,'iron'],[0,0,side*-.73])
  }
  for(const dir of [-1,1]){
    const x=1.84*dir
    for(const [a,c] of dir<0?[[-2.65,14.94]]:[[-2.65,-1.45],[1.05,3.4],[5.9,14.94]]){
      const len=c-a,z=(a+c)/2
      b.box(x,.46,z,.154,.92,len,[0x984526,'timber'])
      b.box(x,2.845,z,.168,.6,len,[0x683419,'timber'])
      b.box(x+dir*.086,.43,z,.04,.94,len,[0x32433e,'iron'])
      for(const h of [.125,.84,.985,2.56,2.66,3.11])
        b.box(x-dir*.013,h,z,.249,h===.985?.098:.042,len,h===.985?bronze:gold)
      const count=Math.max(1,Math.round(len/1.81))
      for(let i=0;i<=count;i++){
        const zz=a+i*len/count
        b.box(x,1.69,zz,.184,2,.177,[0x573824,'grain'])
        b.box(x-dir*.087,1.8,zz,.042,1.51,.067,gold)
        if(i){
          const mid=zz-len/count/2
          b.box(x,2.29,mid,.115,.057,len/count,bronze)
          b.box(x,2.4,mid,.054,.265,.038,bronze)
          b.box(x-dir*.096,.5,mid,.024,.53,len/count-.29,[0x552719,'grain'])
          for(const dz of [-.28,.28])b.box(x-dir*.115,.5,mid+dz*len/count,.024,.46,.026,bronze)
        }
      }
    }
    for(const z of coachSeats)bench(b,dir*1.33,z)
    b.rod([dir*1.53,2.68,-2.6],[dir*1.53,2.68,14.95],.052,bronze)
    b.rod([dir*1.39,2.85,-2.6],[dir*1.39,2.85,14.95],.032,gold)
    b.box(dir*1.43,1.51,1.99,.86,3.02,.125,[0x60301f,'timber'])
    b.box(dir*.99,1.48,1.99,.082,2.96,.16,bronze)
    b.box(dir*1.57,2.44,10.37,.48,.042,8.49,[walnut,'timber'])
    b.rod([dir*1.32,2.53,6.17],[dir*1.32,2.53,14.58],.022,gold,8)
    for(let j=0;j<6;j++){
      const z=6.28+1.63*j
      b.rod([dir*1.32,2.42,z],[dir*1.32,3.14,z],.02,gold,8)
      if(j%2===0) {
        b.box(dir*1.56,2.65,z+.36,.4,.35,.69,[0x603423,'leather'])
        for(const d of [.18,.55])b.box(dir*1.56,2.65,z+d,.415,.36,.045,bronze)
      }
    }
  }
  b.box(0,2.85,2,2,.47,.15,[walnut,'timber'])
  b.sign('ENGINE',0,2.812,2.098,1.58,.367)
  b.box(0,1.55,14.97,3.71,3.19,.182,[walnut,'timber'])
  b.box(0,1.28,14.86,1.73,2.55,.09,[0x44322d,'timber'])
  for(const x of [-.86,.86])b.box(x,1.29,14.798,.045,2.58,.04,bronze)
  b.sign('MERCY   •   IX',0,2.76,14.815,2.23,.426,Math.PI)
  b.sign('KEEP CLOSED',0,1.6,14.78,1.27,.3,Math.PI)
  for(const z of [-.57,4.63,8.76,12.8])lantern(b,0,2.662,z,1,.55)
  for(const z of doors) {
    b.box(1.85,2.859,z,.19,.57,2.51,[0x592b18,'timber'])
    b.sign(z>2?'PLATFORM':'EXIT',1.73,2.815,z,1.38,.33,-half)
    for(const zz of [-1.2,1.2]){
      b.box(1.84,1.32,z+zz,.195,2.7,.12,bronze)
      b.rod([1.68,.68,z+zz],[1.68,2.01,z+zz],.047,gold)
    }
    b.box(1.97,-.04,z,.47,.085,2.42,[bronze,'iron'])
  }
  // First aid and shell locker. It is always reachable from the aisle.
  b.box(-1.445,.638,4.34,.85,1.27,2.03,[0x304f47,'timber'])
  for(const y of [.12,.56,1.18])b.box(-1.44,y,4.34,.888,.052,2.08,bronze)
  b.box(-1.45,1.3,4.34,.96,.074,2.12,[walnut,'timber'])
  b.sign('SUPPLIES',-1.013,.855,4.34,1.48,.375,half,'#573519')
  b.box(-1.38,1.535,4.1,.464,.394,.74,[0xc0ae7c,'iron'])
  b.box(-1.14,1.54,4.1,.02,.29,.068,0xb71213)
  b.box(-1.14,1.54,4.1,.02,.072,.29,0xb71213)
  for(let i=0;i<7;i++) {
    const x=-1.53+(i%2)*.14,z=4.59+.104*Math.floor(i/2)
    b.rod([x,1.34,z],[x,1.53,z],.043,0xad3521)
    b.rod([x,1.49,z],[x,1.544,z],.047,gold)
  }
  b.light(-.8,1.8,4.34,1.4,2,0xffd9a3)
  for(const x of [-1.2,1.2])lantern(b,x,2,14.55,.78)
}
function cab(b:Builder){
  b.box(0,1.51,-2.69,3.67,3.15,.16,[iron,'iron'])
  b.rod([0,1.35,-2.64],[0,1.35,-2.21],1.32,[coal,'iron'],32)
  b.ring(0,1.35,-2.185,1.242,.056,bronze)
  for(let i=0;i<24;i++){
    const a=tau*i/24
    b.orb(Math.sin(a)*1.13,1.35+Math.cos(a)*1.13,-2.19,.047,.047,.042,bronze)
  }
  for(const k of [-1,1]) {
    const x=1.445*k
    b.rod([x,0,-2.21],[x,3,-2.21],.105,[bronze,'iron'])
    for(const y of [.12,1,2.42,2.84]) b.rod([x,y,-2.21],[x,y+.113,-2.21],.144,gold)
    b.ring(x,1.5,-1.89,.279,.03,0xb73a1b)
    for(let i=0;i<3;i++)b.box(x,1.5,-1.89,.028,.55,.031,bronze,[0,0,i*Math.PI/3])
    b.rod([x,1.5,-2.21],[x,1.5,-1.85],.058,[gold,'iron'])
  }
  for(const x of [-.56,0,.56]){
    const y=x?1.952:2.103,r=x?.226:.299
    b.rod([x,y,-2.21],[x,y,-2.053],r,bronze,20)
    b.ring(x,y,-2.04,r,.033,gold)
    const d=mesh(b.group,new T.CircleGeometry(r,32),new T.MeshBasicMaterial({map:dial()}),x,y,-2.037)
    d.rotation.z=x*.86
  }
  b.box(0,.718,-2.122,1.24,.74,.294,[bronze,'iron'])
  b.box(0,.71,-1.952,1.13,.605,.055,0xf64712)
  b.light(0,.68,-1.8,6,4,0xff6622)
  halo(b.group,0,.69,-1.88,0xff651c,2.58,.8)
  for(let j=-4;j<=4;j++)b.box(j*.125,.72,-1.903,.047,.65,.06,[coal,'iron'])
  b.sign('IX',0,1.41,-2.133,.61,.35)
  b.rod([.65,.73,-2.12],[.88,1.433,-1.646],.053,gold)
  b.rod([.655,1.433,-1.646],[1.112,1.433,-1.646],.08,[0xbf3017,'leather'])
}
function engine(b:Builder) {
  b.box(0,-.236,-7.77,3.49,.362,10.88,[coal,'iron'])
  b.rod([0,1.263,-2.7],[0,1.263,-12.09],1.295,[0x414747,'iron'],32)
  for (let j=0;j<=8;j++) {
    const z=-2.98-j*1.13
    b.rod([0,1.263,z],[0,1.263,z-.13],1.323,[bronze,'iron'],32)
    if(j%2===0)b.ring(0,1.263,z,1.325,.026,gold)
  }
  for(const z of [-4.15,-6.2,-8.48,-10.79]){
    b.rod([0,2.42,z],[0,2.93,z],.47,[coal,'iron'],16,.36)
    b.rod([0,2.51,z],[0,2.62,z],.505,bronze,16)
    if(z>-10) {
      b.orb(0,2.92,z,.39,.265,.39,bronze)
      b.rod([0,2.98,z],[0,3.14,z],.422,[bronze,'iron'],16)
    } else {
      b.rod([0,2.91,z],[0,3.97,z],.345,[coal,'iron'],20,.68)
      b.rod([0,3.84,z],[0,4.007,z],.7,[bronze,'iron'],20)
      b.rod([0,4,z],[0,4.08,z],.62,iron,20)
    }
  }
  for(const d of [-1,1]) {
    const x=d*1.281
    for(const h of [.49,.725,1.8]){
      b.rod([x,h,-2.65],[x,h,-11.83],.059,bronze)
      for(let j=0;j<9;j++)b.rod([x,h,-2.74-j],[x,h,-2.84-j],.075,gold,8)
    }
    for(let i=0;i<8;i++)b.rod([1.669*d,.01,-3.5-i],[1.669*d,.79,-3.5-i],.037,[coal,'iron'],8)
    b.rod([1.669*d,.79,-3.5],[1.669*d,.79,-10.5],.039,bronze,8)
    b.rod([x,.19,-12.63],[x,1.01,-12.63],.108,[bronze,'iron'])
    b.orb(x,.91,-12.66,.148,.148,.148,0xff220e)
    halo(b.group,x,.91,-12.78,0xff2113,1,.7)
    b.sign('IX',x*1.025,1.28,-6.23,.98,.557,d*half)
  }
  b.rod([0,1.26,-12.09],[0,1.26,-12.38],1.223,[coal,'iron'],28)
  for(const r of [1.256,1.16,.96,.512])b.ring(0,1.26,-12.394,r,.045,bronze)
  b.rod([0,1.282,-12.427],[0,1.282,-12.65],.372,gold,20)
  b.rod([0,1.282,-12.65],[0,1.282,-12.711],.322,0xffe598,20)
  halo(b.group,0,1.282,-12.815,0xffb437,4.3,.79)
  halo(b.group,0,1.282,-12.825,0xfff4cc,1.31,1)
  for(let i=-8;i<=8;i++)b.rod([i*.192,.033,-12.85],[i*.209,-.91,-14.33+Math.abs(i)*.085],.075,iron,6)
  b.box(0,.102,-12.77,3.73,.188,.34,[bronze,'iron'])
  b.light(0,1.2,-13,5,4)
}
export function createTrain(parent:T.Object3D) {
  const root=group(parent)
  const b=new Builder()
  b.sky=.72
  carriage(b);cab(b)
  const coach=b.finish()
  const outside=new Builder()
  outside.sky=.72
  engine(outside)
  const locomotive=outside.finish()
  root.add(coach,locomotive)
  const gates=doors.flatMap(z=>[-1,1].map(dir=>{
    const s=new Builder()
    s.box(0,1.335,0,.108,2.67,gateWidth/2,[0x624129,'timber'])
    for(const u of [-1,1])s.box(0,1.33,u*.568,.131,2.68,.046,bronze)
    s.box(0,1.795,0,.142,1.131,.873,[bronze,'iron'])
    s.box(0,1.795,0,.15,1.035,.791,[0x233334,'iron'])
    s.box(-.088,.73,0,.058,.23,.933,bronze)
    const item=s.finish()
    root.add(item)
    return {dir,z,item}
  }))
  const axles:T.Group[]=[]
  const tire=new Builder()
  tire.ring(0,0,0,.702,.11,coal,[0,half,0])
  tire.ring(0,0,0,.599,.041,bronze,[0,half,0])
  tire.rod([-.18,0,0],[.18,0,0],.194,[bronze,'iron'],14)
  for(let k=0;k<7;k++)tire.box(0,0,0,.1,.094,1.212,[iron,'iron'],[Math.PI*k/7,0,0])
  const wheel=tire.finish()
  for(const d of [-1,1]){
    for(const z of [-11.4,-9.67,-7.94,-6.21,-4.48,-1.75,.05,2.06,4.02,11.01,13.18]){
      const t=wheel.clone()
      if(z>-3)t.scale.setScalar(.73)
      t.position.set(d*1.284,z>-3?-.723:-.523,z)
      axles.push(t)
      root.add(t)
    }
  }
  // The signal bulb is fixed to the throttle mount.
  const bulb=mesh(root,new T.SphereGeometry(.071),luminous(0xc12a1b),place.throttle.x-.3,1.384,-1.9)
  return (game:Journey)=>{
    const p=game.player
    root.visible=!economy||p.x<15||Math.sin(p.yaw)<.69
    locomotive.visible=p.x>1.47||!economy
    const open=game.docked ? Math.min(1,game.phase==='platform'?game.stageTime*2:1) : game.phase==='escape'?Math.max(0,1-game.stageTime*2):0
    for(const g of gates)g.item.position.set(1.824,0,g.z+g.dir*(.621+open*1.258))
    for(const t of axles){
      t.visible=!economy||(p.x>1.65&&t.position.x>0&&t.position.z< -3)
      t.rotation.x=-game.trainDistance/.813
    }
    bulb.material=luminous(game.phase==='depart'?0xb6ffba:0xc12a1b)
  }
}
