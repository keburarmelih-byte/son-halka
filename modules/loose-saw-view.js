import {CONFIG} from '../config.js';
export function createLooseSawView({THREE,scene,saw,red,limitRing,dangerRing,boxGeo,$}){
 const c=CONFIG.looseSaw,material=new THREE.MeshBasicMaterial({color:0xff2026,transparent:true,opacity:.85,depthWrite:false});
 const line=new THREE.Mesh(boxGeo,material);line.visible=false;scene.add(line);
 let audio=null;
 function unlock(){try{if(!$('soundSetting').checked)return;const A=window.AudioContext||window.webkitAudioContext;if(!A)return;audio??=new A();if(audio.state==='suspended')audio.resume().catch(()=>{})}catch{}}
 function alarm(){if(!audio||audio.state!=='running'||!$('soundSetting').checked)return;try{for(let i=0;i<c.alarmMs/c.alarmPulseMs;i++){const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+i*c.alarmPulseMs/1000;o.type='triangle';o.frequency.value=c.alarmFreq[i%2];g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(c.alarmGain,t+.045);g.gain.exponentialRampToValueAtTime(.001,t+c.alarmPulseMs*.85/1000);o.connect(g).connect(audio.destination);o.start(t);o.stop(t+c.alarmPulseMs*.9/1000)}}catch{}}
 function sync(core,now){
  const a=core.anchor,p=core.target;saw.position.x=red.position.x=limitRing.position.x=dangerRing.position.x=a.x;saw.position.z=red.position.z=limitRing.position.z=dangerRing.position.z=a.z;
  line.visible=core.active&&core.mode==='warning'&&!!p;
  if(line.visible){const dx=p.x-a.x,dz=p.z-a.z;line.position.set((p.x+a.x)/2,c.warningHeight,(p.z+a.z)/2);line.scale.set(c.warningWidth,.035,Math.hypot(dx,dz));line.rotation.y=Math.atan2(dx,dz);material.opacity=.65+.35*Math.sin(now*.025)**2}
  $('sawAlert').hidden=!core.active;
  if(core.active){$('sawAlert').textContent=core.mode==='warning'?'⚠ TESTERE HAREKETE GEÇİYOR · '+Math.max(0,(core.warningUntil-now)/1000).toFixed(1)+' sn':'⚠ TESTERE KOPTU · ZİNCİRİNİ KORU';$('sawShield').textContent=core.immuneUntil('local')>now?'Dokunulmazlık '+((core.immuneUntil('local')-now)/1000).toFixed(1)+' sn':''}
  else $('sawShield').textContent='';
 }
 return {unlock,alarm,sync};
}
