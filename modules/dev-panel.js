import {CONFIG} from '../config.js';
export function installDevPanel(api){
 if(new URLSearchParams(location.search).get(CONFIG.dev.queryKey)!==CONFIG.dev.queryValue)return {reset(){},tick(){}};
 const root=document.createElement('aside');root.id='developerPanel';root.innerHTML='<button id="devToggle" type="button">⚙ TEST</button><section id="devBody" hidden><strong>GELİŞTİRİCİ MODU / 4.0</strong><div id="devStatus"></div><div id="devButtons"></div><p id="devResult" role="status">Test oturumu.</p></section>';document.body.append(root);
 const q=id=>root.querySelector('#'+id),body=q('devBody');q('devToggle').onclick=()=>{body.hidden=!body.hidden};
 const commands=[['Son Kilit testi',api.finalTest],['13. dakikaya atla',()=>api.jump(CONFIG.dev.jumpSec)],['Beni son halkaya düşür',api.last],['Beni ele',api.eliminate],['1 halka kaybettir',api.lose],['Yakın bot son halka',()=>api.sacrificeTest('near')],['Bot beni kurtarsın',()=>api.sacrificeTest('rescue')],['Testere temas testi',api.sawContact]];
 for(const [label,fn] of commands){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>{q('devResult').textContent=api.snapshot().active?String(fn()):'Önce maç başlat.';tick(performance.now(),true)};q('devButtons').append(b)}
 let last=0;function tick(now,force=false){if(body.hidden&&!force||!force&&now-last<250)return;last=now;const s=api.snapshot();q('devStatus').textContent='Halka '+s.level+' · Testere '+s.saw+' · Koruma '+Math.ceil(s.immunity/1000)+' sn';for(const b of q('devButtons').children)b.disabled=!s.active}
 return {tick,reset(){q('devResult').textContent='Yeni test maçı.';tick(performance.now(),true)}};
}
