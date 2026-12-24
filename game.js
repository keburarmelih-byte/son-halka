import {gateDecision} from './modules/bot-decisions.js';
import {createGameClock} from './modules/game-clock.js';
import {createFinal,unlocked,startLock,lockView,cancelLock,strike,advanceEscape,matchResult,point,distance} from './modules/final.js';
import {createLooseSaw} from './modules/loose-saw.js';
import {createLooseSawView} from './modules/loose-saw-view.js';
import {createSacrifice} from './modules/sacrifice.js';
import {createSacrificeUI} from './modules/sacrifice-ui.js';
import {createJokerUI} from './modules/joker-ui.js';
import {CONFIG,R,MIN,EDGE,STEP,SPEED,MATCH,clamp,phaseAt,matchSeconds} from './config.js';
import {createFactory} from './modules/factory.js';
import {createNavigation} from './modules/navigation.js';
import {createPullEffects} from './modules/pull-effects.js';
import {createBotSystem} from './modules/bots.js';
import {createQuestionScene} from './modules/question-scene.js';
import {installDevPanel} from './modules/dev-panel.js';

const $=id=>document.getElementById(id);const clock=createGameClock(),gameNow=()=>clock.now();
let THREE;try{THREE=await import('https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js')}catch(e){try{THREE=await import('https://unpkg.com/three@0.160.1/build/three.module.js')}catch(e2){$('modalText').textContent='Three.js yüklenemedi. İnternet bağlantını kontrol et ve sayfayı yenile. Yerel dosya engelleniyorsa HTTP üzerinden aç.';$('start').textContent='Yenile';$('start').disabled=false;$('start').onclick=()=>location.reload();throw e2}}

