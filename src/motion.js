// ================================ MOTION ======================================
// Everything the player's hands do. Items hang on springs (recoil, look lag, camera
// punch) and play keyed moves on top: draw, sprint, pump, reload, throw, swing.
const spring=(k,c)=>({x:0,v:0,step(dt,to=0){let n=Math.max(1,Math.ceil(dt/.008));const h=dt/n;for(;n--;){this.v+=(k*(to-this.x)-c*this.v)*h;this.x+=this.v*h}return this.x}});
const Hold={shown:null,down:1,away:0,run:0,walk:0,shot:9,bolt:0,swing:null,act:null,freeze:0,combo:0,rt:0,rest:new Map(),fly:[],head:{y:0,r:0},ly:0,lp:0,
  k:{x:spring(240,20),y:spring(240,20),z:spring(240,20),rx:spring(210,16),ry:spring(210,16),rz:spring(210,16)},lag:{x:spring(130,15),y:spring(130,15),r:spring(90,13)},view:{p:spring(150,14),y:spring(150,14),r:spring(130,12)}};
const kick=(z,rx,ry=0,rz=0,y=0)=>{const k=Hold.k;k.z.v+=z;k.rx.v+=rx;k.ry.v+=ry;k.rz.v+=rz;k.y.v+=y};
const punch=(p,y=0,r=0)=>{const v=Hold.view;v.p.v+=p;v.y.v+=y;v.r.v+=r};
function punchFrom(e,dmg){const a=Math.atan2(e.x-player.x,e.z-player.z)-player.yaw,s=Math.sin(a),k=Math.min(1.6,dmg/14);punch(-1.1*k*Math.cos(a),1.5*k*s,2.2*k*(s||.4));kick(.6*k,-2*k,2*k*s,3*k*s)}
// keyed values: [[time, number|array], ...], eased between keys
const _tk=[];
function keyed(t,K){let i=0;while(i<K.length-1&&t>=K[i+1][0])i++;const a=K[i],b=K[Math.min(i+1,K.length-1)],u=a===b||t<=a[0]?0:clamp((t-a[0])/(b[0]-a[0]),0,1),e=u*u*(3-2*u);if(typeof a[1]==='number')return a[1]+(b[1]-a[1])*e;return a[1].map((v,j)=>v+(b[1][j]-v)*e)}
const O3=[0,0,0];
// ---- the swing. each beat: where the hand is, where the bar points, where the elbow sits ----
const ARC=[
  {side:-1,k:[[[.24,.13,.20],[.42,.80,.42],[.15,-1,.25]],[[-.10,.05,-.10],[-.18,.30,-.94],[.5,-.6,.6]],[[-.42,-.16,.00],[-.95,-.10,-.30],[.75,-.45,.5]],[[-.22,-.52,.10],[-.6,.6,-.5],[.5,-.8,.4]]]},
  {side:1,k:[[[-.30,.06,.14],[-.78,.58,.22],[.8,-.6,.35]],[[-.12,.03,-.10],[.02,.26,-.96],[.6,-.6,.5]],[[.22,-.10,.02],[.92,-.02,-.38],[.2,-.9,.4]],[[.24,-.46,.10],[.5,.6,-.6],[.3,-.9,.3]]]},
  {side:0,k:[[[.05,.24,.20],[.10,.62,.78],[.2,-.9,-.1]],[[-.05,.05,-.12],[-.06,.10,-.99],[.4,-.75,.5]],[[-.08,-.24,-.04],[-.10,-.72,-.68],[.4,-.5,.75]],[[.02,-.54,.08],[0,.3,-.9],[.3,-.8,.5]]]}];
