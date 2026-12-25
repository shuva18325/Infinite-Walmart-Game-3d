// ================================ THE CONTAINMENT WING ================================
// He does not live in the shop. He has a floor of his own: reception, a two-door airlock, a gallery
// with windows into his chamber, a control room, and neighbours.
const Site={lights:[],
  // x0,x1,z0,z1 in cells, all walkable; everything between them is solid
  rooms:{hall:[37,51,40,48],gate:[42,46,37,39],d1:[43,45,36,36],lock:[41,47,32,35],d2:[43,45,31,31],south:[33,54,27,30],west:[33,36,9,30],east:[51,54,9,30],north:[33,54,9,12],control:[22,31,9,15],link:[32,32,11,12],plant:[7,8,14,20],pipes:[9,32,18,20],files:[16,30,22,29],filesIn:[24,25,21,21],
    row:[55,82,14,17],cellA:[58,63,8,12],inA:[60,61,13,13],cellB:[66,71,8,12],inB:[68,69,13,13],cellC:[74,79,8,12],inC:[76,77,13,13],store:[60,72,19,25],inStore:[65,66,18,18],ward:[75,83,19,25],inWard:[79,80,18,18]},
  at:(x,z)=>[x-43.5,z-31.5],
  mid(n){const r=this.rooms[n];return[(r[0]+r[1])/2-43.5,(r[2]+r[3])/2-31.5]}
};
function siteWing(rng){
  const R=Site.rooms,A=Site.at,near=(x,z)=>x<15&&z<14||Math.abs(x-44)<=3&&z>=49;
  for(let x=1;x<GRID_W-1;x++)for(let z=1;z<GRID_D-1;z++)if(!near(x,z))grid[gi(x,z)]=G_WALL;
  for(const r of Object.values(R))for(let x=r[0];x<=r[1];x++)for(let z=r[2];z<=r[3];z++)grid[gi(x,z)]=G_WALK;
  Site.lights=[];Site.alarm=0;const lit=(x,z)=>Site.lights.push(A(x,z));
  for(const [x,z] of[[40,43],[48,43],[40,47],[48,47],[44,38],[44,33.5],[36,28.5],[43.5,28.5],[51,28.5],[34.5,24],[34.5,16],[52.5,24],[52.5,16],[36,10.5],[43.5,10.5],[51,10.5],[24.5,12],[29,12],[7.5,17],[14,19],[22,19],[29,19],[19,25.5],[27,25.5],[58,15.5],[64,15.5],[70,15.5],[76,15.5],[81,15.5],[60.5,10],[68.5,10],[76.5,10],[63,22],[69,22],[77,22],[81,22],[4,12.5],[11,12.5]])lit(x,z);
  // ---- the airlock in front of the gallery ----
  const [dx,d1]=A(44,36),[,d2]=A(44,31),out=Slide.build(dx,d1,0,3,{name:'airlock door',title:[['CLEARANCE 3','AIRLOCK   /   ONE DOOR AT A TIME'],['CLEARANCE 3','STAND CLEAR']],ground:'#262338',ink:'#cdb6ff',hp:520}),inn=Slide.build(dx,d2,0,3,{name:'gallery door',title:[['WAIT FOR THE LIGHT','CLEANING TAKES FOUR SECONDS'],['EXIT','CHECK BEHIND YOU']],ground:'#262338',ink:'#cdb6ff',hp:520});
  // the leaves are the lift lobby's; here they carry their own plates
  for(const d of[out,inn])d.leaves.forEach((L,i)=>{for(const k of[-1,1]){const left=(i===0)===(k>0);sign(L,stenciled(left?'SITE 14':'AIRLOCK','','#cdb6ff','#1c1a28',3.7,false),(i?1:-1)*.75,.745,k*.066,1.26,.34,k>0?0:Math.PI)}});
  const idle=d=>({idle:()=>d.broken||d.p===0&&!d.open,close:()=>{if(d.open)Slide.shut(d)}});out.partner=idle(inn);inn.partner=idle(out);Site.locks=[out,inn];
  // ---- the look ----
  const dark=coat(0x15181b,.5,.4),steel=coat(0x59626a,.45,.6),pale=surf('plaster',{m:2,tint:0xd7dbdd,grime:.7}),cold=flat(0xe6f2ff),violet=flat(0x9a6cff),amber=flat(0xffb347),screenMat=(w,h,f,k=1.5)=>{const m=flat(0xffffff,{map:graphic(w,h,f)});m.color.setScalar(k);return m};violet.color.multiplyScalar(1.6);
  const plaque=(t,u,x,z,w,a=0,y=3.2,c='#cdb6ff',b='#14121c')=>{const [p,q]=A(x,z);sign(world,stenciled(t,u,c,b,4.6,false),p,y,q,w,w/4.6,a)};
  const N=0,S=Math.PI,E=-Math.PI/2,W=Math.PI/2;                                              // which way a sign on that wall faces
  // floor lines lead to him
  const b=instances(),line=(x0,z0,x1,z1)=>{const [a,c]=A(x0,z0),[d,e]=A(x1,z1);b.put('lead',cubeUnit,violet,(a+d)/2,.006,(c+e)/2,Math.abs(d-a)+.10,.006,Math.abs(e-c)+.10)};
  line(44,48,44,37);line(44,30,44,28.5);line(44,28.5,34.5,28.5);line(34.5,28.5,34.5,10.5);line(34.5,10.5,44.5,10.5);line(44.5,10.5,44.5,12);
  // reception
  {const g=joint(world,...A(40.5,43.5));for(const x of[-1.1,1.1])prop('desk',g,x,0,0,2.24,0);prop('tv',g,-1.3,.89,0,.67,0);prop('stool',g,-.8,0,-1,.63,0);for(const [x,z] of[[39,43],[40,43],[41,43],[42,43]])grid[gi(x,z)]=G_PROPS;
    for(const x of[48,49.3,50.6]){const [p,q]=A(x,41.2);place('plastic_monobloc_chair_01',p,0,q,{ry:.1*(x-49)})}const [p,q]=A(51,47.6);place('pachira',p,.0,q,{s:1.3});place('security_camera_01',...((v)=>[v[0],4.1,v[1]])(A(37.2,40.3)),{ry:.8,s:1.1});
    plaque('SITE 14','NEZER CLASS CONTAINMENT   /   SIGN IN BEFORE HE SEES YOU',44,39.56,4.6,N,3.45);
    const rules=screenMat(520,700,(c,w,h)=>{c.fillStyle='#e9e6da';c.fillRect(0,0,w,h);c.fillStyle='#1d1b26';c.fillRect(0,0,w,96);c.fillStyle='#cdb6ff';c.font='bold 40px Arial';c.fillText('VISITING HIM',34,62);c.fillStyle='#1f2226';c.font='bold 27px Arial';['1.  Two doors. One open.','2.  Do not stare. He counts.','3.  Do not knock on the glass.','4.  If he follows you, walk.','5.  If the lights go, leave.','6.  If the glass goes, run.','     Shut every door behind you.'].forEach((t,i)=>c.fillText(t,34,160+i*64));c.fillStyle='#8a1f16';c.font='bold 25px Arial';c.fillText('Days since last breach:  0',34,650)},.8);sign(world,rules,...((v)=>[v[0],1.95,v[1]])(A(36.56,44)),1.05,1.41,W);}
  // airlock: nozzles and a grate
  {const [cx,cz]=A(44,33.5),g=joint(world,cx,0,cz);for(const s of[-1,1]){rod(g,steel,[s*3.3,2.9,-1.7],[s*3.3,2.9,1.7],.045,.045,10);for(const z of[-1.2,0,1.2]){rod(g,dark,[s*3.3,2.9,z],[s*3.05,2.72,z],.03,.05,10);rod(g,steel,[s*3.38,0,z],[s*3.38,2.9,z],.02,.02,8)}}for(let i=0;i<14;i++)block(g,i%2?dark:steel,-3.2+i*.49,.008,0,.24,.014,3.4).castShadow=false;union(g,.5,.4);Site.mist={x:cx,z:cz,t:0}}
  // ---- gallery windows into the chamber ----
  const [mx,mz]=A(44,20);
  for(const [cx,s] of[[37,-1],[50,1]]){for(let z=17;z<=22;z++)grid[gi(cx,z)]=G_PROPS;const [x]=A(cx,0),[,z]=A(0,19.5),g=joint(world,x,0,z),wall=shellMat('w'),glass=geo(new THREE.MeshStandardMaterial({color:0x0a1014,roughness:.05,metalness:.2,transparent:true,opacity:.16,envMapIntensity:.8}));
    part(g,geo(new THREE.BoxGeometry(.998,.86,6)),wall,0,.43,0);part(g,geo(new THREE.BoxGeometry(.998,1.9,6)),wall,0,4.05,0);block(g,dark,0,.90,0,1.10,.09,6.1);block(g,dark,0,3.06,0,1.10,.10,6.1);for(const q of[-3,-1,1,3])block(g,dark,0,1.98,q,.16,2.1,.10);union(g,.5,.4);
    const p=part(g,geo(new THREE.BoxGeometry(.05,2.1,6)),glass,0,1.98,0);p.castShadow=false}
  plaque('DO NOT STARE','HE COUNTS HOW LONG',34.5,8.56,2.6,N);plaque('OBSERVATION','WEST GALLERY',32.56,23.5,2.2,W,3.2);plaque('OBSERVATION','EAST GALLERY',55.44,23.5,2.2,E,3.2);plaque('CHAMBER','NEXT TO THE LOCK',40,8.56,2.8,N,3.4);
  // ---- control room ----
  {const [x,z]=A(26.5,9.4),g=joint(world,x,0,z+.4);for(const u of[-2.2,0,2.2])prop('desk',g,u,0,0,2.24,0);for(let u=21+2;u<=30;u++)grid[gi(u,9)]=G_PROPS;for(const u of[-2.6,-.1,2.1])prop('tv',g,u,.89,0,.67,.1*u);for(const u of[-1.6,1.4])prop('stool',g,u,0,1,.63,0);
    const wallScreen=screenMat(900,330,(c,w,h)=>{c.fillStyle='#070a10';c.fillRect(0,0,w,h);const r=mulberry32(3);for(let i=0;i<6;i++){const X=16+(i%3)*294,Y=14+(i>>1>>0?0:0)+(i>2?158:0);c.fillStyle='#10181c';c.fillRect(X,Y,280,146);for(let k=0;k<420;k++){c.fillStyle=`rgba(150,190,180,${r()*.16})`;c.fillRect(X+r()*280,Y+r()*146,2,2)}c.strokeStyle='#41525a';c.lineWidth=3;c.beginPath();c.moveTo(X+20,Y+130);c.lineTo(X+90,Y+60);c.lineTo(X+190,Y+60);c.lineTo(X+262,Y+130);c.stroke();c.fillStyle='#a8ffd0';c.font='bold 16px monospace';c.fillText('N-0'+(i+1),X+10,Y+22)}c.strokeStyle='#e8f4ff';c.lineWidth=4;const X=310+136,Y=14;c.beginPath();c.moveTo(X,Y+40);c.lineTo(X,Y+96);c.moveTo(X,Y+96);c.lineTo(X-14,Y+138);c.moveTo(X,Y+96);c.lineTo(X+15,Y+138);c.moveTo(X-34,Y+104);c.lineTo(X-26,Y+52);c.lineTo(X+26,Y+52);c.lineTo(X+33,Y+104);c.stroke();c.beginPath();c.arc(X,Y+34,11,0,7);c.fillStyle='#e8f4ff';c.fill()},1.3);sign(world,wallScreen,x,2.75,z-.36,5.2,1.9,N);
    rounds(g,dark,3.7,1.02,.12,.62,.42,.30,.03);const btn=rod(g,coat(0xc22a1c,.4),[3.7,1.22,.12],[3.7,1.28,.12],.09,.09,20);Site.sedate={cool:0,btn};
    interactables.push({x:x+3.7,z:z+1.5,r:1.7,dur:1.6,prompt:'',aim:[x+3.7,z+.4],getPrompt:()=>!nezer?'':Site.sedate.cool>0?'Gas is refilling: '+Math.ceil(Site.sedate.cool)+' s':'Put him to sleep [hold E]',canUse:()=>!!nezer&&Site.sedate.cool<=0,onDone:()=>siteSedate()});
    plaque('CONTROL','GAS   /   LIGHTS   /   REGRET',31.44,14,1.9,E,2.5)}
  // ---- records ----
  {for(const [x,z] of[[17,23],[17,25],[17,27],[29.4,24],[29.4,26],[29.4,28]]){const [p,q]=A(x,z);place('worn_metal_rack',p,0,q,{ry:Math.PI/2,s:1.12});for(let k=0;k<4;k++)place('cardboard_box_01',p+(rng()-.5)*.2,[.1,.66,1.22][k%3],q-.4+k*.26,{s:.55,ry:rng()});grid[gi(Math.round(x),z)]=G_PROPS}
    for(const [x,z,a] of[[21,24,0],[25,27,Math.PI]]){const g=joint(world,...A(x,z));prop('desk',g,0,0,0,2.24,a);prop('stool',g,.3,0,a?-1:1,.63,0);grid[gi(x,z)]=grid[gi(x+1,z)]=G_PROPS}plaque('RECORDS','WHAT HE WAS BEFORE',24.5,20.44,2.2,S,3.1)}
  // ---- neighbours ----
  const bars=(x0,x1,z,open)=>{const g=joint(world,0,0,A(0,z)[1]);for(let x=x0;x<=x1;x+=.24){const u=A(x,0)[0];if(open&&x>x0+.4&&x<x1-.2)continue;rod(g,steel,[u,0,0],[u,2.75,0],.022,.022,8)}for(const y of[.06,1.4,2.75])if(!open||y>2)block(g,steel,(A(x0,0)[0]+A(x1,0)[0])/2,y,0,x1-x0+.2,.07,.07);union(g,.45,.6);if(!open)for(let x=Math.ceil(x0);x<=Math.floor(x1);x++)grid[gi(x,z)]=G_PROPS};
  bars(59.6,61.4,13);bars(67.6,69.4,13,true);bars(75.6,77.4,13);
  {const [x,z]=A(60.5,9),m=porcelain(true);m.position.set(x,0,z);m.rotation.y=Math.PI;world.add(m);mannequins.push({g:m,x,z,turned:false});plaque('CELL 01','TURNS WHEN NOBODY LOOKS',60.5,18.0-4.44,1.9,N,3.35,'#f2efe2','#2a2d33')}
  {const [x,z]=A(68.5,9.5);place('SchoolChair_01',x,.32,z,{ry:1,rx:1.45});place('trashbag',x+1.5,0,z-.6,{});plaque('CELL 02','VACANT.   WE THINK.',68.5,13.56,1.9,N,3.35,'#ff9a80','#2a1512');for(let i=0;i<4;i++)block(joint(world,x-1.6+i*.28,1.5,A(0,7.52)[1]),coat(0x0c0a0a,.9),0,0,0,.035,1.5-.2*i,.012)}
  {const [x,z]=A(76.5,8.8),g=joint(world,x,0,z);prop('tv',g,0,.76,0,.67,0);prop('desk',g,0,0,0,1.7,0);place('SchoolChair_01',x,0,z+1.5,{ry:Math.PI});plaque('CELL 03','DO NOT CHANGE THE CHANNEL',76.5,13.56,1.9,N,3.35,'#f2efe2','#2a2d33')}
  // ---- stores and the ward ----
  for(const [x,z] of[[60.6,20.5],[60.6,23],[72.4,20.5],[72.4,23]]){const [p,q]=A(x,z);place('worn_metal_rack',p,0,q,{ry:Math.PI/2,s:1.12});for(let k=0;k<3;k++)place(['plastic_crate_02','metal_tool_chest','cardboard_box_01'][k],p,[.1,.66,1.22][k],q-.3+k*.25,{s:.6});grid[gi(Math.round(x),Math.round(z))]=G_PROPS}
  {const [p,q]=A(66,24);place('industrial_storage_cart',p,0,q,{ry:.2});place('old_military_crate',p+2.4,0,q,{ry:.1});grid[gi(66,24)]=grid[gi(68,24)]=G_PROPS;plaque('STORES','',65.5,17.44+.0,1.6,S,3.1)}
  for(const [x,a] of[[76.5,.1],[80.5,-.2]]){const [p,q]=A(x,24.2),g=joint(world,p,0,q);block(g,coat(0xcfd6d6,.8),0,.56,0,.9,.18,1.95);block(g,steel,0,.40,0,.95,.06,2.0);for(const u of[-.42,.42])for(const v of[-.9,.9])rod(g,steel,[u,0,v],[u,.42,v],.022,.022,8);block(g,coat(0xb9c4c8,.9),0,.70,-.72,.62,.12,.40);union(g,.7,.1);grid[gi(Math.floor(x),24)]=G_PROPS;grid[gi(Math.floor(x),23)]=G_PROPS}{const [p,q]=A(82.6,20.2);place('wheelchair_01',p,0,q,{ry:2.4});plaque('WARD','SURVIVORS ONLY',79.5,17.44,1.8,S,3.1)}
  b.finish();
}
function siteLoot(rng){
  const put=(x,z,id,n)=>{const [p,q]=Site.at(x,z);spawnPickup(p,q,id,n)};
  put(64,21,'bolts',6);put(66,21,'pipe',2);put(68,22,'plate',2);put(70,24,'shells',6);put(63,24,'wires',4);put(77.6,21,'medkit',2);put(82,24,'medkit',1);put(28,14,'keycard',1);put(24,14,'battery',3);put(69,10,'emp',2);put(22,27,'rifleAmmo',24);put(27,25,'coffee',2);
}
function siteSedate(){const n=nezer;Site.sedate.cool=75;Mix.play('switch',.5,.5);Mix.play('breathe',.5,1.6,n.ent);if(n.ent.freed){subtitle('The chamber fills with gas. He is not in it.','#ff6655',4);return}
  n.agitation=0;n.watchT=0;n.ent.active=false;n.glass.hp=Math.min(100,n.glass.hp+30);n.ent.sleep=22;subtitle('Gas released. He sits down. He does not lie down.','#cdb6ff',4)}
function siteFrame(dt){
  if(game.biome!=='NEZER'||!Site.locks)return;const M=Site.mist,[a,b]=Site.locks;if(Site.sedate.cool>0)Site.sedate.cool-=dt;
  // decontamination: standing in the airlock with both doors shut gets you hosed
  const inLock=Math.abs(player.x-M.x)<3.4&&Math.abs(player.z-M.z)<1.9;if(inLock&&!a.p&&!b.p){if(!M.on){M.on=1;M.t=2.2;Mix.play('breathe',.4,1.9)}if(M.t>0){M.t-=dt;if(Math.random()<dt*26)for(const s of[-1,1])chips(V3(M.x+s*2.9,2.5,M.z+(Math.random()-.5)*2.6),'dust',2)}}else if(!inLock)M.on=0;
  if(nezer&&nezer.ent.freed&&!Site.alarm){Site.alarm=1;for(const d of Doors)if(d.leaves&&d.open&&!d.broken)Slide.shut(d);intercom('Containment breach. All doors are closing. Please do not hold them for anyone.','closing')}
}