const scene=new THREE.Scene();scene.background=new THREE.Color(0x26352e);scene.fog=new THREE.FogExp2(0x26352e,.021);
let renderer;try{renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'})}catch(e){$('modalText').textContent='Bu tarayıcıda WebGL başlatılamadı. Chrome veya Safari ile dene.';throw e}
renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;$('world').append(renderer.domElement);
const camera=new THREE.OrthographicCamera(-20,20,20,-20,.1,160), offset=new THREE.Vector3(19,27,23), look=new THREE.Vector3();
function resize(){const w=innerWidth,h=innerHeight,a=w/h;const s=a<1?24:18;camera.left=-s*a;camera.right=s*a;camera.top=s;camera.bottom=-s;camera.updateProjectionMatrix();renderer.setSize(w,h)}addEventListener('resize',resize);resize();
scene.add(new THREE.HemisphereLight(0xa0bbce,0x555046,2.05));const moon=new THREE.DirectionalLight(0xbad7e1,2.5);moon.position.set(-25,38,20);moon.castShadow=true;moon.shadow.mapSize.set(1024,1024);Object.assign(moon.shadow.camera,{left:-43,right:43,top:43,bottom:-43,near:1,far:110});moon.shadow.bias=-.0004;moon.shadow.normalBias=.05;scene.add(moon,moon.target);
const mats={soil:0x354239,road:0x55574d,concrete:0x77766b,stone:0x5e635d,steel:0x4b5558,black:0x252d2c,bark:0x433a2d,leaf:0x283d31,leaf2:0x3d5340,rust:0x775644,brass:0xa79a76,coat:0x8c7b54,skin:0xb9a58c};
for(const k in mats)mats[k]=new THREE.MeshStandardMaterial({color:mats[k],roughness:k==='steel'||k==='brass'?.38:.88,metalness:k==='steel'||k==='brass'?.7:.05});
const boxGeo=new THREE.BoxGeometry(1,1,1);function mesh(g,m,x,y,z,parent=scene,shadow=true){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=shadow;o.receiveShadow=true;parent.add(o);return o}function box(w,h,d,x,y,z,m,p=scene){const o=mesh(boxGeo,m,x,y,z,p);o.scale.set(w,h,d);return o}function cyl(rt,rb,h,x,y,z,m,p=scene,n=12){return mesh(new THREE.CylinderGeometry(rt,rb,h,n),m,x,y,z,p)}function disk(r,y,m){const o=mesh(new THREE.CircleGeometry(r,96),m,0,y,0,scene,false);o.rotation.x=-Math.PI/2;return o}function ring(r1,r2,y,m){const o=mesh(new THREE.RingGeometry(r1,r2,100),m,0,y,0,scene,false);o.rotation.x=-Math.PI/2;return o}
let seed=9123;function rnd(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}const rand=(a,b)=>a+(b-a)*rnd();

const state={
 get now(){return gameNow},get botCount(){return devPanel.botCount},get matchSeconds(){return phaseTime(gameNow())},get detached(){return detached},get looseSaw(){return looseSaw.active},get anchor(){return saw.position},get active(){return active},get level(){return level},get pull(){return pull},get challenge(){return challenge},
 get elapsed(){return elapsed},get phase(){return phase},get fast(){return fast},get matchStart(){return matchStart},
 get player(){return player},get marker(){return marker},get sawDirection(){return sawDirection},
 get route(){return route},set route(v){route=v},get pieces(){return pieces},set pieces(v){pieces=v},
 get nextQuestion(){return nextQuestion},set nextQuestion(v){nextQuestion=v},
 get doorsChosen(){return doorsChosen},set doorsChosen(v){doorsChosen=v}
};
const {factory,obstacles,clear,factoryReset,pressClick,factoryTick}=createFactory({THREE,scene,moon,boxGeo,mesh,box,cyl,disk,ring,rand,look,offset,$,state,notify,phaseTime,nearest:(...a)=>nearest(...a),moveTo,shorten,updateMatchHud});
// Central industrial saw: steel disc, curved spiral blades and swept teeth.
disk(6.3,.05,mats.black);ring(5.8,6.3,.07,mats.rust);cyl(3.2,3.6,.65,0,.35,0,mats.concrete);cyl(2.5,2.8,.8,0,.95,0,mats.black);
const saw=new THREE.Group();saw.position.y=1.5;scene.add(saw);cyl(4.65,4.65,.28,0,0,0,mats.steel,saw,80);
const toothMat=new THREE.MeshStandardMaterial({color:0xb5c1c5,metalness:.85,roughness:.28});function flatShape(points,depth,mat,parent,y=0){const s=new THREE.Shape();s.moveTo(...points[0]);for(const p of points.slice(1))s.lineTo(...p);s.closePath();const g=new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:false});g.rotateX(-Math.PI/2);return mesh(g,mat,0,y,0,parent)}
for(let i=0;i<40;i++){const a=i*Math.PI*2/40;const pts=[[4.4,a-.08],[5.65,a+.065],[4.8,a+.15],[4.4,a+.09]].map(([r,t])=>[r*Math.cos(t),r*Math.sin(t)]);flatShape(pts,.22,toothMat,saw,-.1)}
for(let i=0;i<5;i++){const a=i*Math.PI*2/5;const pts=[];for(let j=0;j<=20;j++){let t=j/20,r=.7+3.65*t,ang=a+1.2*t;pts.push([r*Math.cos(ang),r*Math.sin(ang)])}for(let j=20;j>=0;j--){let t=j/20,r=.7+3.65*t,ang=a+1.2*t+.15+.19*t;pts.push([r*Math.cos(ang),r*Math.sin(ang)])}flatShape(pts,.12,mats.black,saw,.15)}cyl(.7,.9,.5,0,.35,0,mats.brass,saw);for(let i=0;i<8;i++){const a=i*Math.PI/4;cyl(.13,.13,.1,1.3*Math.cos(a),.22,1.3*Math.sin(a),mats.brass,saw,6)}
const red=new THREE.PointLight(0xff4526,16,19,1.5);red.position.set(0,3.4,0);scene.add(red);const limitMat=new THREE.MeshBasicMaterial({color:0xb5ab77,transparent:true,opacity:.55,depthWrite:false,side:THREE.DoubleSide});const limitRing=ring(.992,1.008,.08,limitMat);const dangerRing=ring(6.4,6.57,.085,new THREE.MeshBasicMaterial({color:0xe95742,transparent:true,opacity:.68,side:THREE.DoubleSide,depthWrite:false}));
// Procedural articulated player.
const player=new THREE.Group();scene.add(player);const rig=new THREE.Group();player.add(rig);const body=box(.72,.84,.43,0,1.28,0,mats.coat,rig);box(.79,.14,.49,0,.93,0,mats.black,rig);mesh(new THREE.SphereGeometry(.28,10,8),mats.skin,0,1.98,0,rig);mesh(new THREE.SphereGeometry(.31,10,7,0,Math.PI*2,0,Math.PI*.56),mats.black,0,2.02,0,rig);box(.08,.07,.06,-.12,1.98,.25,mats.black,rig);box(.08,.07,.06,.12,1.98,.25,mats.black,rig);box(.32,.45,.18,0,1.33,-.28,mats.black,rig);
function limb(x,y,z,w,h,d,mat){const p=new THREE.Group();p.position.set(x,y,z);rig.add(p);box(w,h,d,0,-h/2,0,mat,p);return p}const legs=[limb(-.2,.93,0,.28,.81,.3,mats.black),limb(.2,.93,0,.28,.81,.3,mats.black)],arms=[limb(-.49,1.66,0,.24,.7,.26,mats.coat),limb(.49,1.66,0,.24,.7,.26,mats.coat)];for(const l of legs)box(.32,.15,.45,0,-.79,.08,mats.steel,l);const selection=mesh(new THREE.RingGeometry(.62,.76,32),new THREE.MeshBasicMaterial({color:0x8bd8b2,side:THREE.DoubleSide,transparent:true,opacity:.9}),0,.055,0,player,false);selection.rotation.x=-Math.PI/2;
const marker=mesh(new THREE.RingGeometry(.48,.65,32),new THREE.MeshBasicMaterial({color:0x9fdec4,side:THREE.DoubleSide,transparent:true,opacity:.8}),0,.09,0,scene,false);marker.rotation.x=-Math.PI/2;marker.visible=false;
// Reusable links; each follows a slack curve between fixed swivel and waist.
const chain=new THREE.InstancedMesh(new THREE.TorusGeometry(.19,.052,5,10),mats.brass,110);chain.frustumCulled=false;chain.castShadow=true;scene.add(chain);const d3=new THREE.Object3D(), forward=new THREE.Vector3(), q=new THREE.Quaternion(), axis=new THREE.Vector3(1,0,0), ca=new THREE.Vector3(), cb=new THREE.Vector3();
function updateChain(){const sx=saw.position.x,sz=saw.position.z,x=player.position.x-sx,z=player.position.z-sz,r=Math.hypot(x,z)||1;const ax=x/r*1.25,az=z/r*1.25;const dist=Math.hypot(x-ax,z-az),n=Math.min(110,Math.max(3,Math.ceil(dist/.34)));chain.count=n;const curve=t=>{const slack=Math.max(0,R[level]-r);return new THREE.Vector3(sx+ax+(x-ax)*t-Math.sin(t*Math.PI)*z/r*Math.min(2.5,slack*.15),Math.max(.20,1.6*(1-t)+1.03*t-Math.sin(Math.PI*t)*1.25),sz+az+(z-az)*t+Math.sin(t*Math.PI)*x/r*Math.min(2.5,slack*.15))};for(let i=0;i<n;i++){const t=(i+.5)/n;ca.copy(curve(t));cb.copy(curve(Math.min(1,t+.008))).sub(curve(Math.max(0,t-.008)));forward.copy(cb).normalize();q.setFromUnitVectors(axis,forward);d3.position.copy(ca);d3.quaternion.copy(q);d3.rotateX(i%2?Math.PI/2:0);d3.scale.set(1.2,.7,.7);d3.updateMatrix();chain.setMatrixAt(i,d3.matrix)}chain.instanceMatrix.needsUpdate=true;chain.visible=level>0}
let localFinal=createFinal(),lastInput=0,detached=false,spectator=false,ghostTarget=null,level=5,active=false,route=[],pull=null,toastTimer=0,elapsed=0;
const {allowed,canStep,segment,project,nearest,pathfind}=createNavigation({clear,getLevel:()=>detached?-1:level,getPosition:()=>player.position,getAnchor:()=>saw.position});
function moveTo(x,z){if(clock.paused||!active||localFinal.state==='lock')return;if(localFinal.state==='escaped'&&distance({x,z},safePos)>CONFIG.final.safeRange-.25)return;lastInput=gameNow();if(active&&spectator){const r=Math.hypot(x,z)||1,scale=Math.min(1,EDGE/r);ghostTarget={x:x*scale,z:z*scale};return}if(!active||level===0||pull||challenge)return;const raw=Math.hypot(x-saw.position.x,z-saw.position.z),p=nearest(x,z);if(!p)return;route=pathfind(player.position,p);marker.position.set(p.x,.09,p.z);marker.visible=route.length>0;if(detached)return;if(raw>R[level]+.2)notify('Zincir daha uzağa gitmene izin vermiyor.');else if(raw<MIN)notify('Testerenin güvenlik sınırı.');else if(!route.length)notify('Bu noktaya giden yol yok.')}
const ray=new THREE.Raycaster(), ndc=new THREE.Vector2(), plane=new THREE.Plane(new THREE.Vector3(0,1,0),0), hit=new THREE.Vector3();renderer.domElement.addEventListener('contextmenu',e=>e.preventDefault());renderer.domElement.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button!==2&&e.button!==0)return;e.preventDefault();const r=renderer.domElement.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(ndc,camera);if(ray.ray.intersectPlane(plane,hit))moveTo(hit.x,hit.z)});
const map=$('map'), ctx=map.getContext('2d'), mapScale=map.width/88;map.addEventListener('pointerdown',e=>{e.preventDefault();const b=map.getBoundingClientRect();moveTo(((e.clientX-b.left)/b.width*map.width-map.width/2)/mapScale,((e.clientY-b.top)/b.height*map.height-map.height/2)/mapScale)});
function drawMap(){const w=map.width,h=map.height;ctx.fillStyle='#101916';ctx.fillRect(0,0,w,h);ctx.save();ctx.translate(w/2,h/2);ctx.scale(mapScale,mapScale);ctx.lineWidth=.5;for(const [r,color] of [[41,'#59655c'],[32.5,'#3c4840'],[19,'#3c4840'],[9.5,'#3c4840']]){ctx.beginPath();ctx.arc(0,0,r,0,6.29);ctx.strokeStyle=color;ctx.stroke()}for(let i=0;i<8;i++){let a=i*Math.PI/4;ctx.beginPath();ctx.moveTo(8*Math.cos(a),8*Math.sin(a));ctx.lineTo(41*Math.cos(a),41*Math.sin(a));ctx.strokeStyle='#3b463e';ctx.stroke()}ctx.fillStyle='#a85a4b';ctx.beginPath();ctx.arc(saw.position.x,saw.position.z,5.7,0,6.29);ctx.fill();if(looseSaw.mode==='warning'&&looseSaw.target){ctx.strokeStyle='#ff3434';ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(saw.position.x,saw.position.z);ctx.lineTo(looseSaw.target.x,looseSaw.target.z);ctx.stroke();ctx.lineWidth=.5}ctx.fillStyle='#657363';for(const o of obstacles)ctx.fillRect(o.x-.45,o.z-.45,.9,.9);if(level&&!detached){ctx.strokeStyle='#e0ce91';ctx.setLineDash([1.3,.9]);ctx.beginPath();ctx.arc(saw.position.x,saw.position.z,R[level],0,6.29);ctx.stroke();ctx.setLineDash([]);ctx.strokeStyle='#cbb788';ctx.beginPath();ctx.moveTo(saw.position.x,saw.position.z);ctx.lineTo(player.position.x,player.position.z);ctx.stroke()}if(marker.visible){ctx.fillStyle='#9fdec4';ctx.beginPath();ctx.arc(marker.position.x,marker.position.z,1,0,6.29);ctx.fill()}for(const b of bots){if(!b.lv)continue;ctx.fillStyle=b.final.state==='escaped'?'#69d09e':'#'+b.color[1].toString(16).padStart(6,'0');ctx.beginPath();ctx.arc(b.root.position.x,b.root.position.z,1.2,0,6.29);ctx.fill()}for(const [p,col] of [[CONFIG.final.station,'#e6bd6d'],[CONFIG.final.entry,'#b89a6a'],[CONFIG.final.safe,'#69d09e']]){ctx.fillStyle=col;ctx.beginPath();ctx.arc(p[0],p[1],1.6,0,6.29);ctx.fill()}ctx.fillStyle=spectator?'#91c9e1':'#a4f5c8';ctx.beginPath();ctx.arc(player.position.x,player.position.z,1.6,0,6.29);ctx.fill();ctx.restore();ctx.font='10px system-ui';ctx.fillStyle='#9aab9e';ctx.fillText('K',8,13)}
function notify(s){$('toast').textContent=s;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),CONFIG.fx.toastMs)}function updateHud(){ $('level').textContent=detached?'SERBEST':level+' / 5';$('links').replaceChildren(...Array.from({length:5},(_,i)=>{const el=document.createElement('i');el.className='link'+(i>=level||detached?' lost':'');return el}));limitRing.visible=level>0&&!detached;limitRing.scale.set(R[level],R[level],1);}

