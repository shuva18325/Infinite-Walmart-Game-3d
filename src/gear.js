// ================================= GEAR =======================================
// Everything the player holds, loots or crafts: machined shapes with scanned metal,
// wood and cloth projected in object space, worn through to bare steel at random.
const Stuff={};
function stuff(id,o={}){
  const key=id+JSON.stringify(o);if(Stuff[key])return Stuff[key];
  const m=Stuff[key]=new THREE.MeshStandardMaterial({color:o.tint??0xffffff,roughness:1,metalness:o.metal??0,envMapIntensity:o.env??1,side:o.two?THREE.DoubleSide:THREE.FrontSide,emissive:o.glow??0});m.defines={SCANNED:1};fixedAssets.add(m);m.userData.shared=1;
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,{tC:{value:surfMap(id,'c')},tN:{value:surfMap(id,'n')},gA:{value:new THREE.Vector4(1/(o.m||.4),o.rough??1,o.bump??1,o.chips??0)},gB:{value:new THREE.Vector4(o.grime??.35,o.gloss??0,o.flat??0,0)}});
    s.vertexShader='varying vec3 oP,oN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\noP=position;oN=normal;');
    s.fragmentShader='varying vec3 oP,oN;uniform mat3 normalMatrix;uniform sampler2D tC,tN,noiseT;uniform vec4 gA,gB;vec3 oB;float oR,oM;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      {vec3 n0=normalize(oN),w=pow(abs(n0),vec3(6.));w/=w.x+w.y+w.z;vec3 p=oP*gA.x;vec2 a=p.zy,b=p.xz+.37,c=p.xy+.71;
       vec3 col=pow(texture2D(tC,a).rgb,vec3(2.2))*w.x+pow(texture2D(tC,b).rgb,vec3(2.2))*w.y+pow(texture2D(tC,c).rgb,vec3(2.2))*w.z;
       vec3 na=texture2D(tN,a).rgb,nb=texture2D(tN,b).rgb,nc=texture2D(tN,c).rgb;oR=(na.b*w.x+nb.b*w.y+nc.b*w.z);
       na.xy=na.xy*2.-1.;nb.xy=nb.xy*2.-1.;nc.xy=nc.xy*2.-1.;oB=(vec3(0.,na.y,na.x)*w.x+vec3(nb.x,0.,-nb.y)*w.y+vec3(nc.x,nc.y,0.)*w.z)*gA.z;
       float L=dot(col,vec3(.3,.55,.15));col=mix(col,vec3(.42+L*.6),gB.z);diffuseColor.rgb*=col;oM=metalness;oR=clamp(oR*gA.y,.05,1.);if(gB.y>0.)oR=mix(oR,.12,gB.y);
       vec4 k=texture2D(noiseT,(oP.zy*w.x+oP.xz*w.y+oP.xy*w.z)*1.9),f=texture2D(noiseT,(oP.zy*w.x+oP.xz*w.y+oP.xy*w.z)*9.);
       float g=clamp((k.b*.7+f.g*.45-.42)*gB.x*2.2,0.,.85);diffuseColor.rgb*=mix(vec3(1.),vec3(.16,.13,.10),g);oR=mix(oR,.85,g*.6);
       float ch=smoothstep(1.02-gA.w*.55,1.08-gA.w*.55,k.a*.45+f.g*.45+f.r*.22);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.39,.37)*(.7+.6*f.r),ch);oM=mix(oM,.9,ch);oR=mix(oR,.38,ch);}`)
     .replace('#include <roughnessmap_fragment>','float roughnessFactor=oR;').replace('#include <metalnessmap_fragment>','float metalnessFactor=oM;')
     .replace('#include <normal_fragment_maps>','{vec3 g=normalize(oN);vec3 q=oB-g*dot(oB,g);normal=normalize(normal+normalize(normalMatrix*g+1e-5)*0.+(normalMatrix*q)*(gl_FrontFacing||true?1.:-1.));}')};
  m.customProgramCacheKey=()=>'stuff';return m;
}
const G={
  get steel(){return stuff('steelblue',{m:.5,flat:1,metal:.9,rough:.55,tint:0xb9bdc0,grime:.5})}, get bright(){return stuff('steelblue',{m:.5,flat:1,metal:.95,rough:.4,tint:0xe2e4e6,grime:.25})},
  get iron(){return stuff('rustpaint',{m:.5,flat:.8,metal:.75,rough:.7,tint:0x6a6e72,grime:.7,chips:.25})}, get rusty(){return stuff('rust',{m:.42,metal:.35,rough:.95,tint:0xd8c4b4,grime:.35})},
  get black(){return stuff('rubber',{m:.35,tint:0x3a3d40,flat:.55,rough:.9,grime:.4})}, get gun(){return stuff('steelblue',{m:.6,flat:1,metal:.85,rough:.5,tint:0x3b4046,grime:.4,chips:.32})},
  get wood(){return stuff('plankold',{m:.62,tint:0xd9a878,rough:.8,grime:.55})}, get cloth(){return stuff('cotton',{m:.16,tint:0xb9b09a,rough:1,grime:.85,two:1})}, get olive(){return stuff('canvas',{m:.22,tint:0x6f745a,rough:1,grime:.6})},
  get brass(){return stuff('steelblue',{m:.4,flat:1,metal:.95,rough:.42,tint:0xd2a04c,grime:.45})}, get copper(){return stuff('steelblue',{m:.4,flat:1,metal:.95,rough:.42,tint:0xc8713f,grime:.35})},
  get red(){return stuff('steelblue',{m:.8,flat:1,rough:.6,tint:0xb3201a,grime:.45,chips:.38,metal:.05})}, get yellow(){return stuff('steelblue',{m:.8,flat:1,rough:.7,tint:0xd79a14,grime:.55,chips:.34})}, get green(){return stuff('steelblue',{m:.8,flat:1,rough:.7,tint:0x46553c,grime:.6,chips:.34})},
  get white(){return stuff('steelblue',{m:.8,flat:1,rough:.7,tint:0xe6e2d8,grime:.5,chips:.2})}, get ceramic(){return stuff('steelblue',{m:.8,flat:1,rough:.3,tint:0x6b2f1c,grime:.3,gloss:.7})}, get pcb(){return stuff('steelblue',{m:.8,flat:1,rough:.6,tint:0x1d6a3c,grime:.35})},
};
const lathe=(p,m,pts,n=40,x=0,y=0,z=0)=>part(p,new THREE.LatheGeometry(pts.map(([r,h])=>new THREE.Vector2(Math.max(r,1e-4),h)),n),m,x,y,z);
const helix=(p,m,r,y0,y1,turns,t,x=0,z=0,ax='y')=>{class C extends THREE.Curve{getPoint(u,o=V3(0,0,0)){const a=u*turns*PI2,h=y0+(y1-y0)*u;return ax==='y'?o.set(x+Math.cos(a)*r,h,z+Math.sin(a)*r):ax==='x'?o.set(h,x+Math.cos(a)*r,z+Math.sin(a)*r):o.set(x+Math.cos(a)*r,z+Math.sin(a)*r,h)}}return part(p,new THREE.TubeGeometry(new C(),Math.round(turns*22),t,6,false),m)};
// a strip of torn cloth following a path, folded and frayed
function rag(p,m,pts,w,seed=1){const c=new THREE.CatmullRomCurve3(pts.map(a=>V3(...a))),r=mulberry32(seed),N=34,K=14,v=[],ix=[],f=Array.from({length:4},()=>[r()*6,2+r()*5,r()*6]);
  for(let i=0;i<=N;i++){const t=i/N,q=c.getPoint(t),d=c.getTangent(t),s=new THREE.Vector3().crossVectors(d,V3(.2,.3,1)).normalize(),u=new THREE.Vector3().crossVectors(s,d);const W=w*(.45+.75*Math.min(1,t*2.2));
    for(let j=0;j<=K;j++){const a=j/K*2-1;let h=0;for(const [p0,k,p1] of f)h+=Math.sin(a*k+p0+t*3)*Math.cos(t*k*1.4+p1);const e=1-(i===N||i===0?(j%2)*.08:0);v.push(q.x+s.x*a*W*e+u.x*h*W*.17,q.y+s.y*a*W*e+u.y*h*W*.17-(i===N?(j%3)*.004:0),q.z+s.z*a*W*e+u.z*h*W*.17);if(i&&j){const k=i*(K+1)+j;ix.push(k-K-2,k-1,k,k-K-2,k,k-K-1)}}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals();return part(p,g,m)}
// one draw per material, whatever the item is made of
function fuse(p){
  p.updateMatrixWorld(true);const inv=p.matrixWorld.clone().invert(),by=new Map(),keep=[];
  p.traverse(o=>{if(o.isMesh){if(!o.visible)return;if(!by.has(o.material))by.set(o.material,[]);by.get(o.material).push(o)}else if(o.isLight)keep.push(o)});
  const out=new THREE.Group(),a=new THREE.Vector3();
  for(const [m,list] of by){const P=[],N=[],T=[],I=[];let has=false;for(const o of list){const g=o.geometry,q=g.attributes,M=inv.clone().multiply(o.matrixWorld),nm=new THREE.Matrix3().getNormalMatrix(M),b=P.length/3,flip=M.determinant()<0;
      for(let i=0;i<q.position.count;i++){a.fromBufferAttribute(q.position,i).applyMatrix4(M);P.push(a.x,a.y,a.z);a.fromBufferAttribute(q.normal,i).applyNormalMatrix(nm);N.push(a.x,a.y,a.z);if(q.uv){T.push(q.uv.getX(i),q.uv.getY(i));has=true}else T.push(0,0)}
      const n=g.index?g.index.count:q.position.count;for(let i=0;i<n;i+=3){const k=j=>b+(g.index?g.index.getX(i+j):i+j);flip?I.push(k(0),k(2),k(1)):I.push(k(0),k(1),k(2))}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));if(has||m.map)g.setAttribute('uv',new THREE.Float32BufferAttribute(T,2));g.setIndex(I);g.dispose=()=>{};
    const o=new THREE.Mesh(g,m);o.castShadow=o.receiveShadow=true;out.add(o)}
  keep.forEach(l=>out.add(l));return out;
}
const decal=(w,h,paint,o={})=>{const map=graphic(w,h,paint);map.dispose=()=>{};const m=new THREE.MeshStandardMaterial({map,roughness:.7,...o});m.defines={SCANNED:1};fixedAssets.add(m);return m};
const wrap=(p,m,r,h,y,arc=2.4,rot=0)=>{const o=part(p,new THREE.CylinderGeometry(r,r,h,28,1,true,rot-arc/2,arc),m,0,y,0);return o};
const Labels={
  get wine(){return Labels._w||(Labels._w=decal(512,300,(c,w,h)=>{c.fillStyle='#d9ccb0';c.fillRect(0,0,w,h);c.strokeStyle='#6d1f1c';c.lineWidth=9;c.strokeRect(16,16,w-32,h-32);c.fillStyle='#5a1512';c.textAlign='center';c.font='italic bold 66px Georgia,serif';c.fillText('Market Red',w/2,112);c.font='26px Georgia,serif';c.fillText('TABLE WINE  •  AISLE 9',w/2,160);c.font='bold 40px Arial';c.fillText('$3.98',w/2,226);const r=mulberry32(4);for(let i=0;i<1500;i++){c.fillStyle=`rgba(50,30,12,${r()*.16})`;c.fillRect(r()*w,r()*h,r()*5,r()*3)}}))},
  get volt(){return Labels._v||(Labels._v=decal(512,256,(c,w,h)=>{c.fillStyle='#c9930f';c.fillRect(0,0,w,h);c.fillStyle='#15130e';c.beginPath();c.moveTo(118,30);c.lineTo(208,212);c.lineTo(28,212);c.fill();c.fillStyle='#c9930f';c.beginPath();c.moveTo(128,72);c.lineTo(92,144);c.lineTo(118,144);c.lineTo(106,198);c.lineTo(148,122);c.lineTo(122,122);c.fill();c.fillStyle='#15130e';c.font='bold 62px Arial';c.fillText('12 KV',232,108);c.font='bold 27px Arial';c.fillText('KEEP CUSTOMERS',232,152);c.fillText('CLEAR OF WIRE',232,186);const r=mulberry32(6);for(let i=0;i<1100;i++){c.fillStyle=`rgba(20,14,5,${r()*.3})`;c.fillRect(r()*w,r()*h,r()*9,r()*2)}}))},
  get shell(){return Labels._s||(Labels._s=decal(256,128,(c,w,h)=>{c.fillStyle='#8f1a14';c.fillRect(0,0,w,h);c.fillStyle='#e9d9b8';c.font='bold 44px Arial';c.fillText('12 GA',40,60);c.font='22px Arial';c.fillText('00 BUCK',42,92)}))},
  get cell(){return Labels._c||(Labels._c=decal(512,256,(c,w,h)=>{c.fillStyle='#16181a';c.fillRect(0,0,w,h);c.fillStyle='#c26a1a';c.fillRect(0,0,w,70);c.fillStyle='#efe6d2';c.font='bold 54px Arial';c.fillText('D-CELL  XT',34,140);c.font='26px Arial';c.fillText('1.5V  LONG LIFE  +',36,186);const r=mulberry32(8);for(let i=0;i<900;i++){c.fillStyle=`rgba(190,180,160,${r()*.2})`;c.fillRect(r()*w,r()*h,r()*12,1)}}))},
};
const Gear={
  cloth(p){for(let i=0;i<3;i++)rag(p,G.cloth,[[-.13+i*.03,.02+i*.022,-.06+i*.04],[-.03,.06+i*.03,.02*i],[.07,.03+i*.03,.03-.04*i],[.15-i*.03,.012+i*.01,.05-.05*i]],.085-i*.012,i+3)},
  bolts(p){for(const [x,z,a] of [[-.05,0,.2],[.04,.04,1.6],[.03,-.06,2.7]]){const q=joint(p,x,.024,z);q.rotation.set(0,a,Math.PI/2);lathe(q,G.bright,[[0,-.07],[.0125,-.07],[.0135,-.068],[.0135,.05],[0,.05]],20);helix(q,G.steel,.0132,-.066,.004,14,.0016);rod(q,G.steel,[0,.045,0],[0,.064,0],.026,.026,6);lathe(q,G.steel,[[.0,.064],[.021,.064],[.018,.068],[0,.068]],6);if(a>1)rod(q,G.rusty,[0,-.03,0],[0,-.014,0],.025,.025,6)}},
  pipe(p){const o=joint(p,0,.04,0);o.rotation.set(0,.3,Math.PI/2-.0);lathe(o,G.rusty,[[.026,-.23],[.034,-.23],[.034,.23],[.026,.23],[.026,-.23]],30);for(const s of [-1,1]){helix(o,G.steel,.0338,s*.2,s*.232,7,.0021);lathe(o,G.iron,s>0?[[.034,.13],[.043,.132],[.043,.176],[.034,.178]]:[[.034,-.178],[.043,-.176],[.043,-.132],[.034,-.13]],30)}},
  wires(p){helix(p,G.copper,.098,.012,.05,5,.0065);helix(p,stuff('rubber',{m:.3,tint:0x7d1c16,flat:.7,rough:.8}),.114,.008,.036,4,.0072);helix(p,G.black,.082,.014,.056,4,.006);for(const a of [0,2.1,4.2]){const c=Math.cos(a)*.1,s=Math.sin(a)*.1,t=joint(p,c,.03,s);t.rotation.y=-a;block(t,G.white,0,0,0,.06,.062,.008)}
    line3(p,G.copper,[[.098,.03,0],[.16,.03,.03],[.19,.015,.09],[.17,.008,.13]],.0045,20,6)},
  battery(p){for(const [x,z,h] of [[-.036,0,0],[.04,.012,0]]){lathe(p,G.black,[[0,0],[.031,0],[.033,.003],[.033,.112],[.031,.116],[.014,.117]],32,x,h,z);const l=joint(p,x,h,z);wrap(l,Labels.cell,.0335,.104,.058,5.6,x*20);lathe(p,G.bright,[[.014,.116],[.0105,.118],[.0105,.124],[0,.125]],20,x,h,z)}},
  molotov(p){const glass=Gear.glass||(Gear.glass=(()=>{const m=new THREE.MeshStandardMaterial({color:0x24401a,roughness:.05,metalness:0,transparent:true,opacity:.62,envMapIntensity:2.6,depthWrite:false});m.defines={SCANNED:1};fixedAssets.add(m);return m})()),fuel=Gear.fuel||(Gear.fuel=(()=>{const m=new THREE.MeshStandardMaterial({color:0x5c2a08,roughness:.15,emissive:0x1a0802});m.defines={SCANNED:1};fixedAssets.add(m);return m})());
    lathe(p,fuel,[[0,.004],[.032,.006],[.0335,.014],[.0335,.142],[0,.142]],36);lathe(p,glass,[[0,0],[.031,0],[.036,.004],[.037,.012],[.037,.165],[.034,.186],[.022,.216],[.0148,.236],[.0138,.284],[.0166,.286],[.0166,.298],[.013,.3]],44);const l=joint(p);wrap(l,Labels.wine,.0374,.074,.082,3.6,.6);
    rag(p,G.cloth,[[0,.21,0],[.001,.27,0],[.002,.31,.002],[.03,.335,.004],[.062,.30,.006],[.07,.245,.004]],.019,7);lathe(p,G.cloth,[[.0145,.292],[.018,.298],[.0165,.306],[.008,.312],[0,.314]],16)},
  emp(p){lathe(p,G.gun,[[0,0],[.03,0],[.034,.004],[.034,.036],[.031,.04],[.031,.108],[.034,.112],[.034,.146],[.030,.152],[.012,.154]],40);helix(p,G.copper,.0325,.043,.105,24,.0016);lathe(p,G.black,[[.0345,.018],[.0352,.019],[.0352,.03],[.0345,.031]],36);
    const b=joint(p,0,.075,.036);block(b,G.pcb,0,0,0,.04,.056,.003);for(const [x,y,w,h] of [[-.008,.012,.014,.012],[.01,.014,.01,.008],[.004,-.004,.018,.008],[-.01,-.016,.01,.014]])block(b,G.black,x,y,.004,w,h,.005);for(let i=0;i<5;i++)rod(b,i%2?G.brass:G.red,[.004+i*.004,-.02,.002],[.004+i*.004,-.02,.009],.0014,.0014,8);part(b,new THREE.SphereGeometry(.0028,10,8),Gear.led||(Gear.led=Object.assign(new THREE.MeshBasicMaterial({color:0x50ffb0}),{})),-.014,.022,.004);fixedAssets.add(Gear.led);Gear.led.color.setRGB(.6,5,2.4);
    for(const s of [-1,1])line3(p,s>0?G.red:G.black,[[s*.012,.098,.04],[s*.024,.118,.044],[s*.022,.146,.03],[s*.01,.158,.01]],.0018,14,6);lathe(p,G.steel,[[.012,.153],[.012,.168],[.009,.172],[0,.172]],20);block(p,G.yellow,.0,.177,.006,.012,.004,.046).rotation.x=.16;hoop(p,G.bright,.026,.166,0,.015,.0016).rotation.y=.4},
  fence(p){const b=stocks.ammo_box||stockLoad('ammo_box'),q=b.clone();q.rotation.y=Math.PI/2;q.position.y=0;p.add(q);const l=part(p,new THREE.PlaneGeometry(.12,.06),Labels.volt,.0,.085,.0452);
    for(const s of [-1,1]){lathe(p,G.ceramic,[[.012,.17],[.016,.172],[.016,.18],[.026,.184],[.026,.19],[.015,.194],[.015,.2],[.025,.204],[.025,.21],[.014,.214],[.014,.22],[.022,.224],[.022,.23],[.012,.236],[.006,.238]],30,s*.092,0,0);rod(p,G.bright,[s*.092,.236,0],[s*.092,.262,0],.004,.004,12);lathe(p,G.brass,[[0,.258],[.008,.26],[.009,.266],[.006,.272],[0,.273]],16,s*.092,0,0)}
    helix(p,G.copper,.011,-.088,.088,17,.0014,.262,0,'x');for(const s of [-1,1])line3(p,s>0?G.red:G.black,[[s*.092,.232,.004],[s*.075,.2,.05],[s*.05,.16,.054],[s*.045,.12,.047]],.003,18,6)},
  pressure(p){lathe(p,G.steel,[[0,0],[.1,0],[.112,.008],[.115,.02],[.115,.13],[.122,.134],[.122,.146],[.1,.158],[.05,.17],[0,.172]],48);for(const s of [-1,1]){const h=joint(p,s*.14,.118,0);rounds(h,G.black,0,0,0,.07,.024,.036,.01)}
    rounds(p,G.black,0,.186,0,.16,.022,.034,.009);lathe(p,G.brass,[[.012,.17],[.012,.2],[.018,.204],[.018,.216],[0,.218]],20,.05,0,.05);const g=joint(p,0,.09,.117);const q=lathe(g,G.brass,[[0,0],[.03,0],[.032,.004],[.032,.016],[.028,.018]],30);q.rotation.x=Math.PI/2;const f=lathe(g,G.white,[[0,.014],[.028,.014]],30);f.rotation.x=Math.PI/2;block(g,G.red,.004,.006,.0155,.002,.022,.001).rotation.z=-.6;line3(p,G.copper,[[.05,.2,.05],[.1,.24,.07],[.15,.19,.05],[.135,.1,.04]],.006,24,8)},
  medkit(p){rounds(p,G.white,0,.1,0,.32,.2,.11,.02);for(const z of [.062,-.062]){block(p,G.red,0,.1,z,.096,.03,.002);block(p,G.red,0,.1,z,.03,.096,.0022)}block(p,G.steel,0,.142,0,.325,.004,.132);for(const s of [-1,1]){rounds(p,G.bright,s*.09,.142,.062,.03,.03,.008,.004);rod(p,G.steel,[s*.045,.2,0],[s*.045,.226,0],.004,.004,10)}rod(p,G.black,[-.05,.228,0],[.05,.228,0],.0085,.0085,14)},
  rounds(p){for(let i=0;i<7;i++){const a=i*.9,x=Math.cos(a)*(.02+i*.006),z=Math.sin(a)*(.02+i*.006),q=joint(p,x,i>3?.006:0,z);if(i>3){q.rotation.set(Math.PI/2,0,a*2)}lathe(q,G.brass,[[0,0],[.0062,0],[.0062,.0022],[.0052,.003],[.0062,.005],[.0058,.046],[.0044,.052],[.0044,.06]],20);lathe(q,G.copper,[[.0042,.058],[.0042,.066],[.0034,.076],[.0012,.086],[0,.087]],18)}p.scale.setScalar(1.7)},
  shells(p){for(const [x,z,a] of [[-.03,0,0],[.004,.012,0],[.03,-.02,0],[.02,.05,1],[-.03,.05,1]]){const q=joint(p,x,a?.0112:0,z);if(a)q.rotation.set(Math.PI/2,0,x*20);Gear.shell(q)}p.scale.setScalar(1.7)},
  shell(q){lathe(q,G.brass,[[0,0],[.0118,0],[.0118,.0022],[.0106,.003],[.0106,.02],[.0102,.0205]],24);lathe(q,G.red,[[.0101,.02],[.0101,.06],[.0088,.0625],[.004,.061],[0,.0605]],24);const l=joint(q);wrap(l,Labels.shell,.01025,.03,.042,2.6)},
  nvg(p){for(const s of [-1,1]){const t=joint(p,s*.042,.07,.02);t.rotation.x=Math.PI/2;lathe(t,G.gun,[[.02,-.06],[.026,-.058],[.028,-.03],[.024,-.02],[.024,.04],[.031,.048],[.033,.08],[.03,.086],[.027,.086],[.026,.076]],36);for(let i=0;i<8;i++)lathe(t,G.black,[[.0242,-.016+i*.007],[.0256,-.0145+i*.007],[.0242,-.012+i*.007]],30);const e=lathe(t,Gear.lens||(Gear.lens=(()=>{const m=new THREE.MeshStandardMaterial({color:0x07150e,roughness:.04,metalness:.2,emissive:0x0a5a2c,emissiveIntensity:.7,envMapIntensity:3});m.defines={SCANNED:1};fixedAssets.add(m);return m})()),[[0,.082],[.014,.08],[.026,.074]],30)}
    rounds(p,G.gun,0,.084,-.005,.07,.034,.06,.008);rounds(p,G.black,0,.07,-.05,.17,.075,.03,.014);rod(p,G.steel,[-.03,.106,.0],[.03,.106,.0],.007,.007,14);const h=line3(p,G.olive,[[-.08,.07,-.06],[-.105,.075,-.15],[-.05,.09,-.235],[.05,.09,-.235],[.105,.075,-.15],[.08,.07,-.06]],.012,40,8);h.scale.y=1.25;line3(p,G.olive,[[0,.1,-.05],[0,.19,-.12],[0,.17,-.2],[0,.1,-.235]],.010,24,8)},
};
const gearCache={};
function gear(id){const k={rifleAmmo:'rounds'}[id]||id;if(!Gear[k])return null;if(!gearCache[k]){const p=joint(null);Gear[k](p);gearCache[k]=fuse(p)}return gearCache[k].clone()}
// ---- the pipe shotgun: two lengths of water pipe, a carved plank and hose clamps ---
function pipeGun(sg){
  sg.clear();const p=joint(null),s=joint(p);s.rotation.y=Math.PI/2;
  plate3(s,G.wood,[[-.36,-.135],[-.352,-.012],[-.33,-.002],[-.2,-.006],[-.142,.006],[-.09,.012],[-.04,.008],[.33,.006],[.345,-.004],[.34,-.03],[.31,-.036],[.06,-.04],[.02,-.046],[-.03,-.044],[-.052,-.05],[-.085,-.098],[-.108,-.108],[-.13,-.098],[-.126,-.07],[-.15,-.05],[-.2,-.062],[-.3,-.122]],-.021,.042,.006);
  rounds(s,G.black,-.362,-.072,0,.014,.128,.046,.005);
  for(const z of [-.0205,.0205]){const b=joint(s,0,.026,z);b.rotation.z=-Math.PI/2;lathe(b,G.rusty,[[.0155,.665],[.0205,.665],[.0205,.01],[.0155,.01],[.0155,.66]],30);helix(b,G.steel,.0204,.628,.664,8,.0013);lathe(b,G.iron,[[.0205,.0],[.0265,.002],[.0265,.056],[.0205,.058]],8);lathe(b,G.black,[[0,.6],[.0154,.6]],20);rod(b,G.brass,[0,-.012,0],[0,.002,0],.0125,.0125,16)}
  rounds(s,G.gun,-.022,.024,0,.036,.06,.1,.006);for(const z of [-.028,.028])rod(s,G.bright,[-.022,.02,z*1.9],[-.022,.02,z*2.05],.008,.008,6);
  for(const x of [.125,.25,.6]){const h=joint(s,x,x>.4?.026:.006,0);h.rotation.y=Math.PI/2;const b=hoop(h,G.bright,0,0,0,.0325,.0018,40);b.scale.set(1.36,x>.4?.78:1.36,5);const w=joint(h,0,x>.4?.029:.048,0);rounds(w,G.steel,0,0,0,.024,.012,.014,.003);rod(w,G.bright,[.012,0,0],[.026,0,0],.0055,.0055,10);block(w,G.black,.0262,0,0,.001,.008,.0016)}
  for(let i=0;i<9;i++){const t=joint(s,-.098-i*.0035,-.044-i*.0062,0);t.rotation.z=.5;rounds(t,G.black,0,0,0,.052,.0075,.054+(i%3)*.0012,.003)}
  for(let i=0;i<7;i++){const t=joint(s,.40-i*.009,-.0,0);t.rotation.z=.12*(i%2?1:-1);const h=hoop(joint(t),G.olive,0,0,0,.028,.0055,30);h.parent.rotation.y=Math.PI/2;h.scale.set(1.55,1.3,1.1)}
  line3(s,G.steel,[[-.03,-.042,0],[-.02,-.074,0],[.022,-.078,0],[.036,-.04,0]],.0032,20,8);line3(s,G.bright,[[-.004,-.036,0],[-.012,-.054,0],[-.002,-.066,0]],.003,12,8);
  for(const z of [-.02,.02]){plate3(joint(s,-.05,.03,z),G.steel,[[-.006,-.02],[.006,-.02],[.008,.01],[-.006,.032],[-.018,.034],[-.012,.012]],-.004,.008,.001)}helix(s,G.bright,.006,-.1,-.045,9,.0011,.03,0,'x');
  rounds(s,G.olive,-.215,-.036,.0285,.12,.044,.006,.003);for(let i=0;i<4;i++){const q=joint(s,-.258+i*.029,-.072,.04);q.scale.setScalar(1.16);Gear.shell(q);hoop(joint(s,-.258+i*.029,-.034,.04),G.olive,0,0,0,.0135,.003,20).rotation.x=Math.PI/2}
  rod(s,G.brass,[.652,.044,0],[.652,.062,0],.004,.003,10);line3(s,G.cloth,[[.36,-.02,.02],[.34,-.07,.03],[.33,-.11,.02]],.004,10,6);
  sg.add(...fuse(p).children);
}
// ---- flashlight, throwables and the Leaper, each in an actual hand ----------------
function gearKit(){
  const fl=VM.flashlight;fl.clear();fl.position.set(-.80,-.02,.03);fl.rotation.set(.10,-.10,0);fl.scale.setScalar(1);
  const t=(stocks.small_plastic_torch||stockLoad('small_plastic_torch')).clone();t.scale.setScalar(1.35);t.position.set(0,-.045,-.03);t.rotation.y=Math.PI;fl.add(t);const beam=new THREE.Mesh(new THREE.CircleGeometry(.05,24),new THREE.MeshBasicMaterial({color:0xfff0cc}));beam.material.color.setRGB(9,8,6);beam.position.set(0,.0,-.19);beam.rotation.y=Math.PI;fl.add(beam);
  gripHand(fl,'torch',[0,-.006,.05],[0,.05,-1],[-.35,-.75,.2],{left:true});
  for(const [id,s,y,pose,at] of [['molotov',1.4,-.14,'can',[0,.02,0]],['emp',1.55,-.06,'can',[0,.045,0]],['fence',1.15,-.13,'can',[.125,.07,0]]]){
    const p=VM.kit[id];VM.group.remove(p);const q=VM.kit[id]=joint(VM.group,-.02,-.075,.02);q.rotation.set(-.1,-.34,-.2);const o=gear(id);o.scale.setScalar(s);o.position.y=y;q.add(o);gripHand(q,pose,at,[0,1,0],id==='fence'?[.35,-.5,1]:[.19,0,.27]);q.visible=false}
  const g=VM.models.leaper;g.clear();g.scale.setScalar(1);g.position.set(-.04,-.03,.02);g.rotation.set(-.32,-.16,.05);
  const m=(stocks.retro_multimeter||stockLoad('retro_multimeter')).clone();m.scale.setScalar(1.35);m.position.y=-.2;g.add(m);const glowMat=new THREE.MeshBasicMaterial({color:0xa04ae8}),goldGlow=new THREE.MeshBasicMaterial({color:0xe8c24a});fixedAssets.add(glowMat);fixedAssets.add(goldGlow);
  const screen=new THREE.Mesh(new THREE.PlaneGeometry(.145,.066),glowMat);screen.position.set(0,.055,.056);g.add(screen);const grid=decal(256,116,(c,w,h)=>{c.clearRect(0,0,w,h);c.strokeStyle='#05020a';c.lineWidth=3;for(let i=0;i<17;i++){c.beginPath();c.moveTo(i*16,0);c.lineTo(i*16,h);c.stroke()}for(let i=0;i<8;i++){c.beginPath();c.moveTo(0,i*16);c.lineTo(w,i*16);c.stroke()}c.fillStyle='#05020a';c.font='bold 34px monospace';c.fillText('LV ???',12,42);c.font='20px monospace';c.fillText('NO RETURN PATH',12,86)},{transparent:true});const gr=new THREE.Mesh(screen.geometry,grid);gr.position.set(0,.055,.0565);g.add(gr);
  const top=joint(g,0,.20,.0),coil=fuse((()=>{const q=joint(null);lathe(q,G.ceramic,[[.012,-.03],[.03,-.028],[.03,-.02],[.014,-.016],[.014,.0],[.024,.004],[.024,.01],[.012,.014],[.01,.03]],30);helix(q,G.copper,.019,-.015,.012,8,.0018);for(const s of [-1,1])line3(q,s>0?G.red:G.black,[[s*.02,-.02,.01],[s*.06,-.03,.03],[s*.08,-.09,.035],[s*.085,-.14,.03]],.003,20,6);return q})());top.add(coil);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.052,.0045,10,40),goldGlow),ringInner=new THREE.Mesh(new THREE.TorusGeometry(.03,.003,8,30),glowMat);ring.position.y=ringInner.position.y=.036;ring.rotation.x=ringInner.rotation.x=1.2;top.add(ring,ringInner);const led=new THREE.Mesh(new THREE.SphereGeometry(.005,10,8),glowMat);led.position.set(.07,-.03,.058);g.add(led);const light=new THREE.PointLight(0xa04ae8,0,1.1,2);light.position.set(0,.12,.14);g.add(light);
  gripHand(g,'can',[.075,-.08,.0],[0,1,0],[.25,-.2,.6]);VM.leaperParts={screen,traces:[],ring,ringInner,led,light,glowMat,goldGlow};artLeaperSetPower(!!game.leaperPowered);
}
