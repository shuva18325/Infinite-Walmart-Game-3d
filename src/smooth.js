// ================================ SMOOTHNESS ==================================
// Everything that keeps the game from freezing: a constant light count (three.js
// rebuilds every shader when it changes), background shader builds, decoded and
// uploaded textures before the floor is shown, and one loading screen over it all.
const PoolLight=THREE.PointLight,Lamps={all:new Set(),slots:[],n:6};
THREE.PointLight=class extends PoolLight{constructor(...a){super(...a);this.layers.set(30);Lamps.all.add(this)}};   // layer 30: never counted, only copied
function lampsInit(){if(Lamps.slots.length)return;for(let i=0;i<Lamps.n;i++){const l=new PoolLight(0,0,10,2);l.gain=0;l.src=null;scene.add(l);Lamps.slots.push(l)}}
function lampsFrame(dt){                       // the six strongest nearby lights borrow the six real ones
  lampsInit();const best=[],v=lampsFrame.v||(lampsFrame.v=new THREE.Vector3());
  for(const l of Lamps.all){if(l.intensity<=0)continue;let o=l,on=true;for(;o.parent;o=o.parent)if(!o.visible){on=false;break}if(!on||o!==scene)continue;
    if(!l.seen){l.updateWorldMatrix(true,false);l.seen=1}v.setFromMatrixPosition(l.matrixWorld);const d=v.distanceTo(camera.position),R=l.distance||24;if(d>R+34)continue;
    const w=l.intensity*Math.min(R,14)/(4+d)*(l===muzzleLight?99:1)*(Lamps.slots.some(s=>s.src===l)?1.25:1);best.push([w,l])}
  best.sort((a,b)=>b[0]-a[0]);const want=new Set(best.slice(0,Lamps.n).map(b=>b[1])),k=dt?Math.min(1,dt*7):1;
  for(const s of Lamps.slots){if(s.src&&!want.has(s.src)){s.gain-=k;if(s.gain<=0||want.has(muzzleLight)&&!Lamps.slots.some(q=>q.src===muzzleLight)){s.src=null;s.gain=0}}}
  for(const l of want)if(!Lamps.slots.some(s=>s.src===l)){const s=Lamps.slots.find(s=>!s.src);if(s){s.src=l;s.gain=dt&&l!==muzzleLight?0:1}}
  for(const s of Lamps.slots){const l=s.src;if(!l){s.intensity=0;continue}if(want.has(l))s.gain=Math.min(1,s.gain+k);s.color.copy(l.color);s.intensity=l.intensity*s.gain;s.distance=l.distance;s.decay=l.decay;s.position.setFromMatrixPosition(l.matrixWorld)}
}
function lampsPrune(){for(const l of Lamps.all){let o=l;while(o.parent)o=o.parent;if(o!==scene)Lamps.all.delete(l)}for(const s of Lamps.slots){s.src=null;s.gain=0;s.intensity=0}}
// ---- textures: decoded off the main thread, shrunk on phones, freed when a floor is done ----
const Tex={lanes:Math.max(4,Math.min(8,navigator.hardwareConcurrency||4)),build:0,all:new Set(),busy:0,queue:[],failed:0};
const texMax=()=>Input.mobile?512:4096;
function texNew(b64,mime,o={}){const t=new THREE.Texture();Object.assign(t,o);t.wantFlip=t.flipY;t.source64=[b64,mime];t.dispose=()=>{};Tex.all.add(t);texNeed(t,true);return t}
function texNeed(t,first){t.used=Math.max(t.used||0,Tex.build);if(!Tex.build)t.pin=true;if(first||t.gone){t.gone=false;t.ready=new Promise(ok=>Tex.queue.push([t,ok]));texPump()}return t}
function texPump(){while(Tex.busy<Tex.lanes&&Tex.queue.length){Tex.busy++;const [t,ok]=Tex.queue.shift();texDecode(t).catch(e=>{Tex.failed++;console.error('texture',e.message);const c=document.createElement('canvas');c.width=c.height=2;const x=c.getContext('2d');x.fillStyle='#777';x.fillRect(0,0,2,2);t.image=c;t.needsUpdate=true}).then(()=>{Tex.busy--;ok();texPump()})}}
async function texDecode(t){
  const [b64,mime]=t.source64,max=texMax();
  if(window.createImageBitmap&&!Tex.plain){try{const o={premultiplyAlpha:'none',colorSpaceConversion:'none',imageOrientation:t.wantFlip?'flipY':'none'};let im=await createImageBitmap(new Blob([fromB64(b64,Uint8Array)],{type:mime}),o);
    if(im.width>max){const k=max/im.width,s=await createImageBitmap(im,{resizeWidth:max,resizeHeight:Math.round(im.height*k),resizeQuality:'medium',premultiplyAlpha:'none',colorSpaceConversion:'none'});im.close();im=s}
    t.flipY=false;t.image=im;t.onUpdate=()=>{im.close?.()};t.needsUpdate=true;return}catch(e){Tex.plain=true}}
  const im=new Image();im.src=`data:${mime};base64,`+b64;await im.decode();t.flipY=t.wantFlip;t.onUpdate=null;
  if(im.width>max){const c=document.createElement('canvas');c.width=max;c.height=Math.round(im.height*max/im.width);c.getContext('2d').drawImage(im,0,0,c.width,c.height);t.image=c}else t.image=im;t.needsUpdate=true}