const {audioUnlock,beginPullFx,resetPullFx,updatePullFx}=createPullEffects({THREE,$,boxGeo,scene,rig,arms,legs,player,camera,look,state});
function flash(){$('hurt').classList.add('flash');setTimeout(()=>$('hurt').classList.remove('flash'),CONFIG.fx.flashMs)}
function shorten(options={}){if(!active||detached||level===0||(pull&&!options.sawContact))return false;cancelLock(localFinal);const oldLevel=level;level--;route=[];if(options.sawContact)pull=null;marker.visible=false;flash();beginPullFx();const sx=saw.position.x,sz=saw.position.z,x=player.position.x-sx,z=player.position.z-sz,r=Math.hypot(x,z)||1;if(!level){pull=[{x:sx+x/r*CONFIG.chain.deathRadius,z:sz+z/r*CONFIG.chain.deathRadius}];notify('Son halka koptu.');}else{const nr=clamp(r-CONFIG.chain.lossDistance,MIN+.2,R[level]-.12);const target=nearest(sx+x/r*nr,sz+z/r*nr,level);if(target&&Math.hypot(target.x-player.position.x,target.z-player.position.z)>.04){const safePath=pathfind(player.position,target,oldLevel);pull=safePath.length?safePath:[target]}notify(`Bir halka kaybettin. ${level} halka kaldı.`)}updateHud();return true}
function reset(){clock.resume();$('pauseMenu').hidden=true;localFinal=createFinal();detached=false;lastInput=gameNow();spectator=false;ghostTarget=null;devPanel.reset();looseSaw.reset();looseView.sync(looseSaw,gameNow());looseView.unlock();audioUnlock();factoryReset();resetPullFx();level=5;active=true;route=[];pull=null;marker.visible=false;player.visible=true;player.position.set(0,0,29);rig.rotation.y=Math.PI;look.copy(player.position);camera.position.copy(look).add(offset);camera.lookAt(look);$('overlay').hidden=true;matchReset();updateHud();notify('Haritayı keşfet. İlk gözlem birazdan başlayacak.')}
function end(){enterSpectator()}
function openMenu(){if(active)clock.pause();$('pauseMenu').hidden=false;$('pauseMain').hidden=false;$('settingsPanel').hidden=true;$('resume').textContent=active?'Oyuna devam et':'Ana menü';$('leave').hidden=!active}
function closeMenu(){$('pauseMenu').hidden=true;clock.resume();lastInput=gameNow()}
$('menuToggle').onclick=openMenu;$('mainSettings').onclick=()=>{openMenu();$('pauseMain').hidden=true;$('settingsPanel').hidden=false};$('resume').onclick=closeMenu;$('settingsOpen').onclick=()=>{$('pauseMain').hidden=true;$('settingsPanel').hidden=false};$('settingsBack').onclick=()=>{if(!active)closeMenu();else{$('settingsPanel').hidden=true;$('pauseMain').hidden=false}};
$('leave').onclick=()=>{if(!active||!confirm('Maçı terk edersen kaybedersin. Ayrıl?'))return;closeMenu();stopMatch('Maçı terk ettin.',localFinal.state==='escaped'?'won':'lost')};$('start').onclick=reset;$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else notify('Tam ekran desteği yok.')}catch{notify('Tam ekran açılamadı.')}};
addEventListener('keydown',e=>{if(e.key==='Escape'&&active){if(clock.paused)closeMenu();else openMenu()}});
$('modalText').textContent='Beş halka. Sekiz anahtar parçası. Ekranındaki sahneleri dikkatle gözlemle; yanlış cevap seni testereye yaklaştırır. 10. dakikadan sonra 8 parçayla Son Kilit görevini aç, presleri geç ve çıkışa ulaş.';$('start').disabled=false;$('start').textContent='Sahaya gir';player.position.set(0,0,29);look.copy(player.position);camera.position.copy(look).add(offset);camera.lookAt(look);updateHud();
// AŞAMA 02 — local match, scene-derived questions and bot simulation.
const COLORS=[['Kırmızı',0xf34a49],['Mavi',0x438dff],['Yeşil',0x53e28a],['Sarı',0xffd348],['Mor',0xc17bff]], SYMBOLS=['▲','●','◆','■','✚'];
const pick=a=>a[Math.floor(Math.random()*a.length)], shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}, int=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
let pieces=0,matchStart=0,nextQuestion=0,challenge=null,phase=0,fast=false,sawDirection=1,obsDeck=[],trapDeck=[],total=0,correct=0,queuedPenalty=false,doorsChosen=false;
const {bots,botGeo,setupBots,botLose,updateBots,scheduleBotAnswers,botChain}=createBotSystem({THREE,rig,mats,scene,$,COLORS,shuffle,int,rand,nearest,pathfind,state,updateMatchHud});
const questionScene=createQuestionScene({THREE,mesh,box,cyl,boxGeo,mats,toothMat,rig,botGeo,saw,bots,COLORS,SYMBOLS,pick,shuffle,int,state});
const {trial,trialCamera,trialRoot,stageClear,buildQuestion}=questionScene;
const jokerUI=createJokerUI({$,now:gameNow,getState:()=>({active,level,pull,challenge}),notify,onTime:deadline=>{if(challenge?.state==='answer'){challenge.deadline=deadline;challenge.answerMs+=CONFIG.joker.extraAnswerMs}}});
// Both levels are validated and planned before either changes.
function sacrificePlayers(){return [{id:'local',name:'Sen',level:active&&!detached?level:0,x:player.position.x,z:player.position.z,ready:!pull,bot:false},...bots.map(b=>({id:b.id,name:b.name,level:b.final.state==='free'||b.final.state==='escaped'?0:b.lv,x:b.root.position.x,z:b.root.position.z,ready:true,bot:true}))]}
function sacrificePlan(id,newLevel){
 const actor=id==='local'?player:bots.find(b=>b.id===id)?.root,old=id==='local'?level:bots.find(b=>b.id===id)?.lv;
 if(!actor||!old||newLevel<1||newLevel>=R.length)return null;
 const sx=saw.position.x,sz=saw.position.z,x=actor.position.x-sx,z=actor.position.z-sz,d=Math.hypot(x,z)||1,radius=clamp(d+(newLevel-old)*CONFIG.chain.lossDistance,MIN+.2,R[newLevel]-.12);
 const target=nearest(sx+x/d*radius,sz+z/d*radius,newLevel);if(!target)return null;
 const path=pathfind(actor.position,target,Math.max(old,newLevel));
 if(!path.length&&Math.hypot(actor.position.x-target.x,actor.position.z-target.z)>.04)return null;
 return {id,actor,old,newLevel,target,path};
}
function applySacrificePlan(p){
 if(p.id==='local'){level=p.newLevel;route=[];marker.visible=false;if(p.newLevel<p.old){flash();beginPullFx();pull=p.path.length?p.path:null}else{pull=null;route=p.path;marker.position.set(p.target.x,.09,p.target.z);marker.visible=route.length>0}}
 else{const b=bots.find(b=>b.id===p.id);b.lv=p.newLevel;b.route=[];b.root.position.set(p.target.x,0,p.target.z);botChain(b)}
}
function transferSacrifice(donor,target,donorLevel,targetLevel){
 if(!active||donor===target)return false;
 const d=sacrificePlan(donor,donorLevel),t=sacrificePlan(target,targetLevel);
 if(!d||!t||d.old-d.newLevel!==1||t.newLevel-t.old!==1||t.old!==1||d.old<CONFIG.sacrifice.minDonorLevel)return false;
 applySacrificePlan(d);applySacrificePlan(t);updateHud();return true
}
const sacrifice=createSacrifice({players:sacrificePlayers,transfer:transferSacrifice,onEvent:e=>{
 if(e.type==='gift'){const ps=sacrificePlayers(),d=ps.find(p=>p.id===e.donor),t=ps.find(p=>p.id===e.target);notify((d?.name??'Oyuncu')+' → '+(t?.name??'Oyuncu')+' : 1 halka verildi.');updateMatchHud()}
}});
const sacrificeUI=createSacrificeUI({$,now:gameNow,rules:sacrifice,getPlayers:sacrificePlayers,isActive:()=>active});

