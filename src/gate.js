// ================================ THE LIFT GATE ================================
// Two steel jaws in front of every freight lift, on every floor. Modelled and baked in Blender
// (tools/gate_blender.py). The lever works from both sides; the slit is there to look through first.
let safetyDoor=null;
function safetyDoorReset(){safetyDoor=null;Lobby.reset()}
const Gate={z:2.28,W:.78,seam:1.31,up:1.32,down:1.375,max:600,
  stock(){
    if(!this.geo){this.tex=[];this.geo={};
      const tex=(s,a)=>{const t=texNew(s,'image/avif',{flipY:false,anisotropy:a});this.tex.push(t);surfTex['gate'+this.tex.length]=t;return t};
      this.mat=['a','b'].map(k=>{const nt=tex(GATE[k+'t'],4),m=new THREE.MeshStandardMaterial({map:tex(GATE[k+'c'],8),normalMap:nt,roughnessMap:nt,roughness:1,metalness:.22,envMapIntensity:.9});
        m.defines={...m.defines,SCANNED:1};m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(texture2D(roughnessMap,vUv).b,.06,1.);')};m.customProgramCacheKey=()=>'prop';fixedAssets.add(m);return m});
      for(const [n,p] of Object.entries(GATE.parts)){const g=this.geo[n]=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(Float32Array.from(fromB64(p.v,Int16Array),v=>v/32767*p.e),3));g.setAttribute('normal',new THREE.BufferAttribute(fromB64(p.n,Int8Array),3,true));
        g.setAttribute('uv',new THREE.BufferAttribute(Float32Array.from(fromB64(p.u,Int16Array),v=>v/32767),2));g.setIndex(new THREE.BufferAttribute(fromB64(p.i,Uint16Array),1))}}
    this.tex.forEach(t=>texNeed(t))},
  part(n,p,x=0,y=0,z=0){const m=new THREE.Mesh(this.geo[n],this.mat[/upper|lower|wheel/.test(n)?0:1]);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;p.add(m);return m},
  build(cab,cx,cz,angle){
    this.stock();const g=joint(cab,0,0,this.z),up=joint(g),low=joint(g),c=Math.cos(angle),s=Math.sin(angle),at=(x,z)=>[cx+x*c+z*s,cz+z*c-x*s],[wx,wz]=at(0,this.z);
    this.part('frame',g);this.part('upper',up);this.part('lower',low);const wheels=[-1,1].map(k=>this.part('wheel',up,k*this.W,this.seam,0));
    // wired glass in the slit
    const H=GATE.hole,wire=graphic(512,96,(x,w,h)=>{x.clearRect(0,0,w,h);x.fillStyle='#aebfb42b';x.fillRect(0,0,w,h);const r=mulberry32(5);for(let i=0;i<40;i++){x.fillStyle='rgba(20,18,12,'+r()*.13+')';x.beginPath();x.ellipse(r()*w,r()*h,20+r()*60,6+r()*26,r()*3,0,7);x.fill()}x.strokeStyle='#1c2220a8';x.lineWidth=1.6;for(let i=-6;i<34;i++){x.beginPath();x.moveTo(i*18,0);x.lineTo(i*18+h,h);x.moveTo(i*18+h,0);x.lineTo(i*18,h);x.stroke()}});
    const pane=part(up,geo(new THREE.PlaneGeometry(H[1]-H[0],H[3]-H[2])),flat(0xffffff,{map:wire,transparent:true,depthWrite:false,side:THREE.DoubleSide}),(H[0]+H[1])/2,(H[2]+H[3])/2,0);pane.castShadow=false;
    // levers: one on the portal, one on the cabin wall
    const lever=(p,x,y,z,ry)=>{const o=joint(p,x,y,z);o.rotation.y=ry;this.part('box',o);const arm=this.part('arm',o),lamp=egg(o,flat(0xff3a20),.075,.128,.012,.013,.013,.008,10);lamp.castShadow=false;return{arm,lamp}};
    const levers=[lever(g,1.62,1.34,.27,0),lever(cab,-1.70,1.52,.98,Math.PI/2)];
    // caged beacons
    const beacons=[-1,1].map(k=>{const b=joint(g,k*1.7,3.8,.40),dome=egg(b,flat(0x5a1206),0,0,0,.078,.078,.085,14),beam=joint(b);for(const q of[0,Math.PI]){const m=part(beam,Gate.fan||(Gate.fan=this.cone()),Gate.glow||(Gate.glow=this.beamMat()));m.rotation.y=q;m.castShadow=false}beam.visible=false;return{dome,beam}});
    const light=new THREE.PointLight(0xff5a1e,0,7.5,1.7);light.position.set(0,3.35,1.0);g.add(light);
    const keys=[-1,0,1].map(x=>worldToCell(...at(x,2))),d=safetyDoor={cx:wx,cz:wz,g,up,low,wheels,levers,beacons,light,cells:keys,key:new Set(keys.map(k=>gi(...k))),at,angle,p:1,lock:0,target:1,vel:0,hp:this.max,broken:false,jolt:0,say:0};
    for(const [x,z] of keys){const [ax,az]=cellToWorld(x,z);barricades.push({mesh:g,cx:x,cz:z,x:ax,z:az,hp:1e9,max:1e9,welded:false,grabbable:false,isSafetyDoor:true})}Doors.push(d);d.hit=v=>this.hit(v);
    volStamp(wx,wz,4.2,.5,2.7,4.1,angle);
    // look at the gate and hold E, from either side
    const use=(x,z,r)=>{const [ix,iz]=at(x,z);interactables.push({x:ix,z:iz,r,dur:.45,prompt:'',aim:[wx,wz],getPrompt:()=>d.broken?(this.parts()?'Fix the gate [hold E]  2 bolts, 1 pipe':'Gate is broken. Needs 2 bolts and 1 pipe'):(d.target?'Close the gate [hold E]':'Open the gate [hold E]'),canUse:()=>!d.broken||this.parts(),onDone:()=>this.lever()})};
    use(0,.9,2.1);use(0,3.6,2.2);this.pose();return d},
  parts(){return(inv.counts.bolts||0)>=2&&(inv.counts.pipe||0)>=1},
  cone(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([0,0,.05,-.62,.5,2.3,.62,.5,2.3,.62,-.5,2.3,-.62,-.5,2.3],3));g.setAttribute('uv',new THREE.Float32BufferAttribute([.5,0,0,1,1,1,1,1,0,1],2));g.setIndex([0,1,2,0,3,4,0,2,3,0,4,1]);return g},
  beamMat(){const [c,x]=_cvWH(64,64),q=x.createLinearGradient(0,64,0,0);q.addColorStop(0,'#ff7a35');q.addColorStop(.25,'#8a2c0c');q.addColorStop(1,'#000');x.fillStyle=q;x.fillRect(0,0,64,64);const k=x.createLinearGradient(0,0,64,0);k.addColorStop(0,'#000');k.addColorStop(.5,'#0000');k.addColorStop(1,'#000');x.fillStyle=k;x.fillRect(0,0,64,64);const m=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,opacity:.34,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false});fixedAssets.add(m);return m},
  set(open){const d=safetyDoor;if(!d||d.broken)return;d.target=d.p=open?1:0;d.lock=open?0:1;d.vel=0;this.cells();this.pose()},
  lever(quiet){const d=safetyDoor;if(!d)return;
    if(!d.broken&&!d.target&&!quiet){const o=Lobby.out;if(o&&!o.broken&&(o.open||o.p>0)){if(o.open)Slide.shut(o);d.want=5;Mix.play('switch',.4,.55);subtitle('One door at a time. Cycling.','#ffd98a',2.2);return}}
    if(d.broken){inv.counts.bolts-=2;inv.counts.pipe-=1;refreshHotbar();d.broken=false;d.hp=this.max*.7;d.target=0;Mix.play('reload',.5,.6);emitNoise(d.cx,d.cz,16,.7,'weld');subtitle('The gate holds again. For now.','#8fe0b0',3);return}
    d.target=d.target?0:1;d.vel=0;Mix.play('switch',.4,.55);Mix.play('slide',.3,.7,{x:d.cx,z:d.cz});emitNoise(d.cx,d.cz,14,.6,'gate');Guide.gateUsed=1},
  sealed(x,z){return Lobby.zone(x,z)},
  shut(){return safetyDoor&&safetyDoor.p<.7},
  cells(){const d=safetyDoor,on=d.p<.7;for(const [x,z] of d.cells){const i=gi(x,z);if(on&&grid[i]===G_WALK)grid[i]=G_BARR;if(!on&&grid[i]===G_BARR)grid[i]=G_WALK}for(const b of barricades)if(b.isSafetyDoor)b.welded=on},
  inside(o,m=.28){const d=safetyDoor,dx=o.x-d.cx,dz=o.z-d.cz,c=Math.cos(d.angle),s=Math.sin(d.angle);return Math.abs(dx*c-dz*s)<1.3&&Math.abs(dx*s+dz*c)<.3+m},
  pose(){const d=safetyDoor,j=d.jolt>0?Math.sin(d.jolt*70)*d.jolt*.05:0,t=d.broken?1:0;d.up.position.set(0,this.up*d.p,j);d.up.rotation.set(0,0,t*.055);d.low.position.set(0,-this.down*d.p+t*.10,j*.8);d.low.rotation.set(0,0,-t*.03);
    d.wheels.forEach((w,i)=>w.rotation.z=(1-d.lock)*4.4*(i?-1:1));d.levers.forEach(l=>{l.arm.rotation.x=lerp(l.arm.rotation.x,d.broken?.1:d.target?.72:-.72,.25);l.lamp.material.color.setHex(d.broken?(Math.sin(game.time*9)>0?0xff2010:0x2a0402):d.hp<this.max*.4?0xff9a20:d.target?0xff3a20:0x38e07a)})},
  hit(dmg,at){const d=safetyDoor;if(!d||d.broken||d.p>=.7)return;d.hp-=Math.min(dmg,110);d.jolt=1;const near=dist2d(player.x,player.z,d.cx,d.cz);Mix.play('slam',.5,.62+Math.random()*.12,{x:d.cx,z:d.cz});if(Math.random()<.5)Mix.play('pipe',.25,.5,{x:d.cx,z:d.cz});if(near<6)shakeCam(.35);
    chips(V3(d.cx+(Math.random()-.5),.8+Math.random()*1.2,d.cz),dmg>60?'spark':'dust',dmg>60?9:4);if(d.hp<=0)this.burst()},
  burst(){const d=safetyDoor;d.broken=true;d.target=1;d.p=.80;d.lock=0;this.cells();Mix.play('slam',.8,.4,{x:d.cx,z:d.cz});Mix.play('blast',.25,.5,{x:d.cx,z:d.cz});chips(V3(d.cx,1.4,d.cz),'spark',22);shakeCam(1);subtitle('The gate is torn open. 2 bolts and a pipe would fix it.','#ff6655',4)},
  crush(){const d=safetyDoor;                        // the gate does not check who is standing in it
    if(this.inside(player,.16)){d.p=Math.max(d.p,.72);d.vel=0;return}
    for(const e of enemies)if(!e.dead&&this.inside(e,.1)){if(e.type==='manager'||e.def().hp>1e6){d.target=1;d.vel=0;Mix.play('slam',.5,.5,e);shakeCam(.5);if(game.time>d.say){d.say=game.time+4;subtitle(e.type==='manager'?'He catches the gate with one hand.':'It does not move. The gate stops.','#ff9a80',3)}return}
      if(['ghost','specter'].includes(e.type))continue;if(d.p<.55){chips(V3(e.x,1.1,e.z),e.rig?.o.plastic?'dust':'blood',14);Mix.play('slam',.7,.7,e);e.provoked=true;e.hurt(999)}}}
};
function safetyDoorUpdate(dt){
  const d=safetyDoor;if(!d)return;if(d.want>0){d.want-=dt;const o=Lobby.out;if(o.p===0&&!o.open||o.broken){d.want=0;Gate.lever(true)}else if(d.want<=0){d.want=0;subtitle('The outer door will not close. Something is in it.','#ff9a80',3)}}
  const was=d.p,near=dist2d(player.x,player.z,d.cx,d.cz);d.jolt=Math.max(0,d.jolt-dt*2.6);
  if(!d.broken&&d.target){if(d.lock>0){d.lock=Math.max(0,d.lock-dt*2.6);if(!d.lock)Mix.play('slam',.22,1.5,{x:d.cx,z:d.cz})}else if(d.p<1){d.vel=Math.min(1,d.vel+dt*2.4);d.p=Math.min(1,d.p+dt*d.vel*.95);if(d.p===1)Mix.play('slam',.3,1.1,{x:d.cx,z:d.cz})}}
  else if(!d.broken){if(d.p>0){d.vel=Math.min(2.6,d.vel+dt*3.4);d.p=Math.max(0,d.p-dt*d.vel*.8);if(d.p<.85)Gate.crush();if(d.p===0){Mix.play('slam',.62,.6,{x:d.cx,z:d.cz});if(near<7)shakeCam(.45);const c=Math.cos(d.angle),s=Math.sin(d.angle);for(const k of[-.8,0,.8])chips(V3(d.cx+k*c,.12,d.cz-k*s),'dust',4)}}
    else if(d.lock<1){d.lock=Math.min(1,d.lock+dt*2.6);if(d.lock===1)Mix.play('switch',.4,.5,{x:d.cx,z:d.cz})}}
  else if(Math.random()<dt*.35&&near<16)chips(V3(d.cx+(Math.random()-.5)*2,2.5,d.cz),'spark',4);
  if((was<.7)!==(d.p<.7))Gate.cells();Gate.pose();
  // beacons turn while it moves, takes hits or is broken
  const live=d.broken||d.jolt>0||d.p>0&&d.p<1||d.lock>0&&d.lock<1,k=live?1:0;d.glow=lerp(d.glow||0,k,Math.min(1,dt*6));d.spin=(d.spin||0)+dt*5.2;
  d.beacons.forEach((b,i)=>{b.beam.visible=d.glow>.03;b.beam.rotation.y=d.spin*(i?-1:1)+i;b.dome.material.color.setRGB(.36+1.1*d.glow,.06+.34*d.glow,.02+.08*d.glow)});if(Gate.glow)Gate.glow.opacity=.26*d.glow;d.light.intensity=d.glow*(1.5+1.1*Math.sin(d.spin*2));
}
// the lift arrives sealed anywhere that something might be waiting
function gateArrive(){if(!safetyDoor)return;const quiet=safeFloor();Gate.set(quiet);Lobby.arrive();if(!quiet&&!Guide.gateUsed)setTimeout(()=>{if(safetyDoor&&!safetyDoor.target)subtitle('Hold '+(Input.mobile?'USE':'E')+' to open the gate. Check the screen in the lobby before the second door.','#ffd98a',6)},2600)}
