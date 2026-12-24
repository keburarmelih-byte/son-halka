import {createStory} from './modules/story.js';
import {createStoryView} from './modules/story-view.js';
import {createTraitor} from './modules/traitor.js';
import {createGhostVote,createGhostView,EVENT_LABELS} from './modules/ghost-vote.js';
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
import {createFeatureRegistry} from './modules/feature-registry.js';
import {installDevPanel} from './modules/dev-panel.js';

const $=id=>document.getElementById(id);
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
 get looseSaw(){return looseSaw.active},get anchor(){return saw.position},get active(){return active},get level(){return level},get pull(){return pull},get challenge(){return challenge},
 get elapsed(){return elapsed},get phase(){return phase},get fast(){return fast},get matchStart(){return matchStart},
 get player(){return player},get marker(){return marker},get sawDirection(){return sawDirection},
 get route(){return route},set route(v){route=v},get pieces(){return pieces},set pieces(v){pieces=v},
 get nextQuestion(){return nextQuestion},set nextQuestion(v){nextQuestion=v},
 get doorsChosen(){return doorsChosen},set doorsChosen(v){doorsChosen=v}
};
const {factory,obstacles,clear,factoryReset,pressClick,factoryTick,factoryEvent}=createFactory({THREE,scene,moon,boxGeo,mesh,box,cyl,disk,ring,rand,look,offset,$,state,notify,phaseTime,nearest:(...a)=>nearest(...a),moveTo,shorten,updateMatchHud});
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
let spectator=false,ghostTarget=null,level=5,active=false,route=[],pull=null,toastTimer=0,elapsed=0;
const {allowed,canStep,segment,project,nearest,pathfind}=createNavigation({clear,getLevel:()=>level,getPosition:()=>player.position,getAnchor:()=>saw.position});
function moveTo(x,z){if(active&&spectator){const r=Math.hypot(x,z)||1,scale=Math.min(1,EDGE/r);ghostTarget={x:x*scale,z:z*scale};return}if(!active||level===0||pull||challenge)return;const raw=Math.hypot(x-saw.position.x,z-saw.position.z),p=nearest(x,z);if(!p)return;route=pathfind(player.position,p);marker.position.set(p.x,.09,p.z);marker.visible=route.length>0;if(raw>R[level]+.2)notify('Zincir daha uzağa gitmene izin vermiyor.');else if(raw<MIN)notify('Testerenin güvenlik sınırı.');else if(!route.length)notify('Bu noktaya giden yol yok.')}
const ray=new THREE.Raycaster(), ndc=new THREE.Vector2(), plane=new THREE.Plane(new THREE.Vector3(0,1,0),0), hit=new THREE.Vector3();renderer.domElement.addEventListener('contextmenu',e=>e.preventDefault());renderer.domElement.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button!==2&&e.button!==0)return;e.preventDefault();const r=renderer.domElement.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(ndc,camera);if(ray.ray.intersectPlane(plane,hit))moveTo(hit.x,hit.z)});
const map=$('map'), ctx=map.getContext('2d'), mapScale=map.width/88;map.addEventListener('pointerdown',e=>{e.preventDefault();const b=map.getBoundingClientRect();moveTo(((e.clientX-b.left)/b.width*map.width-map.width/2)/mapScale,((e.clientY-b.top)/b.height*map.height-map.height/2)/mapScale)});
function drawMap(){const w=map.width,h=map.height;ctx.fillStyle='#101916';ctx.fillRect(0,0,w,h);ctx.save();ctx.translate(w/2,h/2);ctx.scale(mapScale,mapScale);ctx.lineWidth=.5;for(const [r,color] of [[41,'#59655c'],[32.5,'#3c4840'],[19,'#3c4840'],[9.5,'#3c4840']]){ctx.beginPath();ctx.arc(0,0,r,0,6.29);ctx.strokeStyle=color;ctx.stroke()}for(let i=0;i<8;i++){let a=i*Math.PI/4;ctx.beginPath();ctx.moveTo(8*Math.cos(a),8*Math.sin(a));ctx.lineTo(41*Math.cos(a),41*Math.sin(a));ctx.strokeStyle='#3b463e';ctx.stroke()}ctx.fillStyle='#a85a4b';ctx.beginPath();ctx.arc(saw.position.x,saw.position.z,5.7,0,6.29);ctx.fill();if(looseSaw.mode==='warning'&&looseSaw.target){ctx.strokeStyle='#ff3434';ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(saw.position.x,saw.position.z);ctx.lineTo(looseSaw.target.x,looseSaw.target.z);ctx.stroke();ctx.lineWidth=.5}ctx.fillStyle='#657363';for(const o of obstacles)ctx.fillRect(o.x-.45,o.z-.45,.9,.9);if(level){ctx.strokeStyle='#e0ce91';ctx.setLineDash([1.3,.9]);ctx.beginPath();ctx.arc(saw.position.x,saw.position.z,R[level],0,6.29);ctx.stroke();ctx.setLineDash([]);ctx.strokeStyle='#cbb788';ctx.beginPath();ctx.moveTo(saw.position.x,saw.position.z);ctx.lineTo(player.position.x,player.position.z);ctx.stroke()}if(marker.visible){ctx.fillStyle='#9fdec4';ctx.beginPath();ctx.arc(marker.position.x,marker.position.z,1,0,6.29);ctx.fill()}for(const b of bots){if(!b.lv&&!spectator)continue;ctx.fillStyle=!b.lv?'#91c9e1':'#'+b.color[1].toString(16).padStart(6,'0');ctx.beginPath();ctx.arc(b.root.position.x,b.root.position.z,1.2,0,6.29);ctx.fill()}ctx.fillStyle=spectator?'#91c9e1':'#a4f5c8';ctx.beginPath();ctx.arc(player.position.x,player.position.z,1.6,0,6.29);ctx.fill();ctx.restore();ctx.font='10px system-ui';ctx.fillStyle='#9aab9e';ctx.fillText('K',8,13)}
function notify(s){$('toast').textContent=s;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),CONFIG.fx.toastMs)}function updateHud(){ $('level').textContent=`${level} / 5`;$('links').replaceChildren(...Array.from({length:5},(_,i)=>{const el=document.createElement('i');el.className='link'+(i>=level?' lost':'');return el}));$('status').textContent=level?`Hareket alanı: ${R[level]} m`:(spectator?'HAYALET · Oylamaya katıl':'Zincir tükendi · Elendin');limitRing.visible=level>0;limitRing.scale.set(R[level],R[level],1);$('shorten').disabled=!active||!level||!!pull}

