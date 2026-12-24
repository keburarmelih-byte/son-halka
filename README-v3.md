# SON HALKA 3.0 — Teslim 1
Mevcut Paslı Fabrika oyununu çalıştır: https://son-halka.onrender.com/
Geliştirici modu: https://son-halka.onrender.com/?dev=1
Yerelde HTTP sunucusu: `python -m http.server 8000`; ardından http://localhost:8000/?dev=1
Three.js CDN üzerinden yüklenir. Bu teslim botlu yerel maçtır. Sunucu otoritesi ve altı oyun özelliği sonraki teslimlerde ayrı modüllerle eklenir.

## Modüller
- config.js: oyun süreleri, hareket, zincir, görev ve v3 mekanik ayarları.
- game.js: mevcut döngü, HUD, maç yönetimi ve sistemler arası bağlantı.
- modules/factory.js: sahne, pres, elektrik kesintisi.
- modules/navigation.js: hareket sınırları ve A*.
- modules/pull-effects.js: zincir efekti, ses, kamera.
- modules/bots.js: bot hareketleri ve cevap davranışı.
- modules/question-scene.js: gözlem sahnesi üretimi.
- modules/feature-registry.js: her yeni özellik için kayıt ve komut sınırı.
- modules/dev-panel.js: yalnız ?dev=1 ile açılan test paneli.
- style.css: arayüz ve test paneli.

## Test
1. Normal adreste TEST görünmez.
2. Dev adreste TEST açılır, maç başlatılır.
3. 13. dakikaya atla: geçen süre 13:00, kalan yaklaşık 1:00 (hızlı modda 12 gerçek saniye).
4. Son kademe: 1/5, hareket alanı 9 m, çekilme efekti.
5. Beni ele: mevcut eleme ekranı açılır.
6. Oylama, hain, not: ayrı test fixture durumları gösterilir. Henüz gerçek özellik değildir; gerçek hikâye ilerlemesi yazılmaz.
7. Yeni maç: fixture sıfırlanır.
8. Normal maçta soru, botlar, hareket, pres ve ses/ekran ayarlarını tekrar dene.

Ö1–Ö6 bu teslimde uygulanmadı. Normal maçın ağ bağlantısı yoktur. Çevrim içi modda geliştirici komutları sunucu tarafından yetkilendirilmelidir; bu yerel panel ağ komutları üretmez.

## Teslim 2 — Ö1 Joker
- Maç menüsünde Tekrar Bak / Zincir Kilidi / Ek Süre seçilir. Maç boyunca yalnız bir kez.
- Tekrar Bak: gözlem sırasında çizilmiş son ekran karesi, sadece yerel oyuncuya 1 sn gösterilir. Cevap süresi akmaya devam eder; 1 sn'den az kaldığında kullanılamaz. Cevaplar yeniden açılınca seçilebilir.
- Zincir Kilidi: normal oyun sırasında veya soruda kurulur; ilk geçerli halka kaybını engeller. Test panelindeki zorunlu son kademe/eleme komutları jokeri atlar; '1 halka kaybettir' normal ceza yolunu kullanır.
- Ek Süre: aktif cevap son tarihini 3000 ms uzatır. İkinci kez basılamaz.
- Botlar üç tip arasında dağıtılır; belirsiz cevaplarda tekrar bakma ve ek süre, ilk cezada kilit kullanabilirler. Botlar olasılıksal hafıza modeli kullanır.
- Joker çekirdeği DOM bağımsızdır. Bu sürüm yerel bot maçıdır, sunucu otoritesi henüz uygulanmamıştır.
### Ö1 test
1. Hızlı maçta Tekrar Bak seç. Gözlem sonrası cevapta jokeri aç; 1 sn sonra kapanır, ikinci kullanım engellenir.
2. Yeni maçta Zincir Kilidi seç, kur. Geliştirici modunda iki defa '1 halka kaybettir': ilki 5/5, ikincisi 4/5 olmalı.
3. Yeni maçta Ek Süre seç; aktif sorunun sayacı 3 sn artmalı, ikinci basış artış yapmamalı.
4. Maç yenilenince yeni seçilen joker tek kullanımlık olarak sıfırlanır.

