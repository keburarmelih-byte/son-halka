import assert from 'node:assert/strict';
import {createJoker,useJoker,protectLoss,canUseJoker,planBotAnswer} from '../modules/joker.js';
const ctx={alive:true,pulling:false,answer:true,deadline:10000,now:2000,snapshot:true};
for(const type of ['replay','lock','time']){const j=createJoker(type);const r=useJoker(j,ctx);assert.equal(r.ok,true);assert.equal(j.remaining,0);assert.equal(useJoker(j,ctx).ok,false);if(type==='lock'){assert.equal(protectLoss(j),true);assert.equal(protectLoss(j),false)}if(type==='replay')assert.equal(r.until,3000);if(type==='time')assert.equal(r.deadline,13000)}
assert.equal(canUseJoker(createJoker('replay'),{...ctx,snapshot:false}),false);
assert.equal(canUseJoker(createJoker('replay'),{...ctx,now:9501}),false);
assert.equal(canUseJoker(createJoker('time'),{...ctx,now:10000}),false);
assert.equal(canUseJoker(createJoker('lock'),{...ctx,pulling:true}),false);
assert.equal(canUseJoker(createJoker('time'),{...ctx,answer:false}),false);
assert.equal(canUseJoker(createJoker('time'),{...ctx,alive:false}),false);
for(const type of ['replay','time']){const bot={lv:5,skill:.6,joker:createJoker(type)};const values=[0,.99,0,0];const r=planBotAnswer(bot,1000,10000,0,()=>values.shift()??0);assert.equal(r.used,type);assert.equal(bot.joker.remaining,0);assert.ok(r.at<=r.deadline)}
console.log('Joker tests passed');
