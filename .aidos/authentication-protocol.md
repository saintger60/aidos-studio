---
id: authentication-protocol
title: Authentication Protocol
triggers: [auth, authentication, login, signup, password, oauth, jwt, session, mfa, 2fa, giris, kayit]
domains: [auth, security]
taskTypes: [feature, security-review]
weight: 10
---

# Authentication Protocol

## OAuth 2.0 / OIDC

- Authorization Code + PKCE akışını kullan (implicit flow yasak)
- `state` parametresi CSRF koruması için zorunlu
- `nonce` claim'i OIDC id_token'larında doğrula
- Discovery endpoint: `/.well-known/openid-configuration`
- Scope'ları minimize et: sadece gerekli olanları iste (`openid profile email`)

```typescript
// PKCE code_verifier/challenge üretimi
const verifier = crypto.randomBytes(32).toString('base64url');
const challenge = crypto.createHash('sha256').update(verifier).digest('base64url');
```

## JWT Best Practices

- Algorithm: `RS256` veya `ES256` — `HS256` sadece internal servisler için
- `none` algorithm'a izin verme — açıkça whitelist yap
- Access token TTL: 15 dakika. Refresh token TTL: 7-30 gün
- Refresh token rotation zorunlu — her kullanımda yeni token
- `aud`, `iss`, `exp` claim'lerini doğrula
- JWKs endpoint'ten public key çek, hard-code etme

```typescript
// jose kütüphanesiyle doğrulama
import { jwtVerify, createRemoteJWKSet } from 'jose';
const JWKS = createRemoteJWKSet(new URL('https://auth.example.com/.well-known/jwks.json'));
const { payload } = await jwtVerify(token, JWKS, {
  issuer: 'https://auth.example.com',
  audience: 'api.example.com',
});
```

## Session Management

- Session ID: 256-bit kriptografik random (`crypto.randomBytes(32)`)
- Cookie flags: `HttpOnly; Secure; SameSite=Lax` (cross-origin OAuth için `None`)
- Absolute timeout: 8 saat. Idle timeout: 30 dakika
- Logout'ta server-side session invalidate et
- Session fixation koruması: login sonrası yeni session ID üret

## MFA

- TOTP (RFC 6238) varsayılan — authenticator app
- WebAuthn/passkey ikincil seçenek — hardware key
- Backup codes: 8 adet, tek kullanımlık, bcrypt ile sakla
- SMS/email OTP: TOTP yoksa fallback, ama zayıf — belge

## Sign in with Apple / Google

- Apple: `identity_token` JWT doğrula, `sub` claim'i user ID
- Google: `googleapis/auth-library` kullan, `verifyIdToken()`
- Her provider'dan gelen `sub`/`id` farklı — mapping tablosu tut
- Email adresi provider'dan doğrulanmış olmalı (`email_verified: true`)

## Passkeys (WebAuthn)

- Relying Party ID = domain (`example.com`)
- User verification: `preferred` (MFA senaryosu) veya `required`
- Challenge: her kayıt/login için yeni 32-byte random
- Kütüphane: `@simplewebauthn/server` (Node) / `py_webauthn` (Python)
- Attestation: production'da `none` veya `indirect` yeterli

---

## Claude Kurallari

1. **ASLA** implicit OAuth flow kullanma — sadece PKCE ile Authorization Code.
2. JWT doğrulamada algorithm whitelist zorunlu; `alg: 'none'` reject et.
3. Session cookie'de `HttpOnly` ve `Secure` eksikse hata fırlat.
4. Refresh token her kullanımda rotate et, eskiyi invalidate et.
5. MFA bypass endpoint'i oluşturma — admin dahil.
6. Apple/Google login'de `email_verified` false ise kullanıcıyı reddet.
7. Passkey challenge tek kullanımlık — kullandıktan sonra sil.