const {audioUnlock,beginPullFx,resetPullFx,updatePullFx}=createPullEffects({THREE,$,boxGeo,scene,rig,arms,legs,player,camera,look,state});
function flash(){$('hurt').classList.add('flash');setTimeout(()=>$('hurt').classList.remove('flash'),CONFIG.fx.flashMs)}
function shorten(options={}){if(!active||level===0||(pull&&!options.sawContact))return false;if(jokerUI.blockLoss())return false;const oldLevel=level;level--;route=[];if(options.sawContact)pull=null;marker.visible=false;flash();beginPullFx();const sx=saw.position.x,sz=saw.position.z,x=player.position.x-sx,z=player.position.z-sz,r=Math.hypot(x,z)||1;if(!level){pull=[{x:sx+x/r*CONFIG.chain.deathRadius,z:sz+z/r*CONFIG.chain.deathRadius}];notify('Son halka koptu.');}else{const nr=clamp(r-CONFIG.chain.lossDistance,MIN+.2,R[level]-.12);const target=nearest(sx+x/r*nr,sz+z/r*nr,level);if(target&&Math.hypot(target.x-player.position.x,target.z-player.position.z)>.04){const safePath=pathfind(player.position,target,oldLevel);pull=safePath.length?safePath:[target]}notify(`Bir halka kaybettin. ${level} halka kaldı.`)}updateHud();return true}
function reset(){storyView.close();spectator=false;ghostTarget=null;ghostView.reset();ghostVote.reset();devPanel.reset();looseSaw.reset();looseView.sync(looseSaw,performance.now());looseView.unlock();audioUnlock();factoryReset();resetPullFx();level=5;active=true;route=[];pull=null;marker.visible=false;player.visible=true;player.position.set(0,0,29);rig.rotation.y=Math.PI;look.copy(player.position);camera.position.copy(look).add(offset);camera.lookAt(look);$('overlay').hidden=true;matchReset();updateHud();notify('Haritayı keşfet. İlk gözlem birazdan başlayacak.')}
function end(){enterGhost()}
$('shorten').onclick=shorten;$('reset').onclick=()=>{if(active&&!confirm('Maçı bırakıp menüye dönmek istiyor musun?'))return;active=false;spectator=false;ghostTarget=null;ghostView.reset();looseSaw.reset();looseView.sync(looseSaw,performance.now());sacrificeUI.reset();jokerUI.clearQuestion();factoryReset();resetPullFx();challenge=null;stageClear();$('trialHud').hidden=true;$('hud').classList.remove('trial');$('modalTag').textContent='PASLI FABRİKA / YEREL MAÇ';$('modalTitle').textContent='SON HALKA';$('modalText').textContent='Yeni yerel maç ayarlarını seç. Mevcut maçın ilerlemesi sıfırlanacak.';$('start').textContent='Sahaya gir';$('overlay').hidden=false};$('start').onclick=reset;$('jokerChoice').onchange=()=>{$('jokerHelp').textContent={replay:'Bir kez kullanılır. Önceki gözlem karesini 1 saniye gösterir; sayaç devam eder.',lock:'Bir kez kurulur. Sonraki ilk halka kaybını engeller.',time:'Aktif cevap süresine 3 saniye ekler.'}[$('jokerChoice').value]};$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else notify('Tarayıcının tam ekran desteği yok.')}catch{notify('Tam ekran bu tarayıcıda açılamadı.')}};
$('modalText').textContent='Beş halka. Sekiz anahtar parçası. Ekranındaki sahneleri dikkatle gözlemle; yanlış cevap seni testereye yaklaştırır. Bu sürümde final ve gerçek ağ bağlantısı henüz yok.';$('start').disabled=false;$('start').textContent='Sahaya gir';player.position.set(0,0,29);look.copy(player.position);camera.position.copy(look).add(offset);camera.lookAt(look);updateHud();
// AŞAMA 02 — local match, scene-derived questions and bot simulation.
const COLORS=[['Kırmızı',0xf34a49],['Mavi',0x438dff],['Yeşil',0x53e28a],['Sarı',0xffd348],['Mor',0xc17bff]], SYMBOLS=['▲','●','◆','■','✚'];
const pick=a=>a[Math.floor(Math.random()*a.length)], shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}, int=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
let pieces=0,matchStart=0,nextQuestion=0,challenge=null,phase=0,fast=false,sawDirection=1,obsDeck=[],trapDeck=[],total=0,correct=0,queuedPenalty=false,doorsChosen=false;
const {bots,botGeo,setupBots,botLose,updateBots,scheduleBotAnswers,botChain}=createBotSystem({THREE,rig,mats,scene,$,COLORS,shuffle,int,rand,nearest,pathfind,state,updateMatchHud});
const questionScene=createQuestionScene({THREE,mesh,box,cyl,boxGeo,mats,toothMat,rig,botGeo,saw,bots,COLORS,SYMBOLS,pick,shuffle,int,state});
const {trial,trialCamera,trialRoot,stageClear,buildQuestion}=questionScene;
const jokerUI=createJokerUI({$,getState:()=>({active,level,pull,challenge}),notify,onTime:deadline=>{if(challenge?.state==='answer'){challenge.deadline=deadline;challenge.answerMs+=CONFIG.joker.extraAnswerMs}}});
// Both levels are validated and planned before either changes.
function sacrificePlayers(){return [{id:'local',name:'Sen',level:active?level:0,x:player.position.x,z:player.position.z,ready:!pull,bot:false},...bots.map(b=>({id:b.id,name:b.name,level:b.lv,x:b.root.position.x,z:b.root.position.z,ready:true,bot:true}))]}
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
 if(e.type==='title'&&e.id==='local')notify('Unvan: Nankör');
}});
const sacrificeUI=createSacrificeUI({$,rules:sacrifice,getPlayers:sacrificePlayers,isActive:()=>active});

