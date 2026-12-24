import {CONFIG} from '../config.js';
export function createSacrifice({players,transfer,random=Math.random,onEvent=()=>{}}){
 const c=CONFIG.sacrifice,given=new Set(),seen=new Map(),offers=new Map();let seq=0;
 const get=id=>players().find(p=>p.id===id),eligible=p=>!!p&&p.level>=c.minDonorLevel&&!given.has(p.id);
 function snapshot(id){return {given:given.has(id)?1:0}}
 function close(o){offers.delete(o.id)}
 function accept(id,donor,now){const o=offers.get(id);if(!o||o.donor!==donor||now>=o.deadline)return false;const d=get(donor),t=get(o.target);if(!eligible(d)||t?.level!==1||d.ready===false||t.ready===false)return false;if(!transfer(d.id,t.id,d.level-1,t.level+1))return false;given.add(d.id);for(const v of [...offers.values()])if(v.target===t.id||v.donor===d.id)close(v);seen.set(t.id,2);onEvent({type:'gift',donor:d.id,target:t.id});return true}
 function refuse(id,donor,now){const o=offers.get(id);if(!o||o.donor!==donor||now>=o.deadline)return false;close(o);return true}
 function tick(now){const ps=players();for(const t of ps){if(t.level===1&&t.ready!==false&&seen.get(t.id)!==1){seen.set(t.id,1);for(const d of ps)if(eligible(d)&&d.id!==t.id&&Math.hypot(d.x-t.x,d.z-t.z)<=c.distance){const o={id:++seq,donor:d.id,target:t.id,deadline:now+c.offerMs,botAt:now+c.botDelayMs+random()*c.botDelaySpreadMs,botAccept:random()<c.botGiveChance};offers.set(o.id,o)}}else if(t.level!==1)seen.set(t.id,t.level)}
 for(const o of [...offers.values()]){const d=get(o.donor),t=get(o.target);if(!eligible(d)||t?.level!==1||now>=o.deadline){close(o);continue}if(d.bot&&now>=o.botAt&&d.ready!==false&&t.ready!==false){if(o.botAccept)accept(o.id,d.id,now);else close(o)}}}
 return {tick,accept,refuse,snapshot,openFor:(id,now)=>[...offers.values()].filter(o=>o.donor===id&&now<o.deadline).sort((a,b)=>a.deadline-b.deadline),reset(){given.clear();seen.clear();offers.clear();seq=0}};
}
