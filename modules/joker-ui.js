import {CONFIG} from '../config.js';
import {JOKER_LABELS,createJoker,canUseJoker,useJoker,protectLoss} from './joker.js';
export function createJokerUI({$,getState,notify,onTime,now=()=>performance.now()}){
 let joker=createJoker('replay'),captured=false,replayUntil=0,lastCapture=-Infinity;
 const canvas=$('jokerFrame'),ctx=canvas.getContext('2d'),overlay=$('jokerReplay'),buttons=[$('jokerUse'),$('jokerQuestionUse')];
 const context=t=>{const s=getState(),q=s.challenge;return {alive:s.active&&s.level>0,pulling:!!s.pull,answer:q?.state==='answer',deadline:q?.deadline,now:t,snapshot:captured}};
 function cancelReplay(){replayUntil=0;overlay.hidden=true}
 function clearQuestion(){cancelReplay();captured=false;lastCapture=-Infinity;ctx?.clearRect(0,0,canvas.width,canvas.height)}
 function reset(type){joker=createJoker(type);clearQuestion();refresh(now())}
 function refresh(t){
  if(replayUntil&&t>=replayUntil)cancelReplay();
  const s=getState(),q=s.challenge,ready=canUseJoker(joker,context(t))&&!replayUntil;
  const label=JOKER_LABELS[joker.type]+(joker.armed?' • KURULU':joker.remaining?' • 1/1':' • KULLANILDI');
  for(const b of buttons){b.textContent=label;b.disabled=!ready;b.classList.toggle('armed',joker.armed)}
  $('jokerState').textContent=label;
  $('jokerQuestionUse').hidden=q?.state!=='answer';
 }
 function activate(){
  const t=now(),result=useJoker(joker,context(t));if(!result.ok)return false;
  if(result.kind==='lock')notify('Zincir Kilidi kuruldu. İlk çekilme engellenecek.');
  else if(result.kind==='time'){onTime(result.deadline);notify('+3 saniye.')}
  else{replayUntil=result.until;overlay.hidden=false;}
  refresh(t);return true;
 }
 function blockLoss(){const blocked=protectLoss(joker);if(blocked){notify('Zincir Kilidi çekilmeyi engelledi.');refresh(now())}return blocked}
 function capture(source,t){
  if(joker.type!=='replay'||!joker.remaining||!ctx||t-lastCapture<CONFIG.joker.captureIntervalMs)return;
  if(!source.width||!source.height)return;
  try{const scale=Math.min(1,CONFIG.joker.snapshotMaxWidth/source.width);canvas.width=Math.max(1,Math.round(source.width*scale));canvas.height=Math.max(1,Math.round(source.height*scale));ctx.drawImage(source,0,0,canvas.width,canvas.height);captured=true;lastCapture=t}catch{captured=false}
 }
 for(const b of buttons)b.onclick=activate;
 return {reset,refresh,activate,blockLoss,capture,clearQuestion,cancelReplay,isReplaying:()=>replayUntil>now(),get joker(){return {...joker}}};
}
