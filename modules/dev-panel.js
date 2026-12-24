import {CONFIG} from '../config.js';
export function createDevController(api,registry){
 const fixture={vote:false,traitor:false,notes:0};
 const reset=()=>{fixture.vote=false;fixture.traitor=false;fixture.notes=0};
 const action=id=>{
  if(!api.snapshot().active&&id!=='notes')return 'Önce bir maç başlat.';
  if(id==='jump'){const msg=api.jump(CONFIG.dev.jumpSec);if(msg!==true)return msg;registry.dispatch('looseSaw','testJump',{seconds:CONFIG.dev.jumpSec});return 'Maç saati 13:00. Testere alarmı ve yön uyarısı başladı.'}
  if(id==='last')return api.last();
  if(id==='lose')return api.lose();
  if(id==='sawContact')return api.sawContact();
  if(id==='giftNear')return api.sacrificeTest('near');
  if(id==='giftRescue')return api.sacrificeTest('rescue');
  if(id==='giftReturn')return api.sacrificeTest('reciprocal');
  if(id==='eliminate')return api.eliminate();
  if(id==='vote'){const r=registry.dispatch('ghostVote','testVote',{});if(r.handled)return r.result?'Hayalet oylaması başladı. Yalnız elenenler oy verebilir.':'Hayalet oylaması zaten açık.';fixture.vote=true;return 'Test oylaması isteği kaydedildi. Ö4/Ö5 henüz etkin değil.'}
  if(id==='traitVote'){return registry.dispatch('traitor','testVote',{}).result?'Hain oylaması tetiklendi.':'Hain oylaması zaten açık veya iptal edilmiş.'}
  if(id==='traitor'){if(registry.dispatch('traitor','testAssign',{player:'local'}).handled)return 'Hain senaryosu tetiklendi.';fixture.traitor=true;return 'Test oyuncusu hain olarak işaretlendi. Ö5 henüz etkin değil.'}
  if(id==='notes'){if(registry.dispatch('story','testGrantAll',{}).handled)return '12 test notu ve hikâye finali açıldı. Normal kayıt ayrı.';fixture.notes=CONFIG.story.totalNotes;return '12/12 test notu verildi. Gerçek tarayıcı ilerlemesi değiştirilmedi.'}
  throw new Error('Unknown test command: '+id);
 };
 return {action,reset,fixture,snapshot:()=>({...fixture,...api.snapshot()})};
}
export function installDevPanel(api,registry){
 const controller=createDevController(api,registry);
 if(new URLSearchParams(location.search).get(CONFIG.dev.queryKey)!==CONFIG.dev.queryValue)return {reset(){},tick(){}};
 const root=document.createElement('aside');root.id='developerPanel';root.innerHTML='<button id="devToggle" type="button" aria-expanded="false">⚙ TEST</button><section id="devBody" hidden><strong>GELİŞTİRİCİ MODU / 3.6</strong><div id="devStatus" aria-live="polite"></div><div id="devButtons"></div><p id="devResult" role="status">Sadece test oturumu. Ö1–Ö6 sırayla eklenecek.</p></section>';document.body.append(root);
 const q=id=>root.querySelector('#'+id),body=q('devBody');
 q('devToggle').onclick=()=>{body.hidden=!body.hidden;q('devToggle').setAttribute('aria-expanded',String(!body.hidden))};
 for(const [id,label] of [['jump','13. dakikaya atla'],['vote','Oylama başlat'],['last','Beni son kademeye düşür'],['traitor','Beni hain yap'],['traitVote','Hain oylaması başlat'],['eliminate','Beni ele'],['notes','Tüm notları ver'],['lose','1 halka kaybettir'],['giftNear','Yakın bot son halka'],['giftRescue','Bot beni kurtarsın'],['giftReturn','Kurtarıcı son halka'],['sawContact','Testere temas testi']]){
 const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.command=id;b.onclick=()=>{q('devResult').textContent=controller.action(id);tick(performance.now(),true)};q('devButtons').append(b);}
 let last=0;
 function tick(now,force=false){if(body.hidden&&!force)return;if(!force&&now-last<250)return;last=now;const s=controller.snapshot();const sec=Math.floor(s.seconds||0);q('devStatus').textContent=(s.active?'Maç aktif':'Maç kapalı')+' • '+Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')+' • Halka '+s.level+' • Oy '+(s.vote?'test':'—')+' • Hain '+(s.traitor?'test':'—')+' • Not '+s.notes+'/12'+(s.saw?' • Testere '+s.saw+' • Koruma '+Math.ceil(s.immunity/1000)+' sn':'')+(s.joker?' • Joker '+(s.joker.armed?'kurulu':s.joker.remaining?'hazır':'bitti'):'');for(const b of q('devButtons').children)b.disabled=!s.active&&b.dataset.command!=='notes';}
 return {tick,reset(){controller.reset();q('devResult').textContent='Test senaryosu sıfırlandı.';tick(performance.now(),true)}};
}
