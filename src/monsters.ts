import * as T from 'three'
import { group, halo, half, luminous, mesh, tau } from './meshes.ts'
import { block, combine, ellipsoid, finishMetal, hoop, pipe } from './model.ts'
import { canvasMap, random } from './texture.ts'
import type { Enemy, Journey, Kind } from './game.ts'
import { clamp } from './layout.ts'

function cloak() {
  const rng=random(217)
  const strips=80,rows=17
  const geometry=new T.BufferGeometry()
  const pos:number[]=[], uv:number[]=[],indices:number[]=[]
  const torn=Array.from({length:strips/2},()=>rng()**1.6)
  for(let j=0;j<=rows;j++){
    const y=j/rows
    for(let i=0;i<=strips;i++){
      const a=i*tau/strips
      const notch=torn[Math.floor(i/2)%(strips/2)]
      const radius=.227+.257*y+.041*Math.sin(a*11+y*4)+.011*Math.sin(a*20)
      const hem=(i%2?.8:1)*notch*.3*y**5
      pos.push(Math.sin(a)*radius,1.384-y*1.33+hem,Math.cos(a)*radius*.74-y*y*.217)
      uv.push(i/strips*3,y)
      const n=j*(strips+1)+i
      if (i<strips && j<rows && (j<rows-3||i%11!==0))
        indices.push(n,n+strips+1,n+1,n+1,n+strips+1,n+strips+2)
    }
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return {geometry,original:Float32Array.from(pos)}
}

function contact() {
  return canvasMap(96,96,c=>{
    const g=c.createRadialGradient(48,48,0,48,48,48)
    g.addColorStop(0,'#ffffffff');g.addColorStop(.45,'#ffffffbe');g.addColorStop(1,'#ffffff00')
    c.fillStyle=g;c.fillRect(0,0,96,96)
  })
}
let floorMap:T.Texture
export function monster(scene:T.Scene,kind:Kind) {
  const master=kind==='master',spirit=kind!=='husk'
  const root=group(scene),body=group(root),head=group(body,0,1.638,.026)
  const scale=master?1.663:1
  if (!floorMap)floorMap=contact()
  const shadow=mesh(root,new T.PlaneGeometry(1.57,1.59),new T.MeshBasicMaterial({map:floorMap,transparent:true,color:0x02090c,depthWrite:false,opacity:.83}),0,.046,0)
  shadow.rotation.x=-half
  shadow.scale.setScalar(scale)
  const fabric=finishMetal(master?0x40373e:spirit?0x667a82:0x563b34,'grain',7,0x272425)
  const dark=finishMetal(0x151519,'grain',15,0x37353b)
  const flesh=finishMetal(master?0xf9dcc0:0xe3d7b5,'stone',12,0x53433b)
  const brass=finishMetal(master?0xc47a37:0x9b7352,'iron',52,0xf9e4c6)
  const voidMat=new T.MeshBasicMaterial({color:0x08070a})
  const fire=new T.MeshBasicMaterial({color:master?0xff4f1b:spirit?0x9ff9ff:0xff853a})
  const reactive=[fabric,dark,flesh,brass]
  for(const m of reactive) {
    m.transparent=spirit
    m.side=T.DoubleSide
    m.forceSinglePass=true
  }
  const center=group(body)
  ellipsoid(center,fabric,[0,1.236,0],[.264,.336,.162])
  ellipsoid(center,dark,[0,1.359,-.035],[.345,.14,.148])
  pipe(center,dark,[0,1.39,0],[0,1.655,.04],.108,.089)
  for(let i=0;i<4;i++){
    ellipsoid(center,brass,[0,1.019+i*.103,.165],[.018,.018,.012])
  }
  for(const s of [-1,1]){
    pipe(center,master?brass:fabric,[s*.047,1.221,.171],[s*.148,1.475,.13],.036,.076)
    if(master) {
      ellipsoid(center,brass,[s*.297,1.41,.017],[.138,.057,.167])
      for(let j=0;j<8;j++) pipe(center,brass,[s*.372,1.41,j*.031-.079],[s*.426,1.248,j*.032-.08],.009,.006,5)
    }
  }
  const drape=spirit?cloak():null
  if(drape) {
    mesh(body,drape.geometry,fabric)
    const needle=master?brass:flesh
    for(const side of [-1,1]){
      for(let k=0;k<6;k++){
        const x=side*(.053+k*.043)
        pipe(center,needle,[x,1.192,.09],[x*1.37,.31+(k%3)*.075,.227-k*.024],.007,.002,5)
      }
    }
  } else {
    pipe(center,fabric,[0,.72,0],[0,1.169,0],.267,.219)
    pipe(center,brass,[0,.937,0],[0,1.026,0],.235,.241)
    block(center,dark,[0,.972,.235],[.133,.114,.026])
  }

  if(kind==='shade') {
    ellipsoid(head,dark,[0,.037,-.061],[.235,.281,.211])
    ellipsoid(head,fabric,[0,.102,-.085],[.247,.263,.216])
    for(const s of [-1,1]){
      pipe(head,fabric,[s*.168,.128,.063],[s*.236,-.31,.087],.086,.059)
      pipe(head,fabric,[s*.204,-.19,.083],[s*.277,-.558,.118],.081,.001)
    }
  } else {
    pipe(head,dark,[0,.148,0],[0,.28,-.025],.193,.239,20)
    pipe(head,brass,[0,.166,0],[0,.196,0],.219,.221,20)
    ellipsoid(head,dark,[0,.158,.151],[.233,.024,.173],[-.174,0,0])
    block(head,brass,[0,.245,.201],[.067,.067,.011],[0,0,Math.PI/4])
  }
  ellipsoid(head,flesh,[0,.011,.067],[.173,.211,.137])
  ellipsoid(head,flesh,[0,-.116,.101],[.123,.129,.099])
  for(const s of [-1,1]){
    ellipsoid(head,voidMat,[s*.084,.012,.192],[.062,.052,.033],[0,s*.24,s*.28])
    ellipsoid(head,fire,[s*.086,.011,.221],[.026,.014,.011],[0,s*.24,s*.27])
    halo(head,s*.086,.011,.238,master||!spirit?0xff430e:0x50edff,.176,.93)
    ellipsoid(head,flesh,[s*.119,-.054,.152],[.044,.032,.045])
    if(master){
      pipe(head,brass,[s*.138,-.075,.173],[s*.149,-.346,.29],.025,.001)
      pipe(head,flesh,[s*.15,.066,-.022],[s*.28,.23,-.023],.078,.044)
      pipe(head,flesh,[s*.28,.23,-.023],[s*.276,.433,.041],.043,.001)
    }
  }
  ellipsoid(head,voidMat,[0,-.058,.205],[.028,.036,.012])
  const mouth=kind==='shade'?.091:.042
  ellipsoid(head,voidMat,[0,-.145,.174],[.079,mouth,.044])
  for(let j=-3;j<=3;j++){
    const x=j*.018,y=Math.abs(j)*.003
    pipe(head,flesh,[x,-.147+mouth-y,.209],[x,-.167+mouth-y,.217],.009,.003,6)
    pipe(head,flesh,[x,-.14-mouth+y,.205],[x,-.121-mouth+y,.214],.007,.003,6)
  }
  const crown=group(body,0,1.598,-.225)
  if(master) {
    hoop(crown,brass,[0,0,0],.476,.027)
    hoop(crown,fire,[0,0,.024],.438,.007)
    for (let i=0;i<19;i++) {
      const a=i*tau/19,x=Math.cos(a),y=Math.sin(a),len=i%2?.604:.776
      pipe(crown,brass,[x*.4,y*.4,0],[x*len,y*len,0],.035,.001,5)
    }
  }
  const arms=[-1,1].map(s=>{
    const shoulder=group(body,.28*s,1.362,0)
    const elbow=group(shoulder,0,-.405,0)
    pipe(shoulder,fabric,[0,0,0],[0,-.428,.004],.112,.079)
    ellipsoid(shoulder,fabric,[0,0,0],[.123,.103,.121])
    pipe(elbow,fabric,[0,.034,0],[0,-.282,.026],.086,.098)
    pipe(elbow,brass,[0,-.257,.024],[0,-.319,.031],.096,.088)
    pipe(elbow,flesh,[0,-.288,.027],[0,-.477,.049],.059,.05)
    ellipsoid(elbow,flesh,[0,-.488,.053],[.074,.099,.043])
    for(let j=0;j<5;j++){
      const x=(j-2)*.031
      const y=-.66+Math.abs(x)*.85
      pipe(elbow,flesh,[x,-.511,.067],[x*1.56,y,.084],.015,.012,5)
      pipe(elbow,flesh,[x*1.56,y,.084],[x*1.66,y-.092,.146],.012,.001,5)
    }
    if(master&&s===1){
      for(let j=0;j<9;j++)hoop(elbow,brass,[0,-.53-.052*j,.151],.038,.009,[0,j%2*half,0])
      pipe(elbow,fire,[0,-1.24,.153],[0,-.99,.153],.093,.086,6)
      for(const y of [-1.24,-1])pipe(elbow,brass,[0,y,.153],[0,y+.047,.153],.141,.11,6)
      halo(elbow,0,-1.07,.153,0xff4913,1.336,.97)
    }
    combine(elbow);combine(shoulder)
    return {s,shoulder,elbow}
  })
  const legs=spirit?[]:[1,-1].map(s=>{
    const hip=group(body,s*.105,.831,0)
    pipe(hip,dark,[0,0,0],[0,-.416,.037],.114,.091)
    const knee=group(hip,0,-.397,.037)
    pipe(knee,fabric,[0,0,0],[0,-.377,-.004],.097,.076)
    ellipsoid(knee,dark,[0,-.369,.038],[.103,.087,.168])
    combine(hip);combine(knee)
    return {s,hip,knee}
  })
  combine(center);combine(head);combine(crown)
  const aura=halo(body,0,1.356,-.194,master?0xff4315:0x44dcec,master?2.84:2.097,.42)
  if(master)halo(body,0,1.07,.19,0xfa4a19,.72,.65)
  function pose(e:Enemy,game:Journey){
    const time=game.elapsed+e.id*2
    const charge=clamp(e.attack/(master?1.7:.58),0,1),swing=Math.sin(charge*Math.PI)
    const risen=clamp(e.age*1.71,.01,1)
    const strike=clamp(e.flash*7,0,1)
    const bound=!spirit||game.bellActive>0
    root.position.set(e.x,0,e.z)
    body.rotation.y=Math.atan2(game.player.x-e.x,game.player.z-e.z)
    body.scale.set(scale,scale*risen,scale)
    body.position.y=spirit?.107+Math.sin(time*2)*.051:Math.sin(time*12)*.028
    head.rotation.z=Math.sin(time*1.7)*.121+(bound?0:.23)
    head.rotation.x=.058+strike*.62+Math.cos(time*2.39)*.11+(master?.18:0)
    center.rotation.x=-strike*.145
    crown.rotation.z=time*.296
    shadow.visible=risen>.69
    for(const m of reactive){
      if(spirit)m.opacity=bound?1:master?.89:.76
      m.emissive.setHex(strike>.04?0xff994d:bound?(master?0x4c1206:spirit?0x53361c:0x180807):master?0x381208:0x164258)
      m.emissiveIntensity=strike>.04?strike*1.64:bound?.66:1.18
    }
    aura.visible=spirit&&!bound
    fire.color.setHex(bound?0xffb32e:master?0xff4318:0xa3fbff)
    for(const {s,shoulder,elbow} of arms){
      shoulder.rotation.z=s*(.239+.117*Math.sin(time*1.64+s)+swing*.96+(master?.361:0))
      shoulder.rotation.x=-.216+Math.cos(time*(spirit?2.41:6)+s*half)*(spirit?.138:.44)-swing*1.4
      elbow.rotation.x=-.446-.22*Math.cos(time*2.62)-swing*.874
    }
    for(const {s,hip,knee} of legs){
      hip.rotation.x=s*Math.sin(time*6)*.37
      knee.rotation.x=Math.max(0,s*Math.cos(time*6))*.51
    }
    if(drape){
      const pos=drape.geometry.attributes.position
      for(let i=0;i<pos.count;i++){
        const strength=Math.min(1,1.38-drape.original[i*3+1])
        pos.setX(i,drape.original[i*3]+strength*.085*Math.cos(time*2.37+i*.048))
        pos.setZ(i,drape.original[i*3+2]+strength*.09*Math.sin(time*3.1+i*.01))
      }
      pos.needsUpdate=true
    }
  }
  function dispose(){
    root.removeFromParent()
    root.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();o.material.dispose()}})
  }
  return {root,pose,dispose}
}

