import {createJoker,canUseJoker,useJoker} from './joker.js';
export function createJokerUI({$,getState,notify,onTime,now=()=>performance.now()}){
 let joker=createJoker();const button=$('jokerQuestionUse');
 const context=t=>{const s=getState(),q=s.challenge;return {alive:s.active&&s.level>0,answer:q?.state==='answer',deadline:q?.deadline,now:t}};
 function refresh(t=now()){const ctx=context(t);button.hidden=!ctx.answer||!joker.remaining;button.disabled=!canUseJoker(joker,ctx);button.textContent='Ek süre +3 sn · 1 hak'}
 function activate(){const r=useJoker(joker,context(now()));if(!r.ok)return false;onTime(r.deadline);notify('+3 saniye');refresh();return true}
 function reset(){joker=createJoker();refresh()}
 button.onclick=activate;return {reset,refresh,activate,get joker(){return {...joker}}};
}
