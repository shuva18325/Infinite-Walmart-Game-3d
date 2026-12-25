// ================================ PHYSICS =====================================
// Loose things are real rigid bodies (cannon-es, MIT). They sleep as part of the instanced set
// dressing until something touches them; then the same instance is driven by a body.
const KIND={cardboard_box_01:[4,'box','Cardboard box','bag'],plastic_crate_02:[3,'box','Plastic crate','bag'],wooden_crate_02:[14,'box','Wooden crate','slam'],Barrel_01:[22,'cyl','Barrel','pipe'],barrel_03:[20,'cyl','Oil drum','pipe'],trashbag:[5,'box','Bin bag','rustle'],
  trashcan:[7,'cyl','Trash can','pipe'],metal_trash_can:[14,'box','Steel bin','pipe'],can_rusted:[.4,'cyl','Rusted can','pipe'],SchoolChair_01:[6,'box','School chair','pipe'],plastic_monobloc_chair_01:[4,'box','Plastic chair','slam'],WetFloorSign_01:[1.5,'box','Wet floor sign','slam'],
  boombox:[3,'box','Boombox','slam'],Television_01:[10,'box','Television','slam'],metal_jerrycan:[5,'box','Jerrycan','pipe'],metal_jerrycan_green:[5,'box','Jerrycan','pipe'],metal_tool_chest:[18,'box','Tool chest','pipe'],wheelchair_01:[14,'box','Wheelchair','cart'],korean_fire_extinguisher_01:[6,'cyl','Fire extinguisher','pipe'],
  cement_bag:[25,'box','Cement bag','bag'],hand_truck:[12,'box','Hand truck','pipe'],old_military_crate:[15,'box','Army crate','slam'],lubricant_spray:[.4,'cyl','Spray can','pipe'],vintage_microwave:[12,'box','Microwave','slam'],CashRegister_01:[11,'box','Cash register','pipe'],ammo_box:[4,'box','Ammo box','pipe']};
// clusters that also hold things nailed to the floor: their solid parts as [x,y,z, half x,y,z]
const NAILED={pallet:[[0,.07,0,.6,.07,.51]],rack:[[0,.09,0,.5,.02,.33],[0,.65,0,.5,.02,.33],[0,1.21,0,.5,.02,.33]],table:[[0,.74,0,.6,.02,.6],[0,.37,0,.06,.36,.06]],cart:[[0,.18,0,.78,.17,.5]],tools:[],lounge:[[0,.2,.15,.52,.2,.52],[0,.35,-1.05,.9,.35,.4],[0,.35,1.35,.9,.35,.4]],flood:[[0,.9,0,.3,.9,.4]],statue:[],bust:[],plants:[],barrier:[]};
const PACK_KG={soda:1.3,can:.45,jug:3,spray:.6,salt:.7,carton:1.1,bag:.5,box:.4};
const Phys={w:null,list:[],loose:[],cells:new Map(),owner:new Map(),carts:[],goods:null,flow:0,
  reset(){this.list.length=this.loose.length=this.carts.length=0;this.cells.clear();this.owner.clear();this.goods=null;this.quiet=0;Grab.p=Grab.rag=null;player.carrying=null;
    const W=this.w=new CANNON.World({gravity:new CANNON.Vec3(0,-12,0),allowSleep:true});W.broadphase=new CANNON.SAPBroadphase(W);W.solver.iterations=9;W.defaultContactMaterial.friction=.42;W.defaultContactMaterial.restitution=.12;W.defaultContactMaterial.contactEquationStiffness=2e7;W.defaultContactMaterial.contactEquationRelaxation=4;
    this.wheel=new CANNON.Material('wheel');this.solid=new CANNON.Material('solid');W.addContactMaterial(new CANNON.ContactMaterial(this.wheel,this.solid,{friction:0,restitution:.18}));
    const f=new CANNON.Body({mass:0,material:this.solid});f.addShape(new CANNON.Plane());f.quaternion.setFromEuler(-Math.PI/2,0,0);W.addBody(f)}};
