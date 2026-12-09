# ☕ OzCafe — 2.5D İstanbul Kıraathanesi & Kafe İmparatorluğu

[![OzCafe CI & Deploy](https://github.com/osmanuguz/OzCafe_Game_Web/actions/workflows/ci.yml/badge.svg)](https://github.com/osmanuguz/OzCafe_Game_Web/actions/workflows/ci.yml)
![HTML5 Canvas](https://img.shields.io/badge/HTML5_Canvas-60_FPS-E34F26?logo=html5&logoColor=white)
![JavaScript](https://img.shields.io/badge/ES_Modules-Vanilla_JS-F7DF1E?logo=javascript&logoColor=black)
![Vitest](https://img.shields.io/badge/Vitest-Tested-6E9F18?logo=vitest&logoColor=white)

> 🎮 **Canlı Oyna (GitHub Pages):** https://osmanuguz.github.io/OzCafe_Game_Web/

Hiçbir oyun motoru kullanmadan saf **JavaScript (ES Modules)** ve **HTML5 Canvas** ile 60 FPS çalışan, 2.5D izometrik İstanbul mahallesi & kıraathane simülasyonu.

## ✨ Öne Çıkan Özellikler
- **60 FPS Prosedürel 2.5D Motor:** `requestAnimationFrame` + `dt` (delta-time) döngüsü, prosedürel ahşap/mermer/kaldırım dokuları (`js/textures.js`) ve 5 kademeli mekan genişletme.
- **4 Oynanabilir Mini Oyun:** 4 Kişilik Okey, Pişti, UNO ve Tavla (turnuva bahisli).
- **Canlı Atmosfer:** Müzik kutusu + müşteri şarkı talepleri, hava durumu döngüsü, Derbi Günü etkinliği, Tekir kedi ve Eşya Taşıma/Düzenleme modu.
- **Başarımlar, Rekorlar & JSON Yedekleme:** Saf, DOM'dan bağımsız test edilebilir `js/progression.js` modülü + **Vitest** birim testleri + otomatik **GitHub Pages CI/CD**.

## 🚀 Çalıştırma & Test

```bash
npm install
npm test     # Vitest birim testleri
```
Tarayıcıda açmak için `index.html` dosyasını herhangi bir yerel HTTP sunucusuyla (ör. `npx serve .`) başlatabilirsiniz.
