import {CONFIG} from '../config.js';
import {REVEAL} from './story.js';
export function createStoryView({THREE,scene,mesh,boxGeo,$,story,player,isLiving,notify}){
 const objects=CONFIG.story.positions.map(([x,z],i)=>{const id='factory-'+(i+1),m=new THREE.MeshStandardMaterial({color:0xd8bf80,emissive:0x755522,emissiveIntensity:.3});const o=mesh(boxGeo,m,x,.18,z,scene,false);o.scale.set(.62,.08,.85);o.rotation.y=.3+i;return {id,o,x,z}});
 let near=null;
 function tick(){near=isLiving()?objects.find(n=>!story.has(n.id)&&Math.hypot(player.position.x-n.x,player.position.z-n.z)<=CONFIG.story.pickupDistance):null;for(const n of objects)n.o.visible=!story.has(n.id);$('noteCollect').hidden=!near;$('noteCount').textContent='Notlar '+story.notes.length+'/12'}
 function journal(){const list=$('journalList');list.replaceChildren();for(const n of story.notes){const p=document.createElement('p');p.textContent=n.title+' — '+n.text;list.append(p)}$('journalReveal').textContent=story.complete?REVEAL:'Oyun Ustası’nın kimliği için 12 not gerekli.';$('journalSave').textContent=story.saved?'Tarayıcıya kaydedildi.':'Tarayıcı depolaması kullanılamıyor; ilerleme yalnız bu oturumda.';$('journal').hidden=false}
 $('noteCollect').onclick=()=>{if(near&&isLiving()&&Math.hypot(player.position.x-near.x,player.position.z-near.z)<=CONFIG.story.pickupDistance&&story.collect(near.id)){notify('Gizli not bulundu.');tick();journal()}};
 $('journalOpen').onclick=journal;$('journalMenu').onclick=journal;$('journalClose').onclick=()=>{$('journal').hidden=true};
 return {tick,journal,close:()=>{$('journal').hidden=true}};
}
