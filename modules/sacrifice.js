import {CONFIG} from '../config.js';
// Pure match rules. All participants use the same transaction adapter.
export function createSacrifice({players,transfer,random=Math.random,onEvent=()=>{}}){
 const c=CONFIG.sacrifice,ledger=new Map(),seen=new Map(),offers=new Map();let seq=0;
 const get=id=>players().find(p=>p.id===id);
 function rec(id){if(!ledger.has(id))ledger.set(id,{given:0,saved:null,saviors:[],titles:new Set()});return ledger.get(id)}
 const eligible=p=>!!p&&p.level>=c.minDonorLevel&&rec(p.id).given<c.maxGifts;
 function snapshot(id){const l=rec(id);return {given:l.given,saved:l.saved,saviors:[...l.saviors],titles:[...l.titles]}}
 function close(o,status){if(o.status==='open'){o.status=status;onEvent({type:status,offer:{...o}})}}
 function decline(o,now,expired=false){
  if(o.status!=='open')return false;
  if(o.reciprocal&&eligible(get(o.donor))&&get(o.target)?.level===1&&o.hadChance){rec(o.donor).titles.add('Nankör');onEvent({type:'title',id:o.donor,title:'Nankör'})}
  close(o,expired?'expired':'declined');return true
 }
 function offer(d,t,now,reciprocal){
  if(!eligible(d)||d.id===t.id||(!reciprocal&&Math.hypot(d.x-t.x,d.z-t.z)>c.distance))return;
  const o={id:++seq,donor:d.id,target:t.id,reciprocal,deadline:now+c.offerMs,status:'open',hadChance:d.ready!==false,botAt:now+c.botDelayMs+random()*c.botDelaySpreadMs,botAccept:random()<(reciprocal?c.botReciprocalChance:c.botGiveChance)};
  offers.set(o.id,o);onEvent({type:'offer',offer:{...o}})
 }
 function accept(id,donorId,now){
  const o=offers.get(id);if(!o||o.status!=='open'||o.donor!==donorId||now>=o.deadline)return false;
  const d=get(o.donor),t=get(o.target);
  if(!eligible(d)||t?.level!==1||d.ready===false||t.ready===false)return false;
  const dl=d.level-1,tl=t.level+1;
  if(!transfer(d.id,t.id,dl,tl))return false;
  const dr=rec(d.id),tr=rec(t.id);dr.given++;dr.saved=t.id;dr.titles.add('Fedakâr');if(!tr.saviors.includes(d.id))tr.saviors.push(d.id);
  close(o,'accepted');for(const other of offers.values())if(other.status==='open'&&(other.target===t.id||other.donor===d.id))close(other,'cancelled');
  seen.set(t.id,tl);onEvent({type:'gift',donor:d.id,target:t.id,donorLevel:dl,targetLevel:tl});return true
 }
 function refuse(id,donorId,now){const o=offers.get(id);return !!o&&o.donor===donorId&&o.status==='open'&&now<o.deadline&&decline(o,now)}
 function tick(now){
  const ps=players();
  for(const p of ps){rec(p.id);if(p.level===1&&seen.get(p.id)!==1&&p.ready!==false){seen.set(p.id,1);for(const d of ps)offer(d,p,now,d.id===rec(p.id).saved)}else if(p.level!==1)seen.set(p.id,p.level)}
  for(const o of offers.values()){
   if(o.status!=='open')continue;const d=get(o.donor),t=get(o.target);
   if(!eligible(d)||t?.level!==1){close(o,'cancelled');continue}
   if(d.ready!==false&&t.ready!==false)o.hadChance=true;
   if(now>=o.deadline){decline(o,now,true);continue}
   if(d.bot&&now>=o.botAt&&d.ready!==false&&t.ready!==false){if(o.botAccept)accept(o.id,d.id,now);else decline(o,now)}
  }
 }
 function openFor(id,now){return [...offers.values()].filter(o=>o.donor===id&&o.status==='open'&&now<o.deadline).sort((a,b)=>Number(b.reciprocal)-Number(a.reciprocal)||a.deadline-b.deadline).map(o=>({...o}))}
 function reset(){ledger.clear();seen.clear();offers.clear();seq=0}
 return {tick,accept,refuse,openFor,snapshot,reset,allOffers:()=>[...offers.values()].map(o=>({...o}))};
}
