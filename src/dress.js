// ================================ SET DRESSING ===============================
// Scanned props (Poly Haven, CC0) placed as instanced clusters, plus the bones of
// a real building: columns, pilasters, staff doors, posters, litter, broken tiles.
function stockLoad(k){
  const d=PROPS[k];if(!d)throw new Error('no prop '+k);const g=stocks[k]=new THREE.Group();g.name=k;g.userData.dim=d.d;
  Object.defineProperty(g.userData,'tex',{value:[],enumerable:false});   // clones copy userData as JSON; textures must not go along
  const tex=s=>{const t=texNew(s,'image/avif',{flipY:false,wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,anisotropy:4});surfTex['prop'+k+Object.keys(surfTex).length]=t;g.userData.tex.push(t);return t};
  for(const p of d.p){const q=new THREE.BufferGeometry();
    q.setAttribute('position',new THREE.BufferAttribute(Float32Array.from(fromB64(p.v,Int16Array),v=>v/32767*d.e),3));q.setAttribute('normal',new THREE.BufferAttribute(fromB64(p.n,Int8Array),3,true));
    q.setAttribute('uv',new THREE.BufferAttribute(Float32Array.from(fromB64(p.u,Int16Array),v=>v/4096),2));q.setIndex(new THREE.BufferAttribute(fromB64(p.i,p.w?Uint32Array:Uint16Array),1));
    const leafy=/fern|calathea|anthurium|pachira/.test(k),nt=tex(p.t),m=new THREE.MeshStandardMaterial({map:tex(p.c),normalMap:nt,roughnessMap:nt,roughness:1,metalness:k==='trashbag'?0:p.m>.35?Math.min(.9,p.m+.2):p.m,side:leafy?THREE.DoubleSide:THREE.FrontSide,envMapIntensity:.9});
    m.defines={...m.defines,SCANNED:1};m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(texture2D(roughnessMap,vUv).b,.06,1.);')};m.customProgramCacheKey=()=>'prop';
    fixedAssets.add(m);const o=new THREE.Mesh(q,m);o.receiveShadow=true;g.add(o)}
  return g;
}
const Set3={items:new Map()};
function place(k,x,y,z,o={}){               // queue an instance; flushed into one draw per part and 22 m zone
  const d=PROPS[k].d,s=o.s||1,q=new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx||0,o.ry||0,o.rz||0,'YXZ')),m=new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),q,new THREE.Vector3(s,s,s)),id=k+'|'+Math.floor((x+44)/22)+'|'+Math.floor((z+32)/22);
  if(!Set3.items.has(id))Set3.items.set(id,[]);const meta=KIND[k]?{k,m,s,cl:place.cl,parts:[]}:null;Set3.items.get(id).push([m,o.tint,meta]);
  if(!o.rx&&!o.rz&&d[1]*s>.3)volStamp(x,z,d[0]*s,d[2]*s,y,y+d[1]*s,o.ry||0);
}
function placeFlush(){
  for(const [id,list] of Set3.items){const src=stockNeed(id.split('|')[0]);
    for(const c of src.children){const im=geo(new THREE.InstancedMesh(c.geometry,c.material,list.length)),t=new THREE.Color(),sp=new THREE.Sphere(),bb=new THREE.Box3(),v=new THREE.Vector3();
      list.forEach(([m,h],i)=>{im.setMatrixAt(i,m);im.setColorAt(i,t.setHex(h??0xffffff));bb.expandByPoint(v.setFromMatrixPosition(m))});im.castShadow=im.receiveShadow=true;
      // cull whole zones: share attributes, private bounds
      const g2=new THREE.BufferGeometry();g2.index=c.geometry.index;g2.attributes=c.geometry.attributes;list.forEach(([,,q],i)=>q?.parts.push([im,i]));im.updateMatrixWorld();bb.getBoundingSphere(sp);sp.radius+=3;const inv=sp;g2.boundingSphere=inv;im.geometry=g2;world.add(im)}
    for(const [,,q] of list)if(q)looseAdd(q.k,q.m,q.s,q.parts,q.cl)}
  Set3.items.clear();
}
const isFree=(x,z,r=1)=>{const [cx,cz]=worldToCell(x,z);for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){const i=cx+a,j=cz+b;if(i<1||j<1||i>86||j>62||grid[gi(i,j)]!==G_WALK||nearRooms(i,j)||Pit.at(...cellToWorld(i,j)))return false}return true};
// ---- clusters: (x,z,rng,a) place things and claim the floor they stand on ------
const CLUSTER={
  boxes(x,z,r,a){const n=3+(r()*5|0);for(let i=0;i<n;i++){const s=1+r()*.75,u=x+(r()-.5)*1.25,v=z+(r()-.5)*1.1;place('cardboard_box_01',u,0,v,{s,ry:r()*6.3});if(r()<.55)place('cardboard_box_01',u+(r()-.5)*.12,.34*s,v+(r()-.5)*.1,{s:s*.84,ry:r()*6.3})}obstacle(x,z,1.5,1.3)},
  pallet(x,z,r,a){const c=Math.cos(a),s=Math.sin(a),P=(u,v)=>[x+u*c+v*s,z-u*s+v*c],w=surf('ply',{m:1.1,tint:0xb79b74});for(let i=-2;i<=2;i++){const [u,v]=P(0,i*.23);Pal.b.put('slat',cubeUnit,Pal.wood,u,.125,v,1.2,.022,.11,a);}for(const i of [-.52,0,.52]){const [u,v]=P(i,0);Pal.b.put('slat',cubeUnit,Pal.wood,u,.06,v,.1,.1,1.02,a)}
    const h=1+(r()*3|0);for(let y=0;y<h;y++)for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j+=2){if(y===h-1&&r()<.4)continue;const [u,v]=P(i*.39+(r()-.5)*.03,j*.25);place('cardboard_box_01',u,.137+y*.335,v,{s:.98,ry:a+(r()<.5?0:Math.PI)+(r()-.5)*.05})}obstacle(x,z,1.5,1.4)},
  bags(x,z,r,a){for(let y=0;y<4;y++)for(let i=0;i<3;i++)if(y<3||r()<.6)place('cement_bag',x+(i-1)*.48*Math.cos(a)+(r()-.5)*.04,y*.165,z-(i-1)*.48*Math.sin(a),{ry:a+(y%2)*.06+(r()-.5)*.08});obstacle(x,z,1.5,1.1)},
  trash(x,z,r,a){const n=3+(r()*4|0);for(let i=0;i<n;i++)place('trashbag',x+(r()-.5)*1.5,i>4?.4:0,z+(r()-.5)*1.1,{s:.85+r()*.45,ry:r()*6.3,rx:(r()-.5)*.3});if(r()<.7)place('trashcan',x+.8,0,z+.5,{ry:r()*6,...(r()<.4?{rx:1.5,s:1}:{})});obstacle(x,z,1.6,1.2)},
  rack(x,z,r,a){place('worn_metal_rack',x,0,z,{ry:a,s:1.12});for(let y of [.1,.66,1.22])for(let i=-1;i<=1;i++)if(r()<.62)place(['cardboard_box_01','plastic_crate_02','cardboard_box_01','metal_tool_chest'][r()*4|0],x+Math.cos(a)*i*.3,y,z-Math.sin(a)*i*.3,{s:.58+r()*.14,ry:a+(r()-.5)*.5});obstacle(x,z,1.1,1.1)},
  barrels(x,z,r){for(let i=0;i<3+(r()*3|0);i++)place(r()<.5?'Barrel_01':'barrel_03',x+(i%2)*.68-.3+(r()-.5)*.1,0,z+(i>>1)*.68-.3,{ry:r()*6});if(r()<.5)place('barrel_03',x+1.1,.31,z+.2,{rx:Math.PI/2,ry:r()*6});obstacle(x,z,1.6,1.6)},
  tools(x,z,r,a){place('tool_cart',x,0,z,{ry:a});place('drill_press_01',x+Math.cos(a)*1.25,.0,z-Math.sin(a)*1.25,{ry:a,s:1.5});place('metal_tool_chest',x+Math.cos(a)*-1.15,0,z+Math.sin(a)*1.15,{ry:a+.3});obstacle(x,z,2.6,1.4)},
  cart(x,z,r,a){place('industrial_storage_cart',x,0,z,{ry:a});for(let i=0;i<3;i++)place('cardboard_box_01',x+(r()-.5)*.8,.36+(r()<.3?.35:0),z+(r()-.5)*.4,{ry:r()*6,s:.9});obstacle(x,z,1.6,1.3)},
  dollyboxes(x,z,r,a){place('hand_truck',x,0,z,{ry:a});CLUSTER.boxes(x+1.2*Math.sin(a),z+1.2*Math.cos(a),r,a)},
  chairs(x,z,r,a){const k=r()<.5?'SchoolChair_01':'plastic_monobloc_chair_01';for(let i=0;i<3;i++){const f=r()<.45;place(k,x+(r()-.5)*2,f?.32:0,z+(r()-.5)*2,{ry:r()*6.3,rx:f?1.45:0})}obstacle(x,z,1.4,1.4)},
  table(x,z,r,a){const t=surf('ply',{m:1.3,tint:0xd2c6b2,grime:.8});Pal.b.put('ttop',()=>new THREE.CylinderGeometry(.5,.5,1,30),t,x,.74,z,1.3,.04,1.3);Pal.b.put('tleg',tubeUnit,Pal.steel,x,.37,z,.08,.72,.08);Pal.b.put('tfoot',tubeUnit,Pal.dark,x,.015,z,.6,.03,.6);for(let i=0;i<4;i++){const q=a+i*1.571+(r()-.5)*.4,d=.95+r()*.35;if(r()<.88)place('plastic_monobloc_chair_01',x+Math.sin(q)*d,0,z+Math.cos(q)*d,{ry:q+Math.PI+(r()-.5)*.7})}for(let i=0;i<2;i++)place(['can_rusted','lubricant_spray'][i],x+(r()-.5)*.8,.76,z+(r()-.5)*.8,{s:.85,ry:r()*6});obstacle(x,z,2,2)},
  wheelchair(x,z,r,a){place('wheelchair_01',x,0,z,{ry:a+(r()-.5)});obstacle(x,z,1,1)},
  lounge(x,z,r,a){if(['LV777','LV999'].includes(game.biome))Pal.b.put('rug',cubeUnit,surf('carpetold',{m:1.4,tint:game.biome==='LV999'?0x8a2a22:0x6d4a35,grime:.9}),x,.008,z,4.6,.016,4.4);place('sofa_02',x,0,z-1.05,{});place('sofa_02',x,0,z+1.35,{ry:Math.PI});place('coffee_table_round_01',x,0,z+.15,{s:.85});place(r()<.5?'boombox':'Television_01',x+.05,.42,z+.15,{ry:r()*6,s:.8});for(const q of [-1.35,1.35])planter(x+q,z-1.1,.5,r,'calathea',2.1);obstacle(x,z,2,3.2)},
  barrier(x,z,r,a){place('concrete_road_barrier',x,0,z,{ry:a});place('concrete_road_barrier',x+1.7*Math.cos(a+.3),0,z-1.7*Math.sin(a+.3),{ry:a+.35});obstacle(x,z,1.8,1.2)},
  crates(x,z,r,a){for(let i=0;i<3+(r()*3|0);i++)place(r()<.5?'wooden_crate_02':'plastic_crate_02',x+(r()-.5)*1.3,r()<.3?.46:0,z+(r()-.5)*1.1,{ry:r()*6.3,s:1+r()*.25});obstacle(x,z,1.5,1.4)},
  statue(x,z,r,a){place('gothic_statue',x,0,z,{ry:a,s:1.25});obstacle(x,z,1.8,1.8)},
  bust(x,z,r,a){Pal.b.put('plinth',cubeUnit,Pal.stone,x,.55,z,.5,1.1,.5);place('marble_bust_01',x,1.1,z,{ry:a,s:1.5});obstacle(x,z,1,1)},
  flood(x,z,r,a){place('floodlight',x,0,z,{ry:a});CLUSTER.crates(x+1.2,z+.6,r,a);const L=new THREE.PointLight(0xffe2b0,1.4,11,2);L.position.set(x+Math.sin(a)*.6,1.7,z+Math.cos(a)*.6);world.add(L)},
  plants(x,z,r,a){planter(x,z,1.7,r)},
  wet(x,z,r,a){place('WetFloorSign_01',x,0,z,{ry:r()*6,s:1.05});},
};
let Pal={};
function planter(x,z,w,r,kind,s=1){
  Pal.b.put('pot',cubeUnit,Pal.pot,x,.24*(w>1?1:1.1),z,w,.48,w);Pal.b.put('soil',cubeUnit,Pal.soil,x,.47,z,w-.09,.05,w-.09);
  if(kind){place(kind,x,.48,z,{s,ry:r()*6});return}
  place('pachira',x+(r()-.5)*.4,.44,z+(r()-.5)*.4,{s:1.25+r()*.5,ry:r()*6});for(let i=0;i<6;i++){const a=i*1.05+r(),q=.62*w/1.7;place(['fern','anthurium','calathea'][i%3],x+Math.cos(a)*q,.46,z+Math.sin(a)*q,{s:.8+r()*.5,ry:r()*6})}obstacle(x,z,w,w);
}
// kit: columns, clusters (name:weight), litter count, ceiling kind, wall hangings
const KIT={
  NEZER:{n:0,c:'',lit:55,wall:'',ceil:'drop'},
  RETAIL:{n:16,c:'boxes3 pallet3 dollyboxes2 wet1',lit:70,wall:'racks doors posters boxes',col:0},ARMORY:{n:20,c:'crates3 pallet2 barrels1 cart2',lit:60,wall:'racks doors',col:1},
  BACKROOMS:{n:26,c:'pallet4 boxes3 trash2 rack2 bags1 dollyboxes1',lit:150,wall:'racks doors pipes',col:1},COLD:{n:24,c:'pallet4 crates3 cart2 rack2',lit:40,wall:'racks doors',col:1},
  YELLOW_HALL:{n:13,c:'chairs3 wheelchair1 table2 trash1',lit:46,wall:'',ceil:'drop'},EMPLOYEE_MAZE:{n:16,c:'chairs2 boxes2 rack2 cart1 trash1',lit:110,wall:'doors posters',ceil:'drop'},
  SEASONAL:{n:16,c:'boxes3 crates2 trash2',lit:120,wall:'racks doors',col:1},WRONG:{n:8,c:'boxes1 chairs1',lit:20,wall:'doors doors doors',col:0},CHECKOUTS:{n:14,c:'boxes2 trash2 wet1',lit:120,wall:'doors posters',col:1},
  FLOODED:{n:18,c:'barrels3 crates2 pallet1',lit:50,wall:'pipes doors',col:1,wet:1},BACKWATER:{n:0,c:'',lit:0,wall:''},LV000:{n:24,c:'boxes2 chairs2 table3 rack1 trash1',lit:170,wall:'doors posters',ceil:'drop'},
  LV020:{n:26,c:'trash5 barrier2 chairs1 barrels1 wheelchair1 crates1',lit:260,wall:'pipes posters'},LV100:{n:9,c:'chairs1 crates2 boxes1',lit:90,wall:'',leaves:1},HYPER:{n:14,c:'lounge3 plants4',lit:40,wall:''},
  LV234:{n:10,c:'boxes1 bust2',lit:30,wall:'doors',col:0},LV666:{n:18,c:'statue4 bust2 trash1',lit:130,wall:'',leaves:1},LV12245:{n:20,c:'pallet5 bags2 cart2 barrels1',lit:80,wall:'racks doors pipes',col:1},
  LV2000:{n:14,c:'chairs3 boxes2',lit:90,wall:'doors',ceil:'drop',wet:1},LV404:{n:26,c:'chairs2 wheelchair2 boxes1',lit:70,wall:'doors doors'},LV011:{n:20,c:'pallet3 crates3',lit:20,wall:'racks',col:1},
  LV045:{n:18,c:'barrels4 tools2 cart1',lit:70,wall:'pipes doors',col:1},LV090:{n:6,c:'crates1 chairs1',lit:30,wall:'doors'},LV222:{n:16,c:'trash3 boxes2 wheelchair1',lit:190,wall:'doors posters',col:1},
  LV333:{n:22,c:'chairs3 wheelchair2 table2',lit:80,wall:'doors',ceil:'drop'},LV515:{n:16,c:'barrels2 crates3 pallet1',lit:40,wall:'pipes racks',col:1,wet:1},LV777:{n:24,c:'lounge4 table6 plants2 trash1',lit:14,wall:'doors posters'},
  LV808:{n:18,c:'crates3 tools3 cart2 pallet1',lit:90,wall:'pipes doors racks',col:1},LV999:{n:22,c:'lounge4 bust3 plants3 statue1',lit:0,wall:'',lamps:1},LVAPO0:{n:0,c:'',lit:0,wall:''},LVAPO:{n:22,c:'trash2 barrier3 crates1 barrels3',lit:160,wall:''},SCORCH:{n:8,c:'statue1',lit:0,wall:''}};
