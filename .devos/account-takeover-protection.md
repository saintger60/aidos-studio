---
id: account-takeover-protection
title: Account Takeover Protection
triggers: [ato, account takeover, credential stuffing, brute force, password spray, bot protection, captcha]
domains: [security, auth]
taskTypes: [security-review, feature]
weight: 7
---

# Account Takeover (ATO) + Credential Stuffing Protection

## Saldırı Vektörleri

1. **Credential stuffing** — başka sızıntılardan username/password listesi → mass login denemesi
2. **Password spraying** — yaygın şifreleri çok kullanıcıya dene
3. **Phishing** → session cookie çalma
4. **SIM swap** + SMS 2FA bypass
5. **MITM** (public wifi, rogue AP)
6. **Device takeover** (malware, stolen device)
7. **OAuth token theft**

ATO = en yaygın ve en pahalı saldırı tipi. Sadece CAPTCHA yetmez.

## Detection Sinyalleri

### Velocity

```typescript
// Per-identity velocity check
async function checkVelocity(email: string, ip: string): Promise<RiskScore> {
  const [emailFails, ipFails] = await Promise.all([
    redis.incr(`login_fail:email:${email}`),
    redis.incr(`login_fail:ip:${ip}`),
  ]);
  await redis.expire(`login_fail:email:${email}`, 900); // 15 dk pencere
  await redis.expire(`login_fail:ip:${ip}`, 900);

  let risk = 0;
  if (emailFails > 5) risk += 40;   // aynı email çok başarısız
  if (ipFails > 20) risk += 30;     // aynı IP birçok user dener (spraying)
  return risk;
}
```

### Coğrafi anomali

```typescript
// Impossible travel: Istanbul'dan 10 dk sonra Rusya login
function impossibleTravel(lastGeo: Geo, nowGeo: Geo, lastTs: Date): boolean {
  const distanceKm = haversine(lastGeo, nowGeo);
  const hours = (Date.now() - lastTs.getTime()) / 3_600_000;
  const maxKmh = 1000; // uçak hızı üst sınırı
  return distanceKm / hours > maxKmh;
}
```

### Device fingerprinting

Canvas, fonts, timezone, user agent, screen, WebGL → anonim stabil fingerprint.
- **FingerprintJS** (ticari, çok iyi)
- **ThumbmarkJS** (open source)

### TLS fingerprinting (JA3)

Client TLS ClientHello'suna göre. Bot'lar tipik JA3 imzaları bırakır.
Cloudflare, Akamai bunu native destekler.

### Behavioral biometrics

Klavye basma süresi, mouse hareketi, touch pressure. BioCatch gibi vendor'lar.

### Threat intel feeds

- Known malicious IP (Spamhaus, Abuse.ch)
- Tor exit nodes
- Residential proxy pools (Luminati vb.)

## Risk-Based Response

```typescript
type Risk = "low" | "medium" | "high" | "critical";

async function decideLogin(signals: Signals): Promise<Action> {
  const score = computeRisk(signals);
  if (score < 20) return { allow: true };
  if (score < 50) return { allow: true, require: "mfa_step_up" };
  if (score < 80) return { allow: false, require: "email_verify + mfa" };
  return { allow: false, lockAccount: true, notifyUser: true };
}
```

- **Low** → izin ver, sessiz log
- **Medium** → step-up MFA
- **High** → email verification + session lock
- **Critical** → account lock + support flow

## MFA — Doğru Seçim

| Yöntem | Güvenlik | Phishing dirençli | UX |
|---|---|---|---|
| SMS | Düşük (SIM swap) | Hayır | Kolay |
| TOTP | Orta | Hayır | Orta |
| Push (Duo) | İyi | Hayır (push fatigue) | İyi |
| WebAuthn / Passkey | Yüksek | **Evet** | Çok iyi |
| Hardware key (YubiKey) | Çok yüksek | **Evet** | Orta |

**Tercih: Passkeys (WebAuthn)**. SMS fallback'i sadece son çare.