// The moving saw is the common anchor for navigation, both chains and sacrifice.
const looseView=createLooseSawView({THREE,scene,saw,red,limitRing,dangerRing,boxGeo,$});
function dragTether(id,wanted,delta){
 const b=id==='local'?null:bots.find(b=>b.id===id),obj=b?b.root:player,lv=b?b.lv:level;
 if(!lv)return;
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
 if(id==='local'){if(!active||!level)return;const lost=shorten({sawContact:true});notify(lost?'TESTERE TEMASI · −'+count+' HALKA':'Zincir Kilidi testereyi engelledi.')}
 else{const b=bots.find(b=>b.id===id);if(b)botLose(b)}
 updateMatchHud()
},onStart:now=>{
 cancelTrialForDev();nextQuestion=Infinity;factory.blackoutDone=true;factory.pressState=null;
 for(const b of bots){b.route=[];b.answerAt=0;b.answerPlan=null}
 looseView.alarm();notify('Oyun Ustası: Testere artık zincirlerinizi yönetiyor.');
}});


const ghostVote=createGhostVote({players:sacrificePlayers,apply:(event,now)=>factoryEvent(event,now),onResult:r=>notify('Olay: '+EVENT_LABELS[r.winner])});
const ghostView=createGhostView({THREE,scene,rig,bots,player});
let botQuestionAt=0,ghostVoteKey='';
function enterGhost(){if(spectator)return;cancelTrialForDev();level=0;pull=null;route=[];spectator=true;player.visible=false;chain.visible=false;marker.visible=false;resetPullFx();nextQuestion=performance.now()+CONFIG.match.firstQuestionMs;updateHud();updateMatchHud();notify('Elendin. Hayalet olarak maçın kaderini seç.')}
function ghostTick(now,sec){ghostVote.tick(now,sec);if(spectator&&!traitor.voting&&!looseSaw.active&&now>=botQuestionAt){botQuestionAt=now+CONFIG.match.questionGapMs;scheduleBotAnswers(now,CONFIG.question.answerMs,phase);for(const b of bots)if(b.lv&&b.answerPlan&&!b.answerPlan.witnessChecked){b.answerPlan.witnessChecked=true;const observed=traitor.question(b.id);if(observed)b.answerPlan.question=observed.type}}}
function refreshGhost(now){
 ghostView.sync(spectator,active);$('ghostStatus').hidden=!active||!spectator;
 const v=active?ghostVote.view('local'):null;$('ghostVotePanel').hidden=!v;if(!v){ghostVoteKey='';return}
 $('ghostVoteTimer').textContent=Math.max(0,Math.ceil((v.deadline-now)/1000))+' sn';const key=v.deadline+':'+v.voted;if(key===ghostVoteKey)return;ghostVoteKey=key;
 const list=$('ghostVoteChoices');list.replaceChildren();for(const event of CONFIG.ghostVote.events){const b=document.createElement('button');b.textContent=EVENT_LABELS[event];b.disabled=v.voted;b.onclick=()=>{ghostVote.vote('local',event,performance.now());refreshGhost(performance.now())};list.append(b)}
 $('ghostVoteInfo').textContent=v.voted?'Oyun kaydedildi.':'Yalnız hayaletler oy verebilir.';
}


