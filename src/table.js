// ================================ TABLETOP ====================================
// The basket and the workbench: real objects, lit and shadowed, drawn full screen while the
// shift is paused. The basket has its own small physics world, so things pile up in it.
const Table={on:null,hub:null,cam:null,ptr:{x:0,y:0,down:false,moved:0},pad:{r:0,b:0},t:0,
  open(view){
    if(!this.hub){this.hub=joint(null);this.cam=new THREE.PerspectiveCamera(34,1,.05,30);const c=el('tablePad');
      const at=e=>{this.ptr.dx=e.clientX-this.ptr.x;this.ptr.dy=e.clientY-this.ptr.y;this.ptr.x=e.clientX;this.ptr.y=e.clientY};
      c.onpointerdown=e=>{if(e.button>0)return;c.setPointerCapture(e.pointerId);at(e);this.ptr.down=true;this.ptr.moved=0;this.on?.down?.()};
      c.onpointermove=e=>{at(e);if(this.ptr.down)this.ptr.moved+=Math.abs(this.ptr.dx)+Math.abs(this.ptr.dy);this.on?.move?.()};
      c.onpointerup=c.onpointercancel=e=>{if(!this.ptr.down)return;this.ptr.down=false;this.on?.up?.()};}
    this.on=view;this.t=0;this.hub.clear();el('tablePad').style.display='block';studioScene();const {d,h,scene:s}=studio;d.color.setHex(0xffd9a6);d.intensity=view.key||3.6;d.position.set(-1.5,3.6,1.9);h.intensity=view.fill||.42;s.environment=studio.dim;
    d.shadow.mapSize.set(1536,1536);const c=d.shadow.camera;c.left=c.bottom=-2.1;c.right=c.top=2.1;c.near=.5;c.far=9;c.updateProjectionMatrix();d.shadow.bias=-.0007;d.shadow.normalBias=.012;d.shadow.radius=3;d.shadow.autoUpdate=true;this.layout()},
  close(){if(!this.on)return;const v=this.on;this.on=null;v.leave?.();this.hub.clear();el('tablePad').style.display='none';el('tableTags').replaceChildren();const {d,h,scene:s}=studio;d.color.setHex(0xffedcc);d.intensity=3.1;h.intensity=1.5;s.environment=studio.lit;d.position.set(-2,4,3);d.shadow.autoUpdate=false;d.shadow.matrix.makeTranslation(99,99,99)},
  // frame a box of space inside whatever part of the screen the side panel leaves free
  layout(){const W=innerWidth,Hh=innerHeight,p=document.querySelector('.overlay[style*="flex"] .tableSide')?.getBoundingClientRect(),tall=W<Hh*1.02;this.tall=tall;this.pad.r=p&&!tall?W-p.left:0;this.pad.b=p&&tall?Hh-p.top:0;const c=this.cam,v=this.on.view(tall),w=W-this.pad.r,h=Hh-this.pad.b;
    c.aspect=W/Hh;c.clearViewOffset();const dir=V3(...v.dir).normalize(),at=V3(...v.at);let d=1;for(;d<14;d+=.04){c.position.copy(at).addScaledVector(dir,d);c.lookAt(at);c.updateProjectionMatrix();c.updateMatrixWorld();let ok=true;for(const q of v.box){const s=V3(...q).project(c);if(Math.abs(s.x)>w/W||Math.abs(s.y)>h/Hh){ok=false;break}}if(ok)break}
    c.setViewOffset(W,Hh,this.pad.r/2,this.pad.b/2,W,Hh);c.updateProjectionMatrix()},
  frame(dt){this.t+=dt;if(this.W!==innerWidth||this.Hh!==innerHeight){this.W=innerWidth;this.Hh=innerHeight;this.layout()}
    this.on.frame(dt);if(!this.on)return;const q=renderer.getDrawingBufferSize(new THREE.Vector2()),k=q.x+'x'+q.y;if(this.key!==k){if(this.key){const o=studio.rt[this.key];o?.a.dispose();o?.b.dispose();delete studio.rt[this.key]}this.key=k}studioShot(this.hub,this.cam,q.x,q.y,{bg:[.02,.03,.035]})},
  ray(){const n=new THREE.Vector3(this.ptr.x/innerWidth*2-1,1-this.ptr.y/innerHeight*2,.5).unproject(this.cam),o=this.cam.position.clone();return [o,n.sub(o).normalize()]},
  onPlane(y){const [o,d]=this.ray();return o.addScaledVector(d,(y-o.y)/d.y)},
  screen(v){const s=v.clone().project(this.cam);return [(s.x+1)/2*innerWidth,(1-s.y)/2*innerHeight]},
  tag(key,v,text,cls=''){const box=el('tableTags');let t=box.querySelector(`[data-k="${key}"]`);if(!t){t=document.createElement('span');t.dataset.k=key;box.append(t)}const [x,y]=this.screen(v);t.className=cls;t.textContent=text;t.style.transform=`translate(${x|0}px,${y|0}px) translate(-50%,-50%)`;t.seen=this.t}
};
const Mats={get red(){return stuff('steelblue',{m:1,flat:1,rough:.62,tint:0x9c1511,grime:.35,chips:.03})},get tile(){return stuff('vctworn',{m:1.5,rough:.9,tint:0xb9b6aa,grime:.5})},get bench(){return stuff('plankold',{m:1.1,rough:.95,tint:0xb98f62,grime:.55})},get wall(){return stuff('ply',{m:1.5,rough:1.05,tint:0x8f7350,grime:.6})}};
// size of a model and a body that fits it
function sized(id,scale,flatten){
  const m=specimen(id),hold=joint(null),q=joint(hold);q.add(m);m.scale.multiplyScalar(scale);let b=new THREE.Box3().setFromObject(q),s=b.getSize(V3());
  if(flatten){if(s.x<=s.y&&s.x<=s.z)q.rotation.z=Math.PI/2;else if(s.z<=s.y)q.rotation.x=-Math.PI/2;q.updateMatrixWorld(true);b.setFromObject(q);b.getSize(s);if(s.z>s.x){hold.rotation.y=Math.PI/2;const w=joint(null);w.add(hold);b.setFromObject(w);b.getSize(s);const c=b.getCenter(V3());hold.position.sub(c);w.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});return {g:w,s}}}
  const c=b.getCenter(V3());q.position.sub(c);hold.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});return {g:hold,s}}
