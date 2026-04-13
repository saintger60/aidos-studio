---
id: owasp-asvs-compliance
title: OWASP ASVS Compliance
triggers: [owasp, asvs, application security verification, owasp top 10, security standard, security checklist]
domains: [security, compliance]
taskTypes: [security-review, audit]
weight: 7
---

# OWASP ASVS Compliance — Uygulama Güvenliği Dogrulama Standardi

> ASVS: Application Security Verification Standard. Her proje Level 1'i tam karsilamadan production'a cikmamali.

---

## ASVS Level'lari

| Level | Hedef Uygulama | Aciklama |
|-------|---------------|----------|
| L1 | Tum uygulamalar | Minimum baseline, pen test edilebilir |
| L2 | Hassas veri isleyen uygulamalar | Kurumsal baseline, guclu savunma |
| L3 | Kritik / regulate edilmis | Healthcare, fintech, askeri — en kapsamli |

---

## V1 — Architecture, Design and Threat Modeling

```
L1 Gereksinimleri:
[ ] V1.1.1 Secure Software Development Lifecycle (SSDLC) dokumante edilmis
[ ] V1.1.2 Threat model mevcut ve tehditler tanimlanmis
[ ] V1.2.1 Uygulama bilesenlerinin acik network erisimleri minimum

L2+:
[ ] V1.4.1 Access control sinir tanimlari dokumante edilmis
[ ] V1.5.1 Input/output encoding stratejisi dokumante edilmis
```

---

## V2 — Authentication

### L1 Kontrol Listesi

```
[ ] V2.1.1  Parola minimum 12 karakter (eski: 8)
[ ] V2.1.2  Parola maksimum 128+ karakter destegi
[ ] V2.1.4  Unicode parola destegi
[ ] V2.1.7  Parola complexity kural yok — uzunluk yeterli
[ ] V2.1.9  Parola degistirme mevcut + eski parola soruluyor
[ ] V2.1.12 Parola "show password" ozelligi mevcut
[ ] V2.2.1  Kirmizi bayrak / brute force koruma (rate limit, lockout)
[ ] V2.2.2  Zayif kimlik dogrulama yontemleri (SMS OTP) risk olarak belgelenmis
[ ] V2.5.6  Unutulan sifre — guvenli, token bazli, tek kullanim
```

```typescript
// V2.1.1 — Minimum 12 karakter zorunlu
// WRONG:
if (password.length < 8) throw new Error('Too short');

// RIGHT:
const PASSWORD_MIN_LENGTH = 12;
const PASSWORD_MAX_LENGTH = 128;

function validatePassword(password: string): ValidationResult {
  if (password.length < PASSWORD_MIN_LENGTH)
    return { valid: false, error: `Password must be at least ${PASSWORD_MIN_LENGTH} characters` };
  if (password.length > PASSWORD_MAX_LENGTH)
    return { valid: false, error: `Password cannot exceed ${PASSWORD_MAX_LENGTH} characters` };
  // V2.1.7: Complexity kuralı YOK — uzunluk yeterli
  return { valid: true };
}
```

### L2 Ek Gereksinimler

```
[ ] V2.3.1  Sifre hash: bcrypt (maliyet 10+), scrypt, Argon2 — MD5/SHA1 YASAK
[ ] V2.3.3  TOTP / FIDO2 MFA destegi
[ ] V2.4.1  Rate limiting: 5 basarisiz = gecikmeli yanit (200ms+ incremental)
[ ] V2.6.1  Lookup secretler (backup codes) guvenli hash
```

```typescript
// V2.3.1 — Argon2 zorunlu (bcrypt fallback)
import argon2 from 'argon2';

// WRONG:
const hash = md5(password);         // YASAK
const hash = sha1(password);        // YASAK
const hash = sha256(password);      // Insufficient — GPU crackable
const hash = bcrypt.hash(password, 6); // maliyet 6 cok dusuk

// RIGHT:
const hash = await argon2.hash(password, {
  type: argon2.argon2id,
  memoryCost: 65536,  // 64 MB
  timeCost: 3,
  parallelism: 4,
});
```

---

## V3 — Session Management

```
L1:
[ ] V3.1.1  Session token entropisii >= 64 bit
[ ] V3.2.1  Login sonrasi yeni session olusturulur (session fixation onleme)
[ ] V3.2.3  Session token cookie: Secure + HttpOnly
[ ] V3.3.1  Logout session'i tamamen bitirir
[ ] V3.3.2  Hareketsiz session timeout: 30 dakika max

L2:
[ ] V3.4.1  Cookie SameSite=Strict veya Lax
[ ] V3.7.1  Hassas aksiyonlarda re-authentication (sifre degisiklik, odeme)
```

```typescript
// V3.2.1 — Login sonrasi session yenile (session fixation)
// WRONG:
app.post('/login', async (req, res) => {
  req.session.userId = user.id; // Mevcut session'a yazma — fixation acigi
});

// RIGHT:
app.post('/login', async (req, res) => {
  const newSession = await regenerateSession(req); // Yeni ID uret
  newSession.userId = user.id;
  res.json({ ok: true });
});
```

---

## V5 — Validation, Sanitization and Encoding