const sabotageObjects=CONFIG.traitor.objects.map(([x,z],i)=>{const color=i%CONFIG.traitor.colors.length,material=new THREE.MeshStandardMaterial({color:CONFIG.traitor.colorHex[color],roughness:.65});const root=new THREE.Group();root.position.set(x,0,z);scene.add(root);const obj=box(.9,.85,.9,0,.425,0,material,root);const c=document.createElement('canvas');c.width=128;c.height=128;const p=c.getContext('2d');p.fillStyle='#181c19';p.fillRect(0,0,128,128);p.fillStyle='#fff';p.font='bold 76px sans-serif';p.textAlign='center';p.textBaseline='middle';p.fillText(String(i+1),64,64);const tex=new THREE.CanvasTexture(c);const label=mesh(new THREE.PlaneGeometry(.64,.64),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide}),0,.86,0,root,false);label.rotation.x=-Math.PI/2;return {id:String(i+1),x,z,color,base:color,root,obj,material}});
const sabotageSpark=new THREE.Mesh(new THREE.SphereGeometry(.35,6,5),new THREE.MeshBasicMaterial({color:0xffc66a}));scene.add(sabotageSpark);sabotageSpark.visible=false;let sparkUntil=0,traitAudio=null;
function unlockTraitAudio(){try{if(!$('soundSetting').checked)return;const A=window.AudioContext||window.webkitAudioContext;if(A){traitAudio??=new A();if(traitAudio.state==='suspended')traitAudio.resume().catch(()=>{})}}catch{}}
function sabotageChange(id,color,now){const o=sabotageObjects.find(o=>o.id===id);if(!o)return false;o.color=color;o.material.color.setHex(CONFIG.traitor.colorHex[color]);sabotageSpark.position.set(o.x,1.05,o.z);sabotageSpark.visible=true;sparkUntil=now+CONFIG.traitor.sparkMs;try{if(traitAudio?.state==='running'&&$('soundSetting').checked){const t=traitAudio.currentTime,osc=traitAudio.createOscillator(),gain=traitAudio.createGain();osc.type='square';osc.frequency.value=1100;gain.gain.setValueAtTime(.035,t);gain.gain.exponentialRampToValueAtTime(.001,t+.065);osc.connect(gain).connect(traitAudio.destination);osc.start(t);osc.stop(t+.07)}}catch{}return true}
function traitPenalty(id,count){if(id==='local'){for(let i=0;i<count&&level>0;i++)shorten({sawContact:true});if(!level&&!pull)enterGhost()}else{const b=bots.find(x=>x.id===id);for(let i=0;b?.lv&&i<count;i++)botLose(b)}updateHud();updateMatchHud()}
const traitor=createTraitor({players:sacrificePlayers,objects:()=>sabotageObjects,change:sabotageChange,penalize:traitPenalty,onVote:()=>{if(challenge)cancelTrialForDev();for(const b of bots){b.answerAt=0;b.answerPlan=null}},onResult:r=>{notify(r.kind==='caught'?'Hain bulundu. Gücü kapatıldı.':r.kind==='innocent'?'Masum suçlandı. Oy verenler halka kaybetti.':'Oylama sonuçsuz. Ceza yok.');nextQuestion=Math.max(nextQuestion,performance.now()+CONFIG.match.firstQuestionMs)}});
let sampleAt=-Infinity,traitVoteKey='';
const visibilityRay=new THREE.Raycaster();
function visibleObject(id){const o=sabotageObjects.find(x=>x.id===id);if(!o||challenge||factory.blackout||factory.eventKind==='steam'||document.hidden||spectator||!$('journal').hidden||traitor.voting)return false;
 const point=new THREE.Vector3(o.x,.85,o.z),projected=point.clone().project(camera);if(Math.abs(projected.x)>.97||Math.abs(projected.y)>.97||projected.z<-1||projected.z>1)return false;
 const origin=point.clone().add(offset.clone().normalize().multiplyScalar(60));visibilityRay.set(origin,point.clone().sub(origin).normalize());visibilityRay.far=origin.distanceTo(point)-.22;
 const hits=visibilityRay.intersectObjects(scene.children,true);
 return !hits.some(h=>{let n=h.object;while(n){if(!n.visible||n===o.root)return false;n=n.parent}return h.object!==sabotageSpark&&h.object.material&&!h.object.material.transparent});
}
function refreshTrait(now){
 sabotageSpark.visible=now<sparkUntil;const v=active&&!spectator?traitor.view('local'):null;$('traitVotePanel').hidden=!v;
 if(v){$('traitVoteTimer').textContent=Math.max(0,Math.ceil((v.deadline-now)/1000))+' sn';const key=v.deadline+':'+v.voted+':'+v.candidates.map(x=>x.id).join(',');if(key!==traitVoteKey){traitVoteKey=key;const list=$('traitVoteChoices');list.replaceChildren();for(const item of v.candidates){const b=document.createElement('button');b.textContent=item.name;b.disabled=v.voted;b.onclick=()=>{traitor.vote('local',item.id,performance.now());refreshTrait(performance.now())};list.append(b)}$('traitVoteInfo').textContent=v.voted?'Oyun kaydedildi.':'İstersen oy vermeden bekle.'}}
 else traitVoteKey='';
 const role=traitor.own('local'),near=active&&level>0&&!challenge&&!pull&&!looseSaw.active&&!traitor.voting&&role.isTraitor&&!role.disabled&&role.remaining?traitor.nearby('local'):[];$('traitorStatus').hidden=!active||!role.isTraitor||spectator;$('traitorStatus').textContent='GİZLİ HAIN · '+(role.remaining??0)+' değişiklik';$('sabotage').hidden=!near.length;$('sabotage').textContent=near.length?'Kutu '+near[0].id+' rengini değiştir':'Sabotaj';
}
$('sabotage').onclick=()=>{if(!active||!level||challenge||pull||looseSaw.active)return;const o=traitor.nearby('local')[0];if(o)traitor.alter('local',o.id,performance.now())};
function traitTick(now,sec){
 traitor.tick(now,sec,looseSaw.active||factory.blackout);
 if(now-sampleAt>=CONFIG.traitor.sampleMs){sampleAt=now;if(level>0)traitor.observe('local',now,visibleObject);
 for(const b of bots)if(b.lv)traitor.observe(b.id,now,id=>{const o=sabotageObjects.find(x=>x.id===id);return !factory.blackout&&factory.eventKind!=='steam'&&o&&Math.hypot(b.root.position.x-o.x,b.root.position.z-o.z)<=CONFIG.traitor.botSight})}
}