// ---- how much room things take ------------------------------------------------------
const BULK={bolts:.2,powder:.5,pipe:1.2,handle:1,wires:.4,battery:.6,cloth:.4,shells:.15,rifleAmmo:.04,medkit:3,molotov:1.5,emp:1,fence:3,coffee:1,mapfrag:.2,proto:2,plate:4,booster:3,portgen:6},ROOM=44;     // quest pieces and what you wear take none
const PACKED={bolts:6,powder:3,pipe:2,handle:1,wires:5,battery:2,cloth:3,shells:4,rifleAmmo:24};
const packUsed=()=>Object.entries(inv.counts).reduce((a,[k,n])=>a+(n>0?(BULK[k]||0)*n:0),0);
const packFits=(id,n)=>cheats.instaCraft||!BULK[id]?n:Math.max(0,Math.min(n,Math.floor((ROOM-packUsed()+1e-6)/BULK[id])));
// put it in the basket; what does not fit lands at your feet
function giveItem(id,n=1){const k=packFits(id,n);if(k>0)addItem(id,k);if(k<n){dropItem(id,n-k,0);subtitle('Basket is full. '+itemName(id)+' is at your feet.','#ffaa66',2.5)}return k}
function dropItem(id,n,fling=1){
  const c=Math.cos(player.pitch)*.75,a=player.yaw+(fling?0:(Math.random()-.5)),x=player.x+Math.sin(a)*c,z=player.z+Math.cos(a)*c,free=!cellBlocked(...worldToCell(x,z)),X=free?x:player.x,Z=free?z:player.z,k=spawnPickup(X,Z,id,n,false),b=new THREE.Box3().setFromObject(k.mesh),s=b.getSize(V3()),q=b.getCenter(V3()).sub(k.mesh.position);
  k.mesh.traverse(o=>{if(o.isMesh)o.castShadow=true});k.phys=1;const p={k:'item',name:itemName(id),mass:clamp((BULK[id]||1)*n*.5,.3,9),shape:'box',snd:['bolts','pipe','battery','shells','rifleAmmo','emp'].includes(id)?'pipe':'bag',m:new THREE.Matrix4(),sc:k.mesh.scale.clone(),half:V3(Math.max(.03,s.x/2),Math.max(.03,s.y/2),Math.max(.03,s.z/2)),cy:q.y,mesh:k.mesh,item:k,at:[V3(X,fling?1.25:.6,Z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,a,0))]};
  k.body=p;const B=makeBody(p);B.velocity.set(Math.sin(a)*2.1*fling,.9,Math.cos(a)*2.1*fling);B.angularVelocity.set(Math.random()*4,Math.random()*4,Math.random()*4);write(p);return k}
