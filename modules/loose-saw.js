import {CONFIG,R,MIN,EDGE} from '../config.js';
// Pure moving-anchor and contact rules; no rendering, DOM or local player privilege.
export function sweptDistance(p,a,b){
 const dx=b.x-a.x,dz=b.z-a.z,den=dx*dx+dz*dz,t=den?Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/den)):0;
 return Math.hypot(p.x-a.x-t*dx,p.z-a.z-t*dz);
}
export function createLooseSaw({clear,players,drag,hit,onStart=()=>{},onWarn=()=>{},onMove=()=>{},random=Math.random}){
 const c=CONFIG.looseSaw;
 let anchor={x:0,z:0},target=null,mode='docked',warningUntil=0;
 const contacts=new Map(),immune=new Map();
 const active=()=>mode!=='docked';
 function freeSegment(a,b){
  const n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/c.routeStep));
  for(let i=1;i<=n;i++){const t=i/n,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;if(Math.hypot(x,z)>c.travelRadius||!clear(x,z,c.bodyRadius))return false}
  return true
 }
 function choose(){
  const start=random()*Math.PI*2;
  for(const len of [c.legMax,(c.legMin+c.legMax)/2,c.legMin]){
   for(let i=0;i<c.directions;i++){const a=start+i*Math.PI*2/c.directions,p={x:anchor.x+Math.cos(a)*len,z:anchor.z+Math.sin(a)*len};if(freeSegment(anchor,p))return p}
  }
  const home={x:0,z:0};return Math.hypot(anchor.x,anchor.z)>1&&freeSegment(anchor,home)?home:null
 }
 function warn(now){target=choose();mode='warning';warningUntil=now+c.telegraphMs;if(target)onWarn({...anchor},{...target},warningUntil)}
 function start(now){if(active())return false;mode='warning';onStart(now);warn(now);return true}
 function contact(now,before,after,oldPlayers){
  const old=new Map(oldPlayers.map(p=>[p.id,p]));
  for(const p of players()){
   if(p.level<=0){contacts.delete(p.id);continue}
   const q=old.get(p.id)??p;
   // Relative sweep includes movement of both the saw and its tethered player.
   const a={x:before.x-q.x,z:before.z-q.z},b={x:after.x-p.x,z:after.z-p.z};
   const d=Math.hypot(b.x,b.z),touch=sweptDistance({x:0,z:0},a,b)<=c.hitRadius;
   if(touch&&!contacts.get(p.id)){
    contacts.set(p.id,true);
    if(now>=(immune.get(p.id)??-Infinity)){immune.set(p.id,now+c.immunityMs);hit(p.id,c.contactLoss)}
   }
   if(d>c.hitRadius+c.exitMargin)contacts.set(p.id,false);
  }
 }
 function tick(now,dt,elapsedSec){
  if(!active()){if(elapsedSec<c.startSec)return;start(now);return}
  if(mode==='warning'){
   if(now<warningUntil)return;
   if(!target){warn(now);return}
   mode='moving';onMove();
   // Starting movement on this frame would shorten the warning after a long pause.
   return
  }
  const before={...anchor},oldPlayers=players().map(p=>({...p})),dx=target.x-anchor.x,dz=target.z-anchor.z,d=Math.hypot(dx,dz),step=Math.min(d,Math.max(0,dt)*c.speed);
  if(d){anchor={x:anchor.x+dx/d*step,z:anchor.z+dz/d*step}}
  const delta={x:anchor.x-before.x,z:anchor.z-before.z};
  for(const p of oldPlayers){if(p.level<=0)continue;const r=Math.hypot(p.x-anchor.x,p.z-anchor.z)||1;
   const tension=Math.min(c.tensionSpeed*dt,Math.max(0,r-c.hitRadius+.15));
   drag(p.id,{x:p.x+delta.x*c.dragRatio-(p.x-anchor.x)/r*tension,z:p.z+delta.z*c.dragRatio-(p.z-anchor.z)/r*tension},delta)
  }
  contact(now,before,anchor,oldPlayers);
  if(step>=d-.00001)warn(now)
 }
 function reset(){anchor={x:0,z:0};target=null;mode='docked';warningUntil=0;contacts.clear();immune.clear()}
 return {start,tick,reset,get active(){return active()},get anchor(){return {...anchor}},get target(){return target?{...target}:null},get mode(){return mode},get warningUntil(){return warningUntil},immuneUntil:id=>immune.get(id)??0};
}