const PRY={side:0,k:[[[.04,-.05,-.06],[-.12,.42,-.90],[.45,-.6,.6]],[[.03,-.07,-.09],[-.10,.36,-.92],[.45,-.6,.6]],[[.10,.10,.04],[.10,.92,.30],[.3,-.9,.2]],[[.12,.02,.08],[.05,.95,.2],[.3,-.9,.3]]]};
const _Y=new THREE.Vector3(0,1,0),_U=new THREE.Vector3(1,0,1).normalize(),_L=new THREE.Matrix4().makeBasis(_Y,_U,new THREE.Vector3().crossVectors(_Y,_U)).invert(),_M=new THREE.Matrix4();
function barPose([p,tip,elbow],out={p:V3(),q:new THREE.Quaternion()}){const y=V3(...tip).normalize(),u=V3(...elbow);u.addScaledVector(y,-u.dot(y)).normalize();_M.makeBasis(y,u,V3().crossVectors(y,u)).multiply(_L);out.q.setFromRotationMatrix(_M);out.p.set(...p);return out}
const isBar=k=>k==='crowbar'||k==='goldcrow';
function heldKey(){if(Grab.on)return null;const s=SLOTS[player.slot];if(s==='crowbar')return inv.owned.goldcrow&&VM.models.goldcrow?'goldcrow':'crowbar';if(s==='gun'){const g=activeGun();return g==='rifle'?(game.rotary?'gatling':'rifle'):g==='shotgun'?'shotgun':null}
  if(s==='leaper')return game.leaperInstalled||inv.counts.leaper>0?'leaper':null;return inv.counts[s]>0?s:null}
