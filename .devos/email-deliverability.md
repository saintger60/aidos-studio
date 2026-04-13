---
id: email-deliverability
title: Email Deliverability Protocol
triggers: [email, deliverability, spf, dkim, dmarc, bounce, spam, postmaster, inbox]
domains: [infrastructure, backend]
taskTypes: [feature, infra-setup]
weight: 6
---

# Email Deliverability Protocol

Email "göndermek" yetmez; **inbox'a düşmek** zor. SPF/DKIM/DMARC üçlüsü olmadan Gmail doğrudan spam'e atar veya reddeder. Yeni IP/domain **warmup** gerektirir. Bounce yönetimi = hesap kapatılmaması için zorunlu.

## Kimlik Doğrulama Üçlüsü

### SPF — Kim benim adıma mail atabilir?

```dns
; WRONG - eksik, ~all yerine hicbir sey yok
example.com. TXT "v=spf1 include:_spf.google.com"

; RIGHT - SES + SendGrid + -all (strict)
example.com. TXT "v=spf1 include:amazonses.com include:sendgrid.net -all"
; -all = cok sert reddet, ~all = softfail (gecis doneminde)
```

Limit: **10 DNS lookup**. `include:` çok fazla olursa `permerror` → SPF çöker.

### DKIM — İmza kriptografik

```dns
; AWS SES tarafindan uretilen 3 CNAME
abc123._domainkey.example.com. CNAME abc123.dkim.amazonses.com.
def456._domainkey.example.com. CNAME def456.dkim.amazonses.com.
ghi789._domainkey.example.com. CNAME ghi789.dkim.amazonses.com.

; SendGrid aynı şekilde s1/s2 selector ile
s1._domainkey.example.com. CNAME s1.domainkey.u123.wl.sendgrid.net.
```

Header'a `DKIM-Signature: v=1; a=rsa-sha256; d=example.com; s=abc123; b=...` imza düşer.

### DMARC — Politika + rapor

```dns
; WRONG - sadece none, hicbir koruma yok
_dmarc.example.com. TXT "v=DMARC1; p=none"

; RIGHT - asamalar: none (monitor) -> quarantine -> reject
_dmarc.example.com. TXT "v=DMARC1; p=reject; sp=reject; adkim=s; aspf=s; pct=100; rua=mailto:dmarc@example.com; ruf=mailto:forensic@example.com; fo=1"
```

Akış: `none` (1 ay dinle) → `quarantine; pct=10` → `quarantine; pct=100` → `reject`.

## Provider DNS Örnekleri

| Provider | Record Set |
|---|---|
| AWS SES | 3 DKIM CNAME + MAIL FROM MX + SPF include |
| SendGrid | s1/s2 DKIM CNAME + link branding CNAME |
| Postmark | 2 DKIM TXT + Return-Path CNAME |
| Mailgun | mx._domainkey TXT + MX + tracking CNAME |

## Bounce Yönetimi (zorunlu)

### Hard vs Soft
- **Hard bounce** (550, 551, 553): adres yok → **asla tekrar deneme, suppress list'e ekle**
- **Soft bounce** (421, 451, 452): geçici (quota full, greylisting) → 3 gün retry, sonra suppress

### SES → SNS → Lambda Örneği

```js
// Lambda handler: bounce/complaint geldiginde suppression list guncelle
export const handler = async (event) => {
  const msg = JSON.parse(event.Records[0].Sns.Message)

  if (msg.notificationType === 'Bounce') {
    const bounceType = msg.bounce.bounceType  // Permanent | Transient
    for (const r of msg.bounce.bouncedRecipients) {
      if (bounceType === 'Permanent') {
        await db.suppressions.upsert({
          email: r.emailAddress,
          reason: 'hard_bounce',
          code: r.diagnosticCode,
          at: new Date()
        })
      }
    }
  }

  if (msg.notificationType === 'Complaint') {
    for (const r of msg.complaint.complainedRecipients) {
      await db.suppressions.upsert({
        email: r.emailAddress,
        reason: 'complaint',   // "spam" butonuna basti
        at: new Date()
      })
    }
  }
}
```