function texSweep(){for(const t of Tex.all)if(!t.pin&&!t.gone&&t.used<Tex.build&&t.image){THREE.Texture.prototype.dispose.call(t);t.image=null;t.gone=true}}
// decode the walls, floor and ceiling of the floor you are about to visit while you are still on this one
function nextUp(id){if(!id||nextUp.id===id+Tex.build||!BUILD[id])return;nextUp.id=id+Tex.build;Tex.build++;try{for(const k of 'fwc'){surfMap(BUILD[id][k][0],'c');surfMap(BUILD[id][k][0],'n')}}finally{Tex.build--}}
function stockNeed(k){const g=stocks[k]||stockLoad(k);g.userData.tex?.forEach(t=>texNeed(t));return g}
// ---- one black room, so "no reflections yet" uses the same shaders as reflections ----
function envBlack(){if(Night.black)return Night.black;const r=renderer,c=new THREE.WebGLCubeRenderTarget(128,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter}),col=r.getClearColor(new THREE.Color()),a=r.getClearAlpha();r.setClearColor(0,1);for(let i=0;i<6;i++){r.setRenderTarget(c,i);r.clear()}r.setRenderTarget(null);r.setClearColor(col,a);
  Night.pmrem=Night.pmrem||new THREE.PMREMGenerator(r);return Night.black=Night.pmrem.fromCubemap(c.texture).texture}