// The moving saw is the common anchor for navigation, both chains and sacrifice.
const looseView=createLooseSawView({THREE,scene,saw,red,limitRing,dangerRing,boxGeo,$});
function dragTether(id,wanted,delta){
 const b=id==='local'?null:bots.find(b=>b.id===id),obj=b?b.root:player,lv=b?b.lv:level;
 if(!lv||id==='local'&&detached||b?.final?.state==='free'||b?.final?.state==='escaped')return;
 const a=looseSaw.anchor; // core anchor already advanced; mirror it before calling nearest.
 saw.position.x=a.x;saw.position.z=a.z;
 const old={x:obj.position.x,z:obj.position.z};
 if(id==='local'&&pull){for(const p of pull){p.x+=delta.x;p.z+=delta.z}}
 let p=wanted;
 const free=(x,z)=>Math.hypot(x,z)<=EDGE&&clear(x,z,CONFIG.navigation.collisionMargin);
 if(!free(p.x,p.z)){const choices=[{x:p.x,z:old.z},{x:old.x,z:p.z},old];p=choices.find(q=>free(q.x,q.z))??old}
 if(Math.hypot(p.x-a.x,p.z-a.z)>R[lv]-.05){p=nearest(p.x,p.z,lv)??p}
 obj.position.set(p.x,0,p.z);
 if(b){if(b.route.length&&!allowed(b.route[0].x,b.route[0].z,lv))b.route=[];botChain(b)}
}
const looseSaw=createLooseSaw({clear,players:sacrificePlayers,drag:dragTether,hit:(id,count)=>{
 if(id==='local'){if(!active||!level)return;const lost=shorten({sawContact:true});if(lost)notify('TESTERE TEMASI · −'+count+' HALKA')}
 else{const b=bots.find(b=>b.id===id);if(b)botLose(b)}
 updateMatchHud()
},onStart:now=>{
 cancelTrialForDev();nextQuestion=Infinity;factory.blackoutDone=true;factory.pressState=null;cancelLock(localFinal);
 for(const b of bots){b.route=[];b.answerAt=0;b.answerPlan=null;b.pressTask=null;cancelLock(b.final)}
 looseView.alarm();notify('Oyun Ustası: Testere artık zincirlerinizi yönetiyor.');
}});


