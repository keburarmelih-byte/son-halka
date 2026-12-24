import {CONFIG} from '../config.js';
export function createJoker(){return {remaining:CONFIG.joker.uses}}
export function canUseJoker(j,ctx){return !!j?.remaining&&ctx.alive&&ctx.answer&&Number.isFinite(ctx.deadline)&&ctx.now<ctx.deadline}
export function useJoker(j,ctx){if(!canUseJoker(j,ctx))return {ok:false};j.remaining--;return {ok:true,deadline:ctx.deadline+CONFIG.joker.extraAnswerMs}}
