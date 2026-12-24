// Central configuration. Durations are milliseconds unless explicitly named Sec.
const freeze=o=>{Object.values(o).forEach(v=>{if(v&&typeof v==='object')freeze(v)});return Object.freeze(o)};
export const CONFIG=freeze({
  version:'3.6-story',
  match:{durationSec:840,phaseSec:[300,600],fastScale:5,firstQuestionMs:3500,questionGapMs:16500,fastQuestionGapMs:2500,keyGoal:8,minPlayers:4,maxPlayers:8},
  chain:{radii:[0,9,16,23,30,37],minRadius:6.6,edgeRadius:41,lossDistance:7,deathRadius:5.2,pullSpeed:14},
  navigation:{gridStep:1.5,speed:6.5,collisionMargin:.38,segmentStep:.32,searchStep:.35,searchRadius:9,searchAngles:24},
  question:{observeSec:4,holdObserveSec:5,lampChangeSec:1.6,answerMs:10000,finalAnswerMs:5000,doorRunMs:1100},
  bots:{speed:4.2,spawnRadius:29,startDelayMs:[500,2500],moveDelayMs:[4000,8500],answerMinMs:700,answerMaxMs:9500,finalAnswerMaxMs:4800},
  factory:{blackoutAtSec:112,blackoutMs:8500,press:{entry:[-6,-13],exit:[6,-13],minLevel:2,approachMs:30000,runMs:21000,cooldownMs:4000,questionDelayMs:3500,entryTolerance:.85,laneHalfWidth:2.05,sideLimit:7.3,hitHalfWidth:1,hitHalfDepth:1.9,finishX:5.15,finishTolerance:1.2},beltSpeed:1.55},
  fx:{shakeMs:600,heartbeatMs:1050,clankMinMs:105,clankRandomMs:80,flashMs:180,toastMs:2200,shakeAmplitude:.34},
  ui:{mapUpdateMs:85,maxFrameSec:.05},
  joker:{uses:1,replayMs:1000,extraAnswerMs:3000,captureIntervalMs:125,snapshotMaxWidth:960,botFinalDifficulty:.10,botTimeUseChance:.65,botDecisionMarginMs:200,botTimeBonus:.12,botReplayBonus:.18},
  sacrifice:{distance:5,offerMs:10000,maxGifts:1,minDonorLevel:2,botDelayMs:1800,botDelaySpreadMs:2300,botGiveChance:.48,botReciprocalChance:.75,uiRefreshMs:100,devRadius:8,devHoldMs:12000},
  looseSaw:{startSec:780,telegraphMs:1000,immunityMs:3000,contactLoss:1,speed:5.5,spinSpeed:5.2,travelRadius:19,legMin:8,legMax:13,directions:24,routeStep:.5,bodyRadius:5.65,hitRadius:6,dragRatio:.78,tensionSpeed:.65,exitMargin:.25,warningWidth:.28,warningHeight:.11,alarmMs:2400,alarmPulseMs:400,alarmFreq:[420,650],alarmGain:.085,devContactOffset:5.8},
  ghostVote:{intervalSec:120,durationMs:15000,events:['blackout','steam','reverseBelts'],eventMs:9000,ghostSpeed:8,ghostOpacity:.35,botVoteDelayMs:3000,scheduleGraceSec:2,steamDensity:.09,steamOpacity:.55},
  traitor:{maxChanges:3,minVisibleMs:2000,voteAtSec:[240,540],voteMs:20000,traitorLoss:2,innocentVoterLoss:1,range:5,sampleMs:200,botChangeMs:1800,botVoteMs:4000,botVoteChance:.8,botSight:15,scheduleGraceSec:2,sparkMs:400,colors:['Kırmızı','Mavi','Yeşil','Sarı'],colorHex:[0xb9433b,0x4283c7,0x4c9e66,0xc3a03f],objects:[[0,12],[-12,0],[12,0],[0,-19],[-16,16],[16,16]]},
  story:{notesPerMap:3,totalNotes:12,mapIds:['factory','forest','mansion','fairground'],storageKey:'son-halka.story.v1',testStorageKey:'son-halka.story.test.v1',pickupDistance:2.5,positions:[[9,12],[-15,24],[25,-19]]},
  dev:{queryKey:'dev',queryValue:'1',jumpSec:780}
});
export const R=CONFIG.chain.radii, MIN=CONFIG.chain.minRadius, EDGE=CONFIG.chain.edgeRadius, STEP=CONFIG.navigation.gridStep, SPEED=CONFIG.navigation.speed, MATCH=CONFIG.match.durationSec;
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function phaseAt(sec){return sec<CONFIG.match.phaseSec[0]?0:sec<CONFIG.match.phaseSec[1]?1:2}
export function matchSeconds(now,start,fast){return Math.max(0,(now-start)/1000)*(fast?CONFIG.match.fastScale:1)}
