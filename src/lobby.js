// ================================ SAFETY LOBBIES ================================
// Every dangerous floor puts a small sealed room between the lift gate and the floor. Two doors, and
// only one of them opens at a time. Steel means steel: nothing hears a quiet person through both.
const Doors=[];                                                            // every steel door a mob can work on
const doorAt=i=>Doors.find(d=>d.key.has(i))||null,doorShut=d=>d.p<(d.shutAt||.7);
// The outer door: two steel halves held together by a turning lock and four pairs of bars, driven by the
// gears in the lintel. Modelled and baked in Blender (tools/lobby_blender.py).
const LOCK={z:.98,face:.105,rod:.46,shoot:.14,open:.50,close:.34};
const Slide={
  stock(){
    if(!this.geo){this.geo={};this.tex=[];const tex=(s,a)=>{const t=texNew(s,'image/avif',{flipY:false,anisotropy:a});this.tex.push(t);surfTex['slide'+this.tex.length]=t;return t};
      this.mat=['a','b'].map(k=>{const nt=tex(LOBBY[k+'t'],4),m=new THREE.MeshStandardMaterial({map:tex(LOBBY[k+'c'],8),normalMap:nt,roughnessMap:nt,roughness:1,metalness:.24,envMapIntensity:1});m.defines={...m.defines,SCANNED:1};
        m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(texture2D(roughnessMap,vUv).b,.06,1.);')};m.customProgramCacheKey=()=>'prop';fixedAssets.add(m);return m});
      this.raw={};for(const [n,p] of Object.entries(LOBBY.parts))this.raw[n]={v:Float32Array.from(fromB64(p.v,Int16Array),v=>v/32767*p.e),n:Float32Array.from(fromB64(p.n,Int8Array),v=>v/127),u:Float32Array.from(fromB64(p.u,Int16Array),v=>v/32767),i:fromB64(p.i,Uint16Array)}}
    this.tex.forEach(t=>texNeed(t))},
  // several parts in one mesh: [name, x, y, z, scale x, turn y]
  fuse(key,list){if(this.geo[key])return this.geo[key];const V=[],N=[],C=[],I=[];for(const [n,x=0,y=0,z=0,sx=1,ry=0] of list){const r=this.raw[n],b=V.length/3,c=Math.cos(ry),s=Math.sin(ry);
      for(let i=0;i<r.v.length;i+=3){const a=r.v[i]*sx,q=r.v[i+2],na=r.n[i]/sx,nq=r.n[i+2],l=Math.hypot(na,r.n[i+1],nq)||1;V.push(a*c+q*s+x,r.v[i+1]+y,q*c-a*s+z);N.push((na*c+nq*s)/l,r.n[i+1]/l,(nq*c-na*s)/l)}
      for(const u of r.u)C.push(u);for(let i=0;i<r.i.length;i+=3)I.push(b+r.i[i],b+r.i[i+(sx<0?2:1)],b+r.i[i+(sx<0?1:2)])}
    const g=this.geo[key]=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(V,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(C,2));g.setIndex(I);return g},
  put(p,g,k,x=0,y=0,z=0){const m=new THREE.Mesh(g,this.mat[k]);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;p.add(m);return m},
  // a word sprayed through a stencil, one per steel panel
  word(t,small){const k='w'+t+small;return this[k]||(this[k]=(()=>{const [c,x]=_cvWH(512,288),r=mulberry32(t.length*7+3);x.textAlign='center';x.fillStyle=x.strokeStyle='#ddd8c6';x.lineJoin='round';let f=210;do x.font='900 '+(f-=6)+'px "Arial Black", Arial, sans-serif';while(x.measureText(t).width>440);x.save();x.translate(256,small?178:206);x.scale(1,Math.min(1.45,190/f));x.lineWidth=f*.07;x.strokeText(t,0,0);x.fillText(t,0,0);x.restore();if(small){x.font='900 44px Arial, sans-serif';x.fillText(small,256,248,470)}
      x.globalCompositeOperation='destination-out';for(let i=0;i<900;i++){x.fillStyle='rgba(0,0,0,'+r()*.75+')';x.beginPath();x.ellipse(r()*512,r()*288,.6+r()**4*16,.5+r()**4*6,r()*3,0,7);x.fill()}for(let i=0;i<14;i++){x.fillStyle='rgba(0,0,0,.5)';x.fillRect(r()*512,0,1+r()*3,288)}for(let i=-3;i<4;i++)x.fillRect(256+i*68-2,0,3.4,288);
      const m=new THREE.MeshStandardMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false,roughness:.62,polygonOffset:true,polygonOffsetFactor:-2});fixedAssets.add(m);return m})())},
  // the board over the door
  board(s){const k='b'+s;return this[k]||(this[k]=(()=>{const [t,ink,bg]={sealed:['SEALED','#ff4a2c','#1a0503'],cycle:['STAND CLEAR','#ffb02c','#1c1002'],open:['OPEN','#5dff9a','#02150a'],broken:['BREACH','#ff2f18','#220301']}[s],[c,x]=_cvWH(512,112);x.fillStyle=bg;x.fillRect(0,0,512,112);x.fillStyle=ink;x.font='bold 74px monospace';x.textAlign='center';x.fillText(t,256,82,490);x.fillStyle='#000a';for(let i=0;i<112;i+=4)x.fillRect(0,i,512,1.4);const m=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c)});m.color.setScalar(2.1);fixedAssets.add(m);return m})())},
  // x,z centre; local +z faces the danger. wide is 2 or 3 cells
  build(x,z,angle,wide,o={}){
    this.stock();const g=joint(world,x,0,z);g.rotation.y=angle;const c=Math.cos(angle),s=Math.sin(angle),at=(u,v)=>[x+u*c+v*s,z+v*c-u*s],W=wide/2,H=LOBBY.hole,big=wide===3,led=flat(0xff3a20),wd=o.words||[['SAFETY','LOBBY','KEEP CLOSED'],['CHECK','SCREEN','THEN OPEN']];
    const leaves=[-1,1].map((k,i)=>{const L=joint(g);
      this.put(L,this.fuse('leaf'+wide+k,[['leaf',0,0,0,k],['teeth',0,i*.17,0,k],...(big?[['ext',0,0,0,k]]:[])]),0);
      L.rods=this.put(L,this.fuse('rods'+wide+k,[-1,1].flatMap(f=>[.60,1.36].map(y=>['rod',k*LOCK.rod,y,f*.152,k*(W-LOCK.rod)]))),0);
      L.cams=[1,-1].map(f=>{const m=this.put(L,this.fuse('cam',[['cam']]),0,0,LOCK.z,f*LOCK.face);if(f<0)m.rotation.y=Math.PI;return m});
      L.pane=part(L,geo(new THREE.PlaneGeometry(H[1]-H[0],H[3]-H[2])),wirePane(),k*(H[0]+H[1])/2,(H[2]+H[3])/2,0);L.pane.castShadow=false;
      [1,-1].forEach((f,q)=>{const n=f>0?i:1-i,m=sign(L,this.word(wd[q][n],n?'':wd[q][2]),k*.51,2.285,f*.1135,.76,.43,f>0?0:Math.PI);m.receiveShadow=true});
      return L});
    this.put(g,this.fuse('frame'+wide,[['lin'],...[-1,1].flatMap(k=>[['jamb',k*(W-.014),0,0,k],['lend',k*W,0,0,k],...(big?[['lext',k,0,0,k]]:[]),['box',k*(W+.68),1.38,k*.60,1,k>0?0:Math.PI]])]),1);
    part(g,geo(new THREE.BoxGeometry(wide,1.90,.998)),shellMat('w'),0,4.05,0);
    const pit=coat(0x070808,.95);for(const k of[-1,1])block(g,pit,k*(W-.002),1.36,0,.008,2.72,.56).castShadow=false;block(g,pit,0,2.725,0,wide,.008,.56).castShadow=false;
    const cogs=[-1,1].flatMap(k=>[-1,1].map(f=>{const m=this.put(g,this.fuse('cog',[['cog']]),0,k*.62,2.728,f*.20);m.rotation.z=k*.2;return m})),
      boards=[1,-1].map(f=>sign(g,this.board('sealed'),0,2.985,f*.8305,.76,.166,f>0?0:Math.PI)),
      lamps=[1,-1].map(k=>{const l=part(g,geo(new THREE.PlaneGeometry(.15,.028)),led,k*(W+.68),1.515,k*.6225);l.rotation.y=k>0?0:Math.PI;return l}),
      strips=[-1,1].flatMap(k=>[-1,1].map(f=>{const m=part(g,geo(new THREE.PlaneGeometry(.022,1.80)),led,k*(W+.128),1.62,f*.6625);m.rotation.y=f>0?0:Math.PI;return m})),
      beacons=[-1,1].flatMap(k=>[-1,1].map(f=>{const b=joint(g,k*(W-.12),3.20,f*.52),dome=egg(b,flat(0x5a2606),0,0,0,.075,.095,.075,14),beam=joint(b);dome.castShadow=false;block(b,led.base||(led.base=coat(0x15181a,.5,.4)),0,-.07,0,.20,.05,.20);for(const q of[0,Math.PI]){const m=part(beam,Gate.fan,Gate.glow);m.rotation.y=q;m.castShadow=false}beam.visible=false;return{dome,beam,k:k*f}})),
      lights=[1,-1].map(f=>{const l=new THREE.PointLight(0xff8a22,0,8,1.6);l.position.set(0,2.9,f*1.5);g.add(l);return l});
    if(o.title)for(const k of[1,-1]){const t=o.title[k>0?0:1];if(t)sign(g,stenciled(t[0],t[1],o.ink||'#f2efe2',o.ground||'#1b2326',5,false),0,3.72,k*.53,Math.min(wide*.95,2.6),Math.min(wide*.95,2.6)/5,k>0?0:Math.PI)}
    const cells=(big?[-1,0,1]:[-.5,.5]).map(u=>worldToCell(...at(u,0))),d={g,leaves,lamps,led,cogs,boards,strips,beacons,lights,cells,key:new Set(cells.map(q=>gi(...q))),x,z,cx:x,cz:z,angle,at,wide,travel:W-.02,shutAt:.62,p:0,k:0,v:0,rest:0,warn:0,fall:0,side:-1,open:false,want:0,t:0,hp:o.hp||420,max:o.hp||420,broken:false,jolt:0,auto:o.auto??7,name:o.name||'door',set:0,partner:null,lean:!!o.lean,hit:v=>Slide.hit(d,v)};
    for(const [i,j] of cells){const [ax,az]=cellToWorld(i,j);barricades.push({mesh:g,cx:i,cz:j,x:ax,z:az,hp:1e9,max:1e9,welded:false,grabbable:false,isSafetyDoor:true,door:d})}
    for(const v of[-1.45,1.45]){const [ix,iz]=at(0,v);interactables.push({x:ix,z:iz,r:2.1,dur:.4,prompt:'',aim:[x,z],getPrompt:()=>d.broken?(Gate.parts()?'Fix the '+d.name+' [hold E]  2 bolts, 1 pipe':'The '+d.name+' is broken. Needs 2 bolts and 1 pipe'):d.want?'':(d.open?'Close':'Open')+' the '+d.name+' [hold E]',canUse:()=>!d.want&&(!d.broken||Gate.parts()),onDone:()=>this.use(d)})}
    Doors.push(d);this.cells(d);return d},
  cells(d){const on=doorShut(d);for(const [x,z] of d.cells){const i=gi(x,z);if(on&&grid[i]===G_WALK)grid[i]=G_BARR;if(!on&&grid[i]===G_BARR)grid[i]=G_WALK}for(const b of barricades)if(b.door===d)b.welded=on},
  set(d,open){d.open=open;d.p=d.k=open?1:0;d.v=d.rest=d.warn=d.want=d.t=d.fall=0;this.cells(d);this.pose(d)},
  inside(d,o,m=.35){const dx=o.x-d.x,dz=o.z-d.z,c=Math.cos(d.angle),s=Math.sin(d.angle);return Math.abs(dx*c-dz*s)<d.wide/2+.1&&Math.abs(dx*s+dz*c)<.4+m},
  use(d){
    if(d.broken){inv.counts.bolts-=2;inv.counts.pipe-=1;refreshHotbar();d.broken=false;d.hp=d.max*.7;d.open=false;d.fall=0;d.k=1;this.puff(d,1);Mix.play('reload',.5,.6);subtitle('Sealed again.','#8fe0b0',2.5);return}
    Mix.play('switch',.35,.8);if(d.open){this.shut(d);return}
    const q=d.partner;if(q&&!q.idle()){q.close();d.want=5;subtitle('One door at a time. Cycling.','#ffd98a',2.2)}else this.go(d)},
  go(d){d.open=true;d.want=d.t=0;d.warn=2.6;if(d.k<1){Mix.play('reload',.42,.46,d);Mix.play('scan',.16,.55,d)}emitNoise(d.x,d.z,10,.5,'door')},
  shut(d){d.open=false;d.v=0;d.warn=2.2;Mix.play('scan',.16,.48,d);Mix.play('slide',.4,.8,d)},
  // steam out of the frame when the seal goes, dust when the halves meet
  puff(d,k=1){const c=Math.cos(d.angle),s=Math.sin(d.angle),W=d.wide/2;for(const f of[-1,1])for(const q of[-1,1])for(let i=0;i<4*k;i++)Steam.puff(...(([a,b])=>[a,1.9+Math.random()*.5,b])(d.at(q*(W-.05),f*.42)),(-q*c*(1.1+Math.random())+f*s*.7),.15+Math.random()*.4,(q*s*(1.1+Math.random())+f*c*.7),.26+Math.random()*.2)},
  dust(d,y=.1,n=6){for(let i=0;i<n;i++){const [a,b]=d.at((Math.random()-.5)*d.wide,(Math.random()-.5)*.9);Steam.puff(a,y,b,(Math.random()-.5)*1.2,.25,(Math.random()-.5)*1.2,.22,1)}},
  hit(d,v){if(d.broken||!doorShut(d))return;const near=(e)=>{const [,q]=this.local(d,e);return q},who=[...enemies,...(nezer&&nezer.ent.freed?[nezer.ent]:[])].filter(e=>!e.dead&&dist2d(e.x,e.z,d.x,d.z)<3.2)[0];if(who)d.side=-Math.sign(near(who))||-1;
    d.hp-=Math.min(v,110);d.jolt=1;d.hot=v>60;const l=dist2d(player.x,player.z,d.x,d.z);Mix.play('slam',.45,.74+Math.random()*.1,d);if(l<7)shakeCam(v>60?.45:.22);chips(V3(d.x+(Math.random()-.5),.8+Math.random()*1.2,d.z),v>60?'spark':'dust',v>60?14:3);this.dust(d,2.7,v>60?5:2);
    if(d.hp<=0){d.broken=d.open=true;d.want=d.v=0;d.p=.8;d.k=1;d.fall=.001;d.fv=v>60?2.2:.7;d.warn=7;this.cells(d);Mix.play('slam',.75,.45,d);Mix.play('blast',.22,.6,d);chips(V3(d.x,1.4,d.z),'spark',26);this.puff(d,2);shakeCam(l<10?.9:.2);subtitle('The '+d.name+' gives way.','#ff6655',3)}},
  local(d,o){const dx=o.x-d.x,dz=o.z-d.z,c=Math.cos(d.angle),s=Math.sin(d.angle);return[dx*c-dz*s,dx*s+dz*c]},
  pose(d){const t=game.time,j=d.jolt>0?Math.sin(d.jolt*74)*d.jolt*(d.hot?.05:.03):0,w=d.broken?0:Math.max(0,1-d.hp/d.max),run=d.v>.2?Math.sin(t*61)*.0022*Math.min(1,d.v):0,turn=(1-d.k)*Math.PI/2,lit=d.broken?'broken':d.warn>0||d.k>0&&d.k<1||d.p>0&&d.p<1||d.want?'cycle':d.open?'open':'sealed';
    d.leaves.forEach((L,i)=>{const k=i?1:-1;L.position.set(k*d.p*d.travel,run,j+d.side*w*w*.15);L.rotation.set(0,k*d.side*w*w*.10,0);
      if(d.broken){const f=Math.min(1,d.fall);if(i){L.position.set(k*d.travel*.86,-.02,d.side*.05);L.rotation.set(d.side*.03*f,k*d.side*.13,-.045)}else if(d.lean){L.position.set(k*d.travel*.80,0,d.side*.10);L.rotation.set(d.side*.16*f,-k*.16,.075*f)}else{L.position.set(0,.16*f,d.side*(.10+.1*f));L.rotation.set(d.side*1.525*f,.0,.06*f*(1-f)*4)}}
      L.rods.position.x=k*LOCK.shoot*(1-d.k);L.cams[0].rotation.z=turn+(i?0:Math.PI);L.cams[1].rotation.z=-turn+(i?Math.PI:0);L.pane.material=wirePane(d.hp<d.max*.55||d.broken)});
    d.cogs.forEach((m,i)=>m.rotation.z=.2+(i<2?-1:1)*d.p*d.travel/.122);if(d.lit!==lit){d.lit=lit;d.boards.forEach(b=>b.material=this.board(lit))}
    d.led.color.setHex({broken:Math.sin(t*9)>0?0xff2010:0x2a0402,cycle:Math.sin(t*16)>0?0xffa020:0x3a2000,open:0x38e07a,sealed:0xff3a20}[lit]).multiplyScalar(1.8);
    const on=d.warn>0&&(!d.broken||Math.random()>.2);d.beacons.forEach(b=>{b.dome.material.color.setHex(on?0xff9a2c:0x4a2206).multiplyScalar(on?3:1);b.beam.visible=on;b.beam.rotation.y=t*5.4*(b.k>0?1:-1)});d.lights.forEach((l,i)=>{l.intensity=on?1.5+1.1*Math.sin(t*10.8+i*1.6):0;l.color.setHex(d.broken?0xff3a18:0xff8a22)})},
  move(d,dt){const busy=(d.open||d.p>0)&&(this.inside(d,player)||enemies.some(e=>!e.dead&&!['ghost','specter'].includes(e.type)&&this.inside(d,e,.15))),l=dist2d(player.x,player.z,d.x,d.z);
    if(d.open){d.t=busy?0:d.t+dt;if(d.auto&&d.t>d.auto){this.shut(d);return}
      if(d.k<1){const k=d.k;d.k=Math.min(1,d.k+dt/LOCK.open);if(k<.5&&d.k>=.5)Mix.play('pipe',.30,.55,d);if(d.k===1){d.rest=.12;d.jolt=.35;d.hot=0;this.puff(d);Mix.play('slam',.30,1.35,d);Mix.play('breathe',.24,2.1,d);if(l<5)shakeCam(.12)}}
      else if(d.rest>0){d.rest-=dt;d.p=Math.max(d.p,.02);if(d.rest<=0)Mix.play('slide',.5,.62,d)}
      else if(d.p<1){d.v=Math.min(d.v+dt*4.6,2.0,(1-d.p)*6+.4);d.p=Math.min(1,d.p+d.v*dt);if(d.p===1){d.v=0;d.jolt=.3;d.hot=0;Mix.play('slam',.34,.82,d);this.dust(d,2.7,3);if(l<6)shakeCam(.14)}}}
    else if(d.p>0){if(busy&&d.p>.25){d.v=0;return}d.v=Math.min(3,d.v+dt*6.5);d.p=Math.max(0,d.p-d.v*dt);if(!d.p){d.v=0;d.rest=.10;d.jolt=.7;d.hot=0;Mix.play('slam',.62,.62,d);this.dust(d,.08,8);if(l<7)shakeCam(.34)}}
    else if(d.rest>0)d.rest-=dt;
    else if(d.k>0){const k=d.k;d.k=Math.max(0,d.k-dt/LOCK.close);if(k===1)Mix.play('reload',.40,.62,d);if(!d.k){d.jolt=.22;d.warn=0;Mix.play('pipe',.42,.42,d);Mix.play('slam',.26,1.5,d,.03);if(l<5)shakeCam(.1)}}},
  update(dt){
    for(const d of Doors){if(!d.leaves)continue;const was=doorShut(d),p0=d.p,k0=d.k;d.jolt=Math.max(0,d.jolt-dt*2.8);d.warn=Math.max(0,d.warn-dt);
      if(d.want>0){d.want-=dt;if(d.partner.idle())this.go(d);else if(d.want<=0){d.want=0;subtitle('The other door will not close. Something is in it.','#ff9a80',3)}}
      if(!d.broken)this.move(d,dt);
      else if(d.fall>0&&d.fall<1){d.fv+=dt*5.5*(.25+d.fall);d.fall=Math.min(1,d.fall+d.fv*dt);if(d.fall===1){const [a,b]=d.at(-.6,d.side*1.8);Mix.play('slam',.9,.36,d);shakeCam(dist2d(player.x,player.z,a,b)<9?1:.2);for(let i=0;i<12;i++)Steam.puff(a+(Math.random()-.5)*1.6,.1,b+(Math.random()-.5)*2,(Math.random()-.5)*2.2,.2,(Math.random()-.5)*2.2,.3,1)}}
      else if(d.warn>0&&Math.random()<dt*2.4){const [a,b]=d.at((Math.random()-.5)*d.wide,d.side*.5);chips(V3(a,2.7,b),'spark',5);Mix.play('arc',.14,1,d)}
      if(was!==doorShut(d)||!d.set){d.set=1;this.cells(d)}if(d.p!==p0||d.k!==k0||d.jolt>0||d.broken||d.want||d.warn>0||d.open!==d.was){d.was=d.open;this.pose(d)}else if(d.beacons[0].beam.visible)this.pose(d)}
    Steam.frame(dt);Lobby.frame(dt)}
};
// soft grey puffs: steam, plaster dust
const Steam={pool:[],n:0,
  puff(x,y,z,vx,vy,vz,s=.25,dust=0){if(!world||dist2d(x,z,player.x,player.z)>18)return;if(!this.tex){const [c,g]=_cvWH(128,128),r=mulberry32(9);for(let i=0;i<46;i++){const a=r()*6.3,l=r()*34,q=12+r()*26,X=64+Math.cos(a)*l,Y=64+Math.sin(a)*l,k=g.createRadialGradient(X,Y,0,X,Y,q);k.addColorStop(0,'rgba(255,255,255,.13)');k.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=k;g.fillRect(0,0,128,128)}this.tex=new THREE.CanvasTexture(c)}
    let o=this.pool[this.n%40];if(!o){const m=new THREE.SpriteMaterial({map:this.tex,transparent:true,depthWrite:false,opacity:0});fixedAssets.add(m);o=this.pool[this.n%40]=new THREE.Sprite(m);o.castShadow=false}this.n++;
    if(o.parent!==world)world.add(o);o.visible=true;o.position.set(x,y,z);o.v=[vx,vy,vz];o.s=s;o.t=0;o.life=dust?1.5:.9+Math.random()*.4;o.top=dust?.34:.62;o.material.rotation=Math.random()*6.3;o.material.color.setHex(dust?0x6b6459:0xb9beba).multiplyScalar(game.power==='OFF'?.3:game.shift==='NIGHT'?.55:.95)},
  frame(dt){for(const o of this.pool){if(!o||!o.visible)continue;o.t+=dt/o.life;if(o.t>=1||o.parent!==world){o.visible=false;continue}const k=Math.exp(-dt*2.2);o.v[0]*=k;o.v[1]=o.v[1]*k+dt*.10;o.v[2]*=k;o.position.x+=o.v[0]*dt;o.position.y+=o.v[1]*dt;o.position.z+=o.v[2]*dt;const s=o.s*(1+o.t*4.4);o.scale.set(s*1.3,s,1);o.material.opacity=o.top*Math.min(1,o.t*9)*(1-o.t)**1.5}}
};
function wirePane(cracked){const key=cracked?'c':'m';return wirePane[key]||(wirePane[key]=(()=>{const [c,x]=_cvWH(384,192),r=mulberry32(5);x.fillStyle='#aebfb42b';x.fillRect(0,0,384,192);for(let i=0;i<50;i++){x.fillStyle='rgba(20,18,12,'+r()*.12+')';x.beginPath();x.ellipse(r()*384,r()*192,10+r()*50,6+r()*36,r()*3,0,7);x.fill()}x.strokeStyle='#1c2220a0';x.lineWidth=1.5;for(let i=-8;i<18;i++){x.beginPath();x.moveTo(i*24,0);x.lineTo(i*24+192,192);x.moveTo(i*24+192,0);x.lineTo(i*24,192);x.stroke()}
  if(cracked){const X=150,Y=84;x.fillStyle='#e8efe933';x.beginPath();x.arc(X,Y,46,0,7);x.fill();x.strokeStyle='#eef5efcc';for(let i=0;i<17;i++){let a=i/17*6.3+r()*.2,px=X,py=Y;x.lineWidth=1+r()*1.6;x.beginPath();x.moveTo(px,py);for(let q=0;q<7;q++){a+=(r()-.5)*.5;const l=10+r()*30;px+=Math.cos(a)*l;py+=Math.sin(a)*l;x.lineTo(px,py)}x.stroke()}for(const q of[14,30,52]){x.beginPath();for(let i=0;i<=17;i++){const a=i/17*6.3,l=q*(.8+r()*.4);x.lineTo(X+Math.cos(a)*l,Y+Math.sin(a)*l)}x.stroke()}}
  const m=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false,side:THREE.DoubleSide});fixedAssets.add(m);return m})())}