// ---- shaders: start them all at once, let the driver work, look only when it is done ----
async function buildShaders(roots,cam,step){
  const gl=renderer.getContext(),ext=gl.getExtension('KHR_parallel_shader_compile'),rt=renderer.getRenderTarget();
  for(const s of roots){renderer.setRenderTarget(direct()?null:film?.T?.main||null);renderer.compile(s,cam);renderer.setRenderTarget(rt);await breathe()}
  const list=renderer.info.programs.filter(p=>!p.kept),t0=performance.now();let done=0;
  while(done<list.length&&performance.now()-t0<60000){
    if(ext){done=list.filter(p=>gl.getProgramParameter(p.program,0x91B1)).length;step(done/list.length);if(done<list.length)await breathe(40)}
    else{gl.getProgramParameter(list[done].program,gl.LINK_STATUS);done++;step(done/list.length);await breathe()}}
  for(const p of list){p.kept=1;p.usedTimes++;if(!gl.getProgramParameter(p.program,gl.LINK_STATUS))console.error('shader',p.name,gl.getProgramInfoLog(p.program))}
}
const breathe=(ms=0)=>new Promise(ok=>{let f=0;const go=()=>{if(!f){f=1;ok()}};if(!ms)requestAnimationFrame(()=>setTimeout(go,0));setTimeout(go,ms||50)});
// ---- the loading screen -------------------------------------------------------
const Load={busy:false,first:true,
  tips:['Stockers are blind. Crouch, and they lose you.','Crawlers hate light. Keep the torch up.','The Child only moves when you look away.','If the intercom says your name, do not answer.','Weld an aisle shut with crates. It buys time, not safety.','Rollers hunt by sight. Turn a corner.','Running is loud. So is the shotgun.','The Manager comes at night. You will hear him.','Low health? Q uses a medkit.','The elevator only goes down.'],
  show(id){const m=LEVEL_META[id]||{},b=el('loadScreen');el('loadFloor').textContent=m.lv?'Floor B'+m.lv:'Night shift';el('loadName').textContent=m.name?m.name.toLowerCase().replace(/^./,c=>c.toUpperCase()):'Clocking in';el('loadTip').textContent=this.tips[(this.i=(this.i??Math.random()*9|0)+1)%this.tips.length];b.style.display='flex';this.at(0,'Opening the floor')},
  at(k,t){this.k=k;el('loadBar').style.setProperty('--n',k);if(t)el('loadStep').textContent=t},
  async run(id,fn){
    if(this.busy)return;const first=this.first;this.busy=true;this.show(id);const t0=performance.now();await breathe();if(first)await breathe(60);
    try{
      fn();texSweep();lampsPrune();updateLights(0);this.at(.08,'Unpacking stock');await breathe();
      if(this.first){specimenAll();if(!Hold.hand)holdInit();Mats.tile;Mats.bench;Mats.wall;Mats.red;bench.shell();Basket.model()}
      // pictures
      let wait=[...Tex.all].filter(t=>!t.image&&!t.gone),n=wait.length||1,left=wait.length,t1=performance.now();wait.forEach(t=>t.ready.then(()=>left--));
      while(left&&performance.now()-t1<45000){this.at(.08+.37*(1-left/n),'Unpacking stock');await breathe(50)}
      if(Tex.failed>20)throw Error('This browser cannot open the game pictures. Update it, or use current Chrome, Edge or Firefox.');
      const up=new Set([...Tex.all].filter(t=>t.image&&!t.up));const add=o=>{for(const m of [].concat(o.material||[]))for(const k in m){const t=m[k];if(t?.isTexture&&t.image&&!t.up)up.add(t)}};world.traverse(add);camera.traverse(add);
      let i=0,s=performance.now();for(const t of up){renderer.initTexture(t);t.up=t.source64?0:1;i++;if(performance.now()-s>14){this.at(.45+.15*i/up.size,'Stocking shelves');await breathe();s=performance.now()}}
      // shaders
      scene.environment=envBlack();updateLights(0);lightFrame();lampsFrame(0);if(!direct()&&!film?.T)filmReady();
      await buildShaders(this.first?[scene,studioScene()]:[scene],camera,k=>this.at(.60+.25*k,'Turning on the lights'));
      if(this.first){warmers(true);await buildShaders([scene],camera,()=>{});warmers(false);buildAtlas()}
      // look around once in the dark so every mesh is already on the card
      Night.envDirty=0;captureEnv();await breathe();const yaw=player.yaw,pitch=player.pitch;{const all=[],hid=[],lit=player.flashlight;world.traverse(o=>{if(o.isMesh&&o.frustumCulled&&o.geometry?.attributes){o.frustumCulled=false;all.push(o)}});player.flashlight=true;updateLights(0);syncCamera(0);lightFrame();lampsFrame(0);
      for(const [o] of assetsNear)o.visible=true;for(const e of enemies)e.mesh.visible=true;if(first)VM.group.traverse(o=>{if(!o.visible){hid.push(o);o.visible=true}});if(first)shadowWarm(true);if(first||direct())picture();else thumbnail();if(first)shadowWarm(false);this.at(.95,'Checking the aisles');await breathe();   // one frame, torch on, nothing culled: the whole floor goes to the card
      all.forEach(o=>o.frustumCulled=true);hid.forEach(o=>o.visible=false);player.flashlight=lit;updateLights(0);lightFrame();if(first){picture();await breathe()}}
      player.yaw=yaw;player.pitch=pitch;syncCamera(0);if(first)await tuneQuality();picture();this.last=id;
      this.at(1,'Doors open');const e=performance.now()-t0;if(first&&e<500)await breathe(500-e);this.first=false;
    }catch(e){console.error(e);el('loadStep').textContent=e.message;el('loadStep').classList.add('bad');this.busy=false;throw e}
    this.busy=false;const b=el('loadScreen');b.classList.add('out');setTimeout(()=>{b.style.display='none';b.classList.remove('out')},first?380:260);if(LEVEL_META[game.biome])showLevelCard(game.biome,4.5);
  }};
