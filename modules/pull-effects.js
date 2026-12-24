import {CONFIG} from '../config.js';
export function createPullEffects({THREE,$,boxGeo,scene,rig,arms,legs,player,camera,look,state}){
let pullFxUntil=0, audio=null, noise=null, heartbeatAt=0, clankAt=0;
try{$('shakeSetting').checked=localStorage.getItem('sh-shake')!=='0';$('soundSetting').checked=localStorage.getItem('sh-sound')!=='0'}catch{}
for(const [id,key] of [['shakeSetting','sh-shake'],['soundSetting','sh-sound']])$(id).onchange=()=>{try{localStorage.setItem(key,$(id).checked?'1':'0')}catch{}};
function audioUnlock(){if(!$('soundSetting').checked)return;try{if(!audio){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;audio=new A();noise=audio.createBuffer(1,Math.floor(audio.sampleRate*.3),audio.sampleRate);const arr=noise.getChannelData(0);for(let i=0;i<arr.length;i++)arr[i]=Math.random()*2-1}if(audio.state==='suspended')audio.resume().catch(()=>{})}catch{}}
function clank(){if(!$('soundSetting').checked||!audio||audio.state!=='running'||!noise)return;const t=audio.currentTime;const source=audio.createBufferSource();source.buffer=noise;const f=audio.createBiquadFilter();f.type='bandpass';f.frequency.value=1750+Math.random()*2300;f.Q.value=3;const g=audio.createGain();g.gain.setValueAtTime(.115,t);g.gain.exponentialRampToValueAtTime(.001,t+.10);source.connect(f).connect(g).connect(audio.destination);source.start(t);source.stop(t+.11)}
function heart(){if(!$('soundSetting').checked||!audio||audio.state!=='running')return;for(const delay of [0,.19]){const t=audio.currentTime+delay,o=audio.createOscillator(),g=audio.createGain();o.type='sine';o.frequency.setValueAtTime(74,t);o.frequency.exponentialRampToValueAtTime(39,t+.18);g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(delay?.14:.23,t+.035);g.gain.exponentialRampToValueAtTime(.001,t+.19);o.connect(g).connect(audio.destination);o.start(t);o.stop(t+.20)}}
const sparkMat=new THREE.MeshBasicMaterial({color:0xffb846,transparent:true,opacity:.95});const sparks=new THREE.InstancedMesh(boxGeo,sparkMat,30);sparks.frustumCulled=false;sparks.visible=false;scene.add(sparks);const sd=new THREE.Object3D();
function beginPullFx(){pullFxUntil=performance.now()+CONFIG.fx.shakeMs;clankAt=0;clank();}
function resetPullFx(){pullFxUntil=0;heartbeatAt=0;clankAt=0;sparks.visible=false;$('hurt').classList.remove('pulling','lastRing','flash');rig.rotation.x=0;rig.rotation.z=0}
function updatePullFx(now,dt){const {pull,challenge,level,elapsed}=state;const active=state.active&&!state.detached;const dragging=active&&!!pull&&!challenge,flashOn=active&&now<pullFxUntil;$('hurt').classList.toggle('pulling',dragging||flashOn);$('hurt').classList.toggle('lastRing',active&&level===1&&!dragging&&!flashOn);
if((dragging||flashOn)&&now>clankAt){clankAt=now+CONFIG.fx.clankMinMs+Math.random()*CONFIG.fx.clankRandomMs;clank()}if(active&&level===1&&now>heartbeatAt){heartbeatAt=now+CONFIG.fx.heartbeatMs;heart()}sparks.visible=dragging||flashOn;
if(sparks.visible){for(let i=0;i<30;i++){const t=(elapsed*4+i*.137)%1,a=i*2.399;sd.position.set(player.position.x+Math.cos(a)*t*1.5,.1+Math.sin(t*Math.PI)*.65,player.position.z+Math.sin(a)*t*1.5);sd.rotation.set(a,t*6,a*.3);sd.scale.set(.035,.12*(1-t)+.025,.035);sd.updateMatrix();sparks.setMatrixAt(i,sd.matrix)}sparks.instanceMatrix.needsUpdate=true}
if(dragging){const face=Math.atan2(player.position.x,player.position.z);rig.rotation.y=face;rig.rotation.x=THREE.MathUtils.lerp(rig.rotation.x,-.28,.22);rig.rotation.z=Math.sin(elapsed*15)*.065;for(let i=0;i<2;i++){arms[i].rotation.x=-.95+Math.sin(elapsed*13+i)*.17;legs[i].rotation.x=.25+Math.sin(elapsed*10+i)*.15}rig.position.y=.02}else{rig.rotation.x=THREE.MathUtils.lerp(rig.rotation.x,0,.23);rig.rotation.z*=.75}
if(flashOn&&$('shakeSetting').checked){const amount=(pullFxUntil-now)/CONFIG.fx.shakeMs*CONFIG.fx.shakeAmplitude;camera.position.x+=Math.sin(now*.067)*amount;camera.position.y+=Math.cos(now*.083)*amount*.55;camera.position.z+=Math.sin(now*.049)*amount;camera.lookAt(look)}
}


return {audioUnlock,beginPullFx,resetPullFx,updatePullFx};
}