let botQuestionAt=0;
function enterSpectator(){if(spectator)return;localFinal.state='dead';detached=false;cancelTrialForDev();level=0;pull=null;route=[];spectator=true;player.visible=false;chain.visible=false;marker.visible=false;resetPullFx();nextQuestion=gameNow()+CONFIG.match.firstQuestionMs;updateHud();updateMatchHud();notify('Elendin. Kalan maçı izleyebilirsin.')}
function botQuestionTick(now){if(!looseSaw.active&&now>=botQuestionAt){botQuestionAt=now+(fast?CONFIG.match.fastQuestionGapMs+8000:CONFIG.match.questionGapMs+9500);scheduleBotAnswers(now,phase===2?CONFIG.question.finalAnswerMs:CONFIG.question.answerMs,phase,pick(phase===0?obsTypes:trapTypes))}}
function refreshSpectator(){$('spectatorStatus').hidden=!active||!spectator}

const observationCamera=new THREE.OrthographicCamera(-12,12,10,-10,.1,100);observationCamera.position.set(0,26,12);observationCamera.lookAt(0,0,0);const finalMat=new THREE.MeshStandardMaterial({color:0xd2a54d,emissive:0x6a4819,emissiveIntensity:.7}),safeMat=new THREE.MeshStandardMaterial({color:0x54c68d,emissive:0x246844,emissiveIntensity:.8});
const stationPos=point(CONFIG.final.station),safePos=point(CONFIG.final.safe);
const lockPad=box(2.3,.07,2.3,stationPos.x,.06,stationPos.z,finalMat);lockPad.castShadow=false;
box(4,.07,4,safePos.x,.07,safePos.z,safeMat);for(const x of [-2,2])box(.3,3,.35,safePos.x+x,1.5,safePos.z,safeMat);box(4,.3,.35,safePos.x,3,safePos.z,safeMat);
const nextEscapePoint=f=>f.checkpoint===0?point(CONFIG.final.entry):f.checkpoint<=factory.presses.length?{x:factory.presses[f.checkpoint-1].x+CONFIG.final.pressHalfX+.22,z:CONFIG.final.laneZ}:f.checkpoint===factory.presses.length+1?point(CONFIG.final.crossed):safePos;
function routeBotThroughPress(b,f,navLevel){
 if(b.route.length)return;const pos=b.root.position,p=nextEscapePoint(f);
 if(f.checkpoint>=1&&f.checkpoint<=factory.presses.length){const gate=factory.presses[f.checkpoint-1],wait={x:gate.x-CONFIG.final.pressHalfX-.22,z:CONFIG.final.laneZ};if(pos.x<wait.x-.12){b.route=pathfind(pos,wait,navLevel);return}
 const cycle=(elapsed*.56+(gate.x+3)*.12)%1,untilDown=cycle<.36?(.36-cycle)/.56:cycle>.86?(1.36-cycle)/.56:0;const crossing=Math.abs(p.x-pos.x)/CONFIG.bots.speed;if(gate.down||!gateDecision(b.skill,untilDown,crossing))return}
 b.route=pathfind(pos,p,navLevel)
}
function tickBotPress(b,now,sec){
 if(b.pressTask){
  const t=b.pressTask,f=t.progress;const r=advanceEscape(f,b.root.position,factory.presses,now);
  if(r==='dead'||(now>t.deadline&&f.checkpoint>0)){b.pressTask=null;b.route=[];botLose(b);return true}
  if(f.checkpoint===factory.presses.length+2){b.pressTask=null;b.route=[];b.pieces=Math.min(CONFIG.match.keyGoal,b.pieces+1);return true}
  if(now>t.deadline){b.pressTask=null;b.route=[];return true}
  if(f.checkpoint>0&&!t.started){t.started=true;t.deadline=now+CONFIG.factory.press.runMs}
  routeBotThroughPress(b,f,b.lv);return true
 }
 if(!b.pressTried&&!looseSaw.active&&b.final.state==='bound'&&sec>=b.pressAt&&sec<CONFIG.final.startSec&&b.lv>=CONFIG.factory.press.minLevel&&b.pieces<CONFIG.match.keyGoal&&!b.answerAt){
  b.pressTried=true;if(Math.random()<CONFIG.bots.pressChance){const p=point(CONFIG.final.entry),routeTo=pathfind(b.root.position,p,b.lv);if(routeTo.length){const progress=createFinal();progress.state='free';b.pressTask={progress,deadline:now+CONFIG.factory.press.approachMs,started:false};b.route=routeTo;return true}}
 }
 return false
}
function releaseLocal(){detached=true;route=[];pull=null;marker.visible=false;chain.visible=false;limitRing.visible=false;resetPullFx();updateHud();notify('Zincirin açıldı. Preslerden geç ve yeşil çıkışa ulaş.')}
function doStrike(now){if(clock.paused||!active||localFinal.state!=='lock')return;lastInput=now;const r=strike(localFinal,now);if(r==='miss'){shorten();notify('Kilit hatası · −1 halka')}else if(r==='released')releaseLocal();refreshFinal(now)}
function beginFinal(){if(clock.paused||!active||challenge||pull||factory.pressState)return;const now=gameNow();if(!unlocked(localFinal,level,pieces,phaseTime(now)))return;lastInput=now;if(distance(player.position,stationPos)>CONFIG.final.stationRange){moveTo(stationPos.x,stationPos.z);return}if(startLock(localFinal,level,pieces,phaseTime(now),player.position,now)){route=[];marker.visible=false;lastInput=now;refreshFinal(now)}}
$('finalAction').onclick=beginFinal;$('finalStrike').onclick=()=>doStrike(gameNow());
function refreshFinal(now){const v=lockView(localFinal,now);$('finalPanel').hidden=!active||!v;if(v){$('finalStep').textContent='SON KİLİT '+v.step+'/3';$('finalCursor').style.left=(v.progress*100)+'%';$('finalWindow').style.left=((v.target-v.half)*100)+'%';$('finalWindow').style.width=(v.half*200)+'%'}const ready=active&&!challenge&&!pull&&!factory.pressState&&unlocked(localFinal,level,pieces,phaseTime(now));$('finalAction').hidden=!ready;$('finalAction').textContent=distance(player.position,stationPos)<=CONFIG.final.stationRange?'Son Kilit aç':'Kilit istasyonuna git';$('escapeHint').hidden=!active||!detached;if(localFinal.state==='escaped')$('escapeHint').textContent='KURTULDUN · Güvenli bölgede bekle';else if(detached)$('escapeHint').textContent=localFinal.checkpoint===0?'PRES GİRİŞİNE GİT':localFinal.checkpoint<=factory.presses.length+1?'PRESLERİ SIRAYLA GEÇ':'YEŞİL ÇIKIŞA GİT'}
function tickFinal(now,sec){if(localFinal.state==='lock'){if(distance(player.position,stationPos)>CONFIG.final.stationRange){cancelLock(localFinal);notify('Kilit istasyonundan uzaklaştın.')}else if(lockView(localFinal,now).expired)doStrike(now)}
 if(detached&&localFinal.state==='free'){const r=advanceEscape(localFinal,player.position,factory.presses,now);if(r==='dead'){enterSpectator();notify('Pres altında elendin.')}else if(r==='escaped'){route=[];marker.visible=false;notify('KURTULDUN! Maç sonuna kadar güvendesin.')}}
 for(const b of bots){if(!b.lv||b.final.state==='escaped')continue;if(tickBotPress(b,now,sec))continue;const f=b.final,pos=b.root.position;
  if(f.state==='lock'){if(distance(pos,stationPos)>CONFIG.final.stationRange){cancelLock(f);continue}const v=lockView(f,now);if(!Number.isFinite(b.strikeAt))b.strikeAt=f.started+CONFIG.final.stepMs*(f.target+(Math.random()*2-1)*CONFIG.final.botTimingError*(1-b.skill+.35));if(now>=b.strikeAt||v.expired){const r=strike(f,now);b.strikeAt=NaN;if(r==='miss'){botLose(b);b.finalRetry=now+CONFIG.final.botLockRetryMs}else if(r==='released'){b.links.visible=false;b.route=[]}}continue}
  if(f.state==='free'){const r=advanceEscape(f,pos,factory.presses,now);if(r==='dead'){b.lv=0;b.root.visible=false;b.links.visible=false;b.route=[];continue}if(r==='escaped'){b.route=[];continue}routeBotThroughPress(b,f,-1);continue}
  if(unlocked(f,b.lv,b.pieces,sec)&&now>=(b.finalRetry||0)){if(distance(pos,stationPos)<=CONFIG.final.stationRange){b.route=[];b.answerAt=0;b.answerPlan=null;if(startLock(f,b.lv,b.pieces,sec,pos,now))b.strikeAt=NaN}else if(!b.route.length||distance(b.route[b.route.length-1],stationPos)>.1)b.route=pathfind(pos,stationPos,b.lv)}
 }
 refreshFinal(now)
}

