# 🛠️ Word Archer: Geliştirici Rehberi

> Oyunu tanıtan sade anlatım ana [README](../README.md) dosyasında. Bu sayfa kurulum, yayına alma ve kod yapısı içindir.
>
> **Canlı sürüm:** [wordarcher.vercel.app](https://wordarcher.vercel.app) · **Yapımcı:** [Asil Türkmen](https://asilturkmen.com)

![Word Archer](../public/og.jpg)

React arayüzü, three.js sahnesi ve ikisinden de bağımsız bir oyun motoru. Bütün 3B modeller Blender'da **kodla** kurulur, bütün sesler tarayıcıda üretilir; depoda dışarıdan alınmış model, doku ya da ses yoktur.

## Hızlı başlangıç

```bash
npm install
npm run dev       # http://localhost:3000
npm test          # birim testleri (Vitest)
npm run build     # yayına hazır dosyalar -> dist/
npm run preview   # derlenmiş sürümü yerelde dene
```

Node 18 veya üstü gerekir. Oyuncu ilk açılışta yaklaşık 2 MB indirir (modeller 1,7 MB, kod 0,3 MB sıkıştırılmış).

## Kod haritası

```
src/
  game/          oyunun kendisi: saf JS, ekran bilmez, test edilir
    engine.js      harf -> yay, kelime -> ok; kombo, can, dalga, tılsım, puan
    typing.js      harf eşleme ve hedef seçimi (Türkçe büyük/küçük harf, karakter esnekliği)
    roster.js      kim, hangi sırayla, hangi kelimeyle gelir (tohumlu: aynı tohum aynı tur)
    kinds.js       DENGE: düşman canları ve hızları, tılsımların gücü, dalga boyu
  world/         three.js sahnesi: motorun olaylarını dinler, görselleştirir
    index.js       World: döngü, kamera, kalite düzeyleri, olay -> görüntü eşlemesi
    archer.js      okçunun duruşu ve yay gerişi (rig.js: ters kinematik, cloth.js: pelerin)
    enemies.js     düşmanların yürüyüşü, vuruluşu, ölümü
    env.js         vadi, bitki örtüsü, gökyüzü, gün döngüsü
    arrows.js      oklar ve izleri · fx.js: kıymıklar, toz, halkalar, uçuşan harfler
    labels.js      kelime levhaları (DOM; üst üste binmesin diye dizilir)
    materials.js   gölgelendiriciler · post.js: parlama ve renk ayarı
    assets.js      model yükleyici
  screens/       Menü, Oyun göstergesi, Sonuç, Sıralama, Profil, Ayarlar, Yardım
  components/    çini düğmeler ve paneller, simgeler, grafik, tuş haritası
  lib/           kelime karışımı, kayıt (localStorage), nişanlar, ses, çevrim içi tablo
  data/          kelime listeleri (her dilde 700+)
  i18n.js        TR / EN metinler
tools/           Blender betikleri, model sıkıştırma, denge simülasyonu, geliştirici sahnesi
tests/           Vitest birim testleri
```

**Akış:** `GameScreen` bir `Game` kurar ve `world.setGame(game)` der. World her karede `game.update(ms)` çağırır; motor `shoot`, `hit`, `kill`, `wave` gibi olaylar yayar; sahne, ses ve gösterge bunları dinler. Motor hiçbirini tanımaz.

**Kalite:** Otomatik ayarda kare süresi uzarsa oyun Yüksek → Orta → Düşük kademelerine kendiliğinden iner. Kademeler `world/index.js` içindeki `QUALITY` tablosunda.

## Dengeyi değiştirmek

Sayıların hepsi `src/game/kinds.js` içinde. Değiştirdikten sonra farklı hızda yazan oyuncuları oynat:

```bash
node tools/balance.mjs    # 20-140 kelime/dk için ulaşılan dalga, puan, sızan düşman
```

Puan hesabını değiştirirsen `engine.js` içindeki `RULES` sayısını artır. Kayıtlar bu sayıyla saklanır, eski puanlar yeni tabloya karışmaz.

## Modeller

Modeller `tools/blender/*.py` betikleriyle üretilir (Blender 5.x, arayüz açılmaz):

```bash
cd tools/blender
blender -b --factory-startup --python archer.py     # ham dosya -> tools/blender/out/ (git'e girmez)
cd ../..
npm run models                                      # sıkıştırıp public/models/ içine koyar
npm run models -- archer                            # yalnız biri
```

- `wa_lib.py` ortak yapı taşlarıdır: kesit ören gövdeler, tutamlar, kemik ağırlıkları, ışınla hesaplanan gölge.
- `WA_PREVIEW=klasör` ortam değişkeni verilirse betik önizleme resmi de basar.
- Doku yok: renk ve gölge tepe noktalarında durur. `glow` adlı malzeme ışık yayan parçadır.
- `valley.py` ayrıca `valley.json` yazar: zemin yüksekliği ve patika. Düşmanlar bununla yürür.

**Yeni düşman eklemek için:** betiğini yaz ve modeli üret → `game/kinds.js` içinde can, hız, kelime ağırlığı ve Dalgalar'da ne zaman geleceği (`kindWeights`) → süreli modlar için `game/roster.js` → `world/enemies.js` içinde yürüyüşü → `world/assets.js` dosya listesi → `i18n.js` içinde `f_<ad>` ve `f_<ad>_d`.

## Geliştirici sahnesi

`npm run dev` açıkken arayüzsüz sahne:

| Adres | Ne gösterir? |
|---|---|
| `/tools/dev/scene.html?bot=70` | 70 kelime/dk yazan bot kendi kendine oynar |
| `/tools/dev/scene.html?view=menu&tod=1.2` | Menü kadrajı, seçilen saatte (0 altın saat, 1 gün batımı, 3 gece, 4 şafak) |
| `/tools/dev/scene.html?line=1` | Bütün düşmanlar yan yana |

Yardım ekranındaki portreler bu sahneden çekilir: `py -3 tools/dev/portraits.py` (Playwright ve Pillow ister).

## Yayına alma

Canlı sürüm Vercel'de. Proje bu depoya bağlı: `main`'e giden her push yayına çıkar, öbür dallar önizleme alır.

Başka bir yere kurmak istersen: `npm run build` sonrasında `dist/` klasörü tamamen statiktir; herhangi bir statik barındırıcıda çalışır. `base: './'` kullanıldığı için alt dizinde de sorunsuz açılır.

| Seçenek | Adımlar |
|---|---|
| **Netlify** | En hızlısı: `npm run build` → [app.netlify.com/drop](https://app.netlify.com/drop) sayfasına `dist/` klasörünü sürükle. Repo bağlarsan `netlify.toml` hazır. |
| **Vercel** | Repo'yu içe aktar. `vercel.json` hazır, ek ayar gerekmez. |
| **GitHub Pages** | Repo → Settings → Pages → Source: **GitHub Actions**. Sonra `main`'e her push'ta [`deploy-pages.yml`](../.github/workflows/deploy-pages.yml) siteyi yayınlar. |

> **Alan adı değişirse** `index.html` içindeki `https://wordarcher.vercel.app` adreslerini güncelle. Paylaşım görseli ve arama motoru bilgisi bunları kullanır, çoğu platform göreli yolu kabul etmez.

## Opsiyonel: Global sıralama (Supabase)

Env değişkenleri tanımlı değilse oyun **tamamen yerel** çalışır: rekorlar tarayıcıda saklanır, "Global" sekmesi görünmez.

1. [supabase.com](https://supabase.com) üzerinde ücretsiz bir proje aç.
2. **SQL Editor**'de [`supabase/schema.sql`](../supabase/schema.sql) dosyasını çalıştır. Tablo, kısıtlar, RLS ve `top_scores` fonksiyonu oluşur.
3. **Project Settings → API** sayfasından URL'yi ve `anon` anahtarını al.
   - Yerelde: `.env.example` dosyasını `.env` olarak kopyala ve doldur.
   - Netlify/Vercel'de: aynı iki değişkeni ortam değişkeni olarak ekle.
   - GitHub Pages'te: Settings → Secrets and variables → Actions → **Variables** altına ekle.

```
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
```

**2. sürümden geçiyorsan** iki şey yap:

- `schema.sql` dosyasını SQL Editor'de bir kez daha çalıştır. Puanlar büyüdüğü için tablo sınırlarını genişletir, kayıtları silmez. Çalıştırmazsan oyun bozulmaz ama 200.000 üstü puanlar 200.000 olarak kaydedilir.
- `src/lib/online.js` içindeki `SEASON` tarihini yayına aldığın güne çek. Eski kurallarla yapılmış puanlar bu tarihten önce kaldığı için tabloda görünmez.

> ⚠️ **Bilinen sınırlama:** Global sıralamada hesap sistemi yok; takma ad ile gönderilir. Sunucu makul olmayan değerleri (250 kelime/dk üstü vb.) reddeder ve her oyuncunun yalnızca en iyi skorunu gösterir. Ancak isteyen biri API'ye elle sahte skor gönderebilir. Hobi projesi için yeterli; ciddi rekabet istenirse Supabase Auth ve sunucu tarafı doğrulama eklenmeli.

## Lisanslar

- **3B modeller, sesler, arayüz çizimleri:** bu depodaki kodla üretilir.
- **Yazı tipleri:** [Kufam](https://github.com/originaltype/kufam) ve [Atkinson Hyperlegible Next](https://github.com/googlefonts/atkinson-hyperlegible-next) (SIL OFL). Fontsource paketleriyle gelir, dış sunucuya istek atılmaz.
- **Kütüphaneler:** React ve three.js (MIT).
- **Eski 2B sürümün görselleri** (`public/sprites`) artık kullanılmıyor. Depoda durdukları sürece: okçu [CraftPix.net](https://craftpix.net) (ham dosyaların yeniden dağıtımı yasak), goblin [LuizMelo](https://luizmelo.itch.io/monsters-creatures-fantasy) (CC0), iskeletler [MonoPixelArt](https://monopixelart.itch.io/skeletons-pack) (yeniden dağıtım ve satış yasak).