const devMode=new URLSearchParams(location.search).get(CONFIG.dev.queryKey)===CONFIG.dev.queryValue;
const story=createStory({getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)},devMode?CONFIG.story.testStorageKey:CONFIG.story.storageKey);
const storyView=createStoryView({THREE,scene,mesh,boxGeo,$,story,player,isLiving:()=>active&&level>0&&!challenge&&!pull,notify});

const obsTypes=['saw','torches','chain','lamp','symbols','clock'];const trapTypes=['stroop','birds','count','eye','exit'];
function nextType(){let deck=phase===0?obsDeck:phase===1?trapDeck:(Math.random()<.45?obsDeck:trapDeck);if(!deck.length)deck.push(...shuffle(deck===obsDeck?obsTypes:trapTypes));return deck.pop()}

function phaseTime(now){return matchSeconds(now,matchStart,fast)}
function updateMatchHud(now=performance.now()){const t=phaseTime(now),left=Math.max(0,MATCH-t);$('timer').textContent=`${Math.floor(left/60).toString().padStart(2,'0')}:${Math.floor(left%60).toString().padStart(2,'0')}`;$('phase').textContent=looseSaw.active?'KOPAN TESTERE':['GÖZLEM','TUZAK','FİNAL ÖNCESİ'][phase];$('keys').textContent=`${pieces} / 8`;$('alive').textContent=`${(level?1:0)+bots.filter(b=>b.lv).length}/${bots.length+1} bağlı`;$('roster').textContent=bots.map(b=>`${b.name}: ${b.lv?'⛓'+b.lv+' · '+b.pieces+'◇'+(sacrifice.snapshot(b.id).titles.length?' · '+sacrifice.snapshot(b.id).titles.join('/'):''):'elendi'}`).join('  |  ');$('askNow').hidden=!fast;$('askNow').disabled=!!challenge||!active||!level||!!pull||looseSaw.active||traitor.voting;}
function startQuestion(now){if(!active||!level||challenge||pull||factory.pressState||factory.blackout||looseSaw.active||traitor.voting)return;jokerUI.clearQuestion();route=[];marker.visible=false;const special=traitor.question('local');const q=special||buildQuestion(nextType());if(special)stageClear();challenge={...q,state:'observe',start:now,deadline:now+q.observe*1000,midDone:false};$('trialHud').hidden=false;$('hud').classList.add('trial');$('qTitle').textContent='GÖZLEM İSTASYONU';$('qText').textContent=q.type==='eye'?'Kuralları oku.':'Sahneyi dikkatle incele.';$('answers').replaceChildren();$('qTime').textContent=`${q.observe} sn`;$('qBar').style.width='100%';updateMatchHud(now)}
function showAnswers(now){const q=challenge;q.state='answer';q.start=now;q.answerMs=phase===2?CONFIG.question.finalAnswerMs:CONFIG.question.answerMs;q.deadline=now+q.answerMs;$('qTitle').textContent=q.type==='eye'?'KIRMIZI GÖZ':phase===0?'GÖZLEM SORUSU':'DİKKAT';$('qText').textContent=q.type==='eye'?'':q.prompt;if(q.mode==='hold'){const b=document.createElement('button');b.textContent='HEMEN BAS!';b.className='trap';b.onclick=()=>{if(challenge?.state==='answer'&&!jokerUI.isReplaying())finishAnswer(performance.now()>=challenge.deadline,performance.now()>=challenge.deadline?'Kurala uydun!':'Kırmızı gözde basmamalıydın.')};$('answers').append(b)}else for(const answer of q.options){const b=document.createElement('button');b.textContent=answer;b.onclick=()=>submitAnswer(answer);$('answers').append(b)}scheduleBotAnswers(now,q.answerMs,phase);for(const b of bots)if(b.lv&&b.answerPlan&&!b.answerPlan.witnessChecked){b.answerPlan.witnessChecked=true;const observed=traitor.question(b.id);if(observed)b.answerPlan.question=observed.type}jokerUI.refresh(now);}
function submitAnswer(answer){const q=challenge;if(!q||q.state!=='answer'||doorsChosen||jokerUI.isReplaying())return;if(performance.now()>=q.deadline){finishAnswer(false,'Süre doldu.');return}if(q.mode==='door'){doorsChosen=true;q.state='running';q.chosen=answer;q.deadline=performance.now()+CONFIG.question.doorRunMs;questionScene.trialDest=new THREE.Vector3(answer==='Sol kapı'?-2.7:2.7,0,.1);for(const b of $('answers').children)b.disabled=true;return}finishAnswer(answer===q.answer,answer===q.answer?'Doğru cevap!':`Doğru cevap: ${q.answer}`)}
function finishAnswer(ok,message){if(!challenge)return;total++;if(ok){correct++;pieces=Math.min(CONFIG.match.keyGoal,pieces+1);notify(`${message} ${pieces===8?'8 parça tamam; final 3. aşamada.':'+1 anahtar parçası.'}`)}else{if(pull){queuedPenalty=true;notify(message+' −1 halka bekliyor.')}else{const lost=shorten();notify(message+(lost?' −1 halka.':' Zincir Kilidi korudu.'))}}jokerUI.clearQuestion();challenge=null;$('trialHud').hidden=true;$('hud').classList.remove('trial');stageClear();nextQuestion=performance.now()+(fast?CONFIG.match.fastQuestionGapMs:CONFIG.match.questionGapMs);updateMatchHud()}
function updateChallenge(now,dt){if(!challenge)return;const q=challenge;if(q.state==='observe'&&q.afterObserve&&!q.midDone&&now-q.start>=q.midAt*1000){q.midDone=true;q.afterObserve()}if(q.state==='observe'&&now>=q.deadline){showAnswers(now)}else if(q.state==='answer'&&now>=q.deadline){finishAnswer(q.mode==='hold',q.mode==='hold'?'Kurala uydun!':'Cevap süresi doldu.')}else if(q.state==='running'){if(questionScene.trialAvatar&&questionScene.trialDest)questionScene.trialAvatar.position.lerp(questionScene.trialDest,1-Math.exp(-dt*7));if(now>=q.deadline)finishAnswer(q.chosen===q.answer,q.chosen===q.answer?'Gerçek kapıyı buldun!':'Sahte çıkışa koştun.')}if(challenge){$('qTime').textContent=`${Math.max(0,Math.ceil((q.deadline-now)/1000))} sn`;$('qBar').style.width=`${Math.max(0,Math.min(100,(q.deadline-now)/(q.state==='observe'?q.observe*1000:q.answerMs||10000)*100))}%`;if(questionScene.trialSaw)questionScene.trialSaw.rotation.y=saw.rotation.y}}
function matchReset(){jokerUI.reset($('jokerChoice').value);pieces=total=correct=0;phase=0;fast=$('fastMode').checked;matchStart=performance.now();nextQuestion=matchStart+CONFIG.match.firstQuestionMs;sawDirection=Math.random()<.5?1:-1;obsDeck=[];trapDeck=[];challenge=null;queuedPenalty=false;stageClear();$('trialHud').hidden=true;$('hud').classList.remove('trial');setupBots();traitor.reset();for(const o of sabotageObjects){o.color=o.base;o.material.color.setHex(CONFIG.traitor.colorHex[o.base])}sampleAt=-Infinity;traitVoteKey='';unlockTraitAudio();botQuestionAt=0;ghostVoteKey='';sacrifice.reset();sacrificeUI.reset();updateMatchHud()}
function stopMatch(reason){spectator=false;ghostTarget=null;ghostView.reset();looseSaw.reset();looseView.sync(looseSaw,performance.now());jokerUI.clearQuestion();factoryReset();resetPullFx();challenge=null;stageClear();$('trialHud').hidden=true;$('hud').classList.remove('trial');active=false;sacrificeUI.reset();route=[];pull=null;marker.visible=false;for(const b of bots)b.answerAt=0;const remaining=level;player.visible=false;chain.visible=false;updateHud();updateMatchHud();$('modalTag').textContent='PASLI FABRİKA / MAÇ SONU';$('modalTitle').textContent=remaining>0?'SÜRE DOLDU':'ELENDİN';$('modalText').textContent=`${reason} ${remaining}/5 halka kaldı. ${correct}/${total} doğru cevap · ${pieces}/8 anahtar parçası. ${remaining>0&&pieces===8?'Final görevi henüz geliştirilmedi. ':''}Hain: ${traitor.reveal()==='local'?'Sen':bots.find(b=>b.id===traitor.reveal())?.name||'—'}. Unvanlar: ${sacrifice.snapshot('local').titles.join(', ')||'—'}.`;$('start').textContent='Yeni maç';$('overlay').hidden=false}
function tickMatch(now,dt){if(!active)return;const t=phaseTime(now);if(t>=MATCH){stopMatch(fast?'2 dakika 48 saniyelik hızlı test süresi doldu.':'14 dakikalık maç süresi doldu.');return}phase=phaseAt(t);traitTick(now,t);ghostTick(now,t);looseSaw.tick(now,dt,t);looseView.sync(looseSaw,now);if(!active)return;updateBots(now,dt);if(queuedPenalty&&!pull){queuedPenalty=false;shorten()}if(challenge&&!traitor.voting)updateChallenge(now,dt);else if(level>0&&!traitor.voting&&!looseSaw.active&&now>=nextQuestion&&!factory.pressState&&!factory.blackout)startQuestion(now);if(now-mapAt>CONFIG.ui.mapUpdateMs)updateMatchHud(now)}
function renderGame(){if(challenge){const q=challenge;trialRoot.visible=!(q.hide&&q.state==='answer');renderer.render(trial,trialCamera);if(q.state==='observe')jokerUI.capture(renderer.domElement,performance.now())}else renderer.render(scene,camera)}
$('pressTask').onclick=pressClick;$('askNow').onclick=()=>{if(active&&!challenge&&!pull)startQuestion(performance.now())};
renderer.domElement.addEventListener('pointerdown',e=>{if(!challenge||challenge.mode!=='door'||challenge.state!=='answer')return;const b=renderer.domElement.getBoundingClientRect();ndc.set((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1);ray.setFromCamera(ndc,trialCamera);if(ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),0),hit)&&Math.abs(hit.x)>1&&Math.abs(hit.x)<5&&hit.z<2)submitAnswer(hit.x<0?'Sol kapı':'Sağ kapı')});
addEventListener('beforeunload',e=>{if(active){e.preventDefault();e.returnValue=''}});

