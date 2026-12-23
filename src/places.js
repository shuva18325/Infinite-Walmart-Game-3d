// ================================ PLACES ======================================
// Skies, the burning horizon, fire, ash, and the grime of the station.
const Doom={frame:[]};
const NOISE=`uniform sampler2D noiseT;uniform float clock;float fb(vec2 p){return texture2D(noiseT,p).b*.5+texture2D(noiseT,p*2.13+.31).g*.3+texture2D(noiseT,p*4.7+.77).g*.2;}float hs(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}\n`;
function raw(vert,frag,uni={},o={}){const m=new THREE.ShaderMaterial({uniforms:{noiseT:U.noiseT,clock:U.clock,...uni},vertexShader:vert,fragmentShader:NOISE+frag.replace(/}\s*$/,'\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}'),...o});m.onBeforeCompile=()=>{};return geo(m)}
const col3=h=>new THREE.Color(h);
const SKY={
  LVAPO:{dir:[.90,.36,.14],dark:0x0b0405,lit:0x5e2413,hz:0xb9561c,sun:[3.6,1.35,.42],black:1,size:.17,swirl:2.1},
  SCORCH:{dir:[.2,.42,-1],dark:0x24110a,lit:0x8a4a20,hz:0xd58a3e,sun:[4.2,2.4,.95],black:0,size:.2,swirl:.5},
  LVAPO0:{dir:[.1,.34,-1],dark:0x3b3230,lit:0xb99468,hz:0xffcf8a,sun:[7,5,3],black:1,size:.12,swirl:1.1}};
