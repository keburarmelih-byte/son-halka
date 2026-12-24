import {CONFIG} from '../config.js';
export const NOTES=Object.freeze([
 {id:'factory-1',title:'Vardiya 03',text:'Presler durmadı. Usta, kilitlerin bizi koruduğunu söylüyordu. Bugün ilk kez zincirin öbür ucunda bir insan olmadığını gördüm.'},
 {id:'factory-2',title:'Kayıt 17',text:'Deneyin amacı kaçışı ölçmek değil. Birinin diğerine halka verip vermediğini ölçüyorlar. Fedakârlık bir hata sayılıyor.'},
 {id:'factory-3',title:'Operatörün sesi',text:'Kontrol odasında kimse yok. Hoparlördeki ses benim. Ama bu cümleyi henüz söylemedim.'},
 {id:'forest-1',title:'Kökler',text:'Ağaçların altındaki kablolar fabrikaya dönüyor.'},{id:'forest-2',title:'Fener',text:'Her fener bir önceki denekten kalan anıyı taşıyor.'},{id:'forest-3',title:'İz',text:'Kaçış yolu dışarı değil, bir sonraki hafızaya açılıyor.'},
 {id:'mansion-1',title:'Portre',text:'Duvardaki yüzlerin hepsi aynı kişinin farklı yaşları.'},{id:'mansion-2',title:'Saat',text:'Durmuş saat, ilk gönüllü bağışın gerçekleştiği anı gösteriyor.'},{id:'mansion-3',title:'Mektup',text:'Kendime yazdım: Birini kurtarırsan sistem seni hatırlar.'},
 {id:'fairground-1',title:'Bilet',text:'Giriş bileti çıkış biletiyle aynı numarayı taşıyor.'},{id:'fairground-2',title:'Ayna',text:'Aynanın arkasında kontrol paneli var. Şifre bir isim değil, bir seçim.'},{id:'fairground-3',title:'Son halka',text:'Son kayıt: Usta insanları sınamıyor. Kendi kararını değiştirecek birini arıyor.'}
].map(Object.freeze));
export const REVEAL='Oyun Ustası sensin: önceki döngüde hayatta kalmak için arkadaşlarını terk eden oyuncunun hafızasından üretilmiş bir kopya. Testere bir ceza değil, o kararın tekrarını engellemek için kurulmuş bir deney. Son halka, kendi geçmişine bağlı zincir. Bu defa bir başkasını kurtarırsan döngüyü kırabilirsin.';
export function createStory(storage,key=CONFIG.story.storageKey){
 let ids=new Set(),saved=true;try{const raw=storage.getItem(key);if(raw)ids=new Set(JSON.parse(raw).filter(id=>NOTES.some(n=>n.id===id)))}catch{saved=false}
 function persist(){try{storage.setItem(key,JSON.stringify([...ids]));saved=true}catch{saved=false}}
 function collect(id){if(ids.has(id)||!NOTES.some(n=>n.id===id))return false;ids.add(id);persist();return true}
 return {collect,has:id=>ids.has(id),grantAll(){for(const n of NOTES)ids.add(n.id);persist()},get notes(){return NOTES.filter(n=>ids.has(n.id))},get complete(){return ids.size===CONFIG.story.totalNotes},get saved(){return saved}};
}