// Test operations intentionally use the same level / HUD / pull paths as normal play.
const featureRegistry=createFeatureRegistry();
featureRegistry.register('story',command=>{if(command==='testGrantAll'&&devMode){story.grantAll();storyView.tick();storyView.journal();return true}return false});
featureRegistry.register('traitor',(command,payload)=>command==='testAssign'?(traitor.reset(payload?.player==='local'?'local':undefined),true):command==='testVote'?traitor.startVote(performance.now()):null);
featureRegistry.register('ghostVote',command=>command==='testVote'?ghostVote.start(performance.now()):null);
featureRegistry.register('looseSaw',(command)=>command==='status'?{active:looseSaw.active,mode:looseSaw.mode,anchor:looseSaw.anchor}:command==='testJump'?looseSaw.start(performance.now()):null);
featureRegistry.register('sacrifice',(command,payload)=>command==='status'?sacrifice.snapshot(payload?.id??'local'):null);
featureRegistry.register('joker',(command)=>command==='status'?jokerUI.joker:command==='use'?jokerUI.activate():null);
function cancelTrialForDev(){jokerUI.clearQuestion();challenge=null;stageClear();$('trialHud').hidden=true;$('hud').classList.remove('trial');factory.pressState=null;route=[];marker.visible=false;queuedPenalty=false;for(const b of bots)b.answerAt=0;nextQuestion=performance.now()+CONFIG.match.firstQuestionMs}
function sacrificeDev(kind){if(looseSaw.active)return 'Bu senaryo için yeni maç başlat.';
 if(!active||pull)return 'Aktif maçta çekilmenin bitmesini bekle.';
 const now=performance.now(),local=sacrifice.snapshot('local'),cfg=CONFIG.sacrifice;
 let b=kind==='reciprocal'?bots.find(x=>x.id===local.saviors[0]&&x.lv>1):bots.find(x=>x.lv>1&&sacrifice.snapshot(x.id).given===0);
 if(!b)return 'Uygun bot yok. Yeni maç başlat veya önce kurtarıl.';
 if(kind==='near'&&(level<2||local.given))return 'En az 2 halka ve kullanılmamış hak gerekli.';
 if(kind==='rescue'&&local.given)return 'Karşılık testini yeni maçta dene.';
 if(kind==='reciprocal'&&level<2)return 'Karşılık vermek için en az 2 halka gerekli.';
 const p=nearest(0,cfg.devRadius,1),q=nearest(2,cfg.devRadius,1),far=nearest(0,-cfg.devRadius,1);
 if(!p||!q||!far)return 'Test konumu bulunamadı.';
 cancelTrialForDev();nextQuestion=now+cfg.devHoldMs;
 for(const x of bots){x.route=[];x.next=now+cfg.devHoldMs;x.answerAt=0;if(x!==b&&x.lv){const v=nearest(0,-Math.min(R[x.lv]-.2,22),x.lv);if(v){x.root.position.set(v.x,0,v.z);botChain(x)}}}
 if(kind==='near'){player.position.set(p.x,0,p.z);b.lv=1;b.root.position.set(q.x,0,q.z)}
 else if(kind==='rescue'){level=1;player.position.set(p.x,0,p.z);b.root.position.set(q.x,0,q.z)}
 else{player.position.set(p.x,0,p.z);b.lv=1;b.root.position.set(far.x,0,far.z)}
 botChain(b);updateHud();sacrifice.tick(now);
 if(kind==='rescue'){const o=sacrifice.openFor(b.id,now).find(x=>x.target==='local');if(!o||!sacrifice.accept(o.id,b.id,now))return 'Kurtarma teklifi oluşturulamadı.'}
 sacrificeUI.refresh(now,true);updateMatchHud(now);
 return kind==='near'?'Yakın bot son halkada. Kademe Ver panelini dene.':kind==='rescue'?'Bot seni kurtardı. Şimdi kurtarıcı testi yap.':'Kurtarıcı uzakta son halkada. Karar panelini dene.';
}

