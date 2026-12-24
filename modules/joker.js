import {CONFIG} from '../config.js';
// Pure per-player rules: no browser globals, safe to reuse in a future authoritative server.
export const JOKER_TYPES=Object.freeze(['replay','lock','time']);
export const JOKER_LABELS=Object.freeze({replay:'Tekrar Bak',lock:'Zincir Kilidi',time:'Ek Süre'});
export function createJoker(type){
 if(!JOKER_TYPES.includes(type))throw new Error('Invalid joker');
 return {type,remaining:CONFIG.joker.uses,armed:false};
}
export function canUseJoker(j,ctx){
 if(!j||j.remaining<=0||!ctx.alive)return false;
 if(j.type==='lock')return !ctx.pulling;
 if(!ctx.answer||!Number.isFinite(ctx.deadline)||ctx.now>=ctx.deadline)return false;
 if(j.type==='replay')return !!ctx.snapshot&&ctx.deadline-ctx.now>=CONFIG.joker.replayMs;
 return j.type==='time';
}
export function useJoker(j,ctx){
 if(!canUseJoker(j,ctx))return {ok:false};
 j.remaining--;
 if(j.type==='lock'){j.armed=true;return {ok:true,kind:'lock'}}
 if(j.type==='time')return {ok:true,kind:'time',deadline:ctx.deadline+CONFIG.joker.extraAnswerMs};
 return {ok:true,kind:'replay',until:ctx.now+CONFIG.joker.replayMs};
}
export function protectLoss(j){
 if(!j?.armed)return false;
 j.armed=false;return true;
}
// Bot AI models uncertain recall and answer latency, without reading the human's answer.
export function planBotAnswer(bot,now,duration,phase,random=Math.random){
 const skill=Math.max(0,bot.skill-(phase===2?CONFIG.joker.botFinalDifficulty:0));
 const max=phase===2?CONFIG.bots.finalAnswerMaxMs:CONFIG.bots.answerMaxMs;
 const normal=CONFIG.bots.answerMinMs+random()*(max-CONFIG.bots.answerMinMs);
 let at=now+normal,deadline=now+duration,correct=random()<skill,used=null;
 const ctx=()=>({alive:bot.lv>0,pulling:false,answer:true,snapshot:true,now:at,deadline});
 if(bot.joker.type==='time'&&bot.joker.remaining>0&&!correct&&random()<CONFIG.joker.botTimeUseChance){
  at=Math.min(deadline-CONFIG.joker.botDecisionMarginMs,Math.max(at,deadline-CONFIG.joker.botDecisionMarginMs));
  const r=useJoker(bot.joker,ctx());if(r.ok){deadline=r.deadline;at+=CONFIG.joker.extraAnswerMs;correct=random()<Math.min(1,skill+CONFIG.joker.botTimeBonus);used='time'}
 }else if(bot.joker.type==='replay'&&!correct&&canUseJoker(bot.joker,ctx())){
  const r=useJoker(bot.joker,ctx());if(r.ok){at=r.until;correct=random()<Math.min(1,skill+CONFIG.joker.botReplayBonus);used='replay'}
 }
 return {at:Math.min(at,deadline),deadline,correct,used};
}
