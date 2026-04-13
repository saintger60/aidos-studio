---
id: content-strategy
title: Content Strategy & UX Writing
triggers: [content strategy, ux writing, microcopy, voice tone, content design, writing]
domains: [ux, documentation]
taskTypes: [design, docs]
weight: 5
---

# Content Strategy & UX Writing Protocol

## Tone of Voice

Her proje icin `.devos/brand.json`'da tanimla:

```json
{
  "brand": {
    "name": "{{PROJECT_NAME}}",
    "voice": {
      "personality": ["Professional", "Friendly", "Clear"],
      "tone": "Warm but direct",
      "doNot": ["Use jargon", "Be condescending", "Use ALL CAPS"]
    }
  }
}
```

## UX Writing Standards

### Buton Metinleri
```
DOGRU (eylem odakli):
  "Kayit Ol", "Giris Yap", "Urun Ekle", "Degisiklikleri Kaydet"

YANLIS (belirsiz):
  "Gonder", "Tamam", "Devam", "Onayla"
  (ne gonderiliyor? neyi onayliyoruz?)

Kural: Buton metni soruya cevap vermeli
  "Ne yapilacak?" -> "Siparisi Tamamla" (not "Tamam")
```

### Error Mesajlari
```
Formul: [Ne oldu] + [Neden oldu (opsiyonel)] + [Ne yapilacak]

DOGRU:
  "Email adresi gecersiz. Lutfen gecerli bir email adresi girin."
  "Sifre en az 8 karakter olmali."
  "Baglanti kurulamadi. Internet baglantisinizi kontrol edip tekrar deneyin."

YANLIS:
  "Hata olustu" (ne hatasi?)
  "Error 500" (teknik detay)
  "Gecersiz giris" (ne gecersiz?)
  "Bir seyler ters gitti" (tek basina yetersiz — cozum onerisi ekle)
```

### Empty State Metinleri
```
Formul: [Baslik] + [Aciklama] + [CTA]

"Henuz urun eklemediniz"
"Ilk urunuzun ekleyerek maginazinizi hayata gecirin."
[Urun Ekle]
```

### Form Label'lari
```
- Kisa ve acik: "Email", "Sifre", "Telefon"
- Placeholder != label (placeholder kaybolur, label kalmali)
- Helper text: label altinda, gri, kurallar icin
  "Sifre" → helper: "En az 8 karakter, 1 buyuk harf, 1 rakam"
- Required: yildiz (*) ile isaretle, veya optional olani "Opsiyonel" yaz
```

### Confirmation Dialog Metinleri
```
Baslik: Eylemi belirt — "Urunu sil?"
Aciklama: Sonucu belirt — "Bu islem geri alinamaz. Urun ve tum verileri kalici olarak silinecek."
Butonlar: [Iptal] [Urunu Sil] (destructive buton kirmizi)
```

### Notification Metinleri
```
Success: "Urun basariyla eklendi"
Error: "Urun eklenemedi. Lutfen tekrar deneyin."
Info: "Yeni guncelleme mevcut"
Warning: "Hesabinizin suresi 3 gun icinde doluyor"
```

## Microcopy Checklist

Her sayfa icin:
- [ ] Page title acik ve anlamli
- [ ] Buton metinleri eylem odakli
- [ ] Error mesajlari cozum odakli
- [ ] Empty state'ler aksiyon onerili
- [ ] Loading mesajlari mevcut (uzun islemler icin)
- [ ] Success feedback mevcut
- [ ] Tooltip/helper text yeterli
- [ ] Placeholder'lar ornek veri iceriyor ("ornek@email.com")
- [ ] Tarihler locale-aware formatli
- [ ] Sayilar locale-aware formatli

## Claude Kurallari
1. UI text yazarken -> yukaridaki standartlara uy
2. Error mesaji -> DAIMA cozum onerisi icersin
3. Buton -> DAIMA eylem belirtsin ("Kaydet" degil "Degisiklikleri Kaydet")
4. Placeholder -> DAIMA ornek veri ("ornek@email.com", "+90 5XX XXX XX XX")
5. Tum UI text'leri -> i18n locale dosyasinda (hardcoded YASAK)
