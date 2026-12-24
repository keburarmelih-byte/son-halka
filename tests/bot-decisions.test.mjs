import assert from 'node:assert/strict';import {planBotAnswer,gateDecision} from '../modules/bot-decisions.js';
const bot={skill:.7,lv:5,joker:{remaining:0}};assert.equal(planBotAnswer(bot,0,5000,2,()=>.99).correct,false);assert.equal(planBotAnswer(bot,0,10000,0,()=>0).correct,true);console.log('bot decisions PASS');
assert.equal(gateDecision(.8,.2,1,()=>.5),false);assert.equal(gateDecision(.8,.9,.5,()=>.5),true);
