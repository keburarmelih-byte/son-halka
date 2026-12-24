import assert from 'node:assert/strict';import {createGhostVote} from '../modules/ghost-vote.js';
let p=[{id:'a',level:0},{id:'b',level:5}],events=[];const v=createGhostVote({players:()=>p,apply:e=>events.push(e),random:()=>0});
v.tick(0,119);assert.equal(v.view('a'),null);v.tick(1,120);assert.ok(v.view('a'));assert.equal(v.view('b'),null);assert.equal(v.vote('b','steam',2),false);assert.equal(v.vote('a','reverseBelts',2),true);assert.equal(v.vote('a','steam',3),false);v.tick(15001,135);assert.equal(events[0],'reverseBelts');p[0].level=5;v.tick(20000,240);v.tick(35000,255);assert.equal(events[1],'blackout');console.log('Ghost vote tests passed');
v.reset();p[0].level=0;v.tick(50000,780);assert.equal(v.view('a'),null);