function stormSky(id){
  const s=SKY[id],C=V3(...s.dir).normalize(),flash=Doom.flash={value:0};
  const m=raw('varying vec3 vd;void main(){vd=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}',`
    varying vec3 vd;uniform vec3 C,dark,lit,hz,sunC;uniform float R,black,swirl,flash;
    void main(){vec3 d=normalize(vd);float h=d.y,up=max(h,0.);vec2 p=d.xz/(up+.17),c0=C.xz/(C.y+.17),q=p-c0;float r=length(q),a=swirl/(r+.55)+clock*.011;q=mat2(cos(a),-sin(a),sin(a),cos(a))*q;
      float w0=fb(q*.055+clock*.0006),w=fb(q*.10+w0*.22-clock*.0011),dn=smoothstep(.30,.66,w),fine=fb(q*.31+w*.3);
      vec3 c=mix(lit*(1.1+fine*.9),dark*(.5+fine),dn);c+=lit*2.6*exp(-r*1.15)*(1.-dn*.75);
      c=mix(c,hz*(.55+.7*fb(vec2(atan(d.z,d.x)*.6,h*2.)+clock*.0009)),exp(-up*6.2)*.92);if(h<0.)c=mix(c,hz*.28,smoothstep(0.,-.25,h));
      float bolt=smoothstep(.45,.75,fb(q*.06+7.));c+=vec3(1.5,1.1,1.2)*flash*bolt*(1.2-dn);
      float an=acos(clamp(dot(d,C),-1.,1.));vec3 e1=normalize(cross(C,vec3(0.,1.,0.))),e2=cross(e1,C);float th=atan(dot(d,e2),dot(d,e1)),fil=fb(vec2(th*.42,an*.9-clock*.006)),veil=1.-dn*.35;
      c+=sunC*veil*(exp(-max(an-R,0.)*11.)*(.05+fil*fil*1.25)+exp(-abs(an-R)*150.)*2.2);
      float disc=smoothstep(R+.003,R-.003,an);c=mix(c,black>.5?vec3(0.):sunC*1.5*(.75+.4*fil),disc*(.72+.28*veil));
      gl_FragColor=vec4(max(c,0.),1.);}`,{C:{value:C},dark:{value:col3(s.dark)},lit:{value:col3(s.lit)},hz:{value:col3(s.hz)},sunC:{value:V3(...s.sun)},R:{value:s.size},black:{value:s.black},swirl:{value:s.swirl},flash},{side:THREE.BackSide,depthWrite:false,fog:false});
  const o=new THREE.Mesh(geo(new THREE.SphereGeometry(90,48,32)),m);o.renderOrder=-1200;o.frustumCulled=false;world.add(o);Night.sky=o;
  Doom.frame.push(dt=>{flash.value=Math.max(0,flash.value-dt*3.2);if(Math.random()<dt*.13)flash.value=.5+Math.random()*.9;if(scene.userData.lightningT>0)flash.value=1.6});
}
const HAZE=`uniform vec3 hz,lit;vec3 haze(vec3 c,vec3 w){float d=length(w-cameraPosition),k=1.-exp(-d*.0085);vec3 f=mix(hz*.62,lit*.30,smoothstep(-34.,46.,w.y));return mix(c,f,k);}`;
const hazeU=id=>({hz:{value:col3(SKY[id].hz)},lit:{value:col3(SKY[id].lit)}});
// towers with their tops eaten away; a few floors are still on fire
function deadCity(id,rng,n=96){
  const m=raw(`varying vec3 wp,ln;varying vec2 fu;varying vec4 info;attribute vec4 aS;void main(){vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);wp=w.xyz;ln=normalize(mat3(instanceMatrix)*normal);vec3 s=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));fu=vec2(abs(normal.x)>.5?position.z*s.z:position.x*s.x,(.5-position.y)*s.y);info=vec4(aS.x,s.y,s.x,abs(normal.y));gl_Position=projectionMatrix*viewMatrix*w;}`,HAZE+`
    varying vec3 wp,ln;varying vec2 fu;varying vec4 info;uniform vec3 C;void main(){float sd=info.x;vec2 cs=vec2(2.6,3.5),cell=floor((fu+vec2(500.,0.))/cs),f=fract((fu+vec2(500.,0.))/cs);
      float roof=info.w,rag=fb(vec2(cell.x*.043+sd,sd*3.1)),lim=info.y*(.05+.55*rag*rag)*step(.3,fract(sd*7.7));if(roof<.5&&fu.y<lim&&hs(cell+sd*91.)<.92-.8*smoothstep(0.,lim,fu.y))discard;
      if(roof>.5&&fract(sd*7.7)>.3)discard;float hole=fb(cell*vec2(.05,.031)+sd*5.);if(roof<.5&&hole>.70)discard;
      vec3 N=gl_FrontFacing?ln:-ln;float l=max(0.,dot(N,C));vec3 c=vec3(.030,.021,.019)*(.5+fb(fu*.02+sd))+vec3(.5,.13,.03)*l*.16;if(!gl_FrontFacing)c=vec3(.012,.006,.005);
      if(roof<.5){float win=step(.16,f.x)*step(f.x,.84)*step(.24,f.y)*step(f.y,.86);float k=hs(cell+sd*37.);float burn=smoothstep(.60,.72,fb(cell*vec2(.021,.05)+sd*9.));c=mix(c,vec3(.004),win*.85);
        float fl=.6+.7*fb(vec2(k*9.+clock*.12,cell.y*.1));c+=win*burn*step(.35,k)*vec3(5.,1.35,.22)*fl*(.4+.8*(1.-f.y));c+=(1.-win)*burn*vec3(.35,.08,.015);}
      gl_FragColor=vec4(haze(c,wp),1.);}`,{...hazeU(id),C:{value:V3(...SKY[id].dir).normalize()}},{side:THREE.DoubleSide,fog:false});
  const o=geo(new THREE.InstancedMesh(geo(new THREE.BoxGeometry(1,1,1)),m,n)),S=new Float32Array(n*4),d=new THREE.Object3D(),sun=Math.atan2(SKY[id].dir[2],SKY[id].dir[0]);
  for(let i=0;i<n;i++){const ring=i<n*.4?0:1,a=i/n*(ring?6.2832/.6:6.2832/.4)+rng()*.12,R=(ring?122:78)+rng()*(ring?46:22),near=Math.abs(Math.atan2(Math.sin(a-sun),Math.cos(a-sun)))<.42,top=near?-6+rng()*13:(ring?16+rng()**2*66:2+rng()**2*34),base=-62,w=9+rng()*13;
    d.position.set(Math.cos(a)*R*1.12,(top+base)/2,Math.sin(a)*R);d.scale.set(w,top-base,8+rng()*13);d.rotation.set((rng()-.5)*(rng()<.2?.22:.02),rng()*6,(rng()-.5)*(rng()<.2?.22:.02));d.updateMatrix();o.setMatrixAt(i,d.matrix);S[i*4]=rng()*10+.13}
  o.geometry.setAttribute('aS',new THREE.InstancedBufferAttribute(S,4));o.frustumCulled=false;world.add(o);
}
const BILL=`attribute vec3 aB;varying vec2 st;varying float sd;varying vec3 wp;void main(){vec3 c=(modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xyz,t=cameraPosition-c;t.y=0.;t=normalize(t+1e-4);vec3 r=vec3(t.z,0.,-t.x);st=uv;sd=aB.z;wp=c+r*position.x*aB.x*WIDE+vec3(0.,1.,0.)*(position.y+.5)*aB.y;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`;
function bills(list,mat){const o=geo(new THREE.InstancedMesh(geo(new THREE.PlaneGeometry(1,1,1,6)),mat,list.length)),A=new Float32Array(list.length*3),m=new THREE.Matrix4();list.forEach(([x,y,z,w,h],i)=>{o.setMatrixAt(i,m.makeTranslation(x,y,z));A.set([w,h,i*.377+.1],i*3)});o.geometry.setAttribute('aB',new THREE.InstancedBufferAttribute(A,3));o.frustumCulled=false;world.add(o);return o}
function flames(list){return bills(list,raw(BILL.replace('WIDE','1.'),`varying vec2 st;varying float sd;varying vec3 wp;void main(){float t=clock,x=st.x*2.-1.;float n=fb(vec2(st.x*.20+sd,st.y*.16-t*.34)),n2=fb(vec2(st.x*.5-sd,st.y*.4-t*.62));x+=(n-.5)*st.y*1.5;
   float k=(1.-abs(x)*(1.05+st.y*.9))-st.y*(.38+1.15*n2);k=smoothstep(0.,.55,k)*smoothstep(0.,.05,st.y);if(k<.004)discard;vec3 c=mix(vec3(1.,.14,.012),vec3(1.,.62,.20),smoothstep(.25,.95,k));gl_FragColor=vec4(c*k*(3.2+5.*k),k);}`,{},{transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,fog:false}))}
