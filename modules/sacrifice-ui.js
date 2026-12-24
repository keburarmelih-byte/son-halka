import {CONFIG} from '../config.js';
export function createSacrificeUI({$,rules,getPlayers,isActive,now=()=>performance.now()}){
 const panel=$('sacrificePanel'),heading=$('sacrificeTitle'),desc=$('sacrificeDescription'),timer=$('sacrificeTimer'),yes=$('sacrificeGive'),no=$('sacrificeDecline'),badge=$('sacrificeStatus');
 let current=null,last=-Infinity;
 function refresh(t=now(),force=false){
  if(!force&&t-last<CONFIG.sacrifice.uiRefreshMs)return;last=t;
  const status=rules.snapshot('local'),ps=getPlayers(),me=ps.find(p=>p.id==='local');
  badge.textContent=(status.given?'Fedakârlık: kullanıldı':'Fedakârlık: 1/1')+(status.titles.length?' · '+status.titles.join(' / '):'');
  current=isActive()?rules.openFor('local',t)[0]??null:null;panel.hidden=!current;if(!current)return;
  const target=ps.find(p=>p.id===current.target);
  heading.textContent=current.reciprocal?'KURTARICIN YARDIM BEKLİYOR':'BİR HALKA, İKİ HAYAT';
  desc.textContent=(target?.name??'Oyuncu')+' son halkada. '+(current.reciprocal?'Seni daha önce kurtarmıştı. ':'')+' Sen −1, o +1 halka.';
  timer.textContent=Math.max(0,Math.ceil((current.deadline-t)/1000))+' sn';
  yes.disabled=!me||me.level<CONFIG.sacrifice.minDonorLevel||me.ready===false||target?.ready===false;
 }
 yes.onclick=()=>{if(current)rules.accept(current.id,'local',now());refresh(now(),true)};
 no.onclick=()=>{if(current)rules.refuse(current.id,'local',now());refresh(now(),true)};
 function reset(){current=null;last=-Infinity;panel.hidden=true}
 return {refresh,reset};
}