const devPanel=installDevPanel({
 snapshot:()=>({active,level,seconds:active?phaseTime(performance.now()):0,joker:jokerUI.joker,sacrifice:sacrifice.snapshot('local'),saw:looseSaw.mode,ghost:spectator,notes:story.notes.length,immunity:Math.max(0,looseSaw.immuneUntil('local')-performance.now())}),
 sawContact(){if(!looseSaw.active||!level)return 'Önce 13. dakikaya atla.';if(pull)return 'Çekilme bitsin.';const a=looseSaw.anchor,p=looseSaw.target,dx=(p?.x??a.x+1)-a.x,dz=(p?.z??a.z)-a.z,d=Math.hypot(dx,dz)||1;const x=a.x+dx/d*CONFIG.looseSaw.devContactOffset,z=a.z+dz/d*CONFIG.looseSaw.devContactOffset;if(!clear(x,z,.38)||Math.hypot(x,z)>EDGE)return 'Bu yönde engel var; sonraki uyarıda dene.';route=[];marker.visible=false;player.position.set(x,0,z);return 'Testere temas alanına girdin. Halka ve dokunulmazlık durumunu izle.'},
 sacrificeTest:sacrificeDev,
 lose(){if(!active||!level)return 'Önce maç başlat.';if(pull)return 'Önce çekilme bitsin.';cancelTrialForDev();const lost=shorten();return lost?'Bir halka kaybedildi.':'Zincir Kilidi çekilmeyi engelledi.'},
 jump(sec){if(looseSaw.active)return 'Testere zaten kopmuş durumda.';if(!active)return 'Önce maç başlat.';if(pull)return 'Önce çekilme bitsin.';cancelTrialForDev();const now=performance.now();matchStart=now-sec*1000/(fast?CONFIG.match.fastScale:1);phase=phaseAt(sec);factory.blackoutDone=true;updateMatchHud(now);return true},
 last(){if(looseSaw.active)return 'Bu test için yeni maç başlat.';if(!active||!level)return 'Önce maç başlat.';if(pull)return 'Önce çekilme bitsin.';if(level===1)return 'Zaten son kademedesin.';const old=level,{x,z}=player.position,d=Math.hypot(x,z)||1;const radius=clamp(d-CONFIG.chain.lossDistance*(old-1),MIN+.2,R[1]-.12);const target=nearest(x/d*radius,z/d*radius,1);if(!target)return 'Geçerli son halka konumu bulunamadı.';cancelTrialForDev();level=1;const path=pathfind(player.position,target,old);if(Math.hypot(x-target.x,z-target.z)>.04)pull=path.length?path:[target];flash();beginPullFx();updateHud();updateMatchHud();return '1/5 halka: çekilme ve kalp atışı testi.'},
 eliminate(){if(!active)return 'Önce maç başlat.';enterGhost();return 'Hayalet moduna geçtin. Oylamayı başlatabilirsin.'}
},featureRegistry);

