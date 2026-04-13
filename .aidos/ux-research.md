---
id: ux-research
title: UX Research Protocol
triggers: [ux research, usability test, user study, research method, qualitative, quantitative]
domains: [ux]
taskTypes: [discovery]
weight: 5
---

# UX Research Protocol

## Persona Tanimlama

Her projede en az 1 persona ZORUNLU. plan.json'a eklenir:

```json
{
  "personas": [
    {
      "name": "Ayse",
      "role": "Ciftci",
      "age": 35,
      "techLevel": "basic",
      "goals": ["Urunlerini satmak", "Fiyat takibi"],
      "frustrations": ["Karmasik arayuzler", "Yavas yuklenen sayfalar"],
      "devices": ["Android telefon (orta segment)", "Tablet"],
      "context": "Tarlada, gunes altinda, tek elle kullanim"
    }
  ]
}
```

## User Journey Map

Her ana ozellik icin kullanici yolculugu tanimla:

```
Adim          Eylem              Duygu        Firsat
─────         ─────              ─────        ─────
Kesfetme      Google'da arar     Merakli      SEO + landing page
Kayit         Form doldurur      Tereddutlu   Minimal form, social login
Onboarding    Ilk adimlari atar  Kayip        Progressive disclosure
Ilk Deger     Core ozellik kullanir  Mutlu    Aha moment'i hizlandir
Sadakat       Duzenli kullanim   Aliskin      Bildirim + engagement
Paylasim      Baskasina onerir   Gurur        Referral mekanizmasi
```

## Kullanilabilirlik Ilkeleri

### Nielsen's 10 Heuristic
```
1. System status visibility    → Loading state, progress bar
2. Match real world            → Kullanicinin dilini kullan, teknik jargon YASAK
3. User control & freedom      → Geri al, iptal, undo DAIMA mevcut
4. Consistency & standards     → Ayni islem her yerde ayni sekilde
5. Error prevention            → Onleme > duzeltme (confirm dialog, validation)
6. Recognition over recall     → Secenekleri goster, ezberletme
7. Flexibility & efficiency    → Shortcut'lar, bulk islemler
8. Aesthetic & minimal design  → Gereksiz bilgi = gurultu
9. Help users with errors      → Hata mesaji + cozum onerisi
10. Help & documentation       → Contextual help, tooltip
```

### Mobile-First Ilkeleri
```
- Thumb zone: ana aksiyonlar alt kisimda
- One-hand usage: kritik butonlar erisilebilir
- Offline tolerance: network yokken graceful degradation
- Battery awareness: gereksiz polling/animation onleme
- Data saver: buyuk medya lazy load, low-quality option
```

## Claude Kurallari
1. Yeni sayfa/feature -> hangi persona icin oldugunu belirt
2. Form tasarimi -> minimum alan sayisi (her alan sogulansin: "bu GEREKLI mi?")
3. Error mesaji -> ne oldu + ne yapilacak (teknik detay YASAK)
4. Empty state -> aksiyon onerisi (bos liste = "Ilk X'inizi ekleyin" butonu)
5. Loading state -> skeleton (spinner YASAK, algidaki hizi dusurur)
