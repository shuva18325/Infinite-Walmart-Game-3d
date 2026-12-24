'use strict';
// ================================ THE TIME CLOCK ================================
// The main menu is a wall in the staff room at 11:58 PM. Punch a card to start.
// The art is ray traced ahead of time (DESK, in data/desk.js): lights on, lights off, the cards, the camera feed.
const Room={at:null,step:0,seen:-9e9,near:null,busy:false,t:0,bulb:0,
  $:id=>document.getElementById(id),
  calm:()=>matchMedia('(prefers-reduced-motion: reduce)').matches,
  say(k,v,r){if(typeof Mix!=='undefined'&&Mix.ready)Mix.play(k,v,r)},
  // ---- the wall ----
  paint(){const $=this.$;if(!window.DESK_READY){window.DESK_READY=1;this.$('loom').style.backgroundImage=`url(${DESK.shade})`;this.film=DESK.cam.map(s=>{const i=new Image;i.src=s;return i});addEventListener('resize',()=>this.fit());
      const m=$('menuOverlay');m.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||this.calm()||this.near)return;m.style.setProperty('--mx',(.5-e.clientX/innerWidth)*13+'px');m.style.setProperty('--my',(.5-e.clientY/innerHeight)*9+'px')});
      $('room').addEventListener('click',e=>{if(this.near&&!this.busy){e.stopPropagation();this.back()}},true);
      const look=()=>this.glance();$('camBtn').addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'&&!this.near)look()});
      document.addEventListener('visibilitychange',()=>{if(!document.hidden&&this.on())look()})}
    this.fit();this.enter()},
  fit(){const $=this.$,W=innerWidth,H=innerHeight,k=W/H<.95?'tall':'wide',S=DESK[k],bar=k==='tall'||H<600?44:0,[x0,y0,x1,y1]=S.safe,[iw,ih]=S.size,p=W/H>1.2?7:0,R=H-bar;
    if(this.k!==k){this.k=k;$('menuOverlay').dataset.lay=k;$('roomOn').src=S.on;$('roomOff').src=S.off;$('roomBack').style.backgroundImage=`url(${S.on})`;
      const put=(n,b)=>Object.assign(n.style,{left:b[0]+'%',top:b[1]+'%',width:b[2]+'%',height:b[3]+'%'}),box=q=>{const X=q.map(p=>p[0]),Y=q.map(p=>p[1]),l=Math.min(...X),t=Math.min(...Y);return[l,t,Math.max(...X)-l,Math.max(...Y)-t]};
      for(const n of document.querySelectorAll('#roomLay [data-at]')){const a=n.dataset.at,c=S.cards[a];put(n,c?c.box:box(S.at[a]));if(c)n.querySelector('img').src=c.src}
      put($('camTube'),box(S.at.screen));put($('led'),box(S.at.led));this.spot=a=>S.cards[a]?S.cards[a].box:box(S.at[a]);$('slotClip').style.setProperty('--slot',S.at.slot[0][1]+.1+'%')}
    const s=Math.min(Math.max((W+p*2)/iw,(R+p*2)/ih),W/((x1-x0)/100*iw),R/((y1-y0)/100*ih)),w=iw*s,h=ih*s,mid=(room,size,a,b,p)=>size<room?(room-size)/2:Math.max(room+p-size,Math.min(-p,room/2-size*(a+b)/200));
    this.at={x:mid(W,w,x0,x1,p),y:mid(R,h,y0,y1,p),w,h};const L=$('roomLay').style;L.left=this.at.x+'px';L.top=this.at.y+'px';L.width=w+'px';L.height=h+'px';L.setProperty('--u',w/100+'px');
    $('roomLay').classList.toggle('loose',w<W-1);$('roomLay').classList.toggle('short',h<R-1);$('menuOverlay').classList.toggle('shelf',!!bar);if(this.near)this.look(this.near)},
  // ---- walk up to something, step back ----
  look(id,fill=.8){const b=this.spot(id),A=this.at,w=b[2]*A.w/100,h=b[3]*A.h/100,cx=A.x+(b[0]*A.w/100)+w/2,cy=A.y+(b[1]*A.h/100)+h/2,z=Math.min(this.k==='tall'?3:3.6,Math.min(innerWidth/w,innerHeight/h)*fill);
    this.near=id;this.$('room').style.transform=`translate(${innerWidth/2-z*cx}px,${innerHeight/2-z*cy}px) scale(${z})`;this.$('menuOverlay').classList.add('close')},
  back(){if(!this.near)return;this.near=null;this.$('room').style.transform='';this.$('menuOverlay').classList.remove('close');if(this.on())setTimeout(()=>this.on()&&!this.near&&this.glance(),700)},
  open(id,fn){return()=>{if(this.busy)return;if(this.calm())return fn();this.look(id);this.busy=true;setTimeout(()=>{this.busy=false;if(this.on()){fn();this.look(id)}},270)}},
  on(){return this.$('menuOverlay').style.display!=='none'},
  // ---- every tenth of a second while you stand here ----
  enter(){this.near=null;this.busy=false;this.$('room').style.transform='';this.$('menuOverlay').classList.remove('close','out');this.$('fly').style.display='none';clearInterval(this.t);this.t=setInterval(()=>this.beat(),90);this.beat();if(this.been)this.glance();this.been=true},
  beat(){if(!this.on()){clearInterval(this.t);return}if(document.hidden)return;const n=performance.now(),s=Math.floor(n/1000),$=this.$,wait=document.body.classList.contains('loading');
    if(s!==this.s){this.s=s;$('hands').style.setProperty('--s',s%2?'354deg':'348deg');this.say('switch',.012,2.7);        // the second hand never gets past the 12
      if(!wait&&!this.calm()&&!this.busy&&n>this.bulb){if(this.bulb)this.flicker([70,60,110]);this.bulb=n+9000+Math.random()*16000}}
    if(wait!==this.dim){this.dim=wait;if(wait)this.lights(false);else{this.lights(true);if(!this.calm()){this.flicker([90,190,60]);this.say('buzz',.12,1.3)}}}
    const lit=wait?String(Math.round(100*(typeof stock==='function'&&stock.n||0))).padStart(2,'0'):'B1';if($('led').textContent!==lit)$('led').textContent=lit;this.tube(n)},
  lights(on){this.$('menuOverlay').classList.toggle('dark',!on)},
  async flicker(ms){if(this.loom)return;for(let i=0;i<ms.length;i++){this.lights(i%2===1);await new Promise(r=>setTimeout(r,ms[i]))}this.lights(true)},
  // ---- the monitor: camera 07, and what is on it ----
  glance(){const n=performance.now();if(n-this.seen<1300||this.loom||document.body.classList.contains('loading'))return;this.seen=n;if(this.step>=this.film.length-1){this.behind();return}this.step++;this.say('scan',.05,.7)},
  tube(n){const c=this.$('camTube'),g=this.g||(this.g=c.getContext('2d')),W=c.width,H=c.height,r=Math.random,since=n-this.seen;
    if(!this.snow){this.snow=document.createElement('canvas');this.snow.width=W*2;this.snow.height=H*2;const s=this.snow.getContext('2d'),d=s.createImageData(W*2,H*2);for(let i=0;i<d.data.length;i+=4){const v=r()*255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}s.putImageData(d,0,0)}
    const snow=a=>{g.globalAlpha=a;g.drawImage(this.snow,-r()*W,-r()*H);g.globalAlpha=1};
    if(since<330&&!this.calm()){g.fillStyle='#0c1312';g.fillRect(0,0,W,H);snow(.85);g.fillStyle='#dfeee855';g.fillRect(0,r()*H,W,6+r()*22);return}
    const f=this.film[this.loom?0:this.step];if(f&&f.complete&&f.naturalWidth)g.drawImage(f,0,0,W,H);
    snow(.13);const y=(n/26)%(H+60)-60;g.fillStyle='#ffffff10';g.fillRect(0,y,W,46);g.fillStyle='#0000002e';for(let i=0;i<H;i+=3)g.fillRect(0,i,W,1);
    g.font='700 17px "Courier New",monospace';g.fillStyle='#e9fff3';g.shadowColor='#000';g.shadowBlur=3;g.fillText(this.step===this.film.length-1&&!this.loom?'CAM 01  STAFF ROOM':'CAM 07  AISLE 6',12,24);g.fillText('11:58:'+String(Math.floor(n/1000)%60).padStart(2,'0')+' PM',12,H-13);
    if(Math.floor(n/600)%2){g.fillStyle='#ff5a43';g.beginPath();g.arc(W-20,18,6,0,7);g.fill()}g.shadowBlur=0},
  async behind(){                                    // he has run out of aisle
    this.loom=true;const w=ms=>new Promise(r=>setTimeout(r,ms)),m=this.$('menuOverlay');if(this.calm()){this.step=0;this.loom=false;return}
    this.say('buzz',.3,.8);this.lights(false);await w(650);m.classList.add('loomed');this.lights(true);this.say('breathe',.4,.62);await w(1500);this.lights(false);await w(420);m.classList.remove('loomed');this.lights(true);this.step=0;this.loom=false;this.seen=performance.now()},
  // ---- the punch ----
  async punch(id,go){
    if(this.busy)return;if(this.calm()){go();return}
    this.busy=true;const $=this.$,m=$('menuOverlay'),fly=$('fly'),btn=document.querySelector(`[data-at=${id}]`),b=this.spot(id),S=DESK[this.k],slot=S.at.slot,sx=(slot[0][0]+slot[1][0])/2,sy=slot[0][1];
    let skip;const cut=new Promise(r=>skip=r),wait=ms=>Promise.race([new Promise(r=>setTimeout(r,ms)),cut]),key=()=>skip();setTimeout(()=>{addEventListener('pointerdown',key);addEventListener('keydown',key)},200);
    const w=b[2]*.955,h=w/.678*DESK[this.k].size[0]/DESK[this.k].size[1],set=(x,y,s,r,ms,ease)=>{fly.style.transition=ms?`transform ${ms}ms ${ease||'cubic-bezier(.3,.1,.25,1)'}`:'none';fly.style.transform=`translate(${x*this.at.w/100}px,${y*this.at.h/100}px) rotate(${r}deg) scale(${s})`};
    const x=b[0]+b[2]*.02,y=b[1]+.4;Object.assign(fly.style,{display:'block',width:w+'%',height:h+'%',backgroundImage:`url(${DESK.face[id]})`});$('flyNote').textContent=id==='card_cont'?$('continueBtn').querySelector('.contSub').textContent:'';fly.classList.remove('in');$('slotClip').classList.remove('cut');
    btn.classList.add('gone');set(x,y,1,0,0);fly.offsetWidth;this.say('bag',.16,1.5);
    set(x,y-h*.45,1.04,-2,170);await wait(170);
    const s=(slot[1][0]-slot[0][0])*.97/w,X=sx-w/2,Y=sy-h*(1+s)/2;this.look('clock',.86);set(X,Y-.4,s,0,430);await wait(450);
    $('slotClip').classList.add('cut');set(X,Y+h*s*.5,s,0,130,'cubic-bezier(.5,0,.9,.6)');await wait(140);
    m.classList.add('thunk');this.say('slam',.34,1.9);this.say('switch',.5,.6);this.say('reload',.25,.8);this.flicker([60,70,50]);await wait(230);m.classList.remove('thunk');fly.classList.add('in');
    set(X,Y+h*s*.04,s,0,190,'cubic-bezier(.2,1.4,.4,1)');this.say('ding',.14,1.2);await wait(720);
    m.classList.add('out');await wait(240);removeEventListener('pointerdown',key);removeEventListener('keydown',key);
    go();btn.classList.remove('gone');fly.style.display='none';this.busy=false;this.near=null;$('room').style.transform='';m.classList.remove('close','out')},
  // ---- the lift panel ----
  lift(){const $=this.$,g=$('liftKeys');g.replaceChildren();const seen=cheats.allFloors||(MetaRecord.load(),MetaRecord.endings.length>0),name=s=>s.toLowerCase().replace(/(^|[\s-])\w/g,c=>c.toUpperCase());
    const tell=(a,b)=>{$('liftName').textContent=a;$('liftAbout').textContent=b},idle=()=>tell('Going down','Pick a floor to start your shift there. You bring what you always bring: a crowbar and a rag.');
    for(const G of ELEV_MENU_GROUPS){const h=document.createElement('h3');h.textContent=name(G.label.replace(/\s*\/.*/,''));const d=document.createElement('div');
      for(const id of G.items){const m=LEVEL_META[id],shut=(id==='LVAPO'||id==='SCORCH')&&!seen,b=document.createElement('button'),i=document.createElement('i'),t=document.createElement('span');i.textContent=m.lv;t.textContent=name(m.name);b.append(i,t);if(shut)b.classList.add('shut');
        b.onpointerenter=b.onfocus=()=>tell('B'+m.lv+'  '+name(m.name),shut?'Locked. Finish the story once and the button starts working.':m.intro);b.onpointerleave=idle;
        b.onclick=()=>{if(shut){this.say('buzz',.2,1.6);return tell('Locked','Finish the story once and the button starts working.')}closeOverlays();this.busy=false;this.go('card_new',id)};d.append(b)}
      g.append(h,d)}
    idle();$('liftOverlay').style.display='flex';$('liftOverlay').querySelector('.panel').scrollTop=0},
  go(card,floor){AudioEngine.init();AudioEngine.resume();grabView();const guided=card==='card_train';
    return this.punch(card,()=>clockIn(guided,floor).then(()=>intercom(guided?'New team member on the floor. Orientation is in progress.':floor&&floor!=='RETAIL'?'Team member arriving by freight lift. Please do not make eye contact.':'Good morning team. The store is now open. Welcome, valued customers.','opening')))}
};