function dressFloor(id,rng){
  const kit=KIT[id]||KIT.RETAIL,b=instances(),B=BUILD[id]||BUILD.RETAIL;
  Pal={b,wood:surf('ply',{m:1.3,tint:0xc2a47c,grime:1}),stone:surf('concwall',{m:2,tint:0xd6d0c4}),pot:surf('concwall',{m:1.6,tint:0x8f918c}),soil:coat(0x2a1d14,1),steel:coat(0x5a6063,.45,.6),dark:coat(0x15181a,.5,.3)};
  // clusters
  const bag=kit.c.split(' ').filter(Boolean).flatMap(s=>{const m=s.match(/(\D+)(\d+)/);return Array(+m[2]).fill(m[1])});let left=Math.round(kit.n*1.25),guard=0;
  while(left>0&&bag.length&&guard++<900){const x=(rng()*84|0)-41.5,z=(rng()*60|0)-29.5,wide=2;if(!isFree(x,z,wide)||Math.hypot(x-.5,z+2)<4)continue;CLUSTER[bag[rng()*bag.length|0]](x,z,rng,rng()*6.28);left--}
  // structure
  if(kit.col){const m=surf('plaster',{m:2,tint:id==='LV045'||id==='BACKROOMS'?0x6f7370:0xb9bdba,grime:1,band:[[0,1.15,0xc99a1c,.5],[1.15,1.2,0x15181a,.5]]}),plate=Pal.dark;
    for(let x=-36;x<=36;x+=12)for(let z=-26;z<=26;z+=13){const X=x-.5,Z=z+.5;if(!isFree(X,Z,1)||Math.hypot(X,Z)<3)continue;b.put('column',cubeUnit,m,X,2.5,Z,.42,5,.42);b.put('plate',cubeUnit,plate,X,.02,Z,.66,.04,.66);b.put('plate',cubeUnit,plate,X,4.7,Z,.7,.06,.7);obstacle(X,Z,1,1)}}
  UNIT.n=0;if((kit.wall||UNITS[id])&&!['LVAPO','HYPER'].includes(id))dressWalls(id,kit,b,rng);
  if(kit.ceil==='drop')dropCeiling(b,rng);
  if(kit.lamps)for(let x of [-28,-15,0,15,28])for(let z of [-16,-3,10]){place('Chandelier_03',x,3.55,z,{s:1.35});b.put('chain',tubeUnit,Pal.dark,x,4.9,z,.02,.3,.02)}
  litter(kit,rng);b.finish();placeFlush();
}
function dressWalls(id,kit,b,rng){
  const pil=shellMat('w'),frame=coat(0x23282b,.5,.3),kick=brushed(0x8d9396),glass=coat(0x0a1216,.12,.2),bar=coat(0xa9afb2,.3,.75),leaf=surf('steelblue',{m:2.4,tint:id==='WRONG'?0xf0c8bc:id==='LV045'?0x8a5a3c:0x9fb4c2,grime:.8,macro:.3});
  const sides=[[0,-31,0,1],[0,31,Math.PI,1],[-43,0,Math.PI/2,0],[43,0,-Math.PI/2,0]],w=kit.wall;
  for(const [X,Z,a,hz] of sides){const nx=Math.sin(a),nz=Math.cos(a),L=hz?40:28;
    for(let t=-L;t<=L;t+=8){const x=hz?t:X,z=hz?Z:t;if(!isFree(x+nx*1.2,z+nz*1.2,0))continue;b.put('pilaster',cubeUnit,pil,x+nx*.14,2.5,z+nz*.14,hz?.62:.28,5,hz?.28:.62)}
    for(let t=-L+4;t<=L-4;t+=8){const x=hz?t:X,z=hz?Z:t,at=(u,d)=>[x+nz*u+nx*d,z-nx*u+nz*d];if(!isFree(x+nx*1.5,z+nz*1.5,1))continue;const r=rng(),units=UNITS[id]?.split(' ');
      if(units&&rng()<.78){const S={},P=(k,m,u,y,d,W,H,D)=>{const [p,q]=at(u,d);b.put(k,cubeUnit,m,p,y,q,hz?W:D,H,hz?D:W)},n=UNIT[units[rng()*units.length|0]](P,S,rng,a,at);if(n)for(let u=-n/2+.5;u<n/2;u+=1){const [p,q]=at(u,.5);obstacle(p,q,1,1)}}
      else if(w.includes('doors')&&r<.30*(w.split('doors').length-1)){const P=(k,m,u,y,d,W,H,D)=>{const [p,q]=at(u,d);b.put(k,cubeUnit,m,p,y,q,hz?W:D,H,hz?D:W)};
        P('doorframe',frame,0,2.36,.05,2.2,.12,.16);for(const s of [-1,1]){P('doorframe',frame,s*1.05,1.18,.05,.12,2.36,.16);P('doorleaf',leaf,s*.5,1.16,.05,.97,2.28,.06);P('doorkick',kick,s*.5,.24,.085,.9,.38,.012);P('doorglass',glass,s*.5,1.62,.084,.34,.56,.012);P('doorbar',bar,s*.5,1.04,.12,.74,.05,.05)}
        const [p,q]=at(0,.075);sign(world,signCard(id),p,2.62,q,1.5,.3,a)}
      else if(w.includes('racks')&&r<.62){for(const u of [-1.1,0,1.1]){const [p,q]=at(u,.42);if(isFree(p+nx*.6,q+nz*.6,0))CLUSTER.rack(p,q,rng,a)}}
      else if(w.includes('pipes')&&r<.75){const [p,q]=at(0,.34);place('utility_box_02',p,0,q,{ry:a});const [u,v]=at(1.1,.06);place('power_box_01',u,1.25,v,{ry:a});for(const k of [-1.7,-1.45]){const [g,h]=at(k,.16);b.put('riser',tubeUnit,Pal.steel,g,2.5,h,.11,5,.11);for(const y of [.6,2.4,4.2])b.put('collar',tubeUnit,Pal.dark,g,y,h,.16,.08,.16)}obstacle(p,q,1.2,1)}
      else if(w.includes('posters')&&r<.9){const [p,q]=at((rng()-.5)*2,.02);sign(world,posterMat(rng()*4|0),p,1.75,q,.62,.9,a)}
      if(rng()<.28){const [p,q]=at(2.6,.2);place('security_camera_01',p,4.1,q,{ry:a,s:1.1})}}}
}
const Fit={};
const fit=(k,f)=>Fit[k]||(Fit[k]=f());
const glowing=(w,h,paint,k=1.6)=>{const map=graphic(w,h,paint);map.dispose=()=>{};const m=new THREE.MeshBasicMaterial({map});m.color.setScalar(k);m.dispose=()=>{};fixedAssets.add(m);return m};
const still=(w,h,paint,o={})=>{const map=graphic(w,h,paint);map.dispose=()=>{};const m=new THREE.MeshStandardMaterial({map,roughness:.55,...o});m.defines={SCANNED:1};fixedAssets.add(m);return m};
const UNIT={
  lockers(P,S,r,a){const m=surf('plaster',{m:2.2,tint:game.biome==='LV777'?0xa57f52:0x6f8791,rough:.6,grime:1.5}),d=Pal.dark;for(let i=-3;i<=3;i++){P('locker',m,i*.42,.98,.24,.41,1.92,.46);P('lockgap',d,i*.42+.21,.98,.475,.012,1.9,.008);for(let k=0;k<4;k++)P('lockvent',d,i*.42,1.62+k*.045,.474,.22,.014,.008);P('lockpull',Pal.steel,i*.42+.13,1.02,.485,.03,.12,.03)}P('locktop',m,0,1.97,.24,2.98,.05,.5);return 3},
  vending(P,S,r,a,at){const cab=surf('plaster',{m:2.2,tint:r()<.5?0xb3302a:0x2f68aa,rough:.5,grime:1.2});for(const u of [-.62,.62]){P('vend',cab,u,.96,.4,1.08,1.9,.78);const [p,q]=at(u-.13,.795);sign(world,fit('vend',()=>glowing(420,760,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#d8e6e4');g.addColorStop(1,'#7f9392');c.fillStyle=g;c.fillRect(0,0,w,h);const k=mulberry32(5),C=['#b3231c','#1d5fa8','#e0a21c','#2f7a3c','#6b3a84','#d9d4c6','#c65a1c'];for(let j=0;j<6;j++){c.fillStyle='#39464a';c.fillRect(0,j*124+108,w,12);for(let i=0;i<7;i++){if(k()<.16)continue;const x=10+i*58;c.fillStyle=C[(j*3+i)%7];c.beginPath();c.roundRect(x,j*124+22+k()*8,46,84,7);c.fill();c.fillStyle='#ffffff66';c.fillRect(x+5,j*124+30,6,66);c.fillStyle='#fff';c.fillRect(x+9,j*124+58,28,13);c.fillStyle='#c33';c.fillRect(x+10,j*124+111,26,7)}}},.85)),p,1.08,q,.74,1.4,a);const [x,z]=at(u+.38,.795);sign(world,fit('vendk',()=>still(96,300,(c,w,h)=>{c.fillStyle='#17191b';c.fillRect(0,0,w,h);c.fillStyle='#4dff9a';c.font='bold 20px monospace';c.fillText('EXACT',14,34);c.fillText('CHANGE',10,56);for(let i=0;i<12;i++){c.fillStyle='#8d9396';c.fillRect(12+(i%3)*26,86+(i/3|0)*28,20,20)}c.fillStyle='#000';c.fillRect(30,220,36,6)})),x,1.2,z,.19,.6,a);P('vendslot',Pal.dark,u-.1,.2,.795,.7,.2,.02)}const [x,z]=at(0,1.5);const L=UNIT.n++<3?new THREE.PointLight(0xd6f0ff,1.1,6,2):null;if(L){L.position.set(x,1.3,z);world.add(L)}return 2.5},
  counter(P,S,r,a,at){P('ctr',surf('ply',{m:1.5,tint:0xa87a50,grime:.9}),0,.44,.36,3,.86,.66);P('ctop',surf('marble',{m:1.6,tint:0xbfb6a6}),0,.9,.37,3.06,.05,.72);for(let i=-2;i<=2;i++)P('cgap',Pal.dark,i*.6-.0,.44,.695,.012,.8,.008);P('cup',surf('ply',{m:1.5,tint:0xa87a50,grime:.9}),0,1.95,.2,3,.72,.38);const k=(id,u,o={})=>{const [p,q]=at(u,.34);place(id,p,o.y??.925,q,{ry:a+(o.t||0),s:o.s||1})};k('vintage_microwave',-1);k('Television_01',1.05,{t:-.3,s:.7});k('can_rusted',.2);k('lubricant_spray',.42);return 3},
  board(P,S,r,a,at){const [p,q]=at(0,.06);P('bframe',Pal.wood,0,1.7,.02,2.5,1.36,.05);sign(world,fit('board',()=>still(1024,544,(c,w,h)=>{const k=mulberry32(21);c.fillStyle='#8f6a3e';c.fillRect(0,0,w,h);for(let i=0;i<9000;i++){c.fillStyle=`rgba(${k()<.5?'50,30,10':'190,150,100'},${k()*.35})`;c.fillRect(k()*w,k()*h,2,2)}const T=['SHIFT SWAP: ANYONE?','LOST: LEFT HAND','DO NOT FEED EARL','POTLUCK CANCELLED','HE IS NOT THE MANAGER','WHO KEEPS HUMMING','B4 STAIRS: STOP ASKING','CARPOOL (THERE IS NO CAR)'];T.forEach((t,i)=>{c.save();c.translate(150+(i%4)*240+(k()-.5)*30,145+(i>>2)*250+(k()-.5)*26);c.rotate((k()-.5)*.16);c.fillStyle=['#efe9d8','#f0dd7a','#dfe7ea','#efc9b8'][i%4];c.shadowColor='#0007';c.shadowBlur=9;c.shadowOffsetY=5;c.fillRect(-98,-88,196,176);c.shadowColor='transparent';c.fillStyle='#1d1c1a';c.font='bold 23px Arial';c.textAlign='center';const W=t.split(' ');let l='',y=-46;for(const x of W){if(c.measureText(l+x).width>170){c.fillText(l,0,y);y+=27;l=''}l+=x+' '}c.fillText(l,0,y);c.fillStyle='#1d1c1a66';for(let j=0;j<4;j++)if(y+26+j*15<76)c.fillRect(-76,y+22+j*15,90+k()*60,3);c.fillStyle='#b3231c';c.beginPath();c.arc(0,-78,8,0,7);c.fill();c.restore()})})),p,1.7,q,2.4,1.26,a);return 0},
  portrait(P,S,r,a,at){                     // the staff wall. these are the people who chase you
    const i=(UNIT.p=(UNIT.p||0)+1)%PORTRAITS.length,g=G.brass;P('pfr',g,0,1.95,.03,1.38,1.8,.06);P('pfr',Pal.wood,0,1.95,.045,1.28,1.7,.06);const [p,q]=at(0,.082);
    sign(world,fit('port'+i,()=>{const t=new THREE.Texture(),im=new Image();t.dispose=()=>{};t.ready=new Promise(ok=>{im.onload=()=>{t.image=im;t.needsUpdate=true;ok()}});im.src='data:image/jpeg;base64,'+PORTRAITS[i];surfTex['port'+i]=t;const m=new THREE.MeshStandardMaterial({map:t,roughness:.38});m.defines={SCANNED:1};fixedAssets.add(m);return m}),p,1.95,q,1.16,1.55,a);
    const [x,z]=at(0,.035);sign(world,fit('plate'+i,()=>still(384,80,(c,w,h)=>{c.fillStyle='#a98238';c.fillRect(0,0,w,h);c.fillStyle='#241806';c.font='bold 34px Georgia,serif';c.textAlign='center';c.fillText(['EARL, SINCE ALWAYS','YOUR MANAGER','PEOPLE DEPT.','(NAME WITHHELD)'][i],w/2,52,w-24)},{metalness:.4})),x,.92,z,.5,.104,a);return 0},
  sofa(P,S,r,a,at){const [p,q]=at(0,.62);place('sofa_02',p,0,q,{ry:a});for(const u of [-1.35,1.35]){const [x,z]=at(u,.45);planter(x,z,.5,r,'calathea',2)}return 3.2},
  fans(P,S,r,a,at){const m=surf('deck',{m:1.6,tint:0xdfe8ea,grime:.7});P('evap',m,0,3.7,.55,3.4,1,1);for(const u of [-1.05,0,1.05]){const [p,q]=at(u,1.07);const h=hoop(world,Pal.dark,p,3.7,q,.40,.025,30);h.rotation.y=a;sign(world,fit('fan',()=>still(256,256,(c,w,h)=>{c.fillStyle='#0c1013';c.fillRect(0,0,w,h);c.translate(128,128);for(let i=0;i<5;i++){c.rotate(1.257);const g=c.createLinearGradient(0,0,60,-90);g.addColorStop(0,'#4a565c');g.addColorStop(1,'#1c2327');c.fillStyle=g;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(66,-40,34,-112);c.quadraticCurveTo(-4,-84,0,0);c.fill()}c.strokeStyle='#aab6ba';c.lineWidth=2.5;for(let i=1;i<8;i++){c.beginPath();c.arc(0,0,i*16,0,7);c.stroke()}})),p,3.7,q-0,.78,.78,a)}for(let i=0;i<9;i++){const [p,q]=at(-1.5+i*.37,1.0);b_ice(p,3.2,q,.12+r()*.4)}return 0},
  curtain(P,S,r,a,at){P('crail',Pal.steel,0,2.75,.2,2.9,.09,.12);const m=fit('strip',()=>{const m=new THREE.MeshStandardMaterial({color:0xcfe0e2,roughness:.18,transparent:true,opacity:.42,side:THREE.DoubleSide,depthWrite:false});m.defines={SCANNED:1};fixedAssets.add(m);return m});for(let i=0;i<13;i++)Pal.b.put('strip',planeUnit,m,...(([p,q])=>[p,1.37,q])(at(-1.32+i*.22,.2+(i%2)*.03)),.26,2.7,1,a+(r()-.5)*.24);P('cdark',Pal.dark,0,1.37,.03,2.7,2.72,.02);return 0},
  icerack(P,S,r,a,at){for(const u of [-1.1,0,1.1]){const [p,q]=at(u,.42);CLUSTER.rack(p,q,r,a)}return 0},
  n:0};
function b_ice(x,y,z,h){Pal.b.put('icicle',()=>{const g=new THREE.ConeGeometry(.5,1,7);g.rotateX(Math.PI);return g},fit('ice',()=>{const m=new THREE.MeshStandardMaterial({color:0xd8ecf2,roughness:.12,transparent:true,opacity:.7});m.defines={SCANNED:1};fixedAssets.add(m);return m}),x,y-h/2,z,.05,h,.05)}
const UNITS={LV777:'vending counter lockers board sofa portrait vending',LV999:'portrait sofa portrait portrait',COLD:'fans curtain icerack fans icerack',LV011:'fans icerack curtain fans',LV000:'lockers board vending board counter',EMPLOYEE_MAZE:'lockers board vending lockers',YELLOW_HALL:'board portrait',LV2000:'lockers board vending',LV404:'vending portrait lockers',LV333:'portrait board portrait',HYPER:'sofa portrait',LV222:'vending board',CHECKOUTS:'vending board',RETAIL:'vending board',WRONG:'portrait portrait vending'};
const cards={};
function signCard(id){return cards['s'+(id==='WRONG')]||(cards['s'+(id==='WRONG')]=stenciled(id==='WRONG'?'EMPLOYEES':'EMPLOYEES ONLY',id==='WRONG'?'EMPLOYEES   /   EMPLOYEES':'NO CUSTOMER ACCESS','#f3efe2','#7d1f1b',5))}
function posterMat(i){if(cards['p'+i]&&!cards['p'+i].gone)return cards['p'+i];
  const m=coat(0xffffff,.55,0,{map:graphic(372,540,(c,w,h)=>{const r=mulberry32(i+9);c.fillStyle=['#e9e3cf','#e8e6df','#d8b23a','#f0ece2'][i];c.fillRect(0,0,w,h);c.textAlign='center';c.fillStyle='#1b1d1f';
    if(i===0){c.font='bold 60px Arial';c.fillText('MISSING',w/2,72);c.fillStyle='#8f8b80';c.fillRect(66,96,240,270);const g=c.createRadialGradient(186,215,10,186,225,100);g.addColorStop(0,'#cfc8b8');g.addColorStop(.75,'#a9a294');g.addColorStop(1,'#8f8b8000');c.fillStyle=g;c.beginPath();c.ellipse(186,215,66,86,0,0,7);c.fill();c.fillStyle='#5b574e';c.fillRect(110,312,152,54);c.fillStyle='#1b1d1f';c.font='bold 25px Arial';c.fillText('LAST SEEN: AISLE 4',w/2,408);c.font='19px Arial';c.fillText('Wearing an employee vest.',w/2,442);c.fillText('He did not work here.',w/2,468);c.fillText('If found, do not follow.',w/2,500)}
    if(i===1){c.fillStyle='#0d4f86';c.fillRect(0,0,w,96);c.fillStyle='#fff';c.font='bold 40px Arial';c.fillText('SAFETY FIRST',w/2,62);c.fillStyle='#1b1d1f';c.font='bold 26px Arial';c.fillText('DAYS SINCE LAST',w/2,162);c.fillText('ACCOUNTED EMPLOYEE',w/2,196);c.strokeStyle='#1b1d1f';c.lineWidth=6;c.strokeRect(86,224,200,190);c.fillStyle='#a3211b';c.font='bold 170px Arial';c.fillText('0',w/2,380);c.fillStyle='#1b1d1f';c.font='19px Arial';c.fillText('Report sightings of the exit.',w/2,468)}
    if(i===2){c.beginPath();c.moveTo(186,60);c.lineTo(300,250);c.lineTo(72,250);c.closePath();c.lineWidth=16;c.lineJoin='round';c.strokeStyle='#1b1d1f';c.stroke();c.font='bold 130px Arial';c.fillText('!',w/2,234);c.font='bold 40px Arial';c.fillText('DO NOT RUN',w/2,326);c.font='bold 23px Arial';c.fillText('IT HEARS RUNNING',w/2,366);c.font='19px Arial';c.fillText('Loss Prevention Bulletin 009',w/2,480)}
    if(i===3){c.fillStyle='#235a37';c.font='bold 46px Arial';c.fillText('OUR PEOPLE',w/2,70);c.fillText('MAKE THE',w/2,120);c.fillText('DIFFERENCE',w/2,170);for(let k=0;k<6;k++){const x=78+(k%3)*108,y=262+(k/3|0)*118;c.fillStyle='#b9ae98';c.beginPath();c.arc(x,y,36,0,7);c.fill();c.fillStyle='#4d4a44';c.fillRect(x-40,y+34,80,20);c.fillStyle='#1b1d1f';if(k!==4){c.beginPath();c.arc(x-12,y-6,4,0,7);c.arc(x+12,y-6,4,0,7);c.fill();c.lineWidth=3;c.strokeStyle='#1b1d1f';c.beginPath();c.arc(x,y+2,18,.2,2.94);c.stroke()}}}
    for(let k=0;k<900;k++){c.fillStyle='rgba(60,45,20,'+r()*.09+')';c.fillRect(r()*w,r()*h,1+r()*3,1+r()*2)}c.fillStyle='rgba(90,66,30,.10)';c.beginPath();c.ellipse(r()*w,r()*h,130,90,1,0,7);c.fill()})});
  cards['p'+i]=m;const d=m.dispose.bind(m);m.dispose=()=>{m.gone=1;d()};return m}
function dropCeiling(b,rng){                // tiles have fallen; the void above is showing
  const hole=flat(0x020303),tile=surf('dropceil',{m:1.22,tint:0xd8d2c2,grime:1}),wire=coat(0x101214,.6),pts=[];
  for(let i=0;i<46;i++){const x=Math.round((rng()*82-41)/.61)*.61,z=Math.round((rng()*58-29)/.61)*.61;if(!isFree(x,z,0))continue;b.put('hole',planeUnit,hole,x,4.992,z,.58,.58,1,0,0,Math.PI/2);
    if(rng()<.5)b.put('loosetile',cubeUnit,tile,x+.1,4.76,z,.58,.018,.58,rng()*3,rng()*.5-.9,.1);else if(rng()<.6)b.put('loosetile',cubeUnit,tile,x+(rng()-.5),.02,z+(rng()-.5),.58,.018,.58,rng()*3);
    if(rng()<.55){const l=.5+rng()*1.3,q=rng()*6;line3(world,wire,[[x,5,z],[x+.05*Math.cos(q),5-l*.6,z+.04],[x+.16*Math.cos(q),5-l,z+.13*Math.sin(q)]],.007,8,4)}}
}
let litterMat=null,stainMat=null;
function litter(kit,rng){
  if(!litterMat){
    const t=graphic(1024,256,(c,w,h)=>{const r=mulberry32(12);const crease=(x,y,W,H)=>{for(let i=0;i<9;i++){c.strokeStyle=i%2?'rgba(255,255,255,.35)':'rgba(40,36,30,.22)';c.lineWidth=1+r()*2;c.beginPath();c.moveTo(x+r()*W,y+r()*H);c.lineTo(x+r()*W,y+r()*H);c.stroke()}};
      const sheet=(i,W,H,fn)=>{c.save();c.translate(i*128+64,128);c.rotate((r()-.5)*.1);c.beginPath();for(let k=0;k<4;k++){const X=(k===0||k===3?-W/2:W/2)+(r()-.5)*7,Y=(k<2?-H/2:H/2)+(r()-.5)*7;k?c.lineTo(X,Y):c.moveTo(X,Y)}c.closePath();c.clip();fn(W,H);crease(-W/2,-H/2,W,H);c.restore()};
      const lines=(W,y0,y1,s)=>{for(let y=y0;y<y1;y+=s)c.fillRect(-W/2+10,y,(W-22)*(.55+r()*.45),2.4)};
      sheet(0,104,140,(W,H)=>{c.fillStyle='#d9d5c8';c.fillRect(-W,-H,W*2,H*2);c.fillStyle='#34343a';c.fillRect(-W/2+10,-H/2+10,50,6);lines(W,-H/2+26,H/2-10,8)});
      sheet(1,40,170,(W,H)=>{c.fillStyle='#e5e2da';c.fillRect(-W,-H,W*2,H*2);c.fillStyle='#4a4a50';lines(W,-H/2+8,H/2-26,6);for(let i=0;i<12;i++)c.fillRect(-14+i*2.4,H/2-20,1+(i%2),14)});
      sheet(2,108,150,(W,H)=>{c.fillStyle='#cfae3a';c.fillRect(-W,-H,W*2,H*2);c.fillStyle='#9a2119';c.fillRect(-W,-H/2,W*2,40);c.fillStyle='#fff';c.font='bold 21px Arial';c.textAlign='center';c.fillText('ROLLBACK',0,-H/2+28);c.fillStyle='#1b1d1f';c.font='bold 40px Arial';c.fillText('$3.98',0,20);lines(W,42,H/2-6,8)});
      sheet(3,112,112,(W,H)=>{c.fillStyle='#8d6a43';c.fillRect(-W,-H,W*2,H*2);c.fillStyle='#6f5232';for(let x=-W/2;x<W/2;x+=5)c.fillRect(x,-H,1.5,H*2)});
      sheet(4,96,130,(W,H)=>{c.fillStyle='#b9c4cc';c.fillRect(-W,-H,W*2,H*2);c.fillStyle='#27455e';c.fillRect(-W/2+12,-H/2+12,W-24,40);lines(W,-H/2+64,H/2-8,9)});
      for(const [i,col] of [[5,'#5c3b1c'],[6,'#6d4a1d'],[7,'#3f3a1c']]){c.save();c.translate(i*128+64,128);c.rotate(i);c.fillStyle=col;c.beginPath();c.moveTo(0,-56);c.bezierCurveTo(46,-30,40,34,0,56);c.bezierCurveTo(-40,34,-46,-30,0,-56);c.fill();c.strokeStyle='#241708';c.lineWidth=2.5;c.beginPath();c.moveTo(0,-54);c.lineTo(0,62);for(let k=-3;k<4;k++){c.moveTo(0,k*13);c.lineTo(26,k*13-14);c.moveTo(0,k*13);c.lineTo(-26,k*13-14)}c.stroke();c.restore()}});
    litterMat=new THREE.MeshStandardMaterial({map:t,alphaTest:.5,roughness:.86,side:THREE.DoubleSide});t.dispose=()=>{};litterMat.dispose=()=>{};
    const st=graphic(1024,256,(c,w,h)=>{const im=c.createImageData(w,h),n=U.noiseT.value.image.data;for(let j=0;j<h;j++)for(let i=0;i<w;i++){const q=i>>8,u=(i%256)/127.5-1,v=j/127.5-1,a=n[((i*1.7|0)%256+(j%256)*256)*4+1]/255,b2=n[((i*.7|0)%256+((j*.7|0)%256)*256)*4+3]/255,ang=Math.atan2(v,u);let d=Math.hypot(u,v)+(b2-.5)*.7+(a-.5)*.25,al;
        if(q===3)d=Math.hypot(u*2.6+(b2-.5)*.6,v*.95)+(a-.5)*.4;al=Math.max(0,Math.min(1,(.72-d)*3.2))*(.55+.45*a);if(q===1){const ring=Math.max(0,1-Math.abs(d-.6)*9);al=al*.35+ring*.6}
        const o=(i+j*w)*4,C=[[30,24,16],[58,40,20],[14,14,14],[46,9,6]][q];im.data[o]=C[0];im.data[o+1]=C[1];im.data[o+2]=C[2];im.data[o+3]=al*[165,150,185,205][q]}c.putImageData(im,0,0)});
    stainMat=new THREE.MeshStandardMaterial({map:st,transparent:true,depthWrite:false,roughness:.5,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});st.dispose=()=>{};stainMat.dispose=()=>{};
    for(const m of [litterMat,stainMat]){m.defines={...m.defines,SCANNED:1};fixedAssets.add(m)}
  }
  const cell=(i,n,sz)=>{const g=geo(new THREE.PlaneGeometry(sz,sz)),u=g.attributes.uv;for(let k=0;k<4;k++)u.setX(k,(u.getX(k)+i)/n);g.rotateX(-Math.PI/2);return g},d=new THREE.Object3D();
  const run=(mat,n,ids,sz,count,y,tilt)=>{const lists=ids.map(()=>[]);for(let i=0;i<count*2&&count;i++){const x=rng()*85-42.5,z=rng()*61-30.5;if(!isFree(x,z,0))continue;d.position.set(x,y+rng()*.004,z);d.rotation.set(tilt?(rng()-.5)*.09:0,rng()*6.3,tilt?(rng()-.5)*.09:0);const s=.7+rng()*.8*(tilt?1:2);d.scale.set(s,1,s);d.updateMatrix();lists[rng()*ids.length|0].push(d.matrix.clone())}
    lists.forEach((l,k)=>{if(!l.length)return;const im=geo(new THREE.InstancedMesh(cell(ids[k],n,sz),mat,l.length));l.forEach((m,i)=>im.setMatrixAt(i,m));im.receiveShadow=true;im.frustumCulled=false;world.add(im)})};
  if(kit.wet)return;
  run(litterMat,8,kit.leaves?[5,6,7,5,6,7,0]:[0,0,1,2,3,4,1],kit.leaves?.2:.42,kit.lit,.012,true);
  const grim=['BACKROOMS','LV020','LV045','LV666','LV333','LV404','LV222','LV808','LVAPO','SEASONAL'].includes(game.biome);run(stainMat,4,grim?[0,1,2,3]:[0,1,2],1.5,Math.min(60,kit.lit*.4),.006,false);
}
// a real fir, long dead: needle boughs in whorls around a trunk
let firGeo=null;
function firTree(b,x,z,h,rng,lights){
  if(!firGeo){const P=[],N=[],V=[],I=[],m=new THREE.Matrix4(),e=new THREE.Euler(),q=new THREE.Quaternion(),v=new THREE.Vector3(),r=mulberry32(8);
    for(let i=0;i<150;i++){const t=(i/150)**.86,a=i*2.399963,L=(.52*(1-t)+.05)*(.8+r()*.35),dr=-.18-.5*(1-t)+r()*.2;e.set(0,-a,0);for(const tw of [0,1.35]){const s=P.length/3;for(const [u,w,U0,V0] of [[-.5,0,.18,.02],[.5,0,.82,.02],[.5,1,.82,1],[-.5,1,.18,1]]){v.set(u*L*.62*Math.cos(tw),u*L*.62*Math.sin(tw),w*L);v.applyAxisAngle(new THREE.Vector3(1,0,0),-dr*-1);v.applyAxisAngle(new THREE.Vector3(0,1,0),a);P.push(v.x,v.y+.07+t*.9,v.z);const n=new THREE.Vector3(v.x,.35,v.z).normalize();N.push(n.x,n.y,n.z);V.push(U0,V0)}I.push(s,s+1,s+2,s,s+2,s+3)}}
    firGeo=new THREE.BufferGeometry();firGeo.setAttribute('position',new THREE.Float32BufferAttribute(P,3));firGeo.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));firGeo.setAttribute('uv',new THREE.Float32BufferAttribute(V,2));firGeo.setIndex(I)}
  if(!Pal.fir||Pal.fir.gone){const m=Pal.fir=new THREE.MeshStandardMaterial({map:surfMap('bough','c'),alphaTest:.45,side:THREE.DoubleSide,roughness:.9,color:0xb59a72});m.defines={...m.defines,SCANNED:1}}
  b.put('fir',()=>firGeo.clone(),Pal.fir,x,0,z,h,h,h,rng()*6);b.put('firtrunk',()=>new THREE.CylinderGeometry(.22,.5,1,9),Pal.wood||coat(0x4d3826),x,h*.48,z,h*.05,h*.96,h*.05);
  if(lights)for(let i=0;i<64;i++){const t=i/64,a=i*.62,R=h*(.40*(1-t)+.03);b.put('bulb'+i%4,()=>new THREE.SphereGeometry(1,7,6),lights[i%4],x+R*Math.cos(a),h*(.12+t*.84),z+R*Math.sin(a),.026,.036,.026)}
}