```
L1:
[ ] V5.1.1  Tum kullanici girdisi whitelist validation
[ ] V5.2.1  HTML encode — unsanitized kullanici verisi DOM'a yazilmayor
[ ] V5.3.1  SQL parametrized queries — string concatenation YASAK
[ ] V5.3.4  JSON/XML injection korumaları

L2:
[ ] V5.2.3  Markdown, HTML icerigi DOMPurify veya equivalent ile sanitize
[ ] V5.3.5  LDAP injection korumaları
```

```typescript
// V5.3.1 — Parametrized query zorunlu
// WRONG:
const query = `SELECT * FROM users WHERE email = '${email}'`; // SQL injection

// RIGHT:
const user = await db.query('SELECT * FROM users WHERE email = $1', [email]);

// V5.2.1 — DOM XSS korumaları
// WRONG:
element.innerHTML = userContent;         // XSS
document.write(userInput);              // XSS

// RIGHT:
element.textContent = userContent;       // Guvenli
// Veya:
import DOMPurify from 'dompurify';
element.innerHTML = DOMPurify.sanitize(userContent);
```

---

## V6 — Stored Cryptography

```
L1:
[ ] V6.2.1  Kriptografik modul: NIST onaylı (AES-256, SHA-256+, RSA-2048+)
[ ] V6.2.5  MD5, SHA1, DES kullanilmiyor

L2:
[ ] V6.3.1  Kriptografik RNG: crypto.randomBytes / SecureRandom
[ ] V6.4.1  Key management: HSM veya KMS (AWS KMS, HashiCorp Vault)
[ ] V6.4.2  Symmetric key rotation plani mevcut
```

```typescript
// V6.3.1 — Kriptografik guvenli rastgele
// WRONG:
const token = Math.random().toString(36); // Kriptografik guvenli degil

// RIGHT:
import crypto from 'crypto';
const token = crypto.randomBytes(32).toString('hex'); // 256-bit entropy
```

---

## V7 — Error Handling and Logging

```
L1:
[ ] V7.1.1  Stack trace kullaniciya gosterilmiyor
[ ] V7.1.2  Log'lar hassas veri (sifre, token, kredi karti) icermiyor
[ ] V7.4.1  Generic hata mesajlari — hangi teknik detay yok

L2:
[ ] V7.2.1  Input validation hatalari loglanıyor (security event)
[ ] V7.2.2  Kimlik dogrulama basarisizliklari loglanıyor
[ ] V7.3.1  Log injection korumaları (CRLF escape)
```

---

## V8 — Data Protection

```
L1:
[ ] V8.1.1  Hassas veri network'te sifreli (TLS 1.2+)
[ ] V8.2.1  Cache-Control: no-store hassas sayfalarda
[ ] V8.3.1  Hassas veri URL parametrelerinde degil (log'a dusuyor)

L2:
[ ] V8.2.2  Kisisel veri (GDPR) minimizasyonu uygulanmis
[ ] V8.3.4  Hassas veri at-rest sifrelenmis (AES-256)
```

---

## V9 — Communication

```
L1:
[ ] V9.1.1  TLS 1.2+ zorunlu
[ ] V9.1.2  TLS 1.0/1.1 devre disi
[ ] V9.1.3  Zayif cipher suite'ler devre disi (RC4, 3DES)

L2:
[ ] V9.2.1  HSTS (HTTP Strict Transport Security) header mevcut
[ ] V9.2.2  HSTS max-age >= 1 yil
[ ] V9.3.1  Certificate pinning mobil uygulamalar icin
```

---

## V13 — API and Web Service

```
L1:
[ ] V13.1.1  Tum API endpoint'leri authentication gerektiriyor (ya da acikca public)
[ ] V13.1.2  HTTP metod dogrulamasi (GET veri degistirmiyor)
[ ] V13.2.1  JSON schema validation — beklenmedik alanlar rejected
[ ] V13.2.5  REST API rate limiting
[ ] V13.4.1  GraphQL introspection production'da devre disi
```

---

## ASVS Audit Nasil Yapilir?

```bash
# 1. OWASP ZAP ile otomatik tarama (L1 bazi kontrollerini yakalar)
docker run -t owasp/zap2docker-stable zap-baseline.py -t https://your-app.com

# 2. Manuel kontrol listesi (yukardaki tablolar)
# 3. Penetration test (L2/L3 icin profesyonel pen tester)
```

---

## Claude Kurallari

1. `md5()` veya `sha1()` parola hashleme olarak kullanilirsa BLOKLA — Argon2id veya bcrypt(10+) zorunlu.
2. SQL string concatenation gorulurse parametrized query ile degistir — SQL injection L1 zorunlu.
3. Stack trace veya internal hata mesajlari API response'unda gorulurse blokla — generic mesaj.
4. `Math.random()` token/OTP uretiminde kullanilirsa kriptografik RNG ile degistir.
5. Session fixation — login'de session ID yenilenmiyorsa uyar ve duzelt.
6. ASVS L1 kontrol listesi yeni proje setup'inda checklist olarak koşturulmali.
7. Log'a `password`, `token`, `secret`, `card` yazan satirlar bloklanmali — hassas veri log'a dugmemeli.
