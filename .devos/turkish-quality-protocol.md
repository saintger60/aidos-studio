---
id: turkish-quality-protocol
title: Turkish Quality Protocol
triggers: [turkish, turkce, tr translation, i18n tr, localization tr, turkish quality]
domains: [i18n]
taskTypes: [docs, feature]
weight: 4
---

# Türkçe Kalite Protokolü

> Türkçe UI metinleri, dokümantasyon, hata mesajları, logları
> **eksiksiz ve doğru** Türkçe karakterlerle yazılmalı. DevOS bunu gate
> ile otomatik kontrol eder.

## Temel Kural

**Türkçe metinlerde tüm özel karakterler ZORUNLU:** ç ğ ı ö ş ü Ç Ğ İ Ö Ş Ü

```
YANLIŞ                  DOĞRU
──────                  ─────
"Tamamladim"            "Tamamladım"
"Urun ekle"             "Ürün ekle"
"Kullanici"             "Kullanıcı"
"Mesajinizi gonderin"   "Mesajınızı gönderin"
"Sifreyi degistir"      "Şifreyi değiştir"
"Bos bırakamazsiniz"    "Boş bırakamazsınız"
```

## Neden Önemli

1. **Marka algısı:** "Urun listesi" = amatör. "Ürün listesi" = profesyonel.
2. **SEO:** Arama motorları Türkçe karakterli metinleri farklı indeksler.
3. **Erişilebilirlik:** Ekran okuyucular "cikar" kelimesini yanlış okur.
4. **Kullanıcı güveni:** Yanlış yazım sitenize güveni düşürür.

## DevOS Gate Kontrolü

Gate şu durumlarda FAIL eder:

1. `config.project.locale = "tr"` ise
2. JSX'te veya locale dosyalarında hardcoded Türkçe metin varsa
3. O metinde karaktersiz Türkçe kelime tespit edilirse

### Tespit Edilen Yaygın Yanlışlar

Gate bu kelimeleri arar (ve doğrularını bekler):

```
Karaktersiz (YANLIŞ)    →  Doğru
─────────────────          ─────
icin                    →  için
degil                   →  değil
kullanici               →  kullanıcı
urun                    →  ürün
aciklama                →  açıklama
sifre                   →  şifre
guvenli                 →  güvenli
gonder                  →  gönder
kaydet                  →  kaydet (özel karakter yok, OK)
sil                     →  sil (OK)
duzenle                 →  düzenle
yukle                   →  yükle
indir                   →  indir (OK)
cikis                   →  çıkış
giris                   →  giriş
onayla                  →  onayla (OK)
reddet                  →  reddet (OK)
baglanti                →  bağlantı
degistir                →  değiştir
bildirim                →  bildirim (OK)
hesap                   →  hesap (OK)
bilgi                   →  bilgi (OK)
aramak                  →  aramak (OK)
ara                     →  ara (OK)
dogrula                 →  doğrula
yukleniyor              →  yükleniyor
gonderiliyor            →  gönderiliyor
kaydediliyor            →  kaydediliyor
hata                    →  hata (OK)
basarili                →  başarılı
basarisiz               →  başarısız
lutfen                  →  lütfen
tamam                   →  tamam (OK)
iptal                   →  iptal (OK)
```

## Yaygın Türkçe Hataları (Gate Dışı ama Yasak)

### 1. Yabancı Kelime Kullanımı
```
YANLIŞ                    DOĞRU
──────                    ─────
"Submit butonu"           "Gönder butonu"
"Error mesajı"            "Hata mesajı"
"Login olmak"             "Giriş yapmak"
"Password"                "Şifre"
"Cancel"                  "İptal"
"Save"                    "Kaydet"
"Delete"                  "Sil"
```

### 2. İngilizce'den Direkt Çeviri
```
YANLIŞ                    DOĞRU
──────                    ─────
"Sepete ekle"             "Sepete ekle" (OK)
"Almak istedigin"         "Almak istediğin"
"Olmak icin"              "Olmak için"
"Yapmak mumkun degil"     "Yapmak mümkün değil"
```