function smoke(id,list){return bills(list,raw(BILL.replace('WIDE','(.32+uv.y*1.15)'),HAZE+`varying vec2 st;varying float sd;varying vec3 wp;void main(){float x=st.x*2.-1.+(fb(vec2(sd,st.y*.18-clock*.004))-.5)*st.y*1.4;float n=fb(vec2(st.x*.16+sd*3.,st.y*.30-clock*.012)),f=fb(vec2(st.x*.5+sd,st.y*.8-clock*.026));
   float a=smoothstep(1.,.25,abs(x)+(.5-n)*.9)*smoothstep(1.,.55,st.y)*smoothstep(.0,.05,st.y)*(.55+.9*f);vec3 c=mix(vec3(1.5,.36,.06)*(.4+f),vec3(.020,.013,.012)*(.6+f*1.6),smoothstep(.0,.20,st.y+(n-.5)*.12));gl_FragColor=vec4(haze(c,wp),clamp(a,0.,.94));}`,hazeU(id),{transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false}))}
function ashfall(n=900,hot=.45){
  const P=new Float32Array(n*3),A=new Float32Array(n*3);for(let i=0;i<n;i++){P.set([Math.random()*36,Math.random()*15,Math.random()*36],i*3);A.set([Math.random()<hot?1:0,Math.random(),Math.random()],i*3)}
  const g=geo(new THREE.BufferGeometry());g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('aA',new THREE.BufferAttribute(A,3));
  const m=raw(`attribute vec3 aA;varying vec3 vA;uniform float clock,px;void main(){vA=aA;float t=clock;vec3 b=vec3(36.,15.,36.),p=position+vec3(-1.5+sin(t*.7+aA.y*40.)*.35,aA.x>.5?.75+aA.z*1.2:-.55-aA.z*.5,.5+cos(t*.6+aA.z*37.)*.35)*vec3(t,t,t);p.xz+=vec2(sin(t*1.3+aA.y*60.),cos(t*1.1+aA.z*50.))*.3;
    vec3 c=vec3(cameraPosition.x,6.5,cameraPosition.z);p=mod(p-c+b*.5,b)-b*.5+c;vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=min(px*(aA.x>.5?.020:.030)*(.5+aA.z)/max(.4,-v.z),px*.02);}`,
    `varying vec3 vA;void main(){vec2 q=gl_PointCoord-.5;float r=length(q*vec2(1.,1.+vA.y));if(r>.5)discard;float k=smoothstep(.5,.1,r);if(vA.x>.5)gl_FragColor=vec4(vec3(5.,1.15,.18)*k*(.35+.65*step(.3,fract(vA.y*9.+clock*(.3+vA.z)))),k);else gl_FragColor=vec4(vec3(.11,.085,.08),k*.75);}`,{px:{value:900}},{transparent:true,depthWrite:false,fog:false});
  const o=new THREE.Points(g,m);o.frustumCulled=false;world.add(o);Doom.frame.push(()=>{m.uniforms.px.value=renderer.domElement.height*1.1});
}
// the tall ones, out past the towers. they are walking, and they are looking here
function colossi(id,list){
  const mat=geo(new THREE.MeshBasicMaterial({color:0x090404,fog:false}));mat.onBeforeCompile=s=>{Object.assign(s.uniforms,U,hazeU(id));s.vertexShader='varying vec3 wq;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nwq=(modelMatrix*vec4(transformed,1.)).xyz;');s.fragmentShader='varying vec3 wq;'+HAZE+s.fragmentShader.replace('#include <output_fragment>','#include <output_fragment>\ngl_FragColor.rgb=haze(vec3(.010,.005,.005),wq);')};mat.customProgramCacheKey=()=>'colossus';
  for(const [a0,R,size,sp,body] of list){const r=castRig(body,{stretch:TALL,tall:1});r.mesh.material=r.mesh.material.map?.length?r.mesh.material.map(()=>mat):mat;r.mesh.castShadow=r.mesh.receiveShadow=false;r.mesh.frustumCulled=false;r.g.scale.setScalar(size);world.add(r.g);let a=a0,acc=9,ph=a0*7;
    Doom.frame.push(dt=>{a+=dt*sp;ph+=dt*.16;acc+=dt;const x=Math.cos(a)*R*1.1,z=Math.sin(a)*R;r.g.position.set(x,-58,z);r.g.rotation.y=Math.atan2(-Math.sin(a)*Math.sign(sp),Math.cos(a)*Math.sign(sp));if(acc<.045)return;acc=0;
      const c=Cast.clips.shamble,y=r.g.rotation.y,dx=player.x-x,dz=player.z-z,l=Math.hypot(dx,dz);r.look.set((dx*Math.cos(y)-dz*Math.sin(y))/l,-.12,(dx*Math.sin(y)+dz*Math.cos(y))/l).normalize();r.LQ.set(r.B.q);clipInto(c,ph*c.fps,r.LQ,1);solve(r,{lookW:1,lean:.12});
      const beat=Math.floor(ph*c.fps/(c.n/2));if(beat!==r.beat){if(r.beat!==undefined&&game.state==='play'){Mix.play('slam',.20,.32);shakeCam(.09)}r.beat=beat}})}
}
function kneelers(rng,spots){                // burnt where they knelt, facing the sun
  const char=geo(new THREE.MeshStandardMaterial({color:0x1b1412,roughness:.93}));char.defines={SCANNED:1};const ids=['stocker','office','worker','greeter','operator'];
  spots.forEach(([x,z],i)=>{const r=castRig(ids[i%5]);r.mesh.material=Array.isArray(r.mesh.material)?r.mesh.material.map(()=>char):char;r.LQ.set(r.B.q);const c=Cast.clips.crouch;clipInto(c,i*7,r.LQ,1);solve(r,{lean:.35+(i%3)*.12,tilt:.2});r.g.position.set(x,0,z);r.g.rotation.y=Math.PI/2+(rng()-.5)*.3;world.add(r.g);shade(world,x,z,1.7,1.5)});
}
function sorrowOrb(g){                       // replaces the paper lantern
  g.children.filter(o=>o.isMesh).forEach(o=>g.remove(o));
  const core=raw('varying vec3 n,p;void main(){n=normalize(normalMatrix*normal);p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',`varying vec3 n,p;void main(){vec3 q=normalize(p);vec2 u=vec2(atan(q.z,q.x)*.32,q.y*.6);float a=fb(u+clock*.012),b=fb(u*2.3-clock*.021+a*.3);float k=smoothstep(.32,.62,b);vec3 c=mix(vec3(.10,.012,.004),vec3(9.,2.6,.45),k*k);c+=vec3(8.,3.,.8)*pow(1.-max(0.,n.z),3.);gl_FragColor=vec4(c,1.);}`,{},{fog:false});
  g.add(new THREE.Mesh(geo(new THREE.SphereGeometry(1.1,48,32)),core));
  const glow=raw('varying vec2 st;void main(){st=uv*2.-1.;vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);c.xy+=position.xy*9.;gl_Position=projectionMatrix*c;}',`varying vec2 st;void main(){float r=length(st),th=atan(st.y,st.x),f=fb(vec2(th*.33,r*.35-clock*.05));float k=exp(-r*5.2)*(1.-smoothstep(.75,1.,r))*(.45+1.3*f*f);gl_FragColor=vec4(vec3(5.,1.3,.22)*k,1.);}`,{},{transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false});
  const q=new THREE.Mesh(geo(new THREE.PlaneGeometry(1,1)),glow);q.frustumCulled=false;g.add(q);
}
const spray=(txt,col='#b9221a',w=768,h=256,size=120,seed=3)=>geo(new THREE.MeshStandardMaterial({transparent:true,depthWrite:false,roughness:.6,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,map:graphic(w,h,(c,W,H)=>{const r=mulberry32(seed);c.fillStyle=c.strokeStyle=col;c.textAlign='center';c.lineCap='round';txt.split('\n').forEach((t,i,a)=>{c.save();c.translate(W/2,H*(i+.62)/a.length);c.rotate((r()-.5)*.05);c.font=`${size}px "Marker Felt","Comic Neue","Bradley Hand",Impact,sans-serif`;c.shadowColor=col;c.shadowBlur=9;c.globalAlpha=.9;c.fillText(t,0,size*.25,W*.94);c.shadowBlur=0;for(let k=0;k<t.length*1.1;k++){const x=(r()-.5)*Math.min(W*.86,t.length*size*.5);c.lineWidth=2+r()*4;c.globalAlpha=.8;c.beginPath();c.moveTo(x,size*.1);c.lineTo(x+(r()-.5)*3,size*.2+r()*size*.8);c.stroke()}c.restore()});c.globalAlpha=1;c.globalCompositeOperation='destination-out';for(let k=0;k<1400;k++){c.globalAlpha=r()*.7;c.fillRect(r()*W,r()*H,r()*5,r()*4)}c.globalCompositeOperation='source-over';for(let k=0;k<500;k++){c.globalAlpha=r()*.4;c.beginPath();c.arc(r()*W,r()*H,r()*1.6,0,7);c.fill()}})}));
function lastRooftop(rng){
  stormSky('LVAPO');deadCity('LVAPO',rng);sorrowOrb(sorrowSun.g);ashfall(1000,.5);
  smoke('LVAPO',[[-82,-40,-30,26,120],[-60,-40,66,30,130],[20,-40,-84,24,110],[70,-40,70,30,135],[96,-40,-38,26,125],[-96,-40,24,34,140],[-24,-40,92,26,120]]);
  colossi('LVAPO',[[2.55,100,43,.0021,'manager'],[-1.05,116,52,-.0016,'manager'],[1.02,108,39,.0025,'manager'],[3.6,128,58,.0012,'manager']]);
  const F=[[-33,8],[-6,-22],[22,8],[-20,22],[8,21.5],[34,-20]],fl=[];for(const [x,z] of F){for(let i=0;i<4;i++)fl.push([x+(rng()-.5)*1.7,-.05,z+(rng()-.5)*1.5,.9+rng()*.9,1.2+rng()*1.7]);obstacle(x,z,2,2);
    for(let i=0;i<9;i++){const a=rng()*6.3,q=.9+rng()*1.2;block(world,Doom.rub||(surf('concwall',{m:1.6,tint:0x4a403a,grime:1})),x+Math.cos(a)*q,.1+rng()*.12,z+Math.sin(a)*q,.25+rng()*.7,.14+rng()*.4,.2+rng()*.5).rotation.set(rng(),rng()*3,rng())}
    for(let i=0;i<4;i++){const a=rng()*6.3;line3(world,G.rusty,[[x+Math.cos(a)*.7,0,z+Math.sin(a)*.7],[x+Math.cos(a)*.9,.7+rng()*.5,z+Math.sin(a)*1.1],[x+Math.cos(a)*1.5,1+rng()*.7,z+Math.sin(a)*1.6]],.013,10,5)}}
  flames(fl);for(const i of [0,2,4]){const L=new THREE.PointLight(0xff7a26,2.6,15,2);L.position.set(F[i][0],1.5,F[i][1]);world.add(L);Doom.frame.push(()=>{L.intensity=2.2+Math.sin(game.time*11+i)*.35+Math.sin(game.time*23.7+i*3)*.3})}
  kneelers(rng,[[23.5,-4.5],[24.4,4.2],[20.6,-3.4],[19.8,3.6],[16.5,-4.8],[17.2,5.2],[12.8,-3.6]].filter(([x,z])=>{const c=worldToCell(x,z);return grid[gi(...c)]===G_WALK}));
  const say=(t,x,z,w,h,ry,c)=>{const o=part(world,geo(new THREE.PlaneGeometry(w,h)),spray(t,c||'#d8cdbd',1024,384,170,x|0),x,.02,z);o.rotation.set(-Math.PI/2,0,ry)};say('THEY LANDED.\nTHEY SHOPPED.',-.2,0,9,3.4,-Math.PI/2);say('DO NOT LOOK EAST',9,-11,9,2.4,-Math.PI/2,'#a8201a');
}
// ---- the station ---------------------------------------------------------------
function rotStation(rng){
  const at=(m,x,y,z,w,h,ry)=>{const o=part(world,geo(new THREE.PlaneGeometry(w,h)),m,x,y,z);o.rotation.y=ry;return o};
  const red='#a5201a',wht='#cfc7b4',grn='#4d8a52';
  at(spray('IT RIDES TOO',red,900,260,150,2),-14.4,2.0,-12.015,4.6,1.35,0);at(spray('LAST STOP\nIS NOT A STOP',wht,900,420,150,5),5.9,1.75,-12.015,3.4,1.5,0);at(spray('AISLE 9 ↓',grn,900,300,170,7),-2.2,1.35,-12.01,2.4,.8,0);
  at(spray('they announce\nyour name',wht,900,420,130,9),-14.97,1.7,3.2,3.4,1.6,Math.PI/2);at(spray('DON\'T BOARD',red,900,300,160,11),14.95,2.9,-4.4,3.8,1.25,-Math.PI/2);
  const tally=geo(new THREE.MeshStandardMaterial({transparent:true,depthWrite:false,roughness:.8,map:graphic(512,512,(c,w,h)=>{const r=mulberry32(3);c.strokeStyle='#d6cfbd';c.lineWidth=5;c.lineCap='round';for(let j=0;j<7;j++)for(let i=0;i<7;i++){const x=24+i*68,y=30+j*66;for(let k=0;k<4;k++){c.beginPath();c.moveTo(x+k*11+r()*3,y+r()*4);c.lineTo(x+k*11+r()*3,y+38+r()*4);c.stroke()}c.beginPath();c.moveTo(x-5,y+34);c.lineTo(x+42,y+6);c.stroke()}})}));
  at(tally,-14.97,1.6,-3.4,1.7,1.7,Math.PI/2);at(tally,14.95,1.5,4.2,1.7,1.7,-Math.PI/2);
  const seat=k=>geo(new THREE.MeshBasicMaterial({map:graphic(512,344,(c,w,h)=>{const r=mulberry32(k),g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#6b6a45');g.addColorStop(.5,'#3c3c28');g.addColorStop(1,'#0e0f0b');c.fillStyle=g;c.fillRect(0,0,w,h);c.fillStyle='#8d8c60';c.fillRect(40,18,w-80,7);for(const x of [90,250,410]){if(r()<.25)continue;const y=150+r()*26,q=r()*18-9;c.filter='blur(5px)';c.fillStyle='#070705';c.beginPath();c.ellipse(x+q,y,34,45,0,0,7);c.fill();c.beginPath();c.ellipse(x,y+175,88,140,0,0,7);c.fill();c.filter='none'}
    for(let i=0;i<2600;i++){c.fillStyle=`rgba(${r()<.5?'8,8,6':'70,64,44'},${r()*.24})`;c.fillRect(r()*w,r()*h,1+r()*4,1+r()*12)}c.strokeStyle='#9a9a7c';for(let i=0;i<3;i++){c.lineWidth=1.3;const X=r()*w,Y=r()*h;for(let j=0;j<7;j++){c.beginPath();c.moveTo(X,Y);const a=r()*6.3,l=30+r()*90;c.lineTo(X+Math.cos(a)*l,Y+Math.sin(a)*l);c.stroke()}}})}));
  const mats=[seat(3),seat(8)];for(const [x,z,ry,k] of [[-12.1-1.905,-13.5+1.525,0,0],[-12.1+1.905,-13.5+1.525,0,1],[2.1+3.81,-13.5+1.525,0,0]]){at(mats[k],x,2.097,z,1.5,1,ry)}
  Doom.frame.push(()=>{const t=game.time;mats[0].color.setScalar((Math.sin(t*1.3)+Math.sin(t*3.1)>1.1?.08:.55)*(game.power==='OFF'?.05:1));mats[1].color.setScalar(.42+.05*Math.sin(t*17))});
  world.traverse(o=>{if(o.isMesh&&o.material.isMeshBasicMaterial&&o.material.map&&!mats.includes(o.material))o.material.color.setScalar(.34)});
  for(const [x,z] of [[-22,-9.6],[24,9],[-9.4,9.8]]){const L=new THREE.PointLight(0xff4a1c,1.6,9,2);L.position.set(x,3.7,z);world.add(L);const b=egg(world,flat(0xff5a22),x,3.95,z,.09,.11,.09);b.material.color.multiplyScalar(4);rod(world,G.iron,[x,4.05,z],[x,4.95,z],.05,.05,10);Doom.frame.push(()=>{L.intensity=1.3+.5*Math.sin(game.time*2.4+x)})}
  const cable=G.black;for(let i=0;i<26;i++){const x=rng()*70-35,z=(rng()<.5?-13.5:12.5)+(rng()-.5)*4,l=.8+rng()*2.2,q=rng()*6;line3(world,cable,[[x,4.9,z],[x+.05,4.9-l*.6,z+.05],[x+Math.cos(q)*.25,4.9-l,z+Math.sin(q)*.25]],.012,10,5)}
  for(let i=0;i<7;i++){const s=rng()<.5?-1:1,z0=s<0?-13.5:12.5,z=z0+(rng()<.5?-1.9:1.9),rat=(stocks.street_rat||stockLoad('street_rat')).clone();rat.scale.setScalar(1.75);let x=rng()*60-30,v=0,t=0,dir=1;world.add(rat);
    Doom.frame.push(dt=>{t-=dt;const near=dist2d(player.x,player.z,x,z)<5;if(near&&v<1){v=3.4;dir=Math.sign(x-player.x)||1;t=2}else if(t<=0){t=.5+Math.random()*2.6;v=Math.random()<.5?0:1.1+Math.random();if(Math.random()<.35)dir=-dir}x+=dir*v*dt;if(Math.abs(x)>36){dir=-Math.sign(x)}rat.position.set(x,v?Math.abs(Math.sin(game.time*19))*.012:0,z);rat.rotation.y=dir>0?Math.PI/2:-Math.PI/2;rat.visible=dist2d(player.x,player.z,x,z)<24})}
}
function doomFrame(dt){for(const f of Doom.frame)f(dt)}
