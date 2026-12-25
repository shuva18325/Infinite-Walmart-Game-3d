// ================================ SAFETY LOBBIES ================================
// Every dangerous floor puts a small sealed room between the lift gate and the floor. Two doors, and
// only one of them opens at a time. Steel means steel: nothing hears a quiet person through both.
const Doors=[];                                                            // every steel door a mob can work on
const doorAt=i=>Doors.find(d=>d.key.has(i))||null,doorShut=d=>d.p<(d.shutAt||.7);
const Slide={
  stock(){
    if(!this.geo){this.geo={};this.tex=[];const tex=(s,a)=>{const t=texNew(s,'image/avif',{flipY:false,anisotropy:a});this.tex.push(t);surfTex['slide'+this.tex.length]=t;return t};
      this.mat=['a','b'].map(k=>{const nt=tex(LOBBY[k+'t'],4),m=new THREE.MeshStandardMaterial({map:tex(LOBBY[k+'c'],8),normalMap:nt,roughnessMap:nt,roughness:1,metalness:.2,envMapIntensity:.9});m.defines={...m.defines,SCANNED:1};
        m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(texture2D(roughnessMap,vUv).b,.06,1.);')};m.customProgramCacheKey=()=>'prop';fixedAssets.add(m);return m});
      for(const [n,p] of Object.entries(LOBBY.parts)){const g=this.geo[n]=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(Float32Array.from(fromB64(p.v,Int16Array),v=>v/32767*p.e),3));g.setAttribute('normal',new THREE.BufferAttribute(fromB64(p.n,Int8Array),3,true));
        g.setAttribute('uv',new THREE.BufferAttribute(Float32Array.from(fromB64(p.u,Int16Array),v=>v/32767),2));g.setIndex(new THREE.BufferAttribute(fromB64(p.i,Uint16Array),1))}}
    this.tex.forEach(t=>texNeed(t))},
  part(n,p,x=0,y=0,z=0){const m=new THREE.Mesh(this.geo[n],this.mat[/left|right/.test(n)?0:1]);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;p.add(m);return m},
  // x,z centre; local +z faces the danger. wide is 2 or 3 cells
  build(x,z,angle,wide,o={}){
    this.stock();const g=joint(world,x,0,z);g.rotation.y=angle;const c=Math.cos(angle),s=Math.sin(angle),at=(u,v)=>[x+u*c+v*s,z+v*c-u*s],W=wide/2,H=LOBBY.hole;
    const leaves=['left','right'].map((n,i)=>{const L=joint(g);this.part(n,L);const k=i?1:-1,pane=part(L,geo(new THREE.PlaneGeometry(H[1]-H[0],H[3]-H[2])),wirePane(),k*(H[0]+H[1])/2,(H[2]+H[3])/2,0);pane.castShadow=false;return L});
    this.part('jamb',g,W);this.part('jamb',g,-W).scale.x=-1;this.part('lintel',g).scale.x=wide/3;part(g,geo(new THREE.BoxGeometry(wide,1.95,.998)),shellMat('w'),0,4.03,0);
    const lamps=[1,-1].map(k=>{const b=this.part('box',g,k*(W+.68),1.38,k*.60);if(k<0)b.rotation.y=Math.PI;const l=egg(g,flat(0xff3a20),k*(W+.68),1.50,k*.618,.016,.016,.010,10);l.castShadow=false;return l});
    if(o.title)for(const k of[1,-1]){const t=o.title[k>0?0:1];if(t)sign(g,stenciled(t[0],t[1],o.ink||'#f2efe2',o.ground||'#1b2326',5,false),0,3.52,k*.53,Math.min(wide*.95,2.6),Math.min(wide*.95,2.6)/5,k>0?0:Math.PI)}
    const cells=(wide===3?[-1,0,1]:[-.5,.5]).map(u=>worldToCell(...at(u,0))),d={g,leaves,lamps,cells,key:new Set(cells.map(q=>gi(...q))),x,z,cx:x,cz:z,angle,at,wide,travel:W-.02,shutAt:.62,p:0,open:false,want:0,t:0,hp:o.hp||420,max:o.hp||420,broken:false,jolt:0,auto:o.auto??7,name:o.name||'door',set:0,partner:null,hit:v=>Slide.hit(d,v)};
    for(const [i,j] of cells){const [ax,az]=cellToWorld(i,j);barricades.push({mesh:g,cx:i,cz:j,x:ax,z:az,hp:1e9,max:1e9,welded:false,grabbable:false,isSafetyDoor:true,door:d})}
    for(const v of[-1.45,1.45]){const [ix,iz]=at(0,v);interactables.push({x:ix,z:iz,r:2.1,dur:.4,prompt:'',aim:[x,z],getPrompt:()=>d.broken?(Gate.parts()?'Fix the '+d.name+' [hold E]  2 bolts, 1 pipe':'The '+d.name+' is broken. Needs 2 bolts and 1 pipe'):d.want?'':(d.open?'Close':'Open')+' the '+d.name+' [hold E]',canUse:()=>!d.want&&(!d.broken||Gate.parts()),onDone:()=>this.use(d)})}
    Doors.push(d);this.cells(d);return d},
  cells(d){const on=doorShut(d);for(const [x,z] of d.cells){const i=gi(x,z);if(on&&grid[i]===G_WALK)grid[i]=G_BARR;if(!on&&grid[i]===G_BARR)grid[i]=G_WALK}for(const b of barricades)if(b.door===d)b.welded=on},
  set(d,open){d.open=open;d.p=open?1:0;d.want=0;d.t=0;this.cells(d);this.pose(d)},
  inside(d,o,m=.35){const dx=o.x-d.x,dz=o.z-d.z,c=Math.cos(d.angle),s=Math.sin(d.angle);return Math.abs(dx*c-dz*s)<d.wide/2+.1&&Math.abs(dx*s+dz*c)<.4+m},
  use(d){
    if(d.broken){inv.counts.bolts-=2;inv.counts.pipe-=1;refreshHotbar();d.broken=false;d.hp=d.max*.7;d.open=false;Mix.play('reload',.5,.6);subtitle('Sealed again.','#8fe0b0',2.5);return}
    Mix.play('switch',.35,.8);if(d.open){this.shut(d);return}
    const q=d.partner;if(q&&!q.idle()){q.close();d.want=5;subtitle('One door at a time. Cycling.','#ffd98a',2.2)}else this.go(d)},
  go(d){d.open=true;d.want=0;d.t=0;Mix.play('slide',.45,.62,d);Mix.play('breathe',.10,2.1,d);emitNoise(d.x,d.z,10,.5,'door')},
  shut(d){d.open=false;Mix.play('slide',.4,.8,d)},
  hit(d,v){if(d.broken||!doorShut(d))return;d.hp-=Math.min(v,110);d.jolt=1;const l=dist2d(player.x,player.z,d.x,d.z);Mix.play('slam',.45,.74+Math.random()*.1,d);if(l<7)shakeCam(.22);chips(V3(d.x+(Math.random()-.5),.8+Math.random()*1.2,d.z),v>60?'spark':'dust',v>60?8:3);
    if(d.hp<=0){d.broken=d.open=true;d.want=0;d.p=.8;this.cells(d);Mix.play('slam',.75,.45,d);chips(V3(d.x,1.4,d.z),'spark',18);shakeCam(l<10?.8:.2);subtitle('The '+d.name+' gives way.','#ff6655',3)}},
  pose(d){const j=d.jolt>0?Math.sin(d.jolt*74)*d.jolt*.03:0;d.leaves.forEach((L,i)=>{L.position.set((i?1:-1)*d.p*d.travel,0,j);L.rotation.set(0,d.broken?(i?.10:-.05):0,d.broken?(i?-.03:.05):0)});const c=d.broken?(Math.sin(game.time*9)>0?0xff2010:0x2a0402):d.want?(Math.sin(game.time*14)>0?0xffa020:0x3a2000):d.open?0x38e07a:0xff3a20;d.lamps.forEach(l=>l.material.color.setHex(c))},
  update(dt){
    for(const d of Doors){if(!d.leaves)continue;const was=doorShut(d),p0=d.p;d.jolt=Math.max(0,d.jolt-dt*2.8);
      if(d.want>0){d.want-=dt;if(d.partner.idle())this.go(d);else if(d.want<=0){d.want=0;subtitle('The other door will not close. Something is in it.','#ff9a80',3)}}
      if(!d.broken){const busy=this.inside(d,player)||enemies.some(e=>!e.dead&&!['ghost','specter'].includes(e.type)&&this.inside(d,e,.15));if(d.open){d.t=busy?0:d.t+dt;if(d.auto&&d.t>d.auto)this.shut(d)}
        const go=d.open?dt*1.35:busy&&d.p>.25?0:-dt*1.5;d.p=clamp(d.p+go,0,1);if(p0>0&&!d.p){Mix.play('slam',.4,.95,d);if(dist2d(player.x,player.z,d.x,d.z)<6)shakeCam(.18)}}
      if(was!==doorShut(d)||!d.set){d.set=1;this.cells(d)}if(d.p!==p0||d.jolt>0||d.broken||d.want||d.lit!==d.open){d.lit=d.open;this.pose(d)}}
    Lobby.frame(dt)}
};
function wirePane(){return wirePane.m||(wirePane.m=(()=>{const [c,x]=_cvWH(256,256),r=mulberry32(5);x.fillStyle='#aebfb42b';x.fillRect(0,0,256,256);for(let i=0;i<40;i++){x.fillStyle='rgba(20,18,12,'+r()*.12+')';x.beginPath();x.ellipse(r()*256,r()*256,10+r()*50,6+r()*36,r()*3,0,7);x.fill()}x.strokeStyle='#1c2220a0';x.lineWidth=1.8;for(let i=-10;i<20;i++){x.beginPath();x.moveTo(i*26,0);x.lineTo(i*26+256,256);x.moveTo(i*26+256,0);x.lineTo(i*26,256);x.stroke()}
  const m=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false,side:THREE.DoubleSide});fixedAssets.add(m);return m})())}
