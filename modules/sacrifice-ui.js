import {CONFIG} from '../config.js';
export function createSacrificeUI({$,rules,getPlayers,isActive,now=()=>performance.now()}){
 const panel=$('sacrificePanel'),desc=$('sacrificeDescription'),timer=$('sacrificeTimer'),yes=$('sacrificeGive'),no=$('sacrificeDecline');let current=null,last=-Infinity;
 function refresh(t=now(),force=false){if(!force&&t-last<CONFIG.sacrifice.uiRefreshMs)return;last=t;current=isActive()?rules.openFor('local',t)[0]??null:null;panel.hidden=!current;if(!current)return;const ps=getPlayers(),me=ps.find(p=>p.id==='local'),target=ps.find(p=>p.id===current.target);desc.textContent=(target?.name??'Oyuncu')+' son halkada. Sen −1, o +1 halka.';timer.textContent=Math.max(0,Math.ceil((current.deadline-t)/1000))+' sn';yes.disabled=!me||me.level<2||me.ready===false||target?.ready===false}
 yes.onclick=()=>{if(current)rules.accept(current.id,'local',now());refresh(now(),true)};no.onclick=()=>{if(current)rules.refuse(current.id,'local',now());refresh(now(),true)};return {refresh,reset(){current=null;last=-Infinity;panel.hidden=true}};
}