```typescript
// WebAuthn kayıt
const cred = await navigator.credentials.create({
  publicKey: {
    challenge: challengeFromServer,
    rp: { id: "example.com", name: "Example" },
    user: { id: userIdBytes, name: email, displayName: name },
    pubKeyCredParams: [{ type: "public-key", alg: -7 }],
    authenticatorSelection: {
      userVerification: "preferred",
      residentKey: "preferred",
    },
  },
});
```

## Rate Limiting

IP bazlı yetmez — email, device, fingerprint bazlı ayrı quota.

```typescript
// Per-email ve per-IP backoff
const emailBackoff = Math.min(2 ** emailFails, 300); // max 5 dk
const ipBackoff = Math.min(2 ** (ipFails / 5), 600);
const wait = Math.max(emailBackoff, ipBackoff);
if (wait > 0) throw new TooManyAttempts(wait);
```

## Breach Password Check (HIBP K-Anonymity)

```typescript
// WRONG — plain password'ü API'ye gönder
fetch(`https://api.pwnedpasswords.com/pwnedpassword/${password}`);

// RIGHT — SHA-1 hash'in ilk 5 karakteri (k-anonymity)
import crypto from "crypto";
async function isPwned(password: string): Promise<boolean> {
  const sha1 = crypto.createHash("sha1").update(password).digest("hex").toUpperCase();
  const prefix = sha1.slice(0, 5);
  const suffix = sha1.slice(5);
  const res = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`);
  const body = await res.text();
  return body.split("\n").some((line) => line.split(":")[0] === suffix);
}
// Password reset + signup'ta bu kontrolü çalıştır
```

## Session Güvenliği

```typescript
// Privilege change sonrası rotate
async function elevatePrivileges(session: Session) {
  const newId = crypto.randomBytes(32).toString("hex");
  await sessions.rotate(session.id, newId); // server-side invalidate old
  setCookie("sid", newId, { httpOnly: true, secure: true, sameSite: "lax" });
}
```

- Session TTL kısa (15 dk–2 saat)
- Refresh token ayrı, daha uzun TTL
- Logout server-side session kaydını siler (sadece cookie clear değil)
- IP binding opsiyonel (mobile switch'i kırar, dikkat)

## Account Recovery — Zayıf Halka

```
WRONG:
  - Security questions ("annenin kızlık soyadı") → sosyal mühendislik
  - SMS only reset → SIM swap
  - Yeni email ile recovery

RIGHT:
  - Verified email + TOTP/Passkey
  - Suspicious recovery attempts → 24–72 saat gecikme
  - Kullanıcıya notify (eski cihaz + email)
  - Support flow: kimlik doğrulama
```

## Bot Management

- **Cloudflare Bot Management** — JA3, ML model
- **Akamai Bot Manager**
- **DataDome**
- **hCaptcha / Cloudflare Turnstile** (reCAPTCHA gizlilik sorunlu)

Good bots (Googlebot) vs bad bots (credential stuffing) ayrımı zorunlu.

## Ters Örnek

```
WRONG:
  - Yalnız reCAPTCHA v2
  - IP velocity check yok
  - SMS 2FA default
  - Session TTL sınırsız
  → Credential stuffing %1 başarı, 100K account compromise

RIGHT:
  - Velocity + geo + fingerprint + HIBP + risk-based step-up
  - Passkeys default, SMS son çare
  - Short TTL + refresh token + server-side sessions
  - Bot management + threat intel feed
```

## Claude Kurallari

- Rate limit **sadece IP değil** — email, device, fingerprint bazlı ayrı quota
- Password signup/reset'te **HIBP k-anonymity** kontrolü zorunlu
- SMS 2FA default olamaz — **Passkey / WebAuthn** tercih edilir
- Impossible travel detection için last-geo kayıt tut
- Session ID'yi login sonrası ve privilege change'te **regenerate** et
- Logout **server-side** session invalidate eder (cookie clear yetmez)
- Device fingerprint + TLS (JA3) sinyallerini risk skoruna ekle
- Security questions **asla** kullanılmaz — sosyal mühendislik vektörü
- Suspicious recovery attempt → 24–72 saat delay + notify
- Risk-based auth: low/medium/high/critical → farklı response ladder
