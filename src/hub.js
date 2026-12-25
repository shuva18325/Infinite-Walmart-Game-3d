// ================================ CONTROL ROOM ================================
// One menu behind the gear: settings, every cheat, and everything else you can open.
const Hub={tab:'set',
  open(tab){const live=game.state==='play';if(game.state==='transit'||Load.busy)return;AudioEngine.init();AudioEngine.resume();if(live){clearInput();closeOverlays();game.paused=true}else closeOverlays();
    el('settingsOverlay').style.display='flex';this.show(tab||this.tab)},
  show(tab){const live=game.state==='play';if(tab==='game'&&!live)tab='set';this.tab=tab;for(const b of el('hubTabs').children){b.classList.toggle('active',b.value===tab);b.style.display=b.value==='game'&&!live?'none':''}
    for(const k of ['set','cheat','game'])el('hub_'+k).style.display=k===tab?'block':'none';if(tab==='cheat')renderCheats();if(tab==='game')this.game();el('hubBody').scrollTop=0},
  say(t){el('hubSay').textContent=t;clearTimeout(this.t);this.t=setTimeout(()=>el('hubSay').textContent='',2600)},
  btn(label,fn){const b=document.createElement('button');b.textContent=label;b.onclick=fn;return b},
  pick(opts){const s=document.createElement('select');for(const [v,t] of opts){const o=document.createElement('option');o.value=v;o.textContent=t;s.append(o)}return s},
  row(title,...kids){const d=document.createElement('div');d.className='hubRow';const h=document.createElement('b');h.textContent=title;const k=document.createElement('div');k.className='hubKeys';k.append(...kids);d.append(h,k);return d},
  // leave the menu, then do it
  go(fn){return()=>{closeOverlays();fn()}},
  tools(){
    const say=t=>this.say(t),name=s=>s.toLowerCase().replace(/(^|[\s-])\w/g,c=>c.toUpperCase()),box=document.createElement('div');
    const item=this.pick([['all','Everything']].concat(Object.keys(ITEMS).filter(k=>!['crowbar','wrench','gatling'].includes(k)).map(k=>[k,name(ITEMS[k].name)]))),mob=this.pick(Object.keys(ENEMY_DEFS).map(k=>[k,name(k)]));
    const floor=this.pick(ELEV_MENU_GROUPS.flatMap(g=>g.items).filter((v,i,a)=>a.indexOf(v)===i).map(k=>[k,'B'+LEVEL_META[k].lv+'  '+name(LEVEL_META[k].name)]));floor.value=game.biome;
    const sky=this.pick(WEATHERS.map(k=>[k,name(k)]));sky.value=game.weather;
    box.append(
      this.row('Items',item,this.btn('Give',()=>{const ids=item.value==='all'?Object.keys(ITEMS).filter(k=>!['crowbar','wrench','gatling','wrongcard'].includes(k)):[item.value];for(const id of ids)hubGive(id);say(ids.length>1?'You have everything now':'Added '+name(ITEMS[ids[0]].name))})),
      this.row('You',this.btn('Full health',()=>{player.hp=CFG.hpMax;player.stamina=CFG.staminaMax;player.fear=0;player.exhausted=false;say('Patched up')}),this.btn('Fill ammo',()=>{hubAmmo();say('Loaded')})),
      this.row('Floor',floor,this.btn('Go',()=>{const id=floor.value;closeOverlays();cheats.pass=true;try{chooseFloor(id)}finally{cheats.pass=false}})),
      this.row('Teleport',this.btn('Elevator',this.go(()=>{findElevator();lockView()})),this.btn('Generator',()=>{if(!generatorInfo)return say('No generator on this floor');closeOverlays();findGenerator();lockView()}),this.btn('Nezer class room',()=>{closeOverlays();hubNezer()})),
      this.row('Mobs',mob,this.btn('Spawn',()=>{say(hubSpawn(mob.value)?name(mob.value)+' is right in front of you':'No room in front of you')}),this.btn('Clear floor',()=>{let n=0;for(const e of enemies){if(!e.dead){e.despawn();n++}}enemies=[];say(n+' removed')})),
      this.row('Time',this.btn('Make it '+(game.shift==='MORNING'?'night':'day'),()=>{game.shiftClock=1e9;updateShift(0);say(game.shift==='NIGHT'?'The store is closed':'The store is open');this.show('cheat')})),
      this.row('Power',this.btn(game.power==='ON'?'Cut the lights':'Restore power',()=>{if(safeFloor())return say('This floor keeps its own power');game.power==='ON'?triggerBlackout('cheat'):powerRestore('crew');this.show('cheat')})),
      this.row('Weather',sky,this.btn('Set',()=>{if(safeFloor())return say('No weather on this floor');game.weather=sky.value;game.weatherClock=120;if(sky.value==='FLOOD'){game.floodStage=1;game.floodClock=0}updateLightingMood();say('Forecast changed')})));
    return box},
  game(){
    const g=el('hub_game');g.replaceChildren();const open=(id,pre)=>()=>{closeOverlays();pre?.();game.paused=true;el(id).style.display='flex'};
    const cell=(t,k,fn)=>{const b=this.btn('',fn);const s=document.createElement('span');s.textContent=t;const i=document.createElement('i');i.textContent=Input.mobile?'':k;b.append(s,i);return b},d=document.createElement('div');d.className='hubGrid';
    d.append(cell('Resume','O',()=>{closeOverlays();lockView()}),cell('Save game','F5',()=>saveGame()),cell('Inventory','I',this.go(openInventory)),cell('Workbench','B',this.go(openCraft)),cell('Choose a floor','M',this.go(()=>{if(elevatorInfo)elevatorInfo.rearm=false;openElevatorMenu()})),cell('Documents','J',this.go(openJournal)),
      cell('How to play','H',open('helpOverlay')),cell('Controls and credits','',open('keyPanel')),cell('Service record','',open('recordOverlay',renderServiceRecord)),cell('Main menu','',()=>el('returnMenu').click()));g.append(d)}
};
// stand in the doorway of a Nezer class room; builds a store floor with one if this floor has none
function hubNezer(){const go=()=>{const r=nezer.room;player.x=r.cx+.5;player.z=r.cz-5.1;player.yaw=0;player.pitch=.04;closeLevelCard();lockView()};if(nezer)return go();return Load.run('RETAIL',()=>{game.floor=Math.max(2,game.floor);game.forcedBiome='RETAIL';game.forceNezerFloor=true;buildFloor(game.floor);game.state='play';placePlayerAtSpawn();const r=nezer.room;player.x=r.cx+.5;player.z=r.cz-5.1;player.yaw=0}).then(go)}
function hubGive(id){const many={shells:12,rifleAmmo:72,bolts:20,powder:10,pipe:10,handle:5,wires:20,battery:10,cloth:10,medkit:5,coffee:5,molotov:5,emp:5,fence:5};addItem(id,many[id]||1);if(id==='rifle')player.rifleLoaded=24;if(id==='shotgun')player.shotgunLoaded=2}
function hubAmmo(){player.shotgunLoaded=2;player.rifleLoaded=24;for(const [k,n] of [['shells',20],['rifleAmmo',96],['molotov',5],['emp',5],['fence',5]])inv.counts[k]=Math.max(inv.counts[k]||0,n);refreshHotbar()}
function hubSpawn(type){for(const d of [5,4,3,6.5])for(const a of [0,.35,-.35,.8,-.8]){const x=player.x+Math.sin(player.yaw+a)*d,z=player.z+Math.cos(player.yaw+a)*d;if(cellBlocked(...worldToCell(x,z))||!losClear(player.x,player.z,x,z))continue;const e=new Enemy(type,x,z);e.mesh.rotation.y=player.yaw+Math.PI;enemies.push(e);return e}return null}
function hubInit(){for(const b of el('hubTabs').children)b.onclick=()=>Hub.show(b.value);el('gear').onclick=()=>Hub.open()}