const _pm=new THREE.Matrix4(),_pi=new THREE.Matrix4(),_pq=new THREE.Quaternion(),_pv=new THREE.Vector3(),_pw=new THREE.Vector3(),_ps=new THREE.Vector3();
// ---- registry ------------------------------------------------------------------
function clusterOf(name,x,z,a){return {name,x,z,a:a||0,cells:[],items:[],open:false,free:!NAILED[name]}}
for(const k in CLUSTER){const f=CLUSTER[k];CLUSTER[k]=(x,z,r,a)=>{const top=place.cl;place.cl=top||clusterOf(k,x,z,a);try{f(x,z,r,a)}finally{place.cl=top}}}
function looseAdd(k,m,s,parts,cl){const d=PROPS[k].d,K=KIND[k],p={k,name:K[2],mass:K[0]*Math.min(1.6,s**1.5),shape:K[1],snd:K[3],m,sc:V3(s,s,s),half:V3(d[0]*s/2,d[1]*s/2,d[2]*s/2),cy:d[1]*s/2,parts,cl};Phys.loose.push(p);if(cl){cl.items.push(p);for(const c of cl.cells)Phys.owner.set(c,cl)}return p}
function originToBody(p){p.m.decompose(_pv,_pq,_ps);const c=V3(0,p.cy,0).applyQuaternion(_pq).add(_pv);return [c,_pq.clone()]}
function clusterWake(cl){
  if(cl.open)return;cl.open=true;
  for(const c of cl.cells){Phys.owner.delete(c);const s=Phys.cells.get(c);if(s){Phys.w.removeBody(s);Phys.cells.delete(c)}cl.free?grid[c]=G_WALK:cl.shell=1}
  if(!cl.free){for(const c of cl.cells)Phys.owner.set(c,cl);const co=Math.cos(cl.a),si=Math.sin(cl.a);for(const [u,y,v,a,b,c] of NAILED[cl.name]||[]){const B=new CANNON.Body({mass:0,material:Phys.solid});B.addShape(new CANNON.Box(new CANNON.Vec3(a,b,c)));B.position.set(cl.x+u*co+v*si,y,cl.z-u*si+v*co);B.quaternion.setFromEuler(0,cl.a,0);Phys.w.addBody(B)}}
  for(const p of cl.items)if(!p.body){const b=makeBody(p);p.calm=.7}
  if(cl.free)Phys.flow=.1;
}
function makeBody(p){
  if(p.body)return p.body;const i=Phys.loose.indexOf(p);if(i>=0)Phys.loose.splice(i,1);
  const [c,q]=p.at||originToBody(p),h=p.half,b=new CANNON.Body({mass:p.mass,material:p.cart?Phys.wheel:Phys.solid,linearDamping:.04,angularDamping:p.shape==='cyl'?.16:.28,allowSleep:true,sleepSpeedLimit:.22,sleepTimeLimit:.55});
  if(p.cart){const [x,y,z]=[h.x,h.y,h.z],add=(a,b2,c2,u,v,w)=>b.addShape(new CANNON.Box(new CANNON.Vec3(a,b2,c2)),new CANNON.Vec3(u,v,w));add(x*.92,.02,z*.8,0,-.06,.08);for(const s of [-1,1])add(.02,y*.42,z*.8,s*x*.92,y*.42,.08);add(x*.92,y*.42,.02,0,y*.42,z*.86);add(x*.92,y*.42,.02,0,y*.42,-z*.66);add(x*.7,y*.42,z*.6,0,-y*.56,0);b.angularFactor.set(0,1,0);b.linearDamping=0}
  else b.addShape(p.shape==='cyl'?new CANNON.Cylinder((h.x+h.z)/2*.97,(h.x+h.z)/2*.97,h.y*1.96,p.mass<2?8:12):new CANNON.Box(new CANNON.Vec3(h.x*.96,h.y*.98,h.z*.96)));
  b.position.set(c.x,c.y,c.z);b.quaternion.set(q.x,q.y,q.z,q.w);b.prop=p;p.body=b;p.at=null;p.t=0;b.addEventListener('collide',e=>thud(p,e));Phys.w.addBody(b);Phys.list.push(p);
  for(const [im] of p.parts||[])im.frustumCulled=false;
  if(Phys.list.length>84)trim();return b;
}
function retire(p){if(!p.body)return;Phys.w.removeBody(p.body);const i=Phys.list.indexOf(p);if(i>=0)Phys.list.splice(i,1);p.body=null}
function trim(){let far=null,d=0;for(const p of Phys.list)if(p.body.sleepState===2&&!p.b&&!p.cart&&p!==Grab.p&&!p.item){const q=dist2d(p.body.position.x,p.body.position.z,player.x,player.z);if(q>d){d=q;far=p}}if(far){retire(far);far.cl=null;Phys.loose.push(far)}}
function write(p){                          // body -> whatever draws it
  const b=p.body,c=b.interpolatedPosition,q=b.interpolatedQuaternion;_pq.set(q.x,q.y,q.z,q.w);_pv.set(0,-p.cy,0).applyQuaternion(_pq);_pv.x+=c.x;_pv.y+=c.y;_pv.z+=c.z;p.x=c.x;p.z=c.z;
  if(p.mesh){p.mesh.position.copy(_pv);p.mesh.quaternion.copy(_pq)}
  p.m.compose(_pv,_pq,p.sc);for(const [im,i] of p.parts||[]){im.setMatrixAt(i,p.m);im.instanceMatrix.needsUpdate=true}
  if(p.b){const [x,z]=worldToCell(c.x,c.z);Object.assign(p.b,{cx:x,cz:z,x:c.x,z:c.z})}
  if(p.mann){p.mann.x=c.x;p.mann.z=c.z}
  if(p.item){p.item.x=p.item.it.x=c.x;p.item.z=p.item.it.z=c.z}
}
// ---- the walls, only where something is moving ------------------------------------
function cellTop(i){const g=grid[i];if(g===G_WALL)return 5.2;if(g===G_BARR)return safetyDoor?.key.has(i)?5:1.45;const t=Vol.top[i];return g===G_SHELF?(t>.15?Math.min(t,3.2):2.5):t>.15?Math.min(t,2.2):1}
function walls(){
  for(const p of Phys.list){const b=p.body;if(b.sleepState===2)continue;const r=Math.ceil(Math.max(p.half.x,p.half.z)+.3+b.velocity.length()*.05),[cx,cz]=worldToCell(b.position.x,b.position.z);
    for(let i=cx-r;i<=cx+r;i++)for(let j=cz-r;j<=cz+r;j++){if(i<0||j<0||i>=GRID_W||j>=GRID_D)continue;const k=gi(i,j),g=grid[k],own=Phys.owner.get(k),want=g!==G_WALK&&!own?.open,s=Phys.cells.get(k);
      if(s&&(!want||s.g!==g)){Phys.w.removeBody(s);Phys.cells.delete(k)}
      if(want&&(!s||s.g!==g)){const h=cellTop(k),B=new CANNON.Body({mass:0,material:Phys.solid}),[x,z]=cellToWorld(i,j);B.addShape(new CANNON.Box(new CANNON.Vec3(.5,h/2,.5)));B.position.set(x,h/2,z);B.g=g;B.cell=k;Phys.w.addBody(B);Phys.cells.set(k,B)}}}
}
// ---- impacts: sound for you, noise for them, and shelves that let go -----------------
function thud(p,e){
  const v=Math.abs(e.contact.getImpactVelocityAlongNormal()),o=e.body;if(v<1.1||p.calm>0)return;const now=game.time;if(now-(p.last||-9)<.16)return;p.last=now;const b=p.body,x=b.position.x,z=b.position.z,own=o.cell!==undefined&&Phys.owner.get(o.cell);
  if(own&&!own.open&&v*Math.sqrt(p.mass)>4)Phys.todo.push(()=>clusterWake(own));
  if(o.cell!==undefined&&grid[o.cell]===G_SHELF&&Phys.goods&&v>3.6&&p.hot>0){const at=V3(x,b.position.y,z),d=V3(b.velocity.x,0,b.velocity.z).normalize();Phys.todo.push(()=>spill(at,2+Math.min(7,v*Math.sqrt(p.mass)*.35|0),d,1.2))}
  const far=dist2d(x,z,player.x,player.z);if(far<26){const small=p.mass<2;Mix.play(p.snd,clamp(v*.045*(small?.8:1.2),.04,.5),(small?1.5:p.mass>15?.72:1)*(.92+Math.random()*.16),{x,z})}
  if(v>1.8)emitNoise(x,z,clamp(v*1.5*p.mass**.22+(p.snd==='pipe'?4:0),3,26),clamp(v*.09,.2,.8),'thud');
}
Phys.todo=[];
// ---- goods on the shelves ----------------------------------------------------------
function stockIndex(out){
  const G=Phys.goods=new Map(),mats=goods(),far=new Map(Night.decals.map(d=>[d.near,d.far]));
  for(const [id,im] of Object.entries(out)){const t=mats.indexOf(im.material);if(t<0)continue;const A=im.instanceMatrix.array;for(let i=0;i<im.count;i++){const x=A[i*16+12],z=A[i*16+14],k=gi(...worldToCell(x,z));let L=G.get(k);if(!L)G.set(k,L=[]);L.push({im,i,t,far:far.get(im),x,y:A[i*16+13],z,h:Math.hypot(A[i*16+4],A[i*16+5],A[i*16+6])})}}
}
function goodsNear(x,y,z,r){const L=[],[a,b]=worldToCell(x,z),n=Math.ceil(r);for(let i=a-n;i<=a+n;i++)for(let j=b-n;j<=b+n;j++)for(const g of Phys.goods?.get(gi(i,j))||[]){const box=GOODS[g.t][0]==='box',d=Math.hypot(g.x-x,(box?g.y:g.y+g.h/2)-y,g.z-z);if(d<r){g.d=d;L.push(g)}}return L}
function goodsTake(g){
  const L=Phys.goods.get(gi(...worldToCell(g.x,g.z))),n=L.indexOf(g);if(n<0)return null;L.splice(n,1);const m=new THREE.Matrix4();g.im.getMatrixAt(g.i,m);m.decompose(_pv,_pq,_ps);const G=GOODS[g.t],s=_ps.clone(),box=G[0]==='box';
  if(g.far){g.far.setMatrixAt(g.i,_pm.makeScale(0,0,0));g.far.instanceMatrix.needsUpdate=true}g.im.visible=true;
  const p={k:'goods',name:(G[5]+' '+G[6]).toLowerCase().replace(/(^|\s)\w/g,c=>c.toUpperCase()),mass:PACK_KG[G[0]],shape:['box','carton','bag'].includes(G[0])?'box':'cyl',snd:{box:'bag',bag:'rustle',carton:'bag',can:'pipe',spray:'pipe'}[G[0]]||'slam',m,sc:s,half:V3(s.x/2,s.y/2,s.z/2),cy:box?0:s.y/2,parts:[[g.im,g.i]],decal:g.im};
  const D=Night.decals.find(d=>d.near===g.im);if(D)D.keep=1;return p;
}
function spill(at,n,dir,power){
  if(!Phys.goods)return 0;const L=goodsNear(at.x,at.y,at.z,1.5).sort((a,b)=>a.d-b.d+(Math.random()-.5)*.35).slice(0,n);let c=0;
  for(const g of L){const p=goodsTake(g);if(!p)continue;const b=makeBody(p),k=power*(.7+Math.random()*.9);b.velocity.set(-dir.x*k*1.5+(Math.random()-.5)*1.4,.5+Math.random()*1.5*power,-dir.z*k*1.5+(Math.random()-.5)*1.4);b.angularVelocity.set((Math.random()-.5)*9,(Math.random()-.5)*9,(Math.random()-.5)*9);
    // step clear of the shelf it was standing in
    const [cx,cz]=worldToCell(g.x,g.z);for(let q=.1;q<1.4;q+=.1){const X=g.x-dir.x*q,Z=g.z-dir.z*q;if(!cellSolid(...worldToCell(X,Z))){b.position.x=X-dir.x*.12;b.position.z=Z-dir.z*.12;break}}b.previousPosition.copy(b.position);b.interpolatedPosition.copy(b.position);p.hot=0;c++}
  if(c>2){Mix.play('bag',.34,.8,{x:at.x,z:at.z});emitNoise(at.x,at.z,9+c,.4,'spill')}return c;
}
// ---- carts ---------------------------------------------------------------------------
function looseCart(x,z,a,v=0,mesh){
  const m=mesh||wireCart();if(!mesh){m.scale.setScalar(1.25);world.add(m)}else world.attach(m);m.traverse(o=>{if(o.isMesh)o.castShadow=true});
  if(!Phys.cd){const t=wireCart();t.scale.setScalar(1.25);t.updateMatrixWorld(true);const s=new THREE.Box3().setFromObject(t);Phys.cd=[s.getSize(V3()),s.getCenter(V3())]}
  const [d]=Phys.cd,p={k:'cart',cart:1,name:'Shopping cart',mass:19,shape:'cart',snd:'cart',m:new THREE.Matrix4(),sc:V3(1,1,1),half:V3(d.x/2,d.y/2,d.z/2),cy:d.y/2,mesh:m,at:[V3(x,d.y/2+.01,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,a,0))]};
  const b=makeBody(p);b.velocity.set(Math.sin(a)*v,0,Math.cos(a)*v);p.hot=v?2:0;Phys.carts.push(p);if(Phys.carts.length>14){const old=Phys.carts.shift();retire(old);world.remove(old.mesh)}write(p);return p;
}
function cartFrame(p,dt){
  const b=p.body;if(b.sleepState===2)return;const q=b.quaternion,yaw=2*Math.atan2(q.y,q.w),fx=Math.sin(yaw),fz=Math.cos(yaw),v=b.velocity;let f=v.x*fx+v.z*fz,s=v.x*fz-v.z*fx;if(p!==Grab.p){f*=Math.exp(-dt*.42);s*=Math.exp(-dt*5);b.angularVelocity.y*=Math.exp(-dt*2.2)}v.x=f*fx+s*fz;v.z=f*fz-s*fx;
  const sp=Math.hypot(v.x,v.z);p.vx=v.x;p.vz=v.z;if(sp>1.6){p.roll=(p.roll||0)-dt;if(p.roll<=0){p.roll=.45;emitNoise(b.position.x,b.position.z,4+sp*2.2,.35,'cart')}}if(sp>2.4)p.hot=Math.max(p.hot||0,.3);
}
// ---- what is under the crosshair --------------------------------------------------------
const eyeRay=()=>{const c=Math.cos(player.pitch);return [V3(player.x,camera.position.y,player.z),V3(Math.sin(player.yaw)*c,Math.sin(player.pitch),Math.cos(player.yaw)*c)]};
function boxHit(o,d,m,cy,h,pad=.03){_pm.copy(m);_pm.decompose(_pv,_pq,_ps);_pv.add(_pw.set(0,cy,0).applyQuaternion(_pq));_pq.invert();const a=o.clone().sub(_pv).applyQuaternion(_pq),b=d.clone().applyQuaternion(_pq);let t0=0,t1=99;
  for(const k of ['x','y','z']){const H=h[k]+pad;if(Math.abs(b[k])<1e-6){if(Math.abs(a[k])>H)return null;continue}let u=(-H-a[k])/b[k],v=(H-a[k])/b[k];if(u>v)[u,v]=[v,u];t0=Math.max(t0,u);t1=Math.min(t1,v);if(t0>t1)return null}return t0}