const heldModel=k=>k==='gatling'?Gallery.carried?.g:VM.kit?.[k]||VM.models[k];
function restOf(k,m){let r=Hold.rest.get(k);if(!r)Hold.rest.set(k,r={p:m.position.clone(),q:m.quaternion.clone()});return r}
// called once when all the models exist
function holdInit(){
  const H=Hold,S=k=>VM.models[k].getObjectByName('sleeves').children;
  H.hand={shotgun:S('shotgun')[0],rifle:S('rifle')[0]};H.handAt={};for(const k in H.hand)H.handAt[k]=H.hand[k].position.clone();
  // the shell the left hand feeds in
  const q=joint(null);Gear.shell(q);H.shell=fuse(q);H.shell.scale.setScalar(1.25);H.shell.visible=false;H.shell.rotation.x=-Math.PI/2;VM.models.shotgun.add(H.shell);
  // the rifle's magazine is modelled into the stock: cut it free so it can come out
  const r=VM.models.rifle.getObjectByName('rifle');if(r){r.updateMatrix();const mag=H.mag=joint(VM.models.rifle),v=V3();
    for(const m of [...r.children]){const g=m.geometry,P=g.attributes.position,ix=g.index;if(!ix)continue;m.updateMatrix();const M=r.matrix.clone().multiply(m.matrix),a=[],b=[];
      for(let i=0;i<ix.count;i+=3){let y=0,z=0;for(let j=0;j<3;j++){v.fromBufferAttribute(P,ix.getX(i+j)).applyMatrix4(M);y+=v.y/3;z+=v.z/3}(z>.004&&z<.095&&y<.0235?b:a).push(ix.getX(i),ix.getX(i+1),ix.getX(i+2))}
      if(!b.length)continue;const A=g.clone(),B=g.clone();A.setIndex(a);B.setIndex(b);A.dispose=B.dispose=()=>{};m.geometry=A;const o=new THREE.Mesh(B,m.material);o.applyMatrix4(M);o.receiveShadow=true;mag.add(o)}
    // the spare round that came with the scan is shown floating under the magazine
    for(const c of VM.slide.children){const b=new THREE.Box3().setFromObject(c),h=b.max.y-b.min.y;if(c.geometry?.index?.count===1860)c.visible=false}}
  // smear: two fading copies of the bar
  H.smear={};for(const k of ['crowbar','goldcrow']){if(!VM.models[k])continue;H.smear[k]=[.26,.11].map(op=>{const g=VM.models[k].clone();g.children.filter(o=>o.name==='sleeves').forEach(o=>g.remove(o));g.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.material.onBeforeCompile=VM.models[k].children[1].children[0]?.children?.[0]?.material?.onBeforeCompile||o.material.onBeforeCompile;o.material.transparent=true;o.material.opacity=op;o.material.depthWrite=false;fixedAssets.add(o.material);o.castShadow=false}});g.visible=false;VM.group.add(g);return g})}
  for(const k of ['crowbar','goldcrow','shotgun','rifle','gatling','leaper','molotov','emp','fence']){const m=heldModel(k);if(m)restOf(k,m)}
}
function artStartSwing(mode){
  const H=Hold,k=inv.owned.goldcrow&&VM.models.goldcrow?'goldcrow':'crowbar',m=VM.models[k];if(!m)return;const pry=mode==='pry',own=isBar(H.shown),r=restOf(k,m);
  const n=pry?0:H.combo++,arc=pry?PRY:ARC[n%5===4?2:n%5%2],P=arc.k.map(a=>barPose(a)),low={p:V3(.30,-.62,.12),q:r.q.clone()},live=H.swing&&H.swing.key===k||own;
  H.swing=VM.swing={t:0,key:k,pry,own,arc,P,from:live?{p:m.position.clone(),q:m.quaternion.clone()}:low,end:own?r:low,T:pry?[0,.22,.52,.70,.82,.98]:k==='goldcrow'?[0,.075,.125,.195,.28,.40]:[0,.095,.155,.235,.33,.50],mode:pry?'pry':'swing'};
  if(!pry)punch(.10,-.16*arc.side,.35*arc.side);
}
function artStartPry(){Mix.play('pipe',.23,.7);artStartSwing('pry')}
function artRecoil(v){                       // 1 = shotgun, about .35 = rifle, .44 = gatling
  const r=()=>Math.random()-.5,H=Hold;H.shot=0;H.bolt=1;if(H.shown!==heldKey()){H.shown=heldKey()}H.down=Math.min(H.down,.2);H.run=0;
  if(v>.9){kick(5.6,15,r()*5,r()*11,1.3);punch(1.5,r()*.7,r()*1.6)}else if(game.rotary){kick(1.1,1.4+r(),r()*3.4,r()*4.4,r()*.5);punch(.10+r()*.18,r()*.26,r()*.4)}else{kick(1.9,3.6,r()*2.2,r()*3.6,.35);punch(.27,r()*.2,r()*.34)}
}
// the moment the steel arrives
function crowbarLands(){
  const H=Hold,gold=inv.owned.goldcrow,side=H.swing?.arc.side||0,hit=meleeHit(2.1,gold?55:30),eye=camera.position;
  if(hit){const dx=hit.x-player.x,dz=hit.z-player.z,l=Math.hypot(dx,dz)||1,nx=hit.x+dx/l*.28,nz=hit.z+dz/l*.28;if(hit.type!=='manager'&&hit.type!=='faceless'&&!hit.dead&&!hit.blockedAt(nx,nz,.4)){hit.x=nx;hit.z=nz;hit.mesh.position.x=nx;hit.mesh.position.z=nz}
    const plastic=hit.rig?.o.plastic,at=V3(player.x+dx/l*Math.max(.5,l-.3),Math.min(eye.y-.18,(hit.type==='crawler'?.7:1.45)),player.z+dz/l*Math.max(.5,l-.3));chips(at,plastic?'dust':'blood',plastic?12:26);Mix.play(plastic?'pipe':'wet',plastic?.3:.42,plastic?.85:.8,{x:hit.x,z:hit.z});
    H.freeze=.075;punch(-1.4,1.1*side,1.9*side);shakeCam(gold?.5:.3);if(gold){sparkBurst(hit.x,hit.z);chips(at,'spark',10)}return}
  const loose=strikeLoose(2.1,gold?26:15);if(loose){chips(loose.at,loose.flesh?'blood':'dust',loose.flesh?14:7);if(loose.p){Mix.play(loose.p.snd,.42,.95,{x:loose.at.x,z:loose.at.z});emitNoise(player.x,player.z,10,.4,'clank')}else Mix.play('wet',.34,.8);H.freeze=.045;punch(.5,-.7*side,-1*side);shakeCam(.2);return}
  const solid=(typeof nezerTapCheck==='function'&&nezerTapCheck())||(typeof crowbarStruckStructure==='function'&&crowbarStruckStructure())||(typeof realityGlassHit==='function'&&realityGlassHit());
  const fx=Math.sin(player.yaw),fz=Math.cos(player.yaw),d=wallRayDist(player.x,player.z,fx,fz,1.9),low=player.pitch<-.62;
  if(solid||d<1.75||low){const q=low&&!(d<1.75)?Math.min(1.7,eye.y/Math.tan(-player.pitch)):Math.min(d,1.6)-.06,at=V3(player.x+fx*q,low&&!(d<1.75)?.03:clamp(eye.y+Math.tan(player.pitch)*q,.05,2.6),player.z+fz*q);
    if(!low&&Phys.goods)spill(at,gold?9:6,V3(fx,0,fz),1);
    chips(at,'spark',9);chips(at,'dust',5);flashAt(at);if(!solid){Mix.play('pipe',.42,1.02+Math.random()*.16,{x:at.x,z:at.z});Mix.play('slam',.16,1.5,{x:at.x,z:at.z},.01)}emitNoise(player.x,player.z,10,.4,'clank');
    H.freeze=.05;if(H.swing)H.swing.back=1;punch(1.0,-1.2*side,-1.6*side);shakeCam(.24)}
}
let strikeLight=null;
function flashAt(at){if(!strikeLight){strikeLight=new THREE.PointLight(0xffb45c,0,5,2);scene.add(strikeLight)}strikeLight.position.copy(at);strikeLight.intensity=1.6;clearTimeout(flashAt.t);flashAt.t=setTimeout(()=>strikeLight.intensity=0,70)}
// bits thrown off whatever was hit, using the bullet-spark pool
function chips(at,kind,n){const f=flightKit(),fx=-Math.sin(player.yaw),fz=-Math.cos(player.yaw);for(let i=0;i<n;i++){const s=kind==='spark',o=flightBit(f,f.ball,kind==='blood'?f.blood:s?(i%3?f.ember:f.flare):kind==='glass'?f.glass:f.dust,at,(s?.16:.35)+Math.random()*.3,2),a=2.1+Math.random()*(s?3.4:1.7);
  o.v=V3(fx*.8+(Math.random()-.5)*2,.35+Math.random()*1.1,fz*.8+(Math.random()-.5)*2).multiplyScalar(a);const q=s?.005:kind==='blood'?.0035+Math.random()**3*.014:.004+Math.random()**2*.012;o.scale.set(q,q*(s?3:1.3),q)}}
