// Central configuration. Durations are milliseconds unless explicitly named Sec.
const freeze=o=>{Object.values(o).forEach(v=>{if(v&&typeof v==='object')freeze(v)});return Object.freeze(o)};
export const CONFIG=freeze({
  version:'4.0',
  match:{durationSec:840,phaseSec:[300,600],fastScale:5,firstQuestionMs:3500,questionGapMs:16500,fastQuestionGapMs:2500,keyGoal:8,minPlayers:4,maxPlayers:8},
  chain:{radii:[0,9,16,23,30,37],minRadius:6.6,edgeRadius:41,lossDistance:7,deathRadius:5.2,pullSpeed:14},
  navigation:{gridStep:1.5,speed:6.5,collisionMargin:.38,segmentStep:.32,searchStep:.35,searchRadius:9,searchAngles:24},
  question:{observeSec:4,holdObserveSec:5,lampChangeSec:1.6,answerMs:10000,finalAnswerMs:5000,doorRunMs:1100},
  bots:{speed:4.2,spawnRadius:29,startDelayMs:[500,2500],moveDelayMs:[4000,8500],answerMinMs:700,reactionMaxMs:[9300,10600,6300],skills:[.65,.72,.79,.84,.89,.93,.96],phaseDifficulty:[0,.08,.15],trapDifficulty:.07,timeDecisionMs:350,timeUseChance:.65,pressChance:.7,pressStartSec:315,pressSpreadSec:130,gateJudgementSec:.18},
  factory:{blackoutAtSec:112,blackoutMs:8500,press:{entry:[-6,-13],exit:[6,-13],minLevel:2,approachMs:30000,runMs:21000,cooldownMs:4000,questionDelayMs:3500,entryTolerance:.85,laneHalfWidth:2.05,sideLimit:7.3,hitHalfWidth:1,hitHalfDepth:1.9,finishX:5.15,finishTolerance:1.2},beltSpeed:1.55},
  fx:{shakeMs:600,heartbeatMs:1050,clankMinMs:105,clankRandomMs:80,flashMs:180,toastMs:2200,shakeAmplitude:.34},
  ui:{mapUpdateMs:85,maxFrameSec:.05},
  joker:{uses:1,extraAnswerMs:3000},
  sacrifice:{distance:5,offerMs:10000,minDonorLevel:2,botDelayMs:1800,botDelaySpreadMs:2300,botGiveChance:.48,uiRefreshMs:100,devRadius:8,devHoldMs:12000},
  looseSaw:{startSec:780,telegraphMs:1000,immunityMs:3000,contactLoss:1,speed:5.5,spinSpeed:5.2,travelRadius:19,legMin:8,legMax:13,directions:24,routeStep:.5,bodyRadius:5.65,hitRadius:6,dragRatio:.78,tensionSpeed:.65,exitMargin:.25,warningWidth:.28,warningHeight:.11,alarmMs:2400,alarmPulseMs:400,alarmFreq:[420,650],alarmGain:.085,devContactOffset:5.8},
  spectator:{speed:8},
  final:{startSec:600,station:[0,-8.2],stationRange:1.65,stepMs:3400,targetMin:.27,targetMax:.73,halfWidths:[.115,.09,.075],entry:[-6,-13],crossed:[6,-13],safe:[32,-13],safeRange:2,padRange:1.15,laneZ:-13,laneHalf:1.25,pressHalfX:1,pressHalfZ:1.9,botLockRetryMs:2500,botTimingError:.19},
  idle:{penaltyMs:20000},
  environment:{eventMs:9000,steamDensity:.09,steamOpacity:.55,graceSec:35,events:[{sec:360,kind:'steam'},{sec:540,kind:'reverseBelts'}]},
  dev:{queryKey:'dev',queryValue:'1',jumpSec:780}
});
export const R=CONFIG.chain.radii, MIN=CONFIG.chain.minRadius, EDGE=CONFIG.chain.edgeRadius, STEP=CONFIG.navigation.gridStep, SPEED=CONFIG.navigation.speed, MATCH=CONFIG.match.durationSec;
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function phaseAt(sec){return sec<CONFIG.match.phaseSec[0]?0:sec<CONFIG.match.phaseSec[1]?1:2}
export function matchSeconds(now,start,fast){return Math.max(0,(now-start)/1000)*(fast?CONFIG.match.fastScale:1)}
