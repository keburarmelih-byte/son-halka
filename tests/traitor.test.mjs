import assert from 'node:assert/strict';import {createTraitor} from '../modules/traitor.js';
const p=[{id:'a',level:5,x:0,z:0},{id:'b',level:5,x:0,z:0},{id:'c',level:5,x:0,z:0}],o=[{id:'1',x:0,z:0,color:0}];let penalties=[];
const t=createTraitor({players:()=>p,objects:()=>o,change:(id,color)=>{o[0].color=color;return true},penalize:(id,n)=>penalties.push([id,n]),random:()=>0});
t.reset('a');assert.equal(t.own('b').isTraitor,false);assert.equal(t.alter('b','1',0),false);assert.equal(t.alter('a','1',0),true);
for(let i=0;i<=1800;i+=200)t.observe('b',i,()=>true);assert.equal(t.question('b'),null);t.observe('b',2000,()=>true);assert.ok(t.question('b'));assert.equal(t.question('b'),null);assert.equal(t.question('c'),null);
assert.equal(t.alter('a','1',2500),true);assert.equal(t.alter('a','1',2600),true);assert.equal(t.alter('a','1',2700),false);
t.tick(10000,240);assert.ok(t.view('b'));t.vote('b','a',10001);t.vote('c','a',10001);t.tick(30000,260);assert.deepEqual(penalties,[['a',2]]);assert.equal(t.own('a').disabled,true);t.tick(50000,540);assert.equal(t.voting,false);
penalties=[];t.reset('a');t.startVote(0);t.vote('a','b',1);t.vote('c','b',1);t.tick(20000,0);assert.deepEqual(penalties,[['a',1],['c',1]]);
penalties=[];t.reset('a');t.startVote(0);t.vote('a','b',1);t.vote('b','a',1);t.tick(20000,0);assert.equal(penalties.length,0);console.log('Traitor tests passed');