const obsTypes=['saw','torches','chain','lamp','symbols','clock'];const trapTypes=['stroop','birds','count','eye','exit'];
function nextType(){let deck=phase===0?obsDeck:phase===1?trapDeck:(Math.random()<.45?obsDeck:trapDeck);if(!deck.length)deck.push(...shuffle(deck===obsDeck?obsTypes:trapTypes));return deck.pop()}

function phaseTime(now){return matchSeconds(now,matchStart,fast)}
function updateMatchHud(now=gameNow()){const t=phaseTime(now),left=Math.max(0,MATCH-t);$('timer').textContent=Math.floor(left/60).toString().padStart(2,'0')+':'+Math.floor(left%60).toString().padStart(2,'0');$('keys').textContent=pieces+' / 8';$('menuToggle').hidden=!active;}
function startQuestion(now){if(!active||!level||detached||localFinal.state==='lock'||unlocked(localFinal,level,pieces,phaseTime(now))||challenge||pull||factory.pressState||factory.blackout||looseSaw.active)return;route=[];marker.visible=false;const q=buildQuestion(nextType());if(q.type==='saw')q.world=true;challenge={...q,state:'observe',start:now,deadline:now+q.observe*1000,midDone:false};$('trialHud').hidden=false;$('hud').classList.add('trial');$('qTitle').textContent='GÖZLEM İSTASYONU';$('qText').textContent=q.type==='eye'?'Kuralları oku.':'Sahneyi dikkatle incele.';$('answers').replaceChildren();$('qTime').textContent=`${q.observe} sn`;$('qBar').style.width='100%';updateMatchHud(now)}
function showAnswers(now){const q=challenge;q.state='answer';q.start=now;q.answerMs=phase===2?CONFIG.question.finalAnswerMs:CONFIG.question.answerMs;q.deadline=now+q.answerMs;$('qTitle').textContent=q.type==='eye'?'KIRMIZI GÖZ':phase===0?'GÖZLEM SORUSU':'DİKKAT';$('qText').textContent=q.type==='eye'?'':q.prompt;if(q.mode==='hold'){const b=document.createElement('button');b.textContent='HEMEN BAS!';b.className='trap';b.onclick=()=>{if(!clock.paused&&challenge?.state==='answer')finishAnswer(gameNow()>=challenge.deadline,gameNow()>=challenge.deadline?'Kurala uydun!':'Kırmızı gözde basmamalıydın.')};$('answers').append(b)}else for(const answer of q.options){const b=document.createElement('button');b.textContent=answer;b.onclick=()=>submitAnswer(answer);$('answers').append(b)}jokerUI.refresh(now);}
function submitAnswer(answer){if(clock.paused)return;lastInput=gameNow();const q=challenge;if(!q||q.state!=='answer'||doorsChosen)return;if(gameNow()>=q.deadline){finishAnswer(false,'Süre doldu.');return}if(q.mode==='door'){doorsChosen=true;q.state='running';q.chosen=answer;q.deadline=gameNow()+CONFIG.question.doorRunMs;questionScene.trialDest=new THREE.Vector3(answer==='Sol kapı'?-2.7:2.7,0,.1);for(const b of $('answers').children)b.disabled=true;return}finishAnswer(answer===q.answer,answer===q.answer?'Doğru cevap!':`Doğru cevap: ${q.answer}`)}
function finishAnswer(ok,message){if(!challenge)return;lastInput=gameNow();total++;if(ok){correct++;pieces=Math.min(CONFIG.match.keyGoal,pieces+1);notify(`${message} ${pieces===8?'8 parça tamam. 10. dakikadan itibaren Son Kilit açılır.':'+1 anahtar parçası.'}`)}else{if(pull){queuedPenalty=true;notify(message+' −1 halka bekliyor.')}else{const lost=shorten();notify(message+(lost?' −1 halka.':''))}}challenge=null;$('trialHud').hidden=true;$('hud').classList.remove('trial');stageClear();nextQuestion=gameNow()+(fast?CONFIG.match.fastQuestionGapMs:CONFIG.match.questionGapMs);updateMatchHud()}
function updateChallenge(now,dt){if(!challenge)return;const q=challenge;if(q.state==='observe'&&q.afterObserve&&!q.midDone&&now-q.start>=q.midAt*1000){q.midDone=true;q.afterObserve()}if(q.state==='observe'&&now>=q.deadline){showAnswers(now)}else if(q.state==='answer'&&now>=q.deadline){finishAnswer(q.mode==='hold',q.mode==='hold'?'Kurala uydun!':'Cevap süresi doldu.')}else if(q.state==='running'){if(questionScene.trialAvatar&&questionScene.trialDest)questionScene.trialAvatar.position.lerp(questionScene.trialDest,1-Math.exp(-dt*7));if(now>=q.deadline)finishAnswer(q.chosen===q.answer,q.chosen===q.answer?'Gerçek kapıyı buldun!':'Sahte çıkışa koştun.')}if(challenge){$('qTime').textContent=`${Math.max(0,Math.ceil((q.deadline-now)/1000))} sn`;$('qBar').style.width=`${Math.max(0,Math.min(100,(q.deadline-now)/(q.state==='observe'?q.observe*1000:q.answerMs||10000)*100))}%`;if(questionScene.trialSaw)questionScene.trialSaw.rotation.y=saw.rotation.y}}
function matchReset(){jokerUI.reset();pieces=total=correct=0;phase=0;fast=devPanel.fast;matchStart=gameNow();nextQuestion=matchStart+CONFIG.match.firstQuestionMs;sawDirection=Math.random()<.5?1:-1;obsDeck=[];trapDeck=[];challenge=null;queuedPenalty=false;stageClear();$('trialHud').hidden=true;$('hud').classList.remove('trial');setupBots();botQuestionAt=matchStart+CONFIG.match.firstQuestionMs+4000;sacrifice.reset();sacrificeUI.reset();updateMatchHud()}
function stopMatch(reason,forced){clock.resume();$('pauseMenu').hidden=true;const result=forced||matchResult(localFinal,level),won=bots.filter(b=>b.final.state==='escaped').length+(result==='won'?1:0);spectator=false;ghostTarget=null;looseSaw.reset();looseView.sync(looseSaw,gameNow());factoryReset();resetPullFx();challenge=null;stageClear();$('trialHud').hidden=true;$('hud').classList.remove('trial');active=false;sacrificeUI.reset();route=[];pull=null;marker.visible=false;for(const b of bots)b.answerAt=0;player.visible=false;chain.visible=false;updateHud();updateMatchHud();$('finalPanel').hidden=true;$('finalAction').hidden=true;$('escapeHint').hidden=true;$('modalTag').textContent='PASLI FABRİKA / MAÇ SONU';$('modalTitle').textContent=result==='won'?'KURTULDUN':result==='eliminated'?'ELENDİN':'KAYBETTİN';$('modalText').textContent=reason+' '+correct+'/'+total+' doğru cevap · '+pieces+'/8 parça · '+won+'/'+(bots.length+1)+' kurtulan.';$('start').textContent='Yeni maç';$('overlay').hidden=false}
function tickMatch(now,dt){if(!active)return;const t=phaseTime(now);if(t>=MATCH){stopMatch('14 dakikalık maç süresi doldu.');return}phase=phaseAt(t);looseSaw.tick(now,dt,t);looseView.sync(looseSaw,now);if(!active)return;botQuestionTick(now);updateBots(now,dt);tickFinal(now,t);if(queuedPenalty&&!pull){queuedPenalty=false;shorten()}if(!spectator&&!detached&&level&&!challenge&&localFinal.state!=='lock'&&!pull&&!route.length&&now-lastInput>=CONFIG.idle.penaltyMs){lastInput=now;shorten();notify('Hareketsizlik · −1 halka')}if(challenge)updateChallenge(now,dt);else if(level>0&&!detached&&!unlocked(localFinal,level,pieces,t)&&localFinal.state!=='lock'&&!looseSaw.active&&now>=nextQuestion&&!factory.pressState&&!factory.blackout)startQuestion(now);if(now-mapAt>CONFIG.ui.mapUpdateMs)updateMatchHud(now);if((spectator||localFinal.state==='escaped')&&bots.every(b=>!b.lv||b.final.state==='escaped'))stopMatch('Bütün oyuncuların maç sonucu belli oldu.')}
function renderGame(){if(challenge){const q=challenge;trialRoot.visible=!(q.hide&&q.state==='answer');if(q.world&&q.state==='observe')renderer.render(scene,observationCamera);else renderer.render(trial,trialCamera);}else renderer.render(scene,camera)}
$('pressTask').onclick=()=>{if(!clock.paused){lastInput=gameNow();pressClick()}};
renderer.domElement.addEventListener('pointerdown',e=>{if(clock.paused||!challenge||challenge.mode!=='door'||challenge.state!=='answer')return;const b=renderer.domElement.getBoundingClientRect();ndc.set((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1);ray.setFromCamera(ndc,trialCamera);if(ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),0),hit)&&Math.abs(hit.x)>1&&Math.abs(hit.x)<5&&hit.z<2)submitAnswer(hit.x<0?'Sol kapı':'Sağ kapı')});
addEventListener('beforeunload',e=>{if(active&&localFinal.state!=='escaped'){e.preventDefault();e.returnValue=''}});