Her `sendMail()` öncesi suppression list kontrolü:
```js
if (await db.suppressions.exists(to)) throw new Error('suppressed')
```

## Warmup Stratejisi

Yeni IP veya yeni domain → ISP'ler "yabancı" olarak görür. 30 günlük ramp-up:

| Gün | Max hacim |
|---|---|
| 1 | 50 |
| 3 | 500 |
| 7 | 5,000 |
| 14 | 50,000 |
| 30 | 500,000+ |

**En engaged kullanıcılara önce gönder** (açılma oranı yüksek olanlar). Spam trap adresleri bounce yapar, reputation düşer.

## Reputation Monitoring

- **Google Postmaster Tools** — Gmail domain reputation + spam rate
- **Sender Score** (senderscore.org) — 0-100, 80+ hedef
- **AWS SES reputation dashboard** — bounce/complaint oranı
- **Microsoft SNDS** — Outlook/Hotmail özel panel

Eşikler (AWS SES):
- Bounce rate > **5%** → account paused
- Complaint rate > **0.1%** → account paused

## Transactional vs Marketing Ayır

```
transactional.example.com  -> şifre sıfırlama, fatura (dedike IP)
mail.example.com           -> marketing, newsletter (ayri IP, warmup)
```

Marketing'in düşük reputation'ı transactional'ı bozmasın. **Ayrı domain + ayrı IP pool**.

## List Hygiene

- **Double opt-in** — tıklama gereksin, confirm e-postası at
- **Unsubscribe link** — her e-postada, tek tık (CAN-SPAM + GDPR)
- **List-Unsubscribe header** — `mailto:` + `https://` (RFC 8058 one-click)
- **Engagement pruning** — 6 ay açmayan kullanıcıya gönderme (ya da re-engagement kampanyası)

## BIMI (Brand Indicators for Message Identification)

DMARC `p=quarantine` veya `p=reject` ✓, SVG Tiny 1.2 logo ✓, VMC sertifikası (opsiyonel ama Gmail zorunlu tutar).

```dns
default._bimi.example.com. TXT "v=BIMI1; l=https://example.com/logo.svg; a=https://example.com/vmc.pem"
```

Inbox'ta marka logosu görünür → trust + open rate artar.

## Örnek: Yanlış vs Doğru Gönderim

```js
// WRONG - 1M kampanyayi yeni domainden day-1'de gonder
for (const user of allUsers) await ses.send({ to: user.email, ... })
// Sonuc: bounce %8, SES hesap 24 saat icinde suspend

// RIGHT - batched, suppress check, warmup plan
for (const batch of chunk(todaysSegment, 50)) {  // gunluk warmup kotasi
  const allowed = await db.suppressions.filterAllowed(batch.map(u=>u.email))
  await Promise.all(allowed.map(email => ses.send({ to: email, ...template })))
  await sleep(1000)
}
```

## Claude Kurallari

- SPF + DKIM + DMARC üçü olmadan prod e-posta ASLA gitmesin; DNS doğrulamayı CI'da kontrol et
- DMARC: `p=none` ile başla, 4 hafta rapor topla, sonra `quarantine` → `reject`
- Bounce handler'ı ilk sprint'te kur; suppression list olmadan gönderme yapma
- Hard bounce = kalıcı suppress; tekrar deneme (hesap suspend riski)
- Yeni domain/IP = 30 günlük warmup planı, engaged kullanıcıdan başla
- Transactional ve marketing'i ayrı domain + ayrı IP pool'da tut
- AWS SES bounce rate %5, complaint %0.1 alarmı kur; aşılırsa otomatik gönderimi durdur
- Her e-postada `List-Unsubscribe` ve `List-Unsubscribe-Post` header'ı zorunlu
- Google Postmaster Tools'a domain kaydet; reputation dashboard izle
- Test: mail-tester.com 10/10 skor almadan prod'a geçme
