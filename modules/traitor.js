import {CONFIG} from '../config.js';
export function createTraitor({players,objects,change,penalize,random=Math.random,onVote=()=>{},onResult=()=>{}}){
 const c=CONFIG.traitor;let role=null,remaining=0,disabled=false,round=null,scheduled=new Set(),mutations=[],botAt=0;
 const living=()=>players().filter(p=>p.level>0),get=id=>living().find(p=>p.id===id);
 function reset(force){const ps=living();role=force??ps[Math.floor(random()*ps.length)]?.id??null;remaining=c.maxChanges;disabled=false;round=null;scheduled.clear();mutations=[];botAt=0}
 function own(id){return id===role?{isTraitor:true,remaining,disabled}:{isTraitor:false}}
 function nearby(id){const p=get(id);return p?objects().filter(o=>Math.hypot(o.x-p.x,o.z-p.z)<=c.range):[]}
 function alter(id,objId,now){if(id!==role||disabled||!remaining||round||!get(id))return false;const obj=nearby(id).find(o=>o.id===objId);if(!obj)return false;const color=(obj.color+1+Math.floor(random()*(c.colors.length-1)))%c.colors.length;if(!change(objId,color,now))return false;remaining--;for(const m of mutations)if(m.objId===objId)m.obsolete=true;mutations.push({objId,color,at:now,seen:new Map(),qualified:new Set(),asked:new Set(),obsolete:false});return true}
 function observe(id,now,visible){if(!get(id))return;for(const m of mutations){if(m.obsolete||m.qualified.has(id))continue;if(!visible(m.objId)){m.seen.delete(id);continue}const start=m.seen.get(id);if(start===undefined||now-start.last>c.sampleMs*2.5)m.seen.set(id,{first:now,last:now});else{start.last=now;if(now-start.first>=c.minVisibleMs)m.qualified.add(id)}}}
 function question(id){const m=mutations.find(x=>!x.obsolete&&x.qualified.has(id)&&!x.asked.has(id));if(!m)return null;m.asked.add(id);return {type:'traitor-color',observe:0,prompt:'Değişen '+m.objId+' numaralı kutu hangi renkti?',answer:c.colors[m.color],options:[...c.colors],mode:'choice',hide:true}}
 function startVote(now){if(round||disabled)return false;round={deadline:now+c.voteMs,votes:new Map(),botAt:now+c.botVoteMs,decided:new Set()};onVote();return true}
 function vote(id,target,now){if(!round||now>=round.deadline||!get(id)||!get(target)||id===target||round.votes.has(id))return false;round.votes.set(id,target);return true}
 function tick(now,sec,blocked=false){
  for(const time of c.voteAtSec)if(sec>=time&&!scheduled.has(time)){scheduled.add(time);if(!disabled&&sec-time<=c.scheduleGraceSec)startVote(now)}
  if(round){
   if(now>=round.botAt&&now<round.deadline)for(const p of living())if(p.bot&&!round.decided.has(p.id)){round.decided.add(p.id);if(random()<c.botVoteChance){const choices=living().filter(x=>x.id!==p.id);if(choices.length)vote(p.id,choices[Math.floor(random()*choices.length)].id,now)}}
   if(now>=round.deadline){const votes=[...round.votes.entries()].filter(([a,b])=>get(a)&&get(b)),counts=new Map();for(const [,id] of votes)counts.set(id,(counts.get(id)||0)+1);const max=Math.max(0,...counts.values()),top=[...counts].filter(x=>x[1]===max);round=null;
    if(top.length===1){const target=top[0][0];if(target===role){disabled=true;remaining=0;penalize(target,c.traitorLoss);onResult({kind:'caught'})}else{for(const [id,t] of votes)if(t===target)penalize(id,c.innocentVoterLoss);onResult({kind:'innocent'})}}else onResult({kind:'tie'});
   }
  }else if(!blocked&&!disabled&&remaining&&now>=botAt){botAt=now+c.botChangeMs;const p=get(role);if(p?.bot){const list=nearby(role);if(list.length)alter(role,list[Math.floor(random()*list.length)].id,now)}}
 }
 function view(id){return round&&get(id)?{deadline:round.deadline,voted:round.votes.has(id),candidates:living().filter(p=>p.id!==id).map(p=>({id:p.id,name:p.name}))}:null}
 return {reset,own,nearby,alter,observe,question,startVote,vote,tick,view,get voting(){return !!round},reveal:()=>role};
}