export function warningCircle(parent:T.Scene,x:number,z:number,r:number) {
  const g=group(parent,x,.048,z)
  const m=new T.MeshBasicMaterial({color:0xff271a,transparent:true,opacity:.83,depthWrite:false,side:T.DoubleSide})
  const ring=mesh(g,new T.RingGeometry(r-.119,r,52),m)
  ring.rotation.x=-half
  const edge=mesh(g,new T.RingGeometry(r-.039,r,52),luminous(0xff7c23))
  edge.rotation.x=-half
  for (let i=0;i<8;i++) {
    const a=tau*i/8
    block(g,m,[Math.sin(a)*r*.793,.03,Math.cos(a)*r*.793],[.097,.026,.277],[0,a,0])
  }
  const pool=mesh(g,new T.CircleGeometry(r,48),new T.MeshBasicMaterial({color:0xf4270d,transparent:true,opacity:.39,depthWrite:false}))
  pool.rotation.x=-half
  // A rising curtain of fire makes the radius legible from eye level.
  const flame=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
    uniforms:{remaining:{value:1.7}},
    vertexShader:`
      varying vec2 tex;
      void main(){
        tex=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float remaining;
      varying vec2 tex;
      void main(){
        float h=tex.y;
        float a=tex.x*6.283185;
        float curl=.6*sin(8.*h+4.*remaining);
        float wisps=sin(31.*a+curl)+.4*sin(47.*a+7.*remaining-h*3.);
        float height=.49+.15*wisps+.21*(1.-remaining/1.7);
        float light=(1.-smoothstep(.0,height,h))*(.46+.36*(1.-h));
        gl_FragColor=vec4(1.,.06+.27*pow(1.-h,6.),.024,light);
        #include <colorspace_fragment>
      }`
  })
  flame.forceSinglePass=true
  mesh(g,new T.CylinderGeometry(r,r,1.56,52,1,true),flame,0,.78,0)
  halo(g,0,.12,0,0xff391c,r*2.1,.74)
  return {g,update(t:number) {
    flame.uniforms.remaining.value=t
    g.rotation.y=t*.38
    edge.scale.setScalar(Math.max(.012,t/1.7))
    pool.material.opacity=.21+.088*Math.sin(t*26)
  },dispose(){
    g.removeFromParent()
    g.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose()})
    m.dispose();pool.material.dispose();flame.dispose()
  }}
}