// ---- the room in front of the lift ----
const Lobby={out:null,rect:null,calm:0,heard:-99,
  reset(){Doors.length=0;this.out=this.rect=this.radar=null},
  wants(b=game.biome){return !safeFloor()},
  build(){
    this.calm=0;this.heard=-99;if(!this.wants())return;const e=elevatorInfo,c=Math.cos(e.angle),s=Math.sin(e.angle),at=(u,v)=>[e.x+u*c+v*s,e.z+v*c-u*s],shop=game.biome==='RETAIL',wall=shellMat('w');
    if(!shop){for(let v=2;v<=7;v++)for(let u=-3;u<=3;u++){const [x,z]=worldToCell(...at(u,v)),i=gi(x,z);if(Math.abs(u)===3||v===7&&Math.abs(u)>1)grid[i]=G_WALL;else if(v>2)grid[i]=G_WALK}
      const g=joint(world,e.x,0,e.z);g.rotation.y=e.angle;for(const k of[-1,1])part(g,geo(new THREE.BoxGeometry(.46,5,.2)),wall,k*2.33,2.5,2.26);part(g,geo(new THREE.BoxGeometry(5.1,.98,.2)),wall,0,4.56,2.26)}
    const [x,z]=shop?[32.5,-25]:at(0,7),d=this.out=Slide.build(x,z,e.angle,shop?2:3,{name:'outer door',lean:shop,title:shop?null:[['SAFETY LOBBY','FREIGHT LIFT   /   KEEP CLOSED'],['CHECK THE SCREEN','THEN OPEN']],ground:'#7a1f14'});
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