## Teslim 3 — Ö2 Fedakârlık
- Son halkaya inen kişinin çekilmesi tamamlandığında, 5 m içinde uygun bağışçılara 10 saniyelik teklif açılır. Mesafe teklif anında ölçülür; bağışçı daha sonra hareket edebilir. Tek halkalı veya hakkını harcamış kişi veremez. İlk kabul diğer teklifleri kapatır.
- Bağışçı 1 halka kaybeder, alan 1 kazanır ve dışarı doğru hareket eder. Gönüllü bağış ceza değildir, Zincir Kilidi bunu engellemez veya tüketilmez. İki konum önceden doğrulanır.
- Kurtarıcı son halkaya geldiğinde kurtardığı kişiye mesafesiz teklif gider. Uygunken reddeden veya süreyi geçiren Nankör unvanını alır. Başka biri kurtarırsa teklif iptal edilir. Fedakâr ve Nankör maçlık unvanlardır.
- Botlar aynı kurallarla bağış yapabilir veya reddedebilir. Gerçek çok oyunculu sunucu henüz yoktur.
### Ö2 test
1. Dev modunda yeni maç, TEST > Yakın bot son halka. TEST panelini kapat, Kademe Ver. Sen 5→4, bot 1→2. Tekrar bağış yok.
2. Yeni maç, TEST > Bot beni kurtarsın. Sen 1→2. TEST > Kurtarıcı son halka. TEST panelini kapat; mesafe 5 m'den fazla olmasına rağmen teklif görünür. Kabul et veya reddet; yeni maçta diğerini dene.
3. Reddet ya da 10 sn bekle: Nankör. Kabul: Fedakâr. Joker kilidi gönüllü bağışta tüketilmez.
4. Normal maçta soru, pres, joker ve bot hareketleri tekrar denenmeli.

## Teslim 4 — Ö3 Kopan Testere
- 13:00'da alarm, 1 saniye kırmızı yön çizgisi; ardından testere hareket eder. Her yeni rota öncesi aynı uyarı verilir. Rotalar fabrika engellerine göre seçilir.
- Son dakika, fiziksel kaçışa ayrılır: devam eden soru/pres cezasız iptal edilir, yeni soru açılmaz. Hızlı testte oyun saati 5 kat hızlı, alarm/uyarı/dokunulmazlık gerçek saniye cinsindendir.
- Tüm yaşayan oyuncular hareketli ortak zincir merkezine bağlıdır. Testere hareket ederken sürüklenirler; yürüyerek direnebilirler. Mini harita ve hareket alanı merkeze göre güncellenir. Tek temas 1 halka, 3 sn dokunulmazlık; sürekli temas tekrar cezalandırılmaz. Yeniden ceza için ayrılma ve dokunulmazlığın bitmesi gerekir. Zincir Kilidi ilk cezayı engeller.
- Dev TEST > 13. dakikaya atla; çizgi, alarm, sürüklenme, mini harita ve botları izle. TEST > Testere temas testi, oyuncuyu testerenin temas alanına koyar; hareket başladığında halka azalmasını ve 3 sn korumayı izle. Yeni maçla merkez ve dokunulmazlık sıfırlanır.
- Yerel bot maçıdır. Çok oyunculu sunucu henüz yoktur.

## Ö4
Elendikten sonra maç sürer; yalnız hayaletler hayaletleri görür. 120 oyun saniyesinde bir 15 gerçek saniyelik oy, kazanan fabrika olayı 9 saniye uygulanır. Test: Beni ele > Oylama başlat > bir olay seç. Botlar ve oylamasız rastgele seçim desteklenir.

## Ö5
Rastgele hain, yakın numaralı kutuları üç kez renklendirir. Yalnız kesintisiz 2 saniye görünmüş değişiklik sorulabilir. 4/9. dakika isteğe bağlı oylama; ceza ve güç kaybı, beraberlikte ceza yok. Yerel bot simülasyonunda rol kullanıcıya özel UI ile gösterilir; gerçek cihazlar arası gizlilik sunucu altyapısı gerektirir. TEST: Beni hain yap, kutuya yaklaş, rengi değiştir; Hain oylaması başlat.

## Ö6
Fabrikada üç fiziksel not. Yaklaş, Notu al, Arşiv'den oku; yerel depolamada saklanır, anahtar parçası değildir. Diğer üç harita için dokuz not metni hazırlanmıştır fakat haritalar henüz eklenmedi. 12 notta final açıklaması görünür. TEST > Tüm notları ver, ayrı test kaydında 12 notu açar; normal ilerlemeyi değiştirmez. Botlar kendi maçlık notlarını toplayabilir. Test: normal modda not alıp sayfayı yenile; dev modunda tüm notları aç ve arşivi kontrol et.

### Birleşik sürüm düzeltmesi
13. dakika test sıçramasında geçmiş oylamalar açılmaz. Normal zamanında açılan oylamalar gerçek süreleriyle devam eder. Hain oylamasında bot cevapları iptal edilir. 13. dakika sonrası sabotaj kapatılır.