// effects that first appear mid-fight, built early so the first shot does not hitch
function warmers(on){
  if(!on){world.remove(warmers.g);return}const g=warmers.g=new THREE.Group(),pg=new THREE.PlaneGeometry(.01,.01),tx=MAT.crate.map,put=(m,o)=>{const q=o||new THREE.Mesh(pg,m);q.position.y=-40;g.add(q)};
  for(const side of [0,2])for(const map of [null,tx])for(const transparent of [false,true]){put(new THREE.MeshBasicMaterial({side,map,transparent}));put(new THREE.MeshBasicMaterial({side,map,transparent,fog:false}));put(new THREE.MeshStandardMaterial({side,map,transparent}))}
  {const b=blaze(.5);b.position.y=-40;g.add(b)}
  put(new THREE.MeshStandardMaterial({emissive:1}));put(new THREE.MeshStandardMaterial({vertexColors:true}));put(new THREE.MeshBasicMaterial({vertexColors:true}));
  for(const map of [null,tx]){put(0,new THREE.Sprite(new THREE.SpriteMaterial({map,transparent:true})));put(0,new THREE.Points(pg,new THREE.PointsMaterial({map,transparent:true})))}
  put(0,new THREE.Line(pg,new THREE.LineBasicMaterial()));put(0,new THREE.LineSegments(pg,new THREE.LineBasicMaterial({transparent:true})));
  const im=new THREE.InstancedMesh(pg,new THREE.MeshStandardMaterial(),1);im.setColorAt(0,new THREE.Color());put(0,im);world.add(g);
}
// the same draw calls and shaders as a real frame, squeezed into a stamp: uploads everything, costs almost nothing
function thumbnail(){const M=filmReady().main;renderer.toneMapping=THREE.NoToneMapping;M.viewport.set(0,0,96,54);renderer.setRenderTarget(M);renderer.render(scene,camera);M.viewport.set(0,0,M.width,M.height);renderer.setRenderTarget(null)}
// shadows of loot and debris that drop in later. three.js only re-picks the shadow shader when instancing flips,
// so each plain caster follows an instanced one. They stand behind the camera: inside the sun's view, never drawn
function shadowWarm(on){
  if(!on){world.remove(shadowWarm.g);return}const g=shadowWarm.g=new THREE.Group(),pg=new THREE.PlaneGeometry(.01,.01);g.position.set(player.x-Math.sin(player.yaw)*2,1,player.z-Math.cos(player.yaw)*2);
  for(const side of [0,2])for(const map of [null,MAT.crate.map]){const m=new THREE.MeshStandardMaterial({side,map}),c=new THREE.InstancedMesh(pg,m,1);c.setColorAt(0,new THREE.Color());for(const o of [new THREE.InstancedMesh(pg,m,1),new THREE.Mesh(pg,m),c]){o.castShadow=true;g.add(o)}}world.add(g);
}
// ---- quality that settles instead of hunting ------------------------------------
const Tune={steps:[[2,2.1],[2,1.5],[1,1.5],[1,1.0],[0,1.0],[0,.62]],i:0,s:[],skip:60,good:0,fail:-1,
  apply(){const [q,mp]=this.steps[this.i];Q.level=q;setPixels(mp)},
  load(){try{const v=+localStorage.getItem('iw_auto');if(v>=0&&v<this.steps.length)this.i=v}catch{}},save(){try{localStorage.setItem('iw_auto',this.i)}catch{}},
  frame(ms){if((Settings.gfx||'auto')!=='auto'||Input.mobile||game.paused||game.state!=='play'||ms>400)return;if(this.skip>0){this.skip--;return}
    this.s.push(ms);if(this.s.length<50)return;const m=this.s.sort((a,b)=>a-b)[30];this.s=[];
    if(m>29&&this.i<this.steps.length-1){this.fail=this.i;this.i++;this.apply();this.save();this.skip=45;this.good=0}
    else if(m<11&&this.i>0&&this.i-1!==this.fail){if(++this.good>14){this.i--;this.apply();this.save();this.skip=45;this.good=0}}else this.good=0}};
