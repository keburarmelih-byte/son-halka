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