// Test operations intentionally use the same level / HUD / pull paths as normal play.
function cancelTrialForDev(){challenge=null;stageClear();$('trialHud').hidden=true;$('hud').classList.remove('trial');factory.pressState=null;route=[];marker.visible=false;queuedPenalty=false;for(const b of bots)b.answerAt=0;nextQuestion=gameNow()+CONFIG.match.firstQuestionMs}
function sacrificeDev(kind){
 if(looseSaw.active||!active||pull||level<2)return 'Yeni maçta en az iki halka gerekli.';
 const now=gameNow(),cfg=CONFIG.sacrifice,b=bots.find(x=>x.lv>1&&sacrifice.snapshot(x.id).given===0);
 if(!b)return 'Uygun bot yok.';
 if(kind==='near'&&sacrifice.snapshot('local').given)return 'Hakkın kullanıldı.';
 const p=nearest(0,cfg.devRadius,1),q=nearest(2,cfg.devRadius,1);if(!p||!q)return 'Test konumu bulunamadı.';
 cancelTrialForDev();nextQuestion=now+cfg.devHoldMs;for(const x of bots){x.route=[];x.next=now+cfg.devHoldMs;x.answerAt=0}
 player.position.set(p.x,0,p.z);b.root.position.set(q.x,0,q.z);if(kind==='near')b.lv=1;else level=1;
 botChain(b);updateHud();sacrifice.tick(now);
 if(kind==='rescue'){const o=sacrifice.openFor(b.id,now).find(x=>x.target==='local');if(!o||!sacrifice.accept(o.id,b.id,now))return 'Kurtarma teklifi oluşturulamadı.'}
 sacrificeUI.refresh(now,true);updateMatchHud(now);return kind==='near'?'Yakın bot son halkada.':'Bot sana halka verdi.';
}