// ================================ BASKET ======================================
const invUI={open:false,sel:null};
function inventoryItems(){const ids=new Set();for(const [id,n] of Object.entries(inv.counts))if(n>0)ids.add(id);for(const [id,v] of Object.entries(inv.owned))if(v&&ITEMS[id])ids.add(id);return [...ids]}
const itemName=id=>ITEMS[id]?.name||id;
const GEAR=['goldcrow','crowbar','wrench','shotgun','rifle','gatling','nvg','vest','boots'];
const Basket={bodies:[],gear:[],pick:null,hold:null,B:{x:.62,z:.42,h:.36},key:3.9,fill:.5,
  view(tall){return tall?{at:[0,.05,.62],dir:[0,1.35,.62],box:[[-.8,0,-.62],[.8,0,-.62],[-.8,0,1.95],[.8,0,1.95],[0,.9,-.5]]}:{at:[.56,.02,.06],dir:[-.02,1.5,.92],box:[[-.82,0,-.6],[1.98,0,-.6],[-.82,0,.7],[1.98,0,.7],[0,.75,-.5]]}},
  model(){
    if(this.m)return this.m;const p=joint(null),{x,z,h}=this.B,R=Mats.red,T=.1,bar=(a,b,r)=>rod(p,R,a,b,r,r,7);
    // tapered ribs, five rails, a waffle floor, two folded wire handles
    const out=y=>1+T*y/h*.9;for(let i=0;i<=22;i++){const u=-1+i/11;for(const s of [-1,1])bar([u*x,.012,s*z],[u*x*out(h),h,s*z*out(h)],.0062)}for(let i=1;i<15;i++){const u=-1+i/7.5;for(const s of [-1,1])bar([s*x,.012,u*z],[s*x*out(h),h,u*z*out(h)],.0062)}
    for(const [y,r] of [[.012,.011],[.10,.007],[.18,.007],[.26,.009],[h,.017]]){const X=x*out(y),Z=z*out(y);for(const s of [-1,1]){bar([-X,y,s*Z],[X,y,s*Z],r);bar([s*X,y,-Z],[s*X,y,Z],r);for(const t of [-1,1])egg(p,R,s*X,y,t*Z,r,r,r,8)}}
    for(let i=1;i<20;i++)bar([-x+i*x/10,.01,-z],[-x+i*x/10,.01,z],.0052);for(let i=1;i<14;i++)bar([-x,.012,-z+i*z/7],[x,.012,-z+i*z/7],.0052);
    for(const s of [-1,1]){const Z=s*z*1.1,q=s*(z+.30);line3(p,G.steel,[[-.33,h,Z],[-.33,h+.012,Z+s*.06],[-.30,h-.02,q-s*.05],[-.2,h-.05,q],[.2,h-.05,q],[.30,h-.02,q-s*.05],[.33,h+.012,Z+s*.06],[.33,h,Z]],.0085,70,8);rod(p,G.black,[-.13,h-.05,q],[.13,h-.05,q],.021,.021,16);for(const u of [-.33,.33])rounds(p,R,u,h-.01,Z,.06,.05,.05,.01)}
    const tag=decal(512,150,(c,w,h)=>{c.fillStyle='#e9e4d2';c.fillRect(0,0,w,h);c.fillStyle='#1c4f8f';c.fillRect(0,0,w,18);c.fillRect(0,h-18,w,18);c.font='bold 58px Arial';c.textAlign='center';c.fillText('PLEASE RETURN',w/2,78);c.font='26px Arial';c.fillStyle='#8f1d16';c.fillText('THIS BASKET KNOWS YOUR NAME',w/2,116);const r=mulberry32(3);for(let i=0;i<500;i++){c.fillStyle=`rgba(60,40,20,${r()*.2})`;c.fillRect(r()*w,r()*h,r()*9,2)}});
    const g=fuse(p);const plate=new THREE.Mesh(new THREE.PlaneGeometry(.42,.123),tag);plate.position.set(0,.2,z*out(.2)+.013);plate.rotation.x=.1;g.add(plate);
    const f=new THREE.Mesh(new THREE.BoxGeometry(9,.04,7),Mats.tile);f.position.y=-.022;f.receiveShadow=true;g.add(f);return this.m=g},
  open(){
    this.world=new CANNON.World({gravity:new CANNON.Vec3(0,-7.5,0),allowSleep:true});const w=this.world;w.solver.iterations=10;w.defaultContactMaterial.friction=.5;w.defaultContactMaterial.restitution=.05;w.defaultContactMaterial.contactEquationStiffness=1e7;
    const {x,z,h}=this.B,st=(a,b,c,X,Y,Z)=>{const B=new CANNON.Body({mass:0});B.addShape(new CANNON.Box(new CANNON.Vec3(a,b,c)));B.position.set(X,Y,Z);w.addBody(B)};st(2,.1,2,0,-.085,0);for(const s of [-1,1]){st(.2,1.4,2,s*(x+.21),1.3,0);st(2,1.4,.2,0,1.3,s*(z+.21))}
    this.bodies=[];this.gear=[];this.pick=this.hold=null;Table.open(this);Table.hub.add(this.model());this.stock();this.side()},
  leave(){for(const b of this.bodies)Table.hub.remove(b.g);this.bodies=[];this.world=null},
  piece(id,n,i=0){
    const {g,s}=sized(id,['portgen','converter','plate','leaper'].includes(id)?.72:1.04),h=V3(Math.max(.016,s.x/2),Math.max(.012,s.y/2),Math.max(.016,s.z/2)),B=new CANNON.Body({mass:.4+h.x*h.y*h.z*160,linearDamping:.12,angularDamping:.4,allowSleep:true,sleepSpeedLimit:.12,sleepTimeLimit:.5});B.addShape(new CANNON.Box(new CANNON.Vec3(h.x,h.y,h.z)));
    const r=Math.max(h.x,h.z);B.position.set((Math.random()*2-1)*Math.max(0,this.B.x-r),.34+i*.085,(Math.random()*2-1)*Math.max(0,this.B.z-r));B.quaternion.setFromEuler((Math.random()-.5)*.7,Math.random()*6.3,(Math.random()-.5)*.7);const b={id,n,g,h,B};Table.hub.add(g);this.world.addBody(B);this.bodies.push(b);return b},
  stock(){
    const L=[];for(const id of inventoryItems()){const n=inv.counts[id]||0;if(GEAR.includes(id)||n<1||id==='leaper'&&game.leaperInstalled)continue;const per=PACKED[id]||1,k=Math.min(5,Math.ceil(n/per));for(let i=0;i<k;i++)L.push([id,Math.floor(n/k)+(i<n%k?1:0)])}
    L.sort((a,b)=>(BULK[b[0]]||2)-(BULK[a[0]]||2));L.forEach(([id,n],i)=>this.piece(id,n,i));
    for(let i=0;i<110;i++)this.world.step(1/60);      // already settled when you look down
    // what you wear and swing lies next to it
    const own=GEAR.filter(id=>id==='wrench'?!inv.owned.goldcrow:id==='crowbar'?!inv.owned.goldcrow:id==='gatling'?inv.owned.rifle:inv.owned[id]);
    own.forEach((id,i)=>{const {g,s}=sized(id,1,!['vest','boots','nvg'].includes(id)),k=Math.min(1.35,(['vest','boots','nvg'].includes(id)?.34:.98)/Math.max(s.x,s.z)),t=Table.tall,big=!['vest','boots','nvg'].includes(id),j=own.slice(0,i).filter(q=>!['vest','boots','nvg'].includes(q)).length,m=own.slice(0,i).filter(q=>['vest','boots','nvg'].includes(q)).length;g.scale.setScalar(k);const y=s.y*k/2+.002;
      g.position.set(t?0:big?1.38:1.05+m*.36,y,t?big?.92+j*.19:1.75:big?-.42+j*.185:.62);if(t&&!big)g.position.x=-.42+m*.42;g.rotation.y=big?(i%2?.05:-.04):.2;Table.hub.add(g);this.gear.push({id,g,h:s.clone().multiplyScalar(k/2),gear:1,n:1,k})})},
  hit(){const [o,d]=Table.ray();let best=null,t=99;const look=(b,m)=>{const h=b.h;const q=boxHit(o,d,m,0,h,.012);if(q!==null&&q<t){t=q;best=b}};for(const b of [...this.bodies,...this.gear]){if(b===this.pick)continue;b.g.updateMatrix();const m=b.g.matrix.clone(),s=V3().setFromMatrixScale(m);m.scale(V3(1/s.x,1/s.y,1/s.z));look(b,m)}
    if(this.pick){this.pick.g.updateMatrix();const c=this.pick.g.position,v=c.clone().sub(o),l=v.dot(d);if(v.addScaledVector(d,-l).length()<.26)best=this.pick}return best},
  down(){const b=this.hit();this.press=b;if(b&&b!==this.pick&&!b.gear)Mix.play('rustle',.14,1.3)},
  move(){const p=Table.ptr;el('tablePad').style.cursor=this.hold?'grabbing':this.hover?'grab':'default';if(!p.down||!this.press)return;if(this.press===this.pick){this.spin=[p.dx*.011,p.dy*.011];return}
    if(!this.hold&&p.moved>7&&!this.press.gear){this.unpick();const b=this.hold=this.press;b.B.wakeUp();b.B.allowSleep=false;b.B.collisionFilterMask=0;Mix.play(BULK[b.id]>1?'pipe':'rustle',.2,1.15)}},
  up(){
    const b=this.hold;this.hold=null;if(b){const {x,z}=this.B,o=b.B.position,out=Math.abs(o.x)>x+.05||Math.abs(o.z)>z+.05;b.B.collisionFilterMask=-1;b.B.allowSleep=true;if(out)this.toss(b);else{b.B.velocity.set(0,-.4,0);b.B.position.x=clamp(o.x,-x+b.h.x*.7,x-b.h.x*.7);b.B.position.z=clamp(o.z,-z+b.h.z*.7,z-b.h.z*.7)}return}
    if(Table.ptr.moved<8){if(this.press&&this.press!==this.pick)this.look(this.press);else if(!this.press)this.unpick()}this.press=null},
  toss(b){const n=Math.min(b.n,inv.counts[b.id]||0);if(n>0){inv.counts[b.id]-=n;dropItem(b.id,n);refreshHotbar()}this.gone(b);Mix.play('slam',.22,1.2);this.note('Dropped '+(n>1?n+' × ':'')+itemName(b.id));this.side()},
  gone(b){if(this.pick===b)this.pick=null;Table.hub.remove(b.g);if(b.in!==false)this.world.removeBody(b.B);const i=this.bodies.indexOf(b);if(i>=0)this.bodies.splice(i,1);const t=el('tableTags').querySelector(`[data-k="${b.id}"]`);t?.remove()},
  look(b){this.unpick();this.pick=b;b.from=[b.g.position.clone(),b.g.quaternion.clone(),b.g.scale.x];b.t=0;b.rot=Table.cam.quaternion.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(.28,b.gear?.15:.55,0)));if(!b.gear){this.world.removeBody(b.B);b.in=false}this.spin=[0,0];invUI.sel=b.id;Mix.play('switch',.16,1.14);this.side()},
  unpick(){const b=this.pick;if(!b)return;this.pick=null;if(b.gear){b.g.position.copy(b.from[0]);b.g.quaternion.copy(b.from[1]);b.g.scale.setScalar(b.from[2])}else{b.g.scale.setScalar(1);const {x,z}=this.B;b.B.position.set(clamp(b.from[0].x,-x+b.h.x,x-b.h.x)||0,.55,clamp(b.from[0].z,-z+b.h.z,z-b.h.z)||0);b.B.velocity.set(0,0,0);b.B.angularVelocity.set(0,0,0);b.B.wakeUp();this.world.addBody(b.B);b.in=true}this.side()},
  note(t){el('packNote').textContent=t;clearTimeout(this.nt);this.nt=setTimeout(()=>el('packNote').textContent='',2600)},
  frame(dt){
    if(!Table.ptr.down)this.hover=this.hit();
    if(this.hold){const b=this.hold.B,p=Table.onPlane(.5),v=b.velocity;v.set(clamp((p.x-b.position.x)*14,-7,7),(.5-b.position.y)*12,clamp((p.z-b.position.z)*14,-7,7));b.angularVelocity.scale(.86,b.angularVelocity)}
    this.world.step(1/60,Math.min(dt,.05),3);for(const b of this.bodies){if(b.in===false)continue;const p=b.B.interpolatedPosition,q=b.B.interpolatedQuaternion;b.g.position.set(p.x,p.y,p.z);b.g.quaternion.set(q.x,q.y,q.z,q.w)}
    const b=this.pick;if(b){b.t=Math.min(1,b.t+dt*4.5);const e=1-(1-b.t)**3,c=Table.cam,f=V3(0,0,-1).applyQuaternion(c.quaternion),u=V3(0,1,0).applyQuaternion(c.quaternion),r=V3(1,0,0).applyQuaternion(c.quaternion),D=Table.tall?1.5:1.35,to=c.position.clone().addScaledVector(f,D).addScaledVector(u,Table.tall?.16:.02).addScaledVector(r,Table.tall?0:-.1),size=(b.gear?.27:.12)/Math.max(b.h.x,b.h.y,b.h.z)*b.from[2];
      if(Table.ptr.down&&this.press===b){const q=new THREE.Quaternion().setFromAxisAngle(u,this.spin[0]).multiply(new THREE.Quaternion().setFromAxisAngle(r,this.spin[1]));b.rot.premultiply(q);this.spin=[0,0]}else b.rot.premultiply(new THREE.Quaternion().setFromAxisAngle(u,dt*.7));
      b.g.position.lerpVectors(b.from[0],to,e);b.g.quaternion.slerpQuaternions(b.from[1],b.rot,e);b.g.scale.setScalar(b.from[2]+(Math.min(size,3)-b.from[2])*e)}
    const seen=new Set();for(const q of this.bodies){if(b||seen.has(q.id))continue;const n=inv.counts[q.id];if(n>1){seen.add(q.id);Table.tag(q.id,q.g.position.clone().add(V3(0,q.h.y,0)),'×'+n)}}
    const h=this.hover;if(h&&h!==b)Table.tag('hover',h.g.position.clone().add(V3(0,h.h.y+.12,0)),itemName(h.id),'name');for(const t of [...el('tableTags').children])if(t.seen!==Table.t)t.remove()},
  side(){
    const u=packUsed(),b=this.pick,id=b?.id;el('packBar').style.setProperty('--n',Math.min(1,u/ROOM));el('packBar').classList.toggle('full',u>ROOM*.92);el('packSpace').textContent=Math.ceil(u)+' of '+ROOM+' full';
    el('invPrevName').textContent=id?itemName(id)+((inv.counts[id]||0)>1?'  ×'+inv.counts[id]:''):'Your basket';
    const special={wrench:'A heavy shop wrench for close combat. Swap to the pry bar with X.',gatling:'Rotary conversion for the vault rifle. Shares the rifle magazine. Switch with X.',crowbar:'Break shutters and pry open doors. Right-click for a quick strike.'};
    el('invPrevDesc').textContent=id?special[id]||ITEM_DESC[id]||RECIPES.find(r=>r.out===id)?.desc||'Recovered equipment.':'Click something to look at it. Drag it out of the basket to drop it on the floor.';
    const A=el('packActions');A.replaceChildren();const act=(t,fn,main)=>{const a=document.createElement('button');a.textContent=t;if(main)a.className='main';a.onclick=fn;A.append(a)};
    if(id){if(SLOTS.includes(id)||['goldcrow','wrench','gatling','rifle','shotgun'].includes(id))act('Equip',()=>equipGear(id),1);
      if(id==='coffee'||id==='medkit')if(id==='coffee'||player.hp<CFG.hpMax)act(id==='coffee'?'Drink it':'Use it',()=>{inv.counts[id]--;if(id==='coffee'){player.stamina=Math.min(CFG.staminaMax,player.stamina+60);player.exhausted=false;addFear(-8)}else player.hp=Math.min(CFG.hpMax,player.hp+40);Mix.play('rustle',.32,1.13);refreshHotbar();b.n--;if(b.n<1){this.pick=null;this.gone(b)}this.side()},1);
      if(!b.gear){act(b.n>1?'Drop '+b.n:'Drop',()=>{this.pick=null;this.toss(b)});if((inv.counts[id]||0)>b.n)act('Drop all',()=>{this.pick=null;for(const q of this.bodies.filter(q=>q.id===id))this.toss(q)})}
      act('Put back',()=>this.unpick())}
    el('belt').replaceChildren(...SLOTS.map((slot,k)=>{const g=k===1?(activeGun()==='rifle'&&game.rotary?'gatling':activeGun()):k===0?(inv.owned.goldcrow?'goldcrow':Night.bar?'crowbar':'wrench'):slot,has=g&&(inv.owned[g]||g==='wrench'||g==='gatling'||inv.counts[g]>0),q=document.createElement('button');q.disabled=!has;q.title=g?itemName(g):'Empty';q.innerHTML='<small>'+(k+1)+'</small>'+(has?svgIcon(g,38):'');q.className=k===player.slot?'on':'';q.onclick=()=>equipGear(g);return q}))}
};
function openInventory(){if(Grab.on)Grab.end(false);clearInput();Mix.play('bag',.34,.88);document.exitPointerLock?.();invUI.open=true;game.paused=true;el('invOverlay').style.display='flex';el('toBench').onclick=()=>{closeInventory();openCraft()};Basket.open()}
function closeInventory(){Mix.play('bag',.23,1.26);Table.close();invUI.open=false;el('invOverlay').style.display='none';game.paused=false}
function equipGear(id){const gun=['rifle','gatling','shotgun'].includes(id);player.slot=gun?1:['crowbar','wrench','goldcrow'].includes(id)?0:SLOTS.indexOf(id);if(gun){game.rotary=id==='gatling';player.gunKind=game.rotary?'rifle':id}if(player.slot===0)setTool(id!=='wrench');Mix.play('reload',.25,1.38);refreshHotbar();closeInventory();lockView()}
// ================================ WORKBENCH ===================================
const SPOT=[[-.30,-.12],[.30,-.12],[-.80,-.10],[.80,-.10],[-1.06,.26],[1.06,.26],[-.98,.58],[.98,.58],[0,-.14],[-.55,.02],[.55,.02],[1.2,-.1]];
const bench={selected:0,timer:0,items:{},
  key:4.4,fill:.34,
  cols(){return Table.tall?4:6},
  view(tall){return tall?{at:[0,.36,.1],dir:[0,.62,1.5],box:[[-1.0,0,.78],[1.0,0,.78],[-1.0,1.86,-.55],[1.0,1.86,-.55]]}:{at:[0,.42,.05],dir:[0,.66,1.5],box:[[-1.30,0,.66],[1.30,0,.66],[-1.38,1.24,-.55],[1.38,1.24,-.55]]}},
  shell(){
    if(this.m)return this.m;const g=joint(null),top=new THREE.Mesh(new THREE.BoxGeometry(5,.09,1.5),Mats.bench);top.position.set(0,-.046,.18);const wall=new THREE.Mesh(new THREE.BoxGeometry(6,4,.05),Mats.wall);wall.position.set(0,1.2,-.60);
    const p=joint(null);rounds(p,Mats.bench,0,.012,.93,5,.10,.03,.006);block(p,G.steel,0,.035,-.545,5,.07,.012);
    // clutter that has always been here
    Gear.scan(p,'metal_tool_chest',.62,.18,-1.72,0,-.28);Gear.scan(p,'lubricant_spray',1.5,.4,-1.33,0,-.36);Gear.scan(p,'can_rusted',1.2,1,1.36,0,-.34);Gear.scan(p,'garden_gloves_01',1.2,-.5,1.62,0,.10);Gear.scan(p,'korean_fire_extinguisher_01',.9,.3,1.78,0,-.3);
    const f=fuse(p);for(const o of [top,wall]){o.receiveShadow=true;o.castShadow=true}g.add(top,wall,f);return this.m=g},
  card(i){
    const r=RECIPES[i];let late=null;const M=decal(480,320,(c,w,h)=>{const q=mulberry32(i*31+7);c.fillStyle='#e6dcc0';c.fillRect(0,0,w,h);c.strokeStyle='#8fb0c4';c.lineWidth=1.5;for(let y=88;y<h;y+=27){c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke()}c.strokeStyle='#c9564a';c.beginPath();c.moveTo(0,64);c.lineTo(w,64);c.stroke();
      c.fillStyle='#1d2330';c.font='40px Marker,"Arial Black",sans-serif';c.save();c.rotate(-.012);c.fillText(itemName(r.out).replace(/^(THE )/,''),20,50,w-40);c.restore();
      const im=new Image();im.src=iconAtlas[r.out]||'';late=[im,()=>c.drawImage(im,w-176,84,160,160)];if(im.complete&&im.naturalWidth){late[1]();late=null}c.fillStyle='#22304e';c.font='49px Scrawl,"Comic Sans MS",cursive';Object.entries(r.cost).forEach(([id,n],k)=>{c.save();c.translate(24,112+k*(Object.keys(r.cost).length>3?43:50));c.rotate((q()-.5)*.03);const t=n+'  '+itemName(id).toLowerCase();c.fillText(t,0,0,w-206);c.globalAlpha=.6;c.fillText(t,.8,.4,w-206);c.restore()});
      if(r.tier>1){c.save();c.translate(w-150,h-26);c.rotate(-.08);c.fillStyle='#a5261c';c.font='23px Marker,Arial';c.fillText('needs converter',-60,0);c.restore()}
      // grease, coffee, thumbs
      for(let k=0;k<5;k++){const x=q()*w,y=q()*h,s=14+q()*50,g=c.createRadialGradient(x,y,1,x,y,s);g.addColorStop(0,'rgba(120,84,30,.30)');g.addColorStop(.7,'rgba(120,84,30,.16)');g.addColorStop(1,'rgba(120,84,30,0)');c.fillStyle=g;c.beginPath();c.arc(x,y,s,0,7);c.fill()}
      if(q()<.5){c.strokeStyle='rgba(96,60,24,.35)';c.lineWidth=6;c.beginPath();c.arc(q()*w,q()*h,58,q()*6,5+q()*6);c.stroke()}for(let k=0;k<700;k++){c.fillStyle=`rgba(70,48,20,${q()*.16})`;c.fillRect(q()*w,q()*h,1+q()*3,1+q()*2)}const e=c.createLinearGradient(0,0,0,h);e.addColorStop(0,'rgba(90,60,20,.18)');e.addColorStop(.12,'rgba(0,0,0,0)');e.addColorStop(.9,'rgba(0,0,0,0)');e.addColorStop(1,'rgba(70,45,15,.25)');c.fillStyle=e;c.fillRect(0,0,w,h)},{roughness:.88});if(late)late[0].onload=()=>{late[1]();M.map.needsUpdate=true};return M},
  // a chalk line round the shadow of the real thing
  chalk(id,label){
    const key=id+'|'+label;this.ch=this.ch||{};if(this.ch[key])return this.ch[key];const {g,s}=sized(id,this.scale(id),this.lie(id)),W=Math.max(s.x,s.z)*1.34+.05,N=192,cam=new THREE.OrthographicCamera(-W/2,W/2,W/2,-W/2,.01,6);cam.position.set(0,3,0);cam.up.set(0,0,-1);cam.lookAt(0,0,0);const px=studioShot(g,cam,N,N,{pixels:true}),on=(x,y)=>x>=0&&y>=0&&x<N&&y<N&&px[(y*N+x)*4+3]>60;
    const S=512,map=graphic(S,S,c=>{const k=S/N,q=mulberry32(key.length*97+id.charCodeAt(0));c.fillStyle='#fff';for(let y=-8;y<N+8;y++)for(let x=-8;x<N+8;x++){if(on(x,y))continue;let d=99;for(let a=-5;a<=5;a++)for(let b=-5;b<=5;b++)if(on(x+a,y+b))d=Math.min(d,Math.hypot(a,b));if(d<2.2||d>4.9)continue;for(let n=0;n<4;n++){c.globalAlpha=q()*.62;const z=1+q()*2.4;c.fillRect((x+q())*k,(y+q())*k,z,z)}}c.globalAlpha=.9;c.font='34px Marker,Arial';c.textAlign='center';if(label)c.fillText(label,S/2,S-14,S-20);c.globalAlpha=1;c.globalCompositeOperation='destination-out';for(let n=0;n<2600;n++){c.globalAlpha=q()*.5;c.fillRect(q()*S,q()*S,2,2)}});
    map.dispose=()=>{};const m=new THREE.MeshBasicMaterial({map,transparent:true,opacity:.85,depthWrite:false});m.color.setRGB(.86,.84,.78);fixedAssets.add(m);fixedAssets.add(map);return this.ch[key]={m,W,y:s.y/2}},
  scale(id){return {portgen:.8,converter:.8,plate:.8,leaper:.95,fence:1,shotgun:1,goldcrow:1}[id]||1.25},
  lie(id){return ['shotgun','goldcrow','rifle','pipe','handle'].includes(id)},
  open(){Table.open(this);const h=Table.hub;h.add(this.shell());this.cards=[];const n=this.cols(),pg=new THREE.PlaneGeometry(.425,.283);
    this.pins=this.pins||[G.green,G.yellow,G.red].map(m=>{const p=joint(null);lathe(p,m,[[0,0],[.013,0],[.012,.006],[.007,.012],[.007,.022],[.013,.028],[.012,.034],[0,.036]],16);const f=fuse(p);f.rotation.x=Math.PI/2;return f});
    RECIPES.forEach((r,i)=>{const row=Math.floor(i/n),k=Math.min(n,RECIPES.length-row*n),q=mulberry32(i*13+5),m=this.items['c'+i]??=this.card(i),g=joint(h,(i%n-(k-1)/2)*.462+(q()-.5)*.02,(Table.tall?1.66:1.07)-row*.315+(q()-.5)*.018,-.57);g.rotation.z=(q()-.5)*.09;const c=new THREE.Mesh(pg,m);c.castShadow=true;c.receiveShadow=true;c.rotation.x=-.05;c.position.z=.006;const pin=joint(g,0,.122,.008);g.add(c);this.cards.push({i,g,c,pin,z:g.position.z,s:1})});
    this.parts=[];this.run=null;this.out=null;this.choose(this.selected,true)},
  leave(){this.run=null;this.out=null},
  choose(i,quiet){if(this.run)return;this.selected=i;const h=Table.hub,r=RECIPES[i];for(const p of this.parts){h.remove(p.o);p.g&&h.remove(p.g)}if(this.out){h.remove(this.out.g);this.out=null}if(this.mark)h.remove(this.mark);this.parts=[];if(!quiet)Mix.play('rustle',.3,1.25);
    let s=0;const list=Object.entries(r.cost).flatMap(([id,n])=>{const k=Math.min(n,PACKED[id]?Math.ceil(n/PACKED[id]):3);return [...Array(k)].map((_,j)=>({id,need:Math.floor(n/k)+(j<n%k?1:0)}))}),used={};
    const lay=(ch,x,z,a)=>{const o=new THREE.Mesh(new THREE.PlaneGeometry(ch.W,ch.W),ch.m);o.rotation.set(-Math.PI/2,0,a);o.position.set(x,.003,z);h.add(o);return o};
    for(const q of list){const [x,z]=SPOT[s++%SPOT.length],a=(s*1.7%1-.5)*.5,have=(used[q.id]=(used[q.id]||0)+q.need)<=(inv.counts[q.id]||0)||cheats.instaCraft,ch=this.chalk(q.id,itemName(q.id).split(' ').at(-1).toLowerCase()+(q.need>1?' x'+q.need:'')),p={id:q.id,x,z,a,have,o:lay(ch,x,z,a)};if(have){const {g}=sized(q.id,this.scale(q.id),this.lie(q.id));g.position.set(x,ch.y+.004,z);g.rotation.y=a;h.add(g);p.g=g;p.t=quiet?1:0;p.y=ch.y+.004}this.parts.push(p)}
    const c=this.chalk(r.out,'');this.mark=lay(c,0,.36,0);this.side()},
  hit(){const [o,d]=Table.ray();let best=null,t=99;for(const c of this.cards){c.g.updateMatrix();const q=boxHit(o,d,c.g.matrix,0,V3(.212,.141,.012),0);if(q!==null&&q<t){t=q;best=c}}return best},
  down(){this.press=this.hit();if(this.out&&!this.press)this.turn=1},
  move(){el('tablePad').style.cursor=this.hover?'pointer':this.out?'grab':'default';if(Table.ptr.down&&this.turn&&this.out)this.out.a+=Table.ptr.dx*.012},
  up(){this.turn=0;const c=this.hit();if(c&&c===this.press&&Table.ptr.moved<9)this.choose(c.i);this.press=null},
  build(){
    const r=RECIPES[this.selected];if(this.run||benchState(r))return;if(this.out)this.choose(this.selected,true);const fast=cheats.instaCraft;this.run={t:0,r,i:0,T:fast?.5:1.25+this.parts.length*.13,fast};Mix.play('reload',.25,.91);
    if(!this.hands){const g=this.hands=joint(null);g.l=joint(g);g.r=joint(g);gripHand(g.l,'cup',[0,0,0],[.25,1,-.12],[-.42,.30,1],{left:true,s:1.5});gripHand(g.r,'cup',[0,0,0],[-.25,1,-.12],[.42,.30,1],{s:1.5});g.traverse(o=>{if(o.isMesh)o.castShadow=true})}Table.hub.add(this.hands);this.side()},
  frame(dt){
    if(!Table.ptr.down)this.hover=this.hit();const R=this.run;
    for(const c of this.cards){const sel=c.i===this.selected,hot=c===this.hover||sel,k=Math.min(1,dt*12);c.g.position.z+=((hot?c.z+.045:c.z)-c.g.position.z)*k;c.s+=((sel?1.12:hot?1.05:1)-c.s)*k;c.g.scale.setScalar(c.s)}
    for(const p of this.parts)if(p.g&&p.t<1&&!R){p.t=Math.min(1,p.t+dt*4);p.g.position.y=p.y+(1-p.t)**2*.35}
    if(R){R.t+=dt;const n=this.parts.length,s0=R.fast?.05:.34,span=R.T-s0-.12,C=V3(0,.07,.34);
      this.parts.forEach((p,i)=>{if(!p.g)return;const u=clamp((R.t-s0-i/n*span*.75)/(span*.32),0,1),e=u*u*(3-2*u);p.g.position.set(p.x+(C.x-p.x)*e,p.y+Math.sin(e*Math.PI)*.22+(C.y-p.y)*e,p.z+(C.z-p.z)*e);p.g.rotation.y=p.a+e*2.4;p.g.scale.setScalar(1-e*.35);if(u>=1&&!p.in){p.in=1;Mix.play(['pipe','reload','rustle'][i%3],.3,1.1+Math.random()*.4);R.jolt=1}});
      R.jolt=(R.jolt||0)*Math.exp(-dt*9);const a=clamp(R.t/s0,0,1),b=clamp((R.t-R.T-.05)/.35,0,1),k=(1-(1-a)**2)*(1-b*b),w=Math.sin(R.t*23)*.016+R.jolt*.03;this.hands.l.position.set(-.21+w-(1-k)*.35,.10+Math.sin(R.t*17)*.012+R.jolt*.02,.44+(1-k)*1.15);this.hands.r.position.set(.21-w+(1-k)*.35,.10+Math.cos(R.t*19)*.012-R.jolt*.02,.46+(1-k)*1.15);
      const {d}=studio;d.intensity=this.key*(1+(R.t>R.T-.22&&R.t<R.T?Math.random()*.9:0));if(R.t>R.T-.22&&!R.arc){R.arc=1;Mix.play('arc',.27,1.56)}
      if(R.t>=R.T&&!R.done){R.done=1;for(const p of this.parts)if(p.g)Table.hub.remove(p.g);craft(R.r);Mix.play('scan',.31,1.22);Mix.play('slam',.25,1.3);const {g,s}=sized(R.r.out,this.scale(R.r.out)*1.12,this.lie(R.r.out));Table.hub.add(g);this.out={g,t:0,a:0,y:s.y/2*1.05};d.intensity=this.key}
      if(R.t>R.T+.42){this.run=null;Table.hub.remove(this.hands);this.side(true)}}
    if(this.out){const o=this.out;o.t+=dt;const e=Math.min(1,o.t*3),pop=1+Math.sin(Math.min(1,o.t*5)*Math.PI)*.1;if(!this.turn&&o.t>.7)o.a+=dt*.5;o.g.position.set(0,o.y+.004+(1-(1-e)**2)*.10,.34);o.g.rotation.y=o.a;o.g.scale.setScalar(pop)}
    const h=this.hover;if(h&&h.i!==this.selected)Table.tag('card',h.g.position.clone().add(V3(0,-.185,.05)),benchState(RECIPES[h.i])||'Ready to build','name');for(const t of [...el('tableTags').children])if(t.seen!==Table.t)t.remove()},
  side(done){
    const r=RECIPES[this.selected],off=benchState(r),T=game.craftTier>=2;el('craftTier').textContent=T?'Industrial forge running':'Field repairs only';el('partName').textContent=itemName(r.out)+(r.n>1?' ×'+r.n:'');el('partDesc').textContent=r.desc;
    el('needs').replaceChildren(...Object.entries(r.cost).map(([id,n])=>{const have=inv.counts[id]||0,d=document.createElement('div');d.className=have>=n?'enough':'short';d.innerHTML=svgIcon(id,22)+'<span></span><b></b>';d.children[1].textContent=itemName(id);d.children[2].textContent=have+' / '+n;return d}));
    const a=el('assemble');a.disabled=!!off||!!this.run;a.textContent=this.run?'Building':done&&off?'Built':off||(done?'Build another':'Build it');a.onclick=()=>this.build();
    this.cards?.forEach(c=>{const q=benchState(RECIPES[c.i]),k=!q?0:q==='Requires converter'?2:1;if(c.k!==k){c.k=k;c.pin.clear();c.pin.add(this.pins[k].clone())}})}
};
function openCraft(){if(Grab.on)Grab.end(false);game.paused=true;clearInput();document.exitPointerLock?.();el('craftOverlay').style.display='flex';Mix.play('bag',.27,.8);bench.open()}
function benchStop(){Table.close()}
