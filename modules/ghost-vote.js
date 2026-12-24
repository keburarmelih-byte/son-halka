import {CONFIG} from '../config.js';
export const EVENT_LABELS={blackout:'Elektrik kesintisi',steam:'Buhar bulutu',reverseBelts:'Bantlar ters dönsün'};
export function createGhostVote({players,apply,random=Math.random,onResult=()=>{}}){
 const c=CONFIG.ghostVote;let next=c.intervalSec,round=null,last=null;
 const dead=id=>players().some(p=>p.id===id&&p.level===0);
 function start(now){if(round)return false;round={deadline:now+c.durationMs,votes:new Map(),botAt:now+c.botVoteDelayMs};return true}
 function vote(id,event,now){if(!round||now>=round.deadline||!dead(id)||!c.events.includes(event)||round.votes.has(id))return false;round.votes.set(id,event);return true}
 function tick(now,sec){
  if(!round&&sec>=next&&next<CONFIG.match.durationSec){const due=Math.floor(sec/c.intervalSec)*c.intervalSec;next=due+c.intervalSec;if(sec-due<=c.scheduleGraceSec)start(now)}
  if(!round)return;
  if(now>=round.botAt&&now<round.deadline)for(const p of players())if(p.bot&&p.level===0&&!round.votes.has(p.id))vote(p.id,c.events[Math.floor(random()*c.events.length)],now);
  if(now>=round.deadline){const counts=c.events.map(e=>[e,[...round.votes.values()].filter(v=>v===e).length]),max=Math.max(...counts.map(x=>x[1])),winners=counts.filter(x=>x[1]===max);const winner=winners[Math.floor(random()*winners.length)][0];last={winner,counts};round=null;apply(winner,now);onResult(last)}
 }
 function view(id){return dead(id)&&round?{deadline:round.deadline,voted:round.votes.has(id)}:null}
 return {start,vote,tick,view,reset(){next=c.intervalSec;round=null;last=null},get last(){return last}};
}
export function createGhostView({THREE,scene,rig,bots,player}){
 const ghosts=new Map();
 function reset(){for(const g of ghosts.values()){scene.remove(g);g.traverse(o=>{if(o.isMesh)o.material.dispose()})}ghosts.clear()}
 function sync(spectator,active){
  const actors=[{id:'local',root:player,lv:spectator?0:1},...bots];
  for(const b of actors){if(!active||b.lv!==0){const g=ghosts.get(b.id);if(g)g.visible=false;continue}
   let g=ghosts.get(b.id);if(!g){g=rig.clone(true);g.traverse(o=>{if(o.isMesh){o.material=new THREE.MeshBasicMaterial({color:0x91c9e1,transparent:true,opacity:CONFIG.ghostVote.ghostOpacity,depthWrite:false});o.castShadow=false;o.receiveShadow=false}});scene.add(g);ghosts.set(b.id,g)}
   g.position.copy(b.root.position);g.position.y=.2;g.visible=spectator;
  }
 }
 return {reset,sync};
}