// ---- the room in front of the lift ----
const Lobby={out:null,rect:null,calm:0,heard:-99,
  reset(){Doors.length=0;this.out=this.rect=this.radar=null},
  wants(b=game.biome){return !safeFloor()},
  build(){
    this.calm=0;this.heard=-99;if(!this.wants())return;const e=elevatorInfo,c=Math.cos(e.angle),s=Math.sin(e.angle),at=(u,v)=>[e.x+u*c+v*s,e.z+v*c-u*s],shop=game.biome==='RETAIL',wall=shellMat('w');
    if(!shop){for(let v=2;v<=7;v++)for(let u=-3;u<=3;u++){const [x,z]=worldToCell(...at(u,v)),i=gi(x,z);if(Math.abs(u)===3||v===7&&Math.abs(u)>1)grid[i]=G_WALL;else if(v>2)grid[i]=G_WALK}
      const g=joint(world,e.x,0,e.z);g.rotation.y=e.angle;for(const k of[-1,1])part(g,geo(new THREE.BoxGeometry(.46,5,.2)),wall,k*2.33,2.5,2.26);part(g,geo(new THREE.BoxGeometry(5.1,.98,.2)),wall,0,4.56,2.26)}
    const [x,z]=shop?[32.5,-25]:at(0,7),d=this.out=Slide.build(x,z,e.angle,shop?2:3,{name:'outer door',title:shop?null:[['SAFETY LOBBY','FREIGHT LIFT   /   KEEP CLOSED'],['CHECK THE SCREEN','THEN OPEN']],ground:'#7a1f14'});
    this.rect=shop?[-3.6,3.6,-4.2,4]:[-2.6,2.6,-2.2,7];
    d.partner={idle:()=>!safetyDoor||safetyDoor.broken||safetyDoor.p===0&&!safetyDoor.target,close:()=>{if(safetyDoor.target)Gate.lever(true)}};
    this.dress(at,e,shop,d);Gate.set(false)},
  dress(at,e,shop,d){
    const g=joint(world,d.x,0,d.z);g.rotation.y=d.angle;const W=d.wide/2;                  // local -z is the inside
    // the screen: what is moving out there
    const [cv,x]=_cvWH(256,256),map=geo(new THREE.CanvasTexture(cv)),sx=shop?1.92:-(W+.52),dark=coat(0x14181a,.5,.4);this.radar={cv,x,map,t:0,spin:0};
    rounds(g,dark,sx,1.92,-.545,.80,.80,.09,.03);const sc=sign(g,flat(0xffffff,{map}),sx,1.92,-.602,.70,.70,Math.PI);sc.material.color.setScalar(1.5);
    if(!shop){
      const rail=coat(0xd9b23a,.6),pad=coat(0x2b3a3e,.8);for(const k of[-1,1])block(g,rail,k*2.46,1.02,-2.5,.05,.07,3.9);
      block(g,pad,2.2,.47,-2.4,.52,.09,2.1);for(const q of[-3.2,-1.6])block(g,dark,2.24,.22,q,.36,.44,.07);
      for(let i=0;i<9;i++){const m=block(g,i%2?rail:dark,-1.2+i*.3,.012,-.82,.3,.012,.24);m.castShadow=false}
      sign(g,stenciled('NOBODY RIDES ALONE','COUNT WHO CAME IN.  COUNT WHO GOES OUT.','#f2efe2','#24413a',4.2,false),2.49,2.35,-2.4,2.3,.55,-Math.PI/2);union(g,.7,.2);
      // light of its own, so it stays lit when the floor does not
      const lamp=new THREE.Mesh(geo(new THREE.BoxGeometry(2.2,.05,.34)),MAT.fixtureOn),[lx,lz]=at(0,4.7);lamp.position.set(lx,4.38,lz);lamp.rotation.y=e.angle;world.add(lamp);fixtures.push({x:lx,z:lz,litAtNight:true,mesh:lamp,flicker:.9});
      const l=new THREE.PointLight(0xfff1d6,1.5,7,1.5);l.position.set(lx,3.6,lz);world.add(l)}
    // first aid, once
    const ax=shop?2.55:-2.40,az=shop?-.56:-3.3,ry=shop?Math.PI:Math.PI/2,box=joint(g,ax,1.45,az);box.rotation.y=ry;rounds(box,coat(0xe8e6de,.5),0,0,.06,.42,.42,.13,.03);const cross=coat(0xb3261b,.6);block(box,cross,0,0,.13,.26,.08,.012);block(box,cross,0,0,.13,.08,.26,.012);union(box,.5,.1);
    let used=false;const c=Math.cos(d.angle),s=Math.sin(d.angle),px=d.x+ax*c+az*s,pz=d.z+az*c-ax*s;interactables.push({x:px+(shop?-.4*s:.6*c),z:pz+(shop?-.4*c:-.6*s),r:1.15,dur:.8,aim:[px,pz],prompt:'',getPrompt:()=>used?'':'First aid [hold E]',canUse:()=>!used,onDone:()=>{used=true;addItem('medkit',1);box.visible=false;subtitle('One medkit. The form asks who you are saving it for.','#8fe0b0',3)}})},
  local(x,z){const e=elevatorInfo,dx=x-e.x,dz=z-e.z,c=Math.cos(e.angle),s=Math.sin(e.angle);return[dx*c-dz*s,dx*s+dz*c]},
  // is this spot behind steel right now?  0 no, 1 lobby, 2 cabin
  zone(x,z){const e=elevatorInfo;if(!e)return 0;const [u,v]=this.local(x,z),cab=Math.abs(u)<2.1&&Math.abs(v)<2.1,g=safetyDoor&&Gate.shut(),o=this.out&&!this.out.broken&&doorShut(this.out),r=this.rect;if(cab&&g)return 2;if(o&&r&&u>r[0]&&u<r[1]&&v>r[2]&&v<r[3])return cab?2:1;return 0},
  safe(){return this.zone(player.x,player.z)>0},
  quiet(){return this.safe()&&!(game.time-this.heard<9)&&!(player.noiseLevel>.6)},
  hears(){return player.noiseLevel*(this.safe()?.3:1)},               // walking is silent through steel, running is not
  frame(dt){const R=this.radar,d=this.out;if(!R||!d||dist2d(player.x,player.z,d.x,d.z)>9)return;R.t-=dt;R.spin+=dt;if(R.t>0)return;R.t=.16;const x=R.x,W=256,off=game.power==='OFF';
    x.fillStyle='#04120c';x.fillRect(0,0,W,W);if(off){x.fillStyle='#ff6a4a';x.font='bold 24px monospace';x.textAlign='center';x.fillText('NO SIGNAL',128,120);x.font='15px monospace';x.fillText('listen at the door',128,148);x.textAlign='left';R.map.needsUpdate=true;return}
    x.strokeStyle='#1f6e46';x.lineWidth=1.5;for(const q of[60,120,180]){x.beginPath();x.arc(128,206,q,Math.PI,0);x.stroke()}x.beginPath();x.moveTo(8,206);x.lineTo(248,206);x.stroke();const a=Math.PI+(R.spin*1.4%1)*Math.PI;x.strokeStyle='#4be39388';x.lineWidth=3;x.beginPath();x.moveTo(128,206);x.lineTo(128+Math.cos(a)*184,206+Math.sin(a)*184);x.stroke();
    x.fillStyle='#d9b23a';x.fillRect(112,204,32,5);const c=Math.cos(d.angle),s=Math.sin(d.angle);let n=0,m=99;for(const e of enemies){if(e.dead||e.passive||['ghost','child'].includes(e.type))continue;const dx=e.x-d.x,dz=e.z-d.z,u=dx*c-dz*s,v=dx*s+dz*c,l=Math.hypot(u,v);if(l>24||v<-.6)continue;n++;m=Math.min(m,l);const px=128-u*7.6,py=206-v*7.6,mv=Math.hypot(e.vx||0,e.vz||0)>.3;x.fillStyle=l<7?'#ff5a3c':mv?'#7dffb8':'#2f8f5e';x.beginPath();x.arc(px,py,l<7?8:6,0,7);x.fill()}
    x.fillStyle=n?m<7?'#ff7a5c':'#e9d27a':'#6fe0a2';x.font='bold 21px monospace';x.fillText(n?n+' OUTSIDE':'CLEAR',10,236);if(n){x.textAlign='right';x.fillText(m.toFixed(0)+' m',246,236);x.textAlign='left'}x.font='13px monospace';x.fillStyle='#4aa878';x.fillText('MOTION',10,20);R.map.needsUpdate=true},
  // arriving: both doors shut, and nobody already waiting on the other side
  arrive(){if(!this.out)return;Slide.set(this.out,false);for(const e of enemies){if(dist2d(e.x,e.z,this.out.x,this.out.z)<22)relocate(e,this.out.x,this.out.z,24);e.noiseMemT=-99;if(e.state==='HUNT'||e.state==='SEEKNOISE'||e.state==='SIEGE'){e.state='WANDER';e.siegeCell=null}e.bored=game.time+20}this.calm=game.time+20}
};