function setPixels(mp){const r=Math.min(devicePixelRatio||1,Input.mobile?1:1.5,Math.sqrt(mp*1e6/(innerWidth*innerHeight)));if(Math.abs(renderer.getPixelRatio()-r)>.004)renderer.setPixelRatio(r)}
async function tuneQuality(){                  // time real frames behind the curtain and start where this machine is comfortable
  if((Settings.gfx||'auto')!=='auto'||Input.mobile||direct())return;const gl=renderer.getContext(),px=new Uint8Array(4),shot=()=>{const t=performance.now();picture();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);return performance.now()-t};
  for(;;){Tune.apply();const rough=shot();await breathe();if(rough>500&&Tune.i<Tune.steps.length-1){Tune.i=Tune.steps.length-1;continue}      // hopeless at this setting: do not sit through more of it
    const a=[shot(),shot(),shot()].sort((x,y)=>x-y)[1];if(a<21||Tune.i>=Tune.steps.length-1)break;Tune.i+=a>60?2:1;Tune.i=Math.min(Tune.i,Tune.steps.length-1);await breathe()}
  Tune.save();Tune.skip=60}
const direct=()=>!renderer.capabilities.isWebGL2||Input.mobile||!Load.hdr();
Load.hdr=()=>Load._h??=!!(renderer.extensions.get('EXT_color_buffer_float')||renderer.extensions.get('EXT_color_buffer_half_float'));
// ---- item studio: same light count as the store, so items reuse the store's shaders ----
let studio=null;
function studioScene(){
  if(studio)return studio.scene;const s=new THREE.Scene(),k=Night.key,f=flashSpot;s.fog=new THREE.FogExp2(0,0);
  const d=new THREE.DirectionalLight(0xffedcc,3.1);d.position.set(-2,4,3);d.castShadow=k.castShadow;d.shadow.autoUpdate=false;d.shadow.matrix.makeTranslation(99,99,99);
  const p=new THREE.SpotLight(0,0);p.castShadow=f.castShadow;p.shadow.autoUpdate=false;p.shadow.matrix.makeTranslation(99,99,99);p.map=f.map;
  s.add(d,p,p.target,new THREE.HemisphereLight(0xfff4de,0x929696,1.5),new THREE.AmbientLight(0,0));for(let i=0;i<Lamps.n;i++){const l=new PoolLight(0x94dfff,i?0:9,40,1);l.position.set(4,2,-3);s.add(l)}
  const room=new THREE.Scene(),b=(c,m,x,y,z,w,h,e)=>{const q=new THREE.MeshBasicMaterial({color:c,side:THREE.DoubleSide});q.onBeforeCompile=()=>{};q.color.multiplyScalar(m);const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,e),q);o.position.set(x,y,z);room.add(o)};
  b(0x2a3138,1,0,0,0,12,8,12);b(0xfff1da,9,0,3.7,1,5,.1,3);b(0x9fd0ff,6,-5.6,1,0,.1,4,5);b(0xffd9a8,5,5.6,.5,2,.1,3,3);b(0xffffff,3.4,0,1,5.6,6,2.4,.1);
  envBlack();const cube=new THREE.WebGLCubeRenderTarget(128,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter}),cc=new THREE.CubeCamera(.1,30,cube),tm=renderer.toneMapping;renderer.toneMapping=THREE.NoToneMapping;cc.update(renderer,room);renderer.toneMapping=tm;const lit=s.environment=Night.pmrem.fromCubemap(cube.texture).texture;room.children.forEach((o,i)=>o.material.color.multiplyScalar(i===1?.5:i?.22:.35));renderer.toneMapping=THREE.NoToneMapping;cc.update(renderer,room);renderer.toneMapping=tm;const dim=Night.pmrem.fromCubemap(cube.texture).texture;cube.dispose();
  const m=new THREE.ShaderMaterial({uniforms:{t:{value:null},flip:{value:0},bg:{value:new THREE.Vector4(0,0,0,0)}},vertexShader:'varying vec2 st;uniform float flip;void main(){st=vec2(uv.x,mix(uv.y,1.-uv.y,flip));gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`varying vec2 st;uniform sampler2D t;uniform vec4 bg;void main(){vec4 q=texture2D(t,st);vec3 c=q.rgb*.95;c=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);c=clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);c=pow(c,vec3(1./2.2));gl_FragColor=bg.a>.5?vec4(mix(bg.rgb,c,q.a),1.):vec4(c,q.a);}`,depthTest:false,depthWrite:false,toneMapped:false,blending:THREE.NoBlending});m.onBeforeCompile=()=>{};
  const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),m);quad.frustumCulled=false;const post=new THREE.Scene();post.add(quad);studio={d,h:s.children.find(o=>o.isHemisphereLight),lit,dim,scene:s,m,post,cam:new THREE.OrthographicCamera(-1,1,1,-1,0,1),rt:{}};return s}
