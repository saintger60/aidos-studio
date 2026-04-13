---
id: payment-protocol
title: Payment Integration Protocol
triggers: [payment, stripe, iyzico, paypal, checkout, payment integration, pci, 3ds, odeme]
domains: [finance, backend]
taskTypes: [feature, security-review]
weight: 9
---

# Payment Integration Protocol

## Provider Secimi

| Provider | Kullanim | Turkiye |
|----------|---------|---------|
| Stripe | Global, SaaS, marketplace | Sinirli |
| Iyzico | Turkiye odakli | Evet |
| PayTR | Turkiye odakli | Evet |
| Paddle | SaaS (merchant of record) | Evet |
| LemonSqueezy | Digital products | Evet |

## Odeme Akisi

```
1. Fiyat goster (vergi dahil)
2. Checkout form (kart bilgisi ASLA server'a gelmesin — tokenize)
3. Odeme islemi (3D Secure gerekiyorsa redirect)
4. Sonuc sayfasi (basari / hata)
5. Email: fatura/makbuz
6. Webhook: siparis durumu guncelle
```

## Guvenlik Kurallari

```
1. Kart bilgisi ASLA kendi sunucunda tutma (PCI DSS)
2. Fiyat DAIMA server-side hesapla (client-side manipulasyon onleme)
3. Webhook signature dogrulama ZORUNLU
4. Idempotency key kullan (cift odeme onleme)
5. HTTPS ZORUNLU (tum odeme sayfalarinda)
6. 3D Secure destegi (SCA / PSD2 uyumluluk)
```

## Subscription Yonetimi
```
- Plan olusturma / degistirme / iptal
- Proration (plan degisikliginde gun hesabi)
- Grace period (odeme basarisiz olursa 3-7 gun)
- Dunning (basarisiz odeme tekrari: 3, 7, 14 gun)
- Cancel at period end (aninda degil, donem sonunda iptal)
```

## Webhook Handling
```
Stripe webhook events:
  checkout.session.completed → siparis olustur
  invoice.paid → abonelik yenile
  invoice.payment_failed → kullaniciyi bilgilendir
  customer.subscription.deleted → abonelik iptal

Kural: Webhook handler IDEMPOTENT olmali (ayni event 2 kez gelse sorun olmamali)
```

## .env.example
```
PAYMENT_PROVIDER=stripe
STRIPE_SECRET_KEY=
STRIPE_PUBLISHABLE_KEY=
STRIPE_WEBHOOK_SECRET=
```
