import {CONFIG} from '../config.js';
import {useJoker} from './joker.js';
export function planBotAnswer(bot,now,duration,phase,random=Math.random,type=''){
 const c=CONFIG.bots,skill=Math.max(.12,Math.min(.94,bot.skill-c.phaseDifficulty[phase]-(type==='eye'||type==='exit'?c.trapDifficulty:0)));
 let deadline=now+duration,at=now+c.answerMinMs+random()*(c.reactionMaxMs[phase]-c.answerMinMs),correct=random()<skill,used=false;
 if(bot.joker?.remaining&&at>deadline-c.timeDecisionMs&&random()<c.timeUseChance){const r=useJoker(bot.joker,{alive:true,answer:true,now:deadline-1,deadline});if(r.ok){deadline=r.deadline;used=true}}
 if(at>deadline)correct=false;return {at:Math.min(at,deadline),deadline,correct,used};
}

// Less experienced bots can underestimate a gate's closing time; actual collision still decides the result.
export function gateDecision(skill,remainingOpen,crossing,random=Math.random){const uncertainty=CONFIG.bots.gateJudgementSec*(1-skill+.2)*(random()*2-1);return remainingOpen>0&&remainingOpen+uncertainty>=crossing+.04}
