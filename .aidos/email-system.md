---
id: email-system
title: Email System Protocol
triggers: [email system, transactional email, sendgrid, postmark, ses, resend, mailgun, smtp]
domains: [infrastructure, backend]
taskTypes: [feature, infra-setup]
weight: 7
---

# Email System Protocol

## Email Service Secimi

| Service | Kullanim | Fiyat Modeli |
|---------|---------|-------------|
| Resend | Modern API, React Email templates | 100/gun ucretsiz |
| SendGrid | Yuksek hacim, marketing | 100/gun ucretsiz |
| Postmark | Transactional odakli, hizli teslim | 100/ay ucretsiz |
| AWS SES | En ucuz yuksek hacim | $0.10/1000 |
| Mailgun | API + SMTP | 100/gun ucretsiz |

## Email Tipleri ve Template'leri

### Transactional (izin gerekmez)
```
1. Welcome Email
   - Kayit sonrasi otomatik
   - Kisa, sicak, CTA: "Baslayalim"

2. Email Verification
   - Dogrulama linki (6 saat gecerli)
   - Tek CTA butonu

3. Password Reset
   - Reset linki (1 saat gecerli)
   - Guvenlik uyarisi: "Bu istegi siz yapmadiysan..."

4. Order Confirmation
   - Siparis detaylari
   - Tahmini teslimat

5. Invoice/Receipt
   - PDF ek veya inline
   - Odeme detaylari
```

### Marketing (OPT-IN ZORUNLU)
```
- Haftalik/aylik newsletter
- Yeni ozellik duyurusu
- Promosyon/indirim
- Her birinde: Unsubscribe link ZORUNLU (CAN-SPAM / GDPR)
```

## Email Template Standartlari
```
- Max genislik: 600px
- Mobile-responsive
- Plain text alternatif ZORUNLU
- Preheader text (email listesinde onizleme)
- Unsubscribe link footer'da
- Gonderici adi: "{AppName}" (noreply degil)
- Reply-to: gercek adres
```

## .env.example
```
EMAIL_SERVICE=resend
EMAIL_API_KEY=
EMAIL_FROM=hello@{{PROJECT_NAME}}.com
EMAIL_REPLY_TO=support@{{PROJECT_NAME}}.com
```

## Claude Kurallari
1. Auth sistemi -> welcome + verification + reset email ZORUNLU
2. Odeme sistemi -> confirmation + receipt email ZORUNLU
3. Her email -> plain text + HTML + unsubscribe
4. Email template -> i18n destekli (locale bazli)
