import {CONFIG} from '../config.js';
const c=CONFIG.final;
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const point=a=>({x:a[0],z:a[1]});
export function createFinal(){return {state:'bound',step:0,started:0,target:0,checkpoint:0}}
export function unlocked(f,level,keys,sec){return f.state==='bound'&&level>0&&keys>=CONFIG.match.keyGoal&&sec>=c.startSec&&sec<CONFIG.match.durationSec}
function next(f,now,random){f.started=now;f.target=c.targetMin+random()*(c.targetMax-c.targetMin)}
export function startLock(f,level,keys,sec,pos,now,random=Math.random){if(!unlocked(f,level,keys,sec)||distance(pos,point(c.station))>c.stationRange)return false;f.state='lock';f.step=0;next(f,now,random);return true}
export function lockView(f,now){if(f.state!=='lock')return null;const p=(now-f.started)/c.stepMs;return {progress:Math.max(0,Math.min(1,p)),target:f.target,half:c.halfWidths[f.step],step:f.step+1,expired:p>=1}}
export function cancelLock(f){if(f.state==='lock'){f.state='bound';f.step=0;return true}return false}
export function strike(f,now,random=Math.random){const v=lockView(f,now);if(!v)return 'none';if(v.expired||Math.abs(v.progress-v.target)>v.half){cancelLock(f);return 'miss'}f.step++;if(f.step===c.halfWidths.length){f.state='free';f.checkpoint=0;return 'released'}next(f,now,random);return 'hit'}
export function advanceEscape(f,pos,presses,now){if(f.state!=='free')return f.state;const lane=c.laneZ;
 if(Math.abs(pos.z-lane)<=c.pressHalfZ&&presses.some(p=>p.down&&Math.abs(pos.x-p.x)<=c.pressHalfX)){f.state='dead';return 'dead'}
 if(f.checkpoint>0&&f.checkpoint<=presses.length+1&&(Math.abs(pos.z-lane)>c.laneHalf||pos.x<c.entry[0]-c.padRange||pos.x>c.crossed[0]+c.padRange))f.checkpoint=0;
 if(f.checkpoint===0&&distance(pos,point(c.entry))<=c.padRange&&Math.abs(pos.z-lane)<=c.laneHalf)f.checkpoint=1;
 if(f.checkpoint>=1&&f.checkpoint<=presses.length){const p=presses[f.checkpoint-1];if(Math.abs(pos.z-lane)<=c.laneHalf&&pos.x>=p.x+c.pressHalfX+.15&&pos.x<=p.x+1.65)f.checkpoint++}
 if(f.checkpoint===presses.length+1&&distance(pos,point(c.crossed))<=c.padRange)f.checkpoint++;
 if(f.checkpoint===presses.length+2&&distance(pos,point(c.safe))<=c.safeRange){f.state='escaped';f.finishedAt=now;return 'escaped'}
 return f.state
}
export function matchResult(f,level){return f.state==='escaped'?'won':level===0||f.state==='dead'?'eliminated':'lost'}