function studioShot(obj,cam,w,h,{pixels=false,bg=null}={}){      // -> Uint8Array top row first, or straight to the screen
  const s=studioScene(),r=renderer,S=studio,k=w+'x'+h,T=S.rt[k]||(S.rt[k]={a:new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,samples:4}),b:new THREE.WebGLRenderTarget(w,h)}),col=r.getClearColor(new THREE.Color()),al=r.getClearAlpha(),tm=r.toneMapping,vm=U.volM.value.clone(),fl=U.fogLit.value;
  s.add(obj);U.volM.value.set(0,0,1,0);r.toneMapping=THREE.NoToneMapping;r.setClearColor(0,0);r.setRenderTarget(T.a);r.clear();r.render(s,cam);S.m.uniforms.t.value=T.a.texture;S.m.uniforms.flip.value=pixels?1:0;S.m.uniforms.bg.value.set(...(bg||[0,0,0]),bg?1:0);r.setRenderTarget(pixels?T.b:null);r.render(S.post,S.cam);
  let out=null;if(pixels){out=S.px?.length===w*h*4?S.px:(S.px=new Uint8Array(w*h*4));r.readRenderTargetPixels(T.b,0,0,w,h,out)}r.setRenderTarget(null);r.setClearColor(col,al);r.toneMapping=tm;U.volM.value.copy(vm);U.fogLit.value=fl;s.remove(obj);return out}
function specimenAll(){Object.keys(ITEMS).forEach(id=>specimen(id))}
addEventListener('DOMContentLoaded',()=>{});
function guardContext(cv){cv.addEventListener('webglcontextlost',e=>{e.preventDefault();try{const s=JSON.parse(localStorage.getItem('iw_settings')||'{}');s.gfx='low';localStorage.setItem('iw_settings',JSON.stringify(s))}catch{}Load.busy=true;Load.show(null);el('loadName').textContent='The graphics card gave up';el('loadStep').textContent='Graphics are set to Low now. Reload the page to carry on.';document.exitPointerLock?.()})}
