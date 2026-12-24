// ================================== FIRE ======================================
// One mesh and one shader per blaze: tongues of flame, smoke, embers, burning liquid on the
// floor, and the fireball when the bottle breaks. The scorch mark stays behind.
const FIRE_V=`attribute vec3 at;attribute vec2 k;uniform float age,fade,clock,size;varying vec2 st;varying vec4 V;
void main(){st=position.xy*2.;float s=at.z,q=k.y,t=0.;vec3 c=vec3(at.x,0.,at.y);vec3 R=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),T=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);vec3 F=normalize(vec3(R.x,0.,R.z));
  if(k.x<.5){float g=smoothstep(0.,.32,age-s*.22)*(.25+.75*fade)*step(.001,fade),h=q*(1.+.28*sin(clock*(6.+s*5.)+s*41.)+.16*sin(clock*(13.+s*3.)+s*17.))*g;c+=F*position.x*q*2.05*(.5+.5*g);float y=(position.y+.5)*h*1.95;c.y+=y+.005;c+=F*sin(clock*3.1+s*30.+y*2.4)*.10*y;t=g;}
  else if(k.x<1.5){t=fract(clock*.21*(.75+s*.5)+s*7.);c.xz*=1.-.35*t;c.y=.65+t*3.3*q;c.x+=sin(s*50.+t*3.)*.55*t;c.z+=cos(s*37.+t*2.6)*.45*t;c+=(R*position.x+T*position.y)*q*(.8+t*2.3);}
  else if(k.x<2.5){t=fract(clock*(.36+s*.42)+s*11.);c.y=.15+t*2.7;c.xz+=vec2(sin(clock*2.3+s*60.),cos(clock*1.9+s*47.))*.42*t;c+=(R*position.x+T*position.y)*.034*(1.2-t);}
  else if(k.x<3.5){c=vec3(position.x,0.,-position.y)*q*(.35+.65*smoothstep(0.,.22,age));c.y=.022;t=fade;}
  else{t=clamp(age/(.42+s*.34),0.,1.);float e=1.-pow(1.-t,2.6);c=vec3(at.x,.0,at.y)*e*1.25;c.y=.35+e*(.7+s*1.1);c+=(R*position.x+T*position.y)*q*(.35+e*1.15);}
  V=vec4(k.x,s,t,q);gl_Position=projectionMatrix*viewMatrix*vec4((modelMatrix*vec4(0.,0.,0.,1.)).xyz+c*size,1.);}`;
const FIRE_F=`uniform float age,fade;varying vec2 st;varying vec4 V;
vec3 ramp(float h){return mix(mix(vec3(.75,.045,.004),vec3(3.1,.62,.045),smoothstep(.10,.52,h)),vec3(5.4,3.1,1.05),smoothstep(.58,1.08,h));}
void main(){float s=V.y,t=V.z;vec4 o=vec4(0.);
  if(V.x<.5){float y=st.y*.5+.5,x=st.x,a=fb(vec2(x*.115+s*3.7,y*.13-clock*.21-s*2.)),b=fb(vec2(x*.27+s*1.9,y*.31-clock*.50+s));
    float env=pow(max(1.-x*x,0.),.8)*(1.-y)*1.30+.10;float h=env-y*.34+(a-.47)*3.1*(.30+y*.85)+(b-.47)*1.35;h*=smoothstep(1.,.78,y)*smoothstep(1.,.62,abs(x));float m=smoothstep(.16,.54,h)*smoothstep(.02,.40,y+(a-.47)*.55);o=vec4(ramp(h*.80)*m*t*.80,m*.60*t);}
  else if(V.x<1.5){float d=length(st),n=fb(st*.11+vec2(s*5.,-clock*.035)),m=smoothstep(1.,.1,d+(n-.46)*2.1);float a=m*smoothstep(0.,.16,t)*pow(1.-t,1.25)*.50*smoothstep(.35,1.3,age)*smoothstep(0.,.35,fade);o=vec4(mix(vec3(.018,.016,.015),vec3(.42,.12,.02),exp(-t*9.))*a,a);}
  else if(V.x<2.5){float m=smoothstep(1.,.05,length(st))*(1.-t)*fade;o=vec4(vec3(8.,2.6,.35)*m,0.);}
  else if(V.x<3.5){float r=length(st),n=fb(st*.16+s),q=fb(st*.34+vec2(clock*.035,-clock*.05)),m=smoothstep(1.,.62,r+(n-.46)*1.25);float g=smoothstep(.40,.72,q)*m*t;o=vec4(vec3(2.7,.62,.05)*g*g*1.6+vec3(.9,.13,.01)*m*.22*t,m*.80);}
  else{float d=length(st),n=fb(st*.13+vec2(s*4.,-age*.35)),m=smoothstep(1.,.12,d+(n-.46)*2.3+t*.35),h=(1.-t)*1.5*m;float a=m*(1.-t);o=vec4(ramp(h)*a*1.5+vec3(.02)*a*t,a*(.55+.35*t));}
  gl_FragColor=o;}`;