function solidDist(o,d,max){for(let t=.1;t<max;t+=.1){const x=o.x+d.x*t,z=o.z+d.z*t,k=gi(...worldToCell(x,z));if(grid[k]===G_WALL&&o.y+d.y*t<5)return t}return max}
function pick(max,what={}){
  const [o,d]=eyeRay();let best=null,bt=Math.min(max,solidDist(o,d,max));const near=(x,z)=>dist2d(x,z,player.x,player.z)<max+1.2,put=(t,h)=>{if(t!==null&&t<bt){bt=t;best={...h,t}}};
  for(const p of Phys.list){if(p===Grab.p||!near(p.body.position.x,p.body.position.z))continue;if(p.cart)p.m.compose(_pv.set(p.x,0,p.z),_pq.set(p.body.quaternion.x,p.body.quaternion.y,p.body.quaternion.z,p.body.quaternion.w),p.sc);put(boxHit(o,d,p.m,p.cy,p.half),{p})}
  for(const p of Phys.loose){const e=p.m.elements;if(near(e[12],e[14]))put(boxHit(o,d,p.m,p.cy,p.half,p.mass<2?.07:.03),{p})}
  for(const b of barricades)if(b.grabbable&&!b.welded&&!b.p&&near(b.x,b.z)){b.mesh.updateMatrix();put(boxHit(o,d,b.mesh.matrix,0,V3(.7,.7,.7)),{b})}
  for(const m of mannequins)if(!m.p&&near(m.x,m.z)){m.g.updateMatrix();put(boxHit(o,d,m.g.matrix,.9,V3(.3,.9,.24)),{m})}
  for(const c of Fallen)if(c.rag)for(const [i,q] of c.rag.p.entries()){_pv.copy(q).sub(o);const t=_pv.dot(d);if(t<0||t>bt)continue;if(_pv.addScaledVector(d,-t).length()<.21)put(t-.05,{rag:c,i})}
  if(Phys.goods&&what.goods!==false){for(let t=.3;t<bt;t+=.09){const x=o.x+d.x*t,y=o.y+d.y*t,z=o.z+d.z*t,L=goodsNear(x,y,z,.13);if(L.length){L.sort((a,b)=>a.d-b.d);put(t,{g:L[0]});break}}}
  return best;
}
// make whatever was picked into a live prop
function live(h){
  if(h.p){if(!h.p.body){h.p.cl&&!h.p.cl.open?clusterWake(h.p.cl):makeBody(h.p)}return h.p}
  if(h.g){const p=goodsTake(h.g);if(p)makeBody(p);return p}
  if(h.b){const b=h.b;b.mesh.updateMatrix();if(grid[gi(b.cx,b.cz)]===G_PROPS){grid[gi(b.cx,b.cz)]=G_WALK;Phys.flow=.1}const p={k:'crate',name:'Crate',mass:32,shape:'box',snd:'slam',m:b.mesh.matrix.clone(),sc:V3(1,1,1),half:V3(.69,.69,.69),cy:0,mesh:b.mesh,b};b.p=p;makeBody(p);return p}
  if(h.m){const m=h.m;m.g.updateMatrix();const p={k:'mannequin',name:'Mannequin',mass:11,shape:'box',snd:'slam',m:m.g.matrix.clone(),sc:V3(1,1,1),half:V3(.24,.88,.17),cy:.9,mesh:m.g,mann:m};m.p=p;makeBody(p);return p}
}
// ---- the hand of god -----------------------------------------------------------------------
const Grab={p:null,rag:null,i:0,dist:1.3,yaw:0,q:null,key:false,t:0,lost:0,
  get on(){return !!(this.p||this.rag)},
  drag(){return this.rag?.5:this.p?.cart?.92:this.p?clamp(1-this.p.mass*.011,.6,1):1},
  start(h,key){
    this.key=key;this.t=0;this.lost=0;player.reload=0;player.reloadKind=null;
    if(h.rag){this.rag=h.rag;this.i=h.i;this.rag.done=0;this.rag.rag.still=0;this.dist=clamp(h.t,.9,1.5);Mix.play('rustle',.3,.75);return true}
    const p=live(h);if(!p)return false;this.p=p;const b=p.body;b.wakeUp();b.allowSleep=false;const R=Math.max(p.half.x,p.half.y,p.half.z);this.dist=p.cart?.62+p.half.z:p.b?1.85:clamp(.62+R*1.25,.8,2);this.yaw=player.yaw;this.q=new THREE.Quaternion(b.quaternion.x,b.quaternion.y,b.quaternion.z,b.quaternion.w);p.hot=0;p.calm=.15;
    if(p.b)player.carrying=p.b;Mix.play(p.cart?'cart':'rustle',.26,p.mass>10?.7:1.1);kick(-.8,2);return true},
  end(fling){
    const p=this.p,c=this.rag;this.p=this.rag=null;player.carrying=null;if(c){if(fling){const [,d]=eyeRay();for(const q of c.rag.p)q.o.addScaledVector(d,-.045)}return}if(!p||!p.body)return;const b=p.body;b.allowSleep=true;b.sleepState=0;p.calm=0;
    if(fling){const [,d]=eyeRay(),v=Math.min(14.5,13/p.mass**.27)*(p.cart?1.15:1);b.velocity.set(d.x*v,p.cart?0:d.y*v+1.1,d.z*v);if(!p.cart)b.angularVelocity.set((Math.random()-.5)*7,(Math.random()-.5)*5,(Math.random()-.5)*7);p.hot=3;Mix.play('swing',.4,p.mass>10?.7:1.15);punch(-.75,.15,.5);kick(-2.2,-4);player.stamina=Math.max(0,player.stamina-Math.min(16,p.mass*.6));player.fireCd=.35;emitNoise(player.x,player.z,5,.25,'throw')}
    else{b.velocity.scale(.55,b.velocity);p.hot=.4}},
  frame(dt){
    if(!this.on)return;this.t+=dt;if(this.key&&!Input.keys.KeyE){this.end(false);return}
    const [o,d]=eyeRay();
    if(this.rag){const R=this.rag.rag,q=R.p[this.i],dl=Math.min(this.dist,1.35),x=o.x+d.x*dl,y=Math.max(.12,Math.min(1.25,o.y+d.y*dl)),z=o.z+d.z*dl;_pv.set(x,y,z).sub(q);const l=_pv.length();if(l>2.4){this.end(false);return}q.addScaledVector(_pv,Math.min(1,dt*9)*Math.min(1,.4/Math.max(l,.4)));R.still=0;this.rag.done=0;return}
    const p=this.p,b=p.body;if(!b){this.p=null;return}const K=p.cart?11:clamp(17-p.mass*.24,6.5,17),max=p.cart?7.5:clamp(12-p.mass*.16,4.5,12);
    let tx,ty,tz;if(p.cart){tx=player.x+Math.sin(player.yaw)*this.dist;tz=player.z+Math.cos(player.yaw)*this.dist;ty=b.position.y}else{const y=Math.max(player.pitch,-1.05),c=Math.cos(y);tx=o.x+Math.sin(player.yaw)*c*this.dist;tz=o.z+Math.cos(player.yaw)*c*this.dist;ty=Math.max(p.half.y+.03,o.y-.16-p.half.y*.65+Math.sin(y)*this.dist)}
    const dx=tx-b.position.x,dy=ty-b.position.y,dz=tz-b.position.z,l=Math.hypot(dx,dy,dz);this.lost=l>1.5?this.lost+dt:0;if(this.lost>.45||l>3.2){this.end(false);return}
    let vx=dx*K,vy=dy*K,vz=dz*K;const s=Math.min(1,max/(Math.hypot(vx,vy,vz)||1));b.velocity.set(vx*s,p.cart?b.velocity.y:vy*s+.2,vz*s);
    if(p.cart){const q=b.quaternion,y=2*Math.atan2(q.y,q.w),e=((player.yaw-y+Math.PI*3)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;b.angularVelocity.set(0,clamp(e*8,-5,5),0)}
    else{if(Input.keys.KeyR)this.yaw-=dt*2.6;const want=_pq.setFromAxisAngle(_pw.set(0,1,0),player.yaw-this.yaw).multiply(this.q),c=b.quaternion,e=want.multiply(new THREE.Quaternion(-c.x,-c.y,-c.z,c.w));if(e.w<0){e.x*=-1;e.y*=-1;e.z*=-1;e.w*=-1}const k=clamp(16-p.mass*.25,5,16);b.angularVelocity.set(e.x*2*k,e.y*2*k,e.z*2*k)}
    if(p.mass>16&&!p.cart)player.stamina=Math.max(0,player.stamina-dt*3)}
};
function grabLook(){                        // cached: one pick per frame is plenty
  if(Phys.lookT===game.time)return Phys.look;Phys.lookT=game.time;const h=Grab.on||!Phys.w?null:pick(2.7);return Phys.look=h?.p?.item?null:h}     // loot is taken, not carried (G still grabs it)
const grabName=h=>h.p?.name||(h.g?(GOODS[h.g.t][5]+' '+GOODS[h.g.t][6]).toLowerCase().replace(/(^|\s)\w/g,c=>c.toUpperCase()):h.b?'crate':h.m?'mannequin':'body');
// hits from bars and bullets. returns true if something loose took it
function strikeLoose(range,power,o={}){
  const h=pick(range,{goods:false});if(!h)return null;const [,d]=eyeRay(),at=eyeRay()[0].addScaledVector(d,h.t);
  if(h.rag){const R=h.rag.rag;for(const [i,q] of R.p.entries()){const k=Math.max(0,1-q.distanceTo(R.p[h.i])/.7);q.o.addScaledVector(d,-power*.012*k)}R.still=0;h.rag.done=0;return {at,flesh:!h.rag.stiff}}
  const p=live(h);if(!p)return null;const b=p.body;b.wakeUp();p.calm=0;const J=Math.min(power*2.2,p.mass*7);b.applyImpulse(new CANNON.Vec3(d.x*J,Math.max(d.y,.12)*J+J*.12,d.z*J),new CANNON.Vec3(at.x-b.position.x,at.y-b.position.y,at.z-b.position.z).scale(.5));p.hot=2;return {at,p};
}
// ---- frame ----------------------------------------------------------------------------------
function physFrame(dt){
  const P=Phys;if(!P.w||!dt)return;Grab.frame(dt);let awake=0;
  for(const f of P.todo.splice(0))f();
  for(const p of P.list){const b=p.body;if(p.hot>0)p.hot-=dt;if(p.calm>0){p.calm-=dt;const v=b.velocity,l=v.length();if(l>1.3&&p!==Grab.p)v.scale(1.3/l,v);b.angularVelocity.scale(.9,b.angularVelocity)}if(p.cart)cartFrame(p,dt);if(b.sleepState!==2){awake++;p.moved=1;
    if(game.floodDepth>.1&&b.position.y<game.floodDepth+.05&&p.mass<26){b.velocity.y+=dt*(12+(game.floodDepth-b.position.y)*26);b.velocity.scale(Math.exp(-dt*1.6),b.velocity)}
    if(b.position.y<-2||Math.abs(b.position.x)>60||Math.abs(b.position.z)>50){b.position.set(player.x,1.5,player.z);b.velocity.set(0,0,0)}}}
  if(awake){walls();P.w.step(1/60,Math.min(dt,.1),6)}
  const r2=[];
  for(const p of [...P.list]){const b=p.body;if(!b)continue;if(!p.moved)continue;write(p);if(b.sleepState===2){p.moved=0;if(p.b&&p!==Grab.p)crateSettle(p);continue}
    // flying things hurt
    const v=b.velocity.length();if(p.hot>0&&v>2.8)for(const e of enemies){if(e.dead||e===p.hitE&&game.time-p.hitT<.6||e.type==='child'||e.type==='specter'||e.type==='ghost')continue;const R=.36+Math.min(.6,Math.max(p.half.x,p.half.z)),dx=e.x-b.position.x,dz=e.z-b.position.z,H=(e.def().h||1.9)*(e.type==='crawler'?.8:1);if(dx*dx+dz*dz>R*R||b.position.y-p.half.y>H)continue;
      if(!p.cart&&b.velocity.x*dx+b.velocity.z*dz<0)continue;p.hitE=e;p.hitT=game.time;const dmg=Math.min(95,p.mass**.55*v*1.6);e.hurt(dmg);e.hitT=Math.max(e.hitT||0,Math.min(.6,dmg/90));hitConfirm(e);const at=V3(b.position.x,Math.min(b.position.y,H-.2),b.position.z);if(!e.rig?.o.plastic)chips(at,'blood',5+dmg*.12|0);Mix.play('slam',.4,p.mass>10?.7:1.1,{x:e.x,z:e.z});emitNoise(e.x,e.z,12,.5,'thud');
      b.velocity.scale(p.cart?.62:-.28,b.velocity);b.velocity.y=Math.max(b.velocity.y,p.cart?0:1);if(p.cart&&e.type!=='manager'){const l=Math.hypot(dx,dz)||1,nx=e.x+dx/l*.35,nz=e.z+dz/l*.35;if(!e.blockedAt(nx,nz,.4)){e.x=nx;e.z=nz}}break}}
  // bodies in the way: light things are kicked aside, heavy things stop you
  let push=false;const seen=(x,z,rad,fn)=>{for(const p of P.list){const b=p.body,c=b.position,dx=x-c.x,dz=z-c.z,R=Math.hypot(p.half.x,p.half.z)+rad;if(dx*dx+dz*dz>R*R+.1||c.y-Math.max(p.half.y,p.half.x)>1.5)continue;_pq.set(-b.quaternion.x,-b.quaternion.y,-b.quaternion.z,b.quaternion.w);_pv.set(dx,clamp(c.y,.15,1.5)-c.y,dz).applyQuaternion(_pq);_pw.set(clamp(_pv.x,-p.half.x,p.half.x),clamp(_pv.y,-p.half.y,p.half.y),clamp(_pv.z,-p.half.z,p.half.z));_pv.sub(_pw);_pq.invert();_pv.applyQuaternion(_pq);let nx=_pv.x,nz=_pv.z,l=Math.hypot(nx,nz);if(l>=rad)continue;if(l<1e-3){nx=dx;nz=dz;l=Math.hypot(nx,nz)||1;fn(p,nx/l,nz/l,rad)}else fn(p,nx/l,nz/l,rad-l)}};
  if(!cheats.noclip)seen(player.x,player.z,.34,(p,nx,nz,o)=>{if(p===Grab.p&&!p.cart)return;const b=p.body,heavy=p.cart?.75:clamp((p.mass-5)/18,0,1);if(heavy>0){player.x+=nx*o*heavy;player.z+=nz*o*heavy;push=true}if(p===Grab.p)return;b.wakeUp();const sp=(1.9-heavy*1.35)*(player.running?1.7:1),v=b.velocity.x*-nx+b.velocity.z*-nz;if(v<sp){b.velocity.x-=nx*(sp-v)*.6;b.velocity.z-=nz*(sp-v)*.6}});
  if(push)resolvePlayerCollision();
  for(const e of enemies){if(e.dead||!e.rig||e.type==='ghost'||e.type==='specter'||dist2d(e.x,e.z,player.x,player.z)>22||Math.hypot(e.vx||0,e.vz||0)<.2)continue;seen(e.x,e.z,.33,(p,nx,nz)=>{if(p===Grab.p||p.mass>40)return;const b=p.body;b.wakeUp();b.velocity.x-=nx*1.1;b.velocity.z-=nz*1.1})}
  if(P.flow>0&&(P.flow-=dt)<=0)rebuildFlowField(player.x,player.z);
}
function crateSettle(p){const b=p.b,c=p.body.position,[x,z]=worldToCell(c.x,c.z);if(c.y>.8||cellBlocked(x,z)||worldToCell(player.x,player.z).join()===[x,z].join())return;retire(p);b.p=null;b.cx=x;b.cz=z;b.x=c.x;b.z=c.z;grid[gi(x,z)]=G_PROPS;rebuildFlowField(player.x,player.z)}
// ---- limp bodies: joints as points, bones as sticks --------------------------------------------
const RAG=[['pel','Pelvis',.12],['che','Spine2',.135],['nec','Neck',.09],['hea','Head',.105],['top','Head',.075],['shL','L UpperArm',.075],['elL','L Forearm',.05],['haL','L Hand',.035],['shR','R UpperArm',.075],['elR','R Forearm',.05],['haR','R Hand',.035],['hiL','L Thigh',.11],['knL','L Calf',.065],['anL','L Foot',.06],['toL','L Toe0',.035],['hiR','R Thigh',.11],['knR','R Calf',.065],['anR','R Foot',.06],['toR','R Toe0',.035]];
const RI=Object.fromEntries(RAG.map((a,i)=>[a[0],i]));
const STICK=[['pel','che',1],['che','nec',1],['nec','hea',1],['hea','top',1],['nec','top',.5],['shL','shR',1],['shL','che',1],['shR','che',1],['shL','nec',1],['shR','nec',1],['hiL','hiR',1],['hiL','pel',1],['hiR','pel',1],['che','hiL',.35],['che','hiR',.35],['shL','hiR',.12],['shR','hiL',.12],['shL','elL',1],['elL','haL',1],['shR','elR',1],['elR','haR',1],['hiL','knL',1],['knL','anL',1],['anL','toL',1],['knL','toL',.3],['hiR','knR',1],['knR','anR',1],['anR','toR',1],['knR','toR',.3]];
function ragMake(c,push){
  const r=c.r,B=r.B,ix=RAG.map(a=>Cast.bone(a[1])),s=r.size*(r.g.parent.scale.x||1);r.g.updateWorldMatrix(true,false);const p=RAG.map(([n],k)=>{const i=ix[k],v=V3(r.WP[i*3],r.WP[i*3+1]+(r.dy||0),r.WP[i*3+2]);if(n==='top'){const up=V3(0,.19,.02),o=[0,0,0],q=new Float32Array(4);Q4.mul(q,0,r.WQ,i*4,[-B.rq[i*4],-B.rq[i*4+1],-B.rq[i*4+2],B.rq[i*4+3]],0);Q4.rot(q,0,up.x,up.y,up.z,o);v.add(V3(...o))}v.applyMatrix4(r.g.matrixWorld);v.o=v.clone();return v});
  const st=STICK.map(([a,b,k])=>[RI[a],RI[b],p[RI[a]].distanceTo(p[RI[b]]),k]);if(c.stiff)for(const [a,b] of [['shL','haL'],['shR','haR'],['hiL','anL'],['hiR','anR'],['che','anL'],['che','anR'],['che','haL'],['che','haR'],['pel','nec']])st.push([RI[a],RI[b],p[RI[a]].distanceTo(p[RI[b]]),.55]);
  const len=(a,b)=>st.find(q=>q[0]===RI[a]&&q[1]===RI[b])[2],min=[['shL','haL',.38*(len('shL','elL')+len('elL','haL'))],['shR','haR',.38*(len('shR','elR')+len('elR','haR'))],['hiL','anL',.42*(len('hiL','knL')+len('knL','anL'))],['hiR','anR',.42*(len('hiR','knR')+len('knR','anR'))],['knL','knR',.13],['anL','anR',.10],['pel','hea',.8*p[RI.pel].distanceTo(p[RI.hea])],['che','top',.24*s],['elL','che',.17],['elR','che',.17],['haL','pel',.15],['haR','pel',.15]].map(([a,b,d])=>[RI[a],RI[b],d]);
  for(const [i,q] of p.entries()){const k=RAG[i][0];q.o.x-=push.x*(q.y*.012)+c.e.vx*.012;q.o.z-=push.z*(q.y*.012)+c.e.vz*.012;if(/^(kn|hi)/.test(k))q.o.y+=.012}
  c.rag={p,st,min,ix,s,still:0,t:0,hit:0,r0:RAG.map(a=>a[2]*Math.min(1.25,s))};
  // rest frames of hips and chest, for turning points back into bones
  const P=n=>{const i=ix[RI[n]];return V3(B.rp[i*3],B.rp[i*3+1],B.rp[i*3+2])},F=(x,y)=>{x.normalize();y.addScaledVector(x,-y.dot(x)).normalize();return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,V3().crossVectors(x,y)))};
  c.rag.F=F;c.rag.f0=[F(P('hiL').sub(P('hiR')),P('che').sub(P('pel'))).invert(),F(P('shL').sub(P('shR')),P('nec').sub(P('pel'))).invert()];return c.rag;
}
function ragStep(R,h){
  const {p,st,min}=R;let move=0;for(const [i,q] of p.entries()){const vx=(q.x-q.o.x)*.988,vy=(q.y-q.o.y)*.988,vz=(q.z-q.o.z)*.988;q.o.copy(q);q.x+=clamp(vx,-.25,.25);q.y+=clamp(vy,-.3,.2)-11.5*h*h;q.z+=clamp(vz,-.25,.25)}
  const A=V3(),X=V3(),Y=V3();
  for(let n=0;n<9;n++){
    for(const [a,b,d,k] of st){A.subVectors(p[b],p[a]);const l=A.length()||1e-5,q=(l-d)/l*.5*k;p[a].addScaledVector(A,q);p[b].addScaledVector(A,-q)}
    for(const [a,b,d] of min){A.subVectors(p[b],p[a]);const l=A.length()||1e-5;if(l<d){const q=(l-d)/l*.4;p[a].addScaledVector(A,q);p[b].addScaledVector(A,-q)}}
    // knees only bend one way, elbows the other
    X.subVectors(p[RI.hiL],p[RI.hiR]);Y.subVectors(p[RI.che],p[RI.pel]);const f=X.cross(Y).normalize();for(const [a,k,b,s] of [['hiL','knL','anL',1],['hiR','knR','anR',1],['shL','elL','haL',-1],['shR','elR','haR',-1]]){const q=p[RI[k]];A.addVectors(p[RI[a]],p[RI[b]]).multiplyScalar(.5);const d=((q.x-A.x)*f.x+(q.y-A.y)*f.y+(q.z-A.z)*f.z)*s;if(d<.012){const g=(.012-d)*.35*s;q.addScaledVector(f,g);p[RI[a]].addScaledVector(f,-g*.5);p[RI[b]].addScaledVector(f,-g*.5)}}
    for(const [i,q] of p.entries()){const r=R.r0[i];if(q.y<r){const dn=q.o.y-q.y;if(n===0&&i<4&&dn>.03&&R.t<3)R.slam=Math.max(R.slam||0,dn/h);q.y=r;q.x+=(q.o.x-q.x)*.45;q.z+=(q.o.z-q.z)*.45}
      if(cellBlocked(...worldToCell(q.x,q.o.z)))q.x=q.o.x;if(cellBlocked(...worldToCell(q.x,q.z)))q.z=q.o.z}}
  for(const q of p)move=Math.max(move,q.distanceTo(q.o));return move/h;
}
function ragPose(c){
  const R=c.rag,r=c.r,B=r.B,n=B.par.length,{WP,WQ,LQ,len}=r,s=R.s,P=k=>R.p[RI[k]],o=P('pel'),q=new THREE.Quaternion(),g=c.g;g.position.set(o.x,0,o.z);g.rotation.set(0,0,0);r.g.position.set(0,0,0);
  const hip=R.F(P('hiL').clone().sub(P('hiR')),P('che').clone().sub(o)).multiply(R.f0[0]),che=R.F(P('shL').clone().sub(P('shR')),P('nec').clone().sub(o)).multiply(R.f0[1]),mid=q.clone().slerpQuaternions(hip,che,.35),mid2=q.clone().slerpQuaternions(hip,che,.7),D=new Map(),I=k=>R.ix[RI[k]],E=Cast.bone;
  D.set(I('pel'),hip).set(E('Spine'),mid).set(E('Spine1'),mid2).set(I('che'),che).set(E('L Clavicle'),che).set(E('R Clavicle'),che);
  const swing=(k,base,a,b,ra,rb)=>{const x=P(b).clone().sub(P(a)).normalize(),i=R.ix[RI[ra]],j=R.ix[RI[rb]],y=rb==='top'?V3(0,.19,.02).normalize():V3(B.rp[j*3]-B.rp[i*3],B.rp[j*3+1]-B.rp[i*3+1],B.rp[j*3+2]-B.rp[i*3+2]).normalize();y.applyQuaternion(base);const t=new THREE.Quaternion().setFromUnitVectors(y,x).multiply(base);D.set(k,t);return t};
  swing(I('nec'),che,'nec','hea','nec','hea');swing(I('hea'),che,'hea','top','hea','top');for(const S of 'LR'){const u=swing(I('sh'+S),che,'sh'+S,'el'+S,'sh'+S,'el'+S),f=swing(I('el'+S),u,'el'+S,'ha'+S,'el'+S,'ha'+S);D.set(I('ha'+S),f);const t=swing(I('hi'+S),hip,'hi'+S,'kn'+S,'hi'+S,'kn'+S),k=swing(I('kn'+S),t,'kn'+S,'an'+S,'kn'+S,'an'+S);swing(I('an'+S),k,'an'+S,'to'+S,'an'+S,'to'+S)}
  const v=[0,0,0],Z=[0,0,0,0];for(let i=0;i<n;i++){const j=B.par[i],d=D.get(i);if(d){Z[0]=d.x;Z[1]=d.y;Z[2]=d.z;Z[3]=d.w;Q4.mul(WQ,i*4,Z,0,B.rq,i*4)}else if(j<0)WQ.set(B.rq.subarray(i*4,i*4+4),i*4);else Q4.mul(WQ,i*4,WQ,j*4,i===B.jaw?B.jq:LQ,i===B.jaw?0:i*4);
    if(j<0){WP[i*3]=0;WP[i*3+1]=o.y/s;WP[i*3+2]=0}else{const a=B.axis[j];Q4.rot(WQ,j*4,B.p[i*3]*(a===0?len[j]:1),B.p[i*3+1]*(a===1?len[j]:1),B.p[i*3+2]*(a===2?len[j]:1),v);WP[i*3]=WP[j*3]+v[0];WP[i*3+1]=WP[j*3+1]+v[1];WP[i*3+2]=WP[j*3+2]+v[2]}}
  skinOut(r,0);
}
function ragFrame(c,dt){
  const R=c.rag;R.t+=dt;R.acc=(R.acc||0)+Math.min(dt,.08);let v=9,k=0;while(R.acc>=1/60&&k++<5){R.acc-=1/60;v=ragStep(R,1/60)}if(!k)return;ragPose(c);
  if(R.slam&&!R.hit){R.hit=1;const o=R.p[0],far=dist2d(o.x,o.z,player.x,player.z);Mix.play(c.stiff?'pipe':'slam',clamp(R.slam*.09,.2,.5),c.stiff?.7:c.e.type==='manager'?.5:.72,{x:o.x,z:o.z});emitNoise(o.x,o.z,8,.3,'thud');if(far<7)shakeCam(c.e.type==='manager'?.9:.14)}
  R.still=v<.35?R.still+dt:0;const held=Grab.rag===c;
  if(c.pool&&!held&&(R.pt||R.still>.25)){if(!R.pt){R.pt=.01;c.pool.position.set(R.p[1].x,.017,R.p[1].z)}}
  if(c.pool&&R.pt){R.pt+=dt;c.pool.visible=true;const w=1.5*(1-Math.exp(-R.pt*.55))+.05;c.pool.scale.set(w,w*.85,1)}
  if(e_blob(c))c.e.blob.visible=false;
  if(R.still>1.2&&!held&&(!c.pool||R.pt>7))c.done=1;
}
const e_blob=c=>!!c.e.blob;
// two hands on whatever you carry
function carryHands(dt){
  if(!VM.carry){const g=VM.carry=joint(VM.group.parent);g.name='carry';g.visible=false;const mk=l=>gripHand(g,'cup',[0,0,0],[0,.35,-1],l?[-.55,-.62,.55]:[.55,-.62,.55],{left:l});VM.carry.l=mk(true);VM.carry.r=mk(false)}
  const g=VM.carry,p=Grab.p;g.visible=!!p&&!p.cart||!!Grab.rag;if(!g.visible)return;camera.updateMatrixWorld();let c,w;
  if(p){const b=p.body.interpolatedPosition;c=camera.worldToLocal(V3(b.x,b.y,b.z));const y=_pq.set(p.body.quaternion.x,p.body.quaternion.y,p.body.quaternion.z,p.body.quaternion.w).premultiply(camera.quaternion.clone().invert());w=Math.min(.36,Math.abs(V3(p.half.x,0,0).applyQuaternion(y).x)+Math.abs(V3(0,p.half.y,0).applyQuaternion(y).x)+Math.abs(V3(0,0,p.half.z).applyQuaternion(y).x));c.y-=p.half.y*.35}else{c=camera.worldToLocal(Grab.rag.rag.p[Grab.i].clone());w=.05}
  const z=clamp(c.z*.86,-.82,-.45),k=z/c.z;g.l.position.set(Math.max(-.42,(c.x-w)*k-.015),clamp(c.y*k-.03,-.38,-.02),z);g.r.position.set(Math.min(.42,(c.x+w)*k+.015),clamp(c.y*k-.03,-.38,-.02),z);
}