const devPanel=installDevPanel({
 snapshot:()=>({active,level,seconds:active?phaseTime(gameNow()):0,joker:jokerUI.joker,sacrifice:sacrifice.snapshot('local'),saw:looseSaw.mode,final:localFinal.state,immunity:Math.max(0,looseSaw.immuneUntil('local')-gameNow())}),
 question(){if(clock.paused)return 'Önce oyuna dön.';startQuestion(gameNow());return 'Gözlem isteği gönderildi.'},
 finalTest(){if(!active||!level||detached||looseSaw.active)return 'Yeni maç başlat.';cancelTrialForDev();pull=null;localFinal=createFinal();pieces=CONFIG.match.keyGoal;const now=gameNow();matchStart=now-CONFIG.final.startSec*1000/(fast?CONFIG.match.fastScale:1);phase=2;factory.blackoutDone=true;factory.eventIndex=CONFIG.environment.events.length;const p=point(CONFIG.final.station);player.position.set(p.x,0,p.z);lastInput=now;updateHud();updateMatchHud(now);return 'Son Kilit hazır. TEST panelini kapat.'},
 sawContact(){if(!looseSaw.active||!level)return 'Önce 13. dakikaya atla.';if(pull)return 'Çekilme bitsin.';const a=looseSaw.anchor,p=looseSaw.target,dx=(p?.x??a.x+1)-a.x,dz=(p?.z??a.z)-a.z,d=Math.hypot(dx,dz)||1;const x=a.x+dx/d*CONFIG.looseSaw.devContactOffset,z=a.z+dz/d*CONFIG.looseSaw.devContactOffset;if(!clear(x,z,.38)||Math.hypot(x,z)>EDGE)return 'Bu yönde engel var; sonraki uyarıda dene.';route=[];marker.visible=false;player.position.set(x,0,z);return 'Testere temas alanına girdin. Halka ve dokunulmazlık durumunu izle.'},
 sacrificeTest:sacrificeDev,
 lose(){if(!active||!level)return 'Önce maç başlat.';if(pull)return 'Önce çekilme bitsin.';cancelTrialForDev();const lost=shorten();return lost?'Bir halka kaybedildi.':'Halka kaybı uygulanamadı.'},
 jump(sec){if(looseSaw.active)return 'Testere zaten kopmuş durumda.';if(!active)return 'Önce maç başlat.';if(pull)return 'Önce çekilme bitsin.';cancelTrialForDev();const now=gameNow();matchStart=now-sec*1000/(fast?CONFIG.match.fastScale:1);phase=phaseAt(sec);factory.blackoutDone=true;updateMatchHud(now);looseSaw.start(now);return '13. dakika: testere koptu.'},
 last(){if(looseSaw.active)return 'Bu test için yeni maç başlat.';if(!active||!level)return 'Önce maç başlat.';if(pull)return 'Önce çekilme bitsin.';if(level===1)return 'Zaten son kademedesin.';const old=level,{x,z}=player.position,d=Math.hypot(x,z)||1;const radius=clamp(d-CONFIG.chain.lossDistance*(old-1),MIN+.2,R[1]-.12);const target=nearest(x/d*radius,z/d*radius,1);if(!target)return 'Geçerli son halka konumu bulunamadı.';cancelTrialForDev();level=1;const path=pathfind(player.position,target,old);if(Math.hypot(x-target.x,z-target.z)>.04)pull=path.length?path:[target];flash();beginPullFx();updateHud();updateMatchHud();return '1/5 halka: çekilme ve kalp atışı testi.'},
 eliminate(){if(!active)return 'Önce maç başlat.';enterSpectator();return 'İzleyici moduna geçtin.'}
});

let last=gameNow(),mapAt=0;function animate(){requestAnimationFrame(animate);const now=gameNow();if(clock.paused){last=now;renderGame();return}const dt=Math.min(CONFIG.ui.maxFrameSec,Math.max(0,(now-last)/1000));last=now;elapsed+=dt;saw.rotation.y+=dt*(looseSaw.active?CONFIG.looseSaw.spinSpeed:phase===2?3.1:1.55)*sawDirection;tickMatch(now,dt);if(active)sacrifice.tick(now);sacrificeUI.refresh(now);if(spectator&&ghostTarget){const dx=ghostTarget.x-player.position.x,dz=ghostTarget.z-player.position.z,d=Math.hypot(dx,dz),step=CONFIG.spectator.speed*dt;if(d<=step){player.position.set(ghostTarget.x,0,ghostTarget.z);ghostTarget=null}else{player.position.x+=dx/d*step;player.position.z+=dz/d*step}}jokerUI.refresh(now);devPanel.tick(now);red.intensity=15+Math.sin(elapsed*2.8)*3;let moving=false;
if(active&&!challenge&&localFinal.state!=='lock'){const dest=pull?pull[0]:route[0];if(dest){const dx=dest.x-player.position.x,dz=dest.z-player.position.z,dist=Math.hypot(dx,dz),step=(pull?CONFIG.chain.pullSpeed:SPEED)*dt;if(dist<step+.015){player.position.x=dest.x;player.position.z=dest.z;if(pull){pull.shift();if(!pull.length){pull=null;if(!level)end();else updateHud()}}else{route.shift();if(!route.length)marker.visible=false}}else{const nx=player.position.x+dx/dist*step,nz=player.position.z+dz/dist*step;if(pull||canStep(player.position,{x:nx,z:nz})){player.position.x=nx;player.position.z=nz;moving=true;const targetAngle=Math.atan2(dx,dz),diff=Math.atan2(Math.sin(targetAngle-rig.rotation.y),Math.cos(targetAngle-rig.rotation.y));rig.rotation.y+=diff*Math.min(1,dt*13)}else{route=[];marker.visible=false}}}}
for(let i=0;i<2;i++){const v=moving?Math.sin(elapsed*12+i*Math.PI)*.48:0;legs[i].rotation.x=THREE.MathUtils.lerp(legs[i].rotation.x,v,.25);arms[i].rotation.x=THREE.MathUtils.lerp(arms[i].rotation.x,-v*.7,.25)}rig.position.y=moving?Math.abs(Math.sin(elapsed*12))*.035:0;
look.lerp(player.position,1-Math.exp(-dt*5.5));camera.position.copy(look).add(offset);camera.lookAt(look);factoryTick(now,dt);updatePullFx(now,dt);camera.updateMatrixWorld();refreshSpectator();if(player.visible&&level&&!detached)updateChain();if(now-mapAt>CONFIG.ui.mapUpdateMs){drawMap();mapAt=now;}renderGame()}requestAnimationFrame(animate);