function blaze(R,{flames=22,smoke=9,embers=26,pool=true,burst=true,size=1}={}){
  const P=[],A=[],K=[],I=[];let n=0;const quad=(k,q,x,z,s)=>{for(const [u,v] of [[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]]){P.push(u,v,0);A.push(x,z,s);K.push(k,q)}I.push(n,n+1,n+2,n,n+2,n+3);n+=4},rnd=Math.random;
  if(pool)quad(3,R*2.15,0,0,rnd());for(let i=0;i<smoke;i++){const a=rnd()*7,d=rnd()*R*.45;quad(1,.62+rnd()*.5,Math.cos(a)*d,Math.sin(a)*d,(i+rnd())/smoke)}
  for(let i=0;i<flames;i++){const a=i*2.4,d=Math.sqrt((i+.5)/flames)*R*.72,q=(1-d/R*.72)*(.62+rnd()*.55)+.16;quad(0,q,Math.cos(a)*d+(rnd()-.5)*.25,Math.sin(a)*d+(rnd()-.5)*.25,rnd())}
  for(let i=0;i<embers;i++){const a=rnd()*7,d=rnd()*R*.7;quad(2,1,Math.cos(a)*d,Math.sin(a)*d,rnd())}
  if(burst)for(let i=0;i<14;i++){const a=i*2.4,d=(.25+rnd()*.75)*R*.55;quad(4,.9+rnd()*.7,Math.cos(a)*d,Math.sin(a)*d,rnd())}
  const g=geo(new THREE.BufferGeometry());g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('at',new THREE.Float32BufferAttribute(A,3));g.setAttribute('k',new THREE.Float32BufferAttribute(K,2));g.setIndex(I);
  const u={age:{value:0},fade:{value:1},size:{value:size}},m=raw(FIRE_V,FIRE_F,u,{transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor}),o=new THREE.Mesh(g,m);o.frustumCulled=false;o.renderOrder=8;o.u=u;return o;
}
function spawnFire(x,z,r,life){
  const g=joint(world,x,0,z),b=blaze(r*.62);g.add(b);const L=new THREE.PointLight(0xff7a2a,0,r*4.2,1.7);L.position.set(0,.95,0);g.add(L);fires.push({x,z,r,life,g,b,L,t:0});AudioEngine.fire(true);
  // the pop: light, glass, and anything loose nearby goes flying
  const at=V3(x,.22,z);chips(at,'glass',26);chips(at,'spark',18);shakeCam(clamp(1.1-dist2d(x,z,player.x,player.z)*.09,.1,.8));Mix.play('blast',.34,.55,{x,z});shove(x,z,r*.75,5.5);
  if(fires.length>7){const F=fires.shift();world.remove(F.g)}
}
function shove(x,z,R,v){
  const cl=new Set();for(const p of Phys.loose){const e=p.m.elements;if(dist2d(e[12],e[14],x,z)<R)p.cl&&!p.cl.open?cl.add(p.cl):p.mass<26&&cl.add(p)}for(const c of cl)c.items?clusterWake(c):makeBody(c);
  for(const p of Phys.list){const b=p.body,dx=b.position.x-x,dz=b.position.z-z,d=Math.hypot(dx,dz)||.01;if(d>R)continue;const k=(1-d/R)*v/Math.max(1,p.mass**.35);b.wakeUp();p.calm=0;b.velocity.x+=dx/d*k;b.velocity.z+=dz/d*k;b.velocity.y+=k*.75;b.angularVelocity.set((Math.random()-.5)*k*2,(Math.random()-.5)*k*2,(Math.random()-.5)*k*2)}
  for(const c of Fallen)if(c.rag)for(const q of c.rag.p){const d=dist2d(q.x,q.z,x,z)||.01;if(d<R){const k=(1-d/R)*.05;q.o.x-=(q.x-x)/d*k;q.o.z-=(q.z-z)/d*k;q.o.y-=k*.8;c.done=0;c.rag.still=0}}
}
const Alight=[];
function ignite(e){let a=Alight.find(a=>a.e===e);if(!a){const h=Math.min(1.15,(e.def().h||1.8)*.36);a={e,m:blaze(.42,{flames:7,smoke:4,embers:9,pool:false,burst:false,size:h}),t:0};world.add(a.m);Alight.push(a)}a.t=2.4}
function scorch(x,z,r){const m=new THREE.MeshBasicMaterial({color:0x070504,map:pool(),transparent:true,opacity:.82,depthWrite:false});disposables.push(m);const q=new THREE.Mesh(pool.g||(pool.g=(()=>{const g=new THREE.PlaneGeometry(1,1);g.dispose=()=>{};return g})()),m);q.rotation.set(-Math.PI/2,0,Math.random()*6);q.position.set(x,.013+Math.random()*.003,z);q.scale.setScalar(r*2.3);world.add(q)}
function fireFrame(dt){
  for(let i=fires.length-1;i>=0;i--){const F=fires[i];F.t+=dt;F.life-=dt;const f=clamp(F.life/1.3,0,1),u=F.b.u;u.age.value=F.t;u.fade.value=f;if(!F.mark&&F.t>.25){F.mark=1;scorch(F.x,F.z,F.r*.62)}
    F.L.intensity=(2.5+.55*Math.sin(F.t*17)+.45*Math.sin(F.t*29.7+1)+.4*Math.sin(F.t*7.3)+(F.t<.4?7*(1-F.t/.4):0))*f;F.L.position.y=.95+Math.sin(F.t*13)*.09;
    for(const e of enemies)if(!e.dead&&dist2d(e.x,e.z,F.x,F.z)<F.r*.72+.3){if(!['ghost','specter','faceless','child'].includes(e.type))ignite(e);e.hurt(28*dt,true)}
    if(dist2d(player.x,player.z,F.x,F.z)<F.r*.62)damagePlayer(12*dt,'fire');
    if(F.life<=0){world.remove(F.g);fires.splice(i,1);if(!fires.length)AudioEngine.fire(false)}}
  for(let i=Alight.length-1;i>=0;i--){const a=Alight[i],e=a.e;if(a.m.parent!==world){Alight.splice(i,1);continue}a.t-=dt;a.m.u.age.value+=dt;a.m.u.fade.value=clamp(a.t/.9,0,1);const c=e.dead&&Fallen.find(c=>c.e===e),o=c?.rag?c.rag.p[1]:null;a.m.position.set(o?o.x:e.x,o?.02:e.type==='crawler'?.25:.55*a.m.u.size.value*.6,o?o.z:e.z);
    if(!e.dead&&a.t<2.35)e.hurt(8*dt,true);if(a.t<=0||e.dead&&!c){world.remove(a.m);Alight.splice(i,1)}}
}
