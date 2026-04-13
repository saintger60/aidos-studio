---
id: notification-strategy
title: Notification Strategy Protocol
triggers: [notifications, push notification, email notification, inbox, notification center, in-app notification]
domains: [ux, frontend]
taskTypes: [feature, design]
weight: 5
---

# Notification Strategy Protocol

## Bildirim Kanallari

```
1. In-App (Toast/Banner)     → Anlik geri bildirim, aksiyona tepki
2. Push Notification         → Uygulama kapaliyken, onemli olaylar
3. Email                     → Islemsel, ozet, pazarlama
4. SMS                       → Kritik guvenlik (2FA, sifre reset)
5. In-App Notification Center → Gecmis bildirimler, okunmamis sayaci
```

## Ne Zaman Hangi Kanal

| Olay | In-App | Push | Email | SMS |
|------|--------|------|-------|-----|
| Form kaydedildi | Toast | - | - | - |
| Yeni mesaj | Banner | Evet | - | - |
| Siparis onaylandi | Toast | Evet | Evet | - |
| Odeme basarili | Toast | Evet | Evet (fatura) | - |
| Sifre degisti | Toast | - | Evet | - |
| 2FA kodu | - | - | - | Evet |
| Haftalik ozet | - | - | Evet | - |
| Hesap uyarisi | Banner | Evet | Evet | - |
| Sistem bakimi | Banner | Evet | Evet | - |

## Push Notification Kurallari

```
YAPMA:
- Gunde 3'ten fazla push gonderme
- Gece 22:00 - 08:00 arasi gonderme (kullanici timezone)
- Pazarlama push'u izinsiz gonderme
- Anlamsiz push gonderme ("Seni ozledik!" — bu SPAM)

YAP:
- Kullanicinin aksiyonu gerektiren olaylarda gonder
- Deep link ile ilgili sayfaya yonlendir
- Kisistirme imkani sun (bildirim ayarlari sayfasi)
- Rich notification (resim, buton) kullan
```

## Email Turleri

```
Transactional (izin gerekmez):
  - Kayit onay
  - Sifre sifirlama
  - Siparis onay
  - Fatura

Marketing (izin ZORUNLU):
  - Haftalik ozet
  - Yeni ozellik duyurusu
  - Promosyon
  - Referral

Her email icin:
  - Unsubscribe link ZORUNLU
  - Plain text alternatif
  - Mobile-responsive template
  - Gonderici: noreply@ degil, gercek adres
```

## Bildirim Tercihleri Sayfasi

```
Her proje icin /settings/notifications sayfasi ZORUNLU:

Bildirim Turleri:
  ☑ Siparis güncellemeleri    [In-App] [Push] [Email]
  ☑ Yeni mesajlar             [In-App] [Push] [ ]
  ☐ Haftalik ozet             [ ]      [ ]    [Email]
  ☐ Pazarlama                 [ ]      [ ]    [ ]
```

## Claude Kurallari
1. Yeni olay (siparis, mesaj, vb.) -> bildirim kanali belirle
2. Push notification -> deep link ZORUNLU
3. Email gonderimi -> unsubscribe link ZORUNLU
4. Kullanici ayarlari -> bildirim tercihleri sayfasi ZORUNLU
5. ASLA spam bildirim gonderme (gunluk limit: 3 push)