function dropHull(n=1){const f=flightKit(),g=VM.models.shotgun;g.updateWorldMatrix(true,false);for(let i=0;i<n;i++){const o=flightBit(f,f.tube,f.hull,g.localToWorld(V3(i?-.02:.02,.07,-.05)),1.6,3);o.v=V3(-Math.cos(player.yaw)*(1.1+i*.5)-Math.sin(player.yaw)*.6,1.9+Math.random()*.5,Math.sin(player.yaw)*(1.1+i*.5)-Math.cos(player.yaw)*.6);o.scale.set(.95,1.25,.95)}}
// throwing: a real bottle in a real arc
function lob(id,to,time,done){const src=gear(id),g=joint(world);src.scale.setScalar(1.25);src.position.y=-.16;const s=joint(g);s.add(src);const a=camera.localToWorld(V3(.16,-.02,-.55));g.position.copy(a);Hold.fly.push({g,s,a,b:to,t:0,T:time,h:.35+a.distanceTo(to)*.09,done})}
function lobFrame(dt){const F=Hold.fly;for(let i=F.length-1;i>=0;i--){const q=F[i];if(q.g.parent!==world){F.splice(i,1);continue}q.t+=dt;const u=Math.min(1,q.t/q.T);q.g.position.lerpVectors(q.a,q.b,u);q.g.position.y+=q.h*4*u*(1-u);q.s.rotation.x-=dt*13;q.s.rotation.z+=dt*4;if(u>=1){F.splice(i,1);world.remove(q.g);q.done()}}}
function toss(fn,at=.24,kind='throw'){Hold.act={k:kind,key:Hold.shown=heldKey()||SLOTS[player.slot],t:0,at,fn,dur:kind==='throw'?.58:.55};Hold.down=0}
// ---- every frame ---------------------------------------------------------------
function artUpdateViewmodel(dt,moving,running){
  if(!VM.group)return;const H=Hold,K=H.k;if(!H.hand)holdInit();
  const want=H.act?H.act.key:heldKey();
  if(want!==H.shown){H.down=Math.min(1,H.down+dt/.10);if(H.down>=1||!H.shown){H.shown=want;H.down=1;H.shot=9;if(want&&game.state==='play')Mix.play('rustle',.16,isBar(want)?1.1:.85)}}else if(H.down>0){H.down=Math.max(0,H.down-dt/.30);if(!H.down)kick(-.4,1.6)}
  const key=H.shown,sw=H.swing,quick=sw&&!isBar(key);H.away=clamp(H.away+(quick?dt/.07:-dt/.20),0,1);
  H.shot+=dt;const busy=player.reload>0||H.shot<.5||sw||H.act,rate=1-Math.exp(-dt*9);H.walk+=((moving?1:0)-H.walk)*rate;H.run+=((running&&moving&&!busy?1:0)-H.run)*rate;
  // which model is out
  for(const k in VM.models)VM.models[k].visible=k===key||!!sw&&sw.key===k;for(const k in VM.kit)VM.kit[k].visible=k===key;
  H.torch=clamp((H.torch||0)+(player.flashlight&&!['shotgun','rifle','gatling'].includes(key)?dt/.22:-dt/.16),0,1);if(VM.flashlight){const f=VM.flashlight,r=restOf('torch',f),e=1-H.torch;f.visible=H.torch>.01;f.position.copy(r.p);f.position.y-=e*e*.5;f.position.x+=Math.sin(VM.bob+2)*.008*H.walk;f.position.y+=Math.sin(VM.bob*2+1)*.007*H.walk;f.quaternion.copy(r.q);f.rotateX(-e*.7+Math.sin(VM.bob*2)*.012*H.walk)}
  // body: steps, look lag, breathing, recoil
  VM.bob+=dt*(running?13.2:9.2)*(moving?1:0);const b=VM.bob,amp=H.walk*(player.crouch?.55:1)*(1+H.run*.9),sb=Math.sin(b),cb=Math.cos(2*b);
  const dy=((player.yaw-H.ly+Math.PI*3)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI,dp=player.pitch-H.lp,q=1/Math.max(dt,.004);H.ly=player.yaw;H.lp=player.pitch;const lat=clamp((-(player.x-(H.px??player.x))*Math.cos(player.yaw)+(player.z-(H.pz??player.z))*Math.sin(player.yaw))*q,-6,6);H.px=player.x;H.pz=player.z;
  const lx=H.lag.x.step(dt,Math.abs(dy)>1?0:clamp(dy*q*.030,-.15,.15)),ly=H.lag.y.step(dt,clamp(dp*q*.026,-.12,.12)),lr=H.lag.r.step(dt,clamp(-lat*.017,-.075,.075));
  const br=Math.sin(game.time*1.7),e=Math.max(H.down,H.away),d=e*e*(3-2*e),R=H.run*(1-d),gun=['shotgun','rifle','gatling'].includes(key);
  const kx=K.x.step(dt),ky=K.y.step(dt),kz=K.z.step(dt),krx=K.rx.step(dt),kry=K.ry.step(dt),krz=K.rz.step(dt);H.view.p.step(dt);H.view.y.step(dt);H.view.r.step(dt);
  VM.group.position.set(Math.min(.28,.41*camera.aspect)+sb*.012*amp+lx*.30+kx,-.26-cb*.0075*amp-ly*.22+br*.0022+ky-(player.crouch?.012:0),-.55+kz);
  VM.group.rotation.set(krx-ly*.9+cb*.009*amp+br*.003,-lx*.95+kry+sb*.007*amp,krz+lr+sb*.016*amp-lx*.25);VM.recoil=clamp(kz/.12,0,1);
  H.head.y=-(1-cb)*.5*.026*amp+.013*amp;H.head.r=sb*.0036*amp;
  if(sw)swingFrame(sw,dt);
  // the item itself
  const m=key&&heldModel(key);if(m&&!(sw&&sw.key===key)){const r=restOf(key,m);m.position.copy(r.p);m.quaternion.copy(r.q);if(key==='gatling')rotorFrame(dt);      // every item starts each frame from its rest pose, or offsets pile up
    let P=O3,Q=O3;const t=player.reload>0&&player.reloadKind===(key==='gatling'?'rifle':key)?(key==='shotgun'?2.5:1.6)-player.reload:-1;
    if(key==='shotgun')[P,Q]=pumpFrame(t,dt);else if(key==='rifle')[P,Q]=rifleFrame(t,dt);else if(key==='gatling'&&t>=0){const c=[[0,O3],[.25,[-.05,.03,.05]],[1.3,[-.05,.03,.05]],[1.6,O3]];P=keyed(t,c);cue(t,.30,()=>Mix.play('reload',.3,.8));cue(t,1.02,()=>{Mix.play('pipe',.3,.8);kick(-1.2,-4,0,3)});H.rt=t}else if(H.act)[P,Q]=actFrame(dt);
    if(t<0)H.rt=-1;
    const run=gun?[-.10,-.055,.05,-.16,.62,.22]:[-.02,-.05,.03,.26,.18,-.12];
    m.position.x+=P[0]+run[0]*R;m.position.y+=P[1]+run[1]*R-d*.46;m.position.z+=P[2]+run[2]*R+d*.10;
    m.rotateX(Q[0]+run[3]*R-d*(gun?.75:.5));m.rotateY(Q[1]+run[4]*R);m.rotateZ(Q[2]+run[5]*R+d*.25)}
  if(key!=='gatling')rotorFrame(dt);
  leaperFrame(key,dt);lobFrame(dt);carryHands(dt);
}
function cue(t,at,fn){if(Hold.rt<at&&t>=at)fn()}
// pump after each shot; barrels forward, two hulls out, two shells in, slam shut on R
function pumpFrame(t,dt){
  const H=Hold,h=H.hand.shotgun,h0=H.handAt.shotgun;let slide=0,hp=O3,P=O3,Q=O3,shell=null;
  if(t>=0){const J=[-.115,.075,.085],W=[.40,.26,-.40];
    P=keyed(t,[[0,O3],[.30,J],[2.04,J],[2.2,[-.07,.03,.10]],[2.5,O3]]);Q=keyed(t,[[0,O3],[.30,W],[1.0,W],[1.2,[.44,.30,-.50]],[1.6,[.40,.26,-.40]],[2.04,W],[2.16,[.16,.14,-.2]],[2.5,O3]]);
    slide=keyed(t,[[.30,0],[.46,-.20],[1.98,-.20],[2.08,0]]);
    hp=keyed(t,[[.30,O3],[.46,[0,0,-.20]],[.60,[-.06,-.10,-.10]],[.82,[-.16,-.44,.20]],[1.08,[-.055,.035,.225]],[1.18,[-.045,.045,.195]],[1.40,[-.16,-.44,.20]],[1.62,[-.055,.035,.225]],[1.72,[-.045,.045,.195]],[1.92,[0,0,-.20]],[1.98,[0,0,-.20]],[2.08,O3]]);
    if(t>.80&&t<1.17||t>1.38&&t<1.71)shell=t<1.3?.0205:-.0205;
    cue(t,.42,()=>{Mix.play('reload',.36,.83);dropHull(2);kick(-.8,-3)});cue(t,1.16,()=>{AudioEngine.click(620,.16);Mix.play('switch',.2,.8);kick(-.5,-1)});cue(t,1.70,()=>{AudioEngine.click(660,.16);Mix.play('switch',.2,.84);kick(-.5,-1)});cue(t,2.06,()=>{Mix.play('pipe',.34,.92);Mix.play('reload',.3,1.15);kick(1.8,5,0,-3);punch(.35)});H.rt=t;
  }else if(H.shot<1.0){const s=H.shot,p=s-dt;slide=keyed(s,[[.36,0],[.50,-.115],[.58,-.115],[.67,0]]);hp=[0,0,slide];Q=keyed(s,[[.28,O3],[.46,[.10,.05,-.16]],[.62,[.10,.05,-.16]],[.86,O3]]);P=keyed(s,[[.28,O3],[.46,[-.02,.02,.03]],[.86,O3]]);
    if(p<.49&&s>=.49){dropHull(1);Mix.play('reload',.30,1.05)}if(p<.665&&s>=.665){Mix.play('reload',.26,1.4);kick(1.3,3.6,0,-2);punch(.16)}}
  VM.barrels.position.z=slide;h.position.set(h0.x+hp[0],h0.y+hp[1],h0.z+hp[2]);
  H.shell.visible=shell!==null;if(shell!==null)H.shell.position.set(h.position.x+.045+shell*.4,h.position.y+.045,h.position.z-.03);
  return [P,Q];
}
// magazine out, new one in, work the bolt
function rifleFrame(t,dt){
  const H=Hold,h=H.hand.rifle,h0=H.handAt.rifle;let hp=O3,P=O3,Q=O3,mag=O3,bolt=0;H.bolt*=Math.exp(-dt*24);
  if(t>=0){const J=[-.085,.085,.07],W=[.26,.24,-.46],at=[-.005,-.055,.295],out=[-.16,-.50,.36];
    P=keyed(t,[[0,O3],[.22,J],[1.06,J],[1.6,O3]]);Q=keyed(t,[[0,O3],[.22,W],[.80,W],[.96,[.32,.24,-.40]],[1.1,[.18,.16,-.24]],[1.6,O3]]);
    hp=keyed(t,[[.04,O3],[.24,at],[.30,at],[.50,out],[.62,out],[.84,[-.01,-.12,.295]],[.95,at],[1.02,at],[1.24,O3]]);if(t>.30&&t<.95)mag=hp.map((v,i)=>v-at[i]);
    bolt=keyed(t,[[1.16,0],[1.28,.085],[1.34,.085],[1.42,0]]);
    cue(t,.27,()=>{AudioEngine.click(420,.16);Mix.play('switch',.24,.7);kick(-.3,-1.5)});cue(t,.94,()=>{Mix.play('reload',.30,1.1);kick(.9,4,0,2)});cue(t,1.27,()=>Mix.play('reload',.24,1.35));cue(t,1.41,()=>{AudioEngine.click(740,.17);kick(-.9,-2)});H.rt=t}
  if(H.mag)H.mag.position.set(...mag);if(VM.slide)VM.slide.position.z=H.bolt*.055+bolt;h.position.set(h0.x+hp[0],h0.y+hp[1],h0.z+hp[2]);return [P,Q];
}
function actFrame(dt){                       // throw, or set something down
  const H=Hold,a=H.act,was=a.t;a.t+=dt;const t=a.t,m=heldModel(a.key);let P,Q;
  if(a.k==='throw'){P=keyed(t,[[0,O3],[a.at*.72,[.10,.20,.30]],[a.at,[-.14,.18,-.26]],[a.at+.10,[-.24,-.06,-.30]],[a.dur,[-.10,-.55,.0]]]);Q=keyed(t,[[0,O3],[a.at*.72,[.95,-.15,-.35]],[a.at,[-.75,.1,.25]],[a.at+.10,[-1.25,.2,.5]],[a.dur,[-.8,0,.2]]])}
  else{P=keyed(t,[[0,O3],[a.at*.5,[-.10,.05,.04]],[a.at,[-.22,-.18,-.24]],[a.dur,[-.10,-.55,.0]]]);Q=keyed(t,[[0,O3],[a.at*.5,[.15,.2,0]],[a.at,[-.55,.2,.2]],[a.dur,[-.6,0,.1]]])}
  if(was<a.at&&t>=a.at){if(m)for(const c of m.children)if(c.name!=='sleeves')c.visible=false;punch(a.k==='throw'?-.5:-.35,.12,.3);a.fn()}
  if(t>=a.dur){if(m)for(const c of m.children)c.visible=true;H.act=null;H.down=1;H.shown=heldKey()}
  return [P,Q];
}
function swingFrame(s,dt){
  const H=Hold,m=VM.models[s.key],T=s.T;if(H.freeze>0)H.freeze-=dt;else{const was=s.t;s.t+=dt*(s.back&&s.t<T[4]?1.15:1);if(!s.pry&&was<T[2]&&s.t>=T[2]){s.t=T[2];crowbarLands()}else if(s.pry&&was<T[2]&&s.t>=T[2]){kick(.8,3);punch(.4,0,.5)}}
  const L=[s.from,...s.P,s.end];let i=0;while(i<4&&s.t>=T[i+1])i++;let u=clamp((s.t-T[i])/(T[i+1]-T[i]),0,1),A=L[i],B=L[i+1];
  if(s.back&&i===2){B=s.P[0];u*=.55;s.hold=1}else if(s.hold&&i>=3){A=i===3?s.mid:L[i];if(i===3)B=s.P[3]}      // bounced off something solid
  u=i===0?1-(1-u)**2:i===1?u**1.7:i===2?1-(1-u)**1.8:u*u*(3-2*u);if(H.freeze>0)u=0;
  m.position.lerpVectors(A.p,B.p,u);m.quaternion.slerpQuaternions(A.q,B.q,u);if(s.back&&i===2)s.mid={p:m.position.clone(),q:m.quaternion.clone()};
  if(H.freeze>0){m.position.x+=(Math.random()-.5)*.012;m.position.y+=(Math.random()-.5)*.012;m.rotateZ((Math.random()-.5)*.03)}
  if(s.pry&&i===1){m.position.x+=Math.sin(s.t*70)*.004;m.rotateX(Math.sin(s.t*61)*.02)}
  const g=H.smear[s.key],fast=!s.pry&&(i===1||i===2&&u<.8)&&H.freeze<=0;g?.forEach((o,j)=>{o.visible=fast&&!!s.trail?.[j];if(o.visible){const q=s.trail[j];o.position.copy(q.p);o.quaternion.copy(q.q);const src=m.children;o.children.forEach((c,n)=>c.visible=src[n]?.visible!==false)}});
  s.trail=[{p:m.position.clone(),q:m.quaternion.clone()},s.trail?.[0]].filter(Boolean);
  if(s.t>=T[5]){g?.forEach(o=>o.visible=false);const r=restOf(s.key,m);m.position.copy(r.p);m.quaternion.copy(r.q);H.swing=VM.swing=null;m.visible=H.shown===s.key}
}
function leaperFrame(key,dt){
  if(key==='goldcrow'&&VM.goldParts){const s=1+Math.sin(game.time*3)*.12;VM.goldParts.glow.color.setRGB(.95*s,.78*s,.32*s)}
  if(key!=='leaper'||!VM.leaperParts)return;const p=VM.leaperParts;if(!game.leaperPowered){p.led.visible=true;return}
  p.ring.rotation.z+=dt*3.4;p.ringInner.rotation.z-=dt*5.2;const fl=.7+Math.sin(game.time*30)*.15+(Math.random()<.08?Math.random()*.5:0),k=.55+.45*fl;p.light.intensity=.5*fl;p.glowMat.color.setRGB(.63*k,.29*k,.91*k);p.led.visible=Math.sin(game.time*10)>-.3;
}
function holdReset(){const H=Hold;H.act=H.swing=VM.swing=null;H.fly.length=0;H.freeze=0;H.shot=9;H.away=0;for(const g of [H.k,H.lag,H.view])for(const k in g)g[k].x=g[k].v=0;for(const k in H.smear||{})H.smear[k].forEach(o=>o.visible=false);for(const k in VM.kit||{})VM.kit[k].children.forEach(c=>c.visible=true)}
