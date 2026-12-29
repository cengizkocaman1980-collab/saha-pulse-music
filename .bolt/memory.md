# Project memory

## Product intent & audience

- Müzik çalar (music player) uygulaması — Vite + React.
- Hedef: gerçek ses işleme sunan, mobil dostu bir oynatıcı; kullanıcılar ses kalitesini özelleştirebilmeli ve uyku zamanlayıcısı gibi pratik özellikler kullanabilmeli.
- Türkçe konuşan bir kitle için geliştiriliyor; arayüz metinleri Türkçe.

## Brand personality & voice

- Şık, modern ve üretim kalitesinde bir medya uygulaması hissi.
- Kullanıcıya seslenen açıklamalar: samimi, kısa, "siz" hitabı.

## Visual design & UX direction

- Mobil tarzı etkileşim: tam ekran oynatıcıda alttan kayan (bottom sheet) paneller; ekolayzır ve uyku zamanlayıcısı bu deseni kullanıyor.
- Ekolayzır paneli: 5 bantlı dikey kaydırıcılar (60 Hz, 230 Hz, 1K, 3.6K, 14K), yatay kaydırılabilir hazır ayar çipleri, üstte açma/kapama ve "Sıfırla" düğmeleri; elle değişiklikte "Özel" durum göstergesi, aktif hazır ayar vurgusu.
- Uyku zamanlayıcısı paneli: süre seçenekleri (5, 10, 15, 30, 45, 60, 90 dk), "Çalan şarkı bitince dur" alternatifi, aktif geri sayım ve "İptal Et"; tam ekran oynatıcıda ses düzeyi çubuğu yanında saat (clock) simgeli düğme, aktifken simge yeşile döner.
- Tailwind ile stil; ikonlar lucide-react (kullanıcı talimatı gereği ekstra UI paketi kurulmaz).

## Decisions, constraints & rationale

- Ekolayzır Web Audio API ile gerçek ses işleme olarak uygulandı (5 BiquadFilter bandı, ±12 dB); bypass durumunda filtre zinciri atlanır, değişiklikler anında uygulanır.
- 8 hazır ayar: Düz, Bas, Vokal, Rock, Pop, Jazz, Klasik, Elektronik.
- Ekolayzır ayarları localStorage ile cihazda kalıcı saklanıyor.
- Uyku zamanlayıcısı: süre dolunca müzik duraklatılır (uygulama kapanmaz); "şarkı bitince dur" seçeneği sonraki şarkıya geçmeden çalmayı durdurur; kilit ekranı/arka plan senaryolarıyla uyumlu olacak şekilde zamanlama doğru şekilde işlenir.
- Tekrarlanan (duplicated) oynatıcı arayüzü kaldırıldı — tek kaynak kullanılıyor.

## Open questions & assumptions

- Kullanıcının ekolayzır farkını duyabilmesi için kulaklıkla test etmesi gerektiği varsayılıyor.
- Zamanlayıcı süresinin listede gösterilmesi veya titreşim/bildirim eklenip eklenmeyeceği açık.
- Gelecekte 10 bantlı ekolayzır veya bant başına görselleştirici istenip istenmeyeceği belirsiz.
- Ayarların cihazlar arası senkronizasyonu yok; yalnızca yerel saklama.