### 3. Ekler
```
YANLIŞ                    DOĞRU
──────                    ─────
"Ahmet'nin"               "Ahmet'in"
"2024'de"                 "2024'te"
"Kitap'a"                 "Kitaba" (özel isim değilse)
"Ankara'de"               "Ankara'da"
```

### 4. Büyük/Küçük Harf (Özel İsimler)
```
YANLIŞ                    DOĞRU
──────                    ─────
"istanbul"                "İstanbul"
"İnGİLİzce"               "İngilizce"
"TÜrkiye"                 "Türkiye"
```

### 5. UX Writing — Kullanıcı Odaklı
```
YANLIŞ (teknik)           DOĞRU (kullanıcı dostu)
─────────────              ───────────────────
"Error 404"                "Aradığınız sayfa bulunamadı"
"Internal server error"    "Bir şeyler ters gitti. Tekrar deneyin."
"Validation failed"        "Lütfen tüm alanları doldurun"
"Unauthorized"             "Bu işlem için giriş yapmalısınız"
"Forbidden"                "Bu sayfaya erişim yetkiniz yok"
```

## i18n Locale Dosyaları

`locales/tr/*.json` dosyaları için:

```json
// ❌ YANLIŞ
{
  "login": {
    "title": "Giris yap",
    "submit": "Gonder",
    "error": "Kullanici adi gecersiz"
  }
}

// ✅ DOĞRU
{
  "login": {
    "title": "Giriş yap",
    "submit": "Gönder",
    "error": "Kullanıcı adı geçersiz"
  }
}
```

## JSX Hardcoded Metinler

```tsx
// ❌ YANLIŞ
<h1>Urun listesi</h1>
<button>Sepete ekle</button>
<p>Lutfen bekleyin</p>

// ✅ DOĞRU (karakterli)
<h1>Ürün listesi</h1>
<button>Sepete ekle</button>
<p>Lütfen bekleyin</p>

// ✅ EN DOĞRU (i18n kullan)
<h1>{t('products.title')}</h1>
<button>{t('products.addToCart')}</button>
<p>{t('common.pleaseWait')}</p>
```

## Tone of Voice — Türkçe UX Writing

### Resmi/Professional Ton
```
"Merhaba, hoş geldiniz." ✅
"Selam, naber?" ❌
"Sayın Kullanıcı" (çok resmi) ⚠️
```

### Nazik ve Net
```
"Lütfen şifrenizi girin" ✅
"Şifreni giriver hemen" ❌
"Şifre" (çok kuru) ⚠️
```

### Hata Mesajları
```
Formül: [Ne oldu] + [Neden] + [Ne yapmalı]

✅ "Şifreniz yanlış. Lütfen tekrar deneyin veya şifremi unuttum'a tıklayın."
❌ "Hata oluştu."
❌ "Invalid password"
```

## Claude Kuralları

1. **Türkçe proje** (`locale: "tr"`) için TÜM metinler Türkçe karakterli olmalı
2. Locale dosyalarında (`locales/tr/*.json`) karaktersiz Türkçe YASAK
3. JSX hardcoded Türkçe metin varsa karakter doğru olmalı
4. Error mesajları kullanıcı dostu, çözüm önerili olmalı
5. Yabancı kelime yerine Türkçesi kullanılmalı (Submit → Gönder)
6. Büyük harf kuralları: özel isimler (İstanbul, Türkiye)
7. Ekler doğru yazılmalı (Ahmet'in, 2024'te)
8. Gate FAIL ederse: karaktersiz kelimeyi düzelt veya i18n'e taşı

## Yardımcı Araçlar

```bash
# Tüm kaynak dosyalarda karaktersiz Türkçe ara
grep -rn "icin\|degil\|urun\|kullanici\|sifre" src/ components/ app/

# Locale dosyalarını kontrol et
cat locales/tr/*.json | grep -E "icin|degil|urun"

# Gate çalıştır
npm run gate:dev
```