let last=performance.now(),mapAt=0;function animate(now){requestAnimationFrame(animate);const dt=Math.min(CONFIG.ui.maxFrameSec,Math.max(0,(now-last)/1000));last=now;elapsed+=dt;saw.rotation.y+=dt*(looseSaw.active?CONFIG.looseSaw.spinSpeed:phase===2?3.1:1.55)*sawDirection;tickMatch(now,dt);if(active)sacrifice.tick(now);sacrificeUI.refresh(now);if(spectator&&ghostTarget){const dx=ghostTarget.x-player.position.x,dz=ghostTarget.z-player.position.z,d=Math.hypot(dx,dz),step=CONFIG.ghostVote.ghostSpeed*dt;if(d<=step){player.position.set(ghostTarget.x,0,ghostTarget.z);ghostTarget=null}else{player.position.x+=dx/d*step;player.position.z+=dz/d*step}}jokerUI.refresh(now);devPanel.tick(now);red.intensity=15+Math.sin(elapsed*2.8)*3;let moving=false;
if(active&&!challenge){const dest=pull?pull[0]:route[0];if(dest){const dx=dest.x-player.position.x,dz=dest.z-player.position.z,dist=Math.hypot(dx,dz),step=(pull?CONFIG.chain.pullSpeed:SPEED)*dt;if(dist<step+.015){player.position.x=dest.x;player.position.z=dest.z;if(pull){pull.shift();if(!pull.length){pull=null;if(!level)end();else updateHud()}}else{route.shift();if(!route.length)marker.visible=false}}else{const nx=player.position.x+dx/dist*step,nz=player.position.z+dz/dist*step;if(pull||canStep(player.position,{x:nx,z:nz})){player.position.x=nx;player.position.z=nz;moving=true;const targetAngle=Math.atan2(dx,dz),diff=Math.atan2(Math.sin(targetAngle-rig.rotation.y),Math.cos(targetAngle-rig.rotation.y));rig.rotation.y+=diff*Math.min(1,dt*13)}else{route=[];marker.visible=false}}}}
for(let i=0;i<2;i++){const v=moving?Math.sin(elapsed*12+i*Math.PI)*.48:0;legs[i].rotation.x=THREE.MathUtils.lerp(legs[i].rotation.x,v,.25);arms[i].rotation.x=THREE.MathUtils.lerp(arms[i].rotation.x,-v*.7,.25)}rig.position.y=moving?Math.abs(Math.sin(elapsed*12))*.035:0;
look.lerp(player.position,1-Math.exp(-dt*5.5));camera.position.copy(look).add(offset);camera.lookAt(look);factoryTick(now,dt);updatePullFx(now,dt);camera.updateMatrixWorld();refreshGhost(now);refreshTrait(now);storyView.tick();if(active)for(const b of bots)if(b.lv)for(const [i,p] of CONFIG.story.positions.entries())if(Math.hypot(b.root.position.x-p[0],b.root.position.z-p[1])<=CONFIG.story.pickupDistance)b.notes.add('factory-'+(i+1));if(player.visible&&level)updateChain();if(now-mapAt>CONFIG.ui.mapUpdateMs){drawMap();mapAt=now;const x=player.position.x,z=player.position.z,r=Math.hypot(x,z);$('region').textContent=r<12?'TESTERE MERKEZİ':Math.abs(z+13)<4&&Math.abs(x)<9?'PRES KORİDORU':z>18?'VİNÇ SAHASI':Math.abs(x)>20?'ÜRETİM BANTLARI':r>30?'FABRİKA ÇEVRESİ':'ÜRETİM SALONU'}renderGame()}requestAnimationFrame(animate);
