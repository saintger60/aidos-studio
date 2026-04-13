---
id: enterprise-sso
title: Enterprise SSO — SCIM + SAML + OIDC
triggers: [sso, saml, oidc, scim, enterprise sso, okta, azure ad, entra, identity provider, idp, federation]
domains: [auth, security]
taskTypes: [feature, infra-setup]
weight: 8
---

# Enterprise SSO — SCIM + SAML + OIDC Flow Matrix

## Neden Enterprise SSO?

Google Workspace, Okta, Azure AD gibi IdP'ler kurumsal satışın olmazsa olmazı.
Kurumsal müşteriler "SSO Tax" ödemek istemiyor — SSO olmadan enterprise deal yok.

Üç temel gereksinim:
1. **Authentication** (SAML/OIDC) — kullanıcı kim?
2. **Provisioning** (SCIM) — kullanıcı yaşam döngüsü (create/update/deactivate)
3. **Authorization** — hangi rol, hangi grup?

## SCIM 2.0 (System for Cross-domain Identity Management)

RFC 7643/7644. Kurumsal IdP'nin uygulamaya user push etmesi için standart.

### Zorunlu endpoint'ler

```
GET    /scim/v2/Users              # listele, filter destekli
POST   /scim/v2/Users              # yeni kullanıcı — auto provisioning
GET    /scim/v2/Users/{id}
PUT    /scim/v2/Users/{id}         # tam replace
PATCH  /scim/v2/Users/{id}         # kısmi update (RFC 6902 benzeri)
DELETE /scim/v2/Users/{id}         # soft-delete (hard degil!)
GET    /scim/v2/Groups
POST   /scim/v2/Groups
```

### En kritik olay: deprovisioning

Çalışan işten ayrıldığında Okta/Azure otomatik `active=false` push eder.
Bunu ignore eden app = veri sızıntısı riski (insider threat).

```typescript
// WRONG — SCIM PATCH'i ignore ediyor, kullanıcı hala aktif
app.patch("/scim/v2/Users/:id", async (req, res) => {
  // ... sadece display name güncelle
  await db.users.update({ id: req.params.id, name: req.body.name });
  res.json({ ok: true });
});

// RIGHT — active flag'ini mutlaka işle, oturumları invalidate et
app.patch("/scim/v2/Users/:id", requireScimBearer, async (req, res) => {
  const patches = req.body.Operations; // RFC 7644 PATCH semantics
  for (const op of patches) {
    if (op.path === "active" && op.value === false) {
      // Kullanıcıyı soft-delete — hard delete YAPMA (audit trail gerekli)
      await db.users.update({ id: req.params.id, active: false, deactivatedAt: new Date() });
      await sessions.revokeAllFor(req.params.id); // tüm session'lar ölsün
      await apiTokens.revokeAllFor(req.params.id);
      await auditLog.write({ event: "scim.deprovision", userId: req.params.id });
    }
  }
  const user = await db.users.findById(req.params.id);
  res.json(toScimUser(user));
});
```

### SCIM attribute mapping

```json
{
  "schemas": ["urn:ietf:params:scim:schemas:core:2.0:User"],
  "externalId": "okta-0oa1abc...",
  "userName": "ali@firma.com",
  "name": { "givenName": "Ali", "familyName": "Yılmaz" },
  "emails": [{ "value": "ali@firma.com", "primary": true }],
  "active": true,
  "groups": [{ "value": "group-123", "display": "Engineering" }]
}
```

`externalId` = IdP'nin kendi ID'si. Bunu saklayın, email'e güvenmeyin (email değişebilir).

## SAML 2.0

XML tabanlı, kurumsal dünyanın hakimi. OIDC modern ama SAML hala istenecek.

### Flow çeşitleri

- **SP-initiated**: Kullanıcı app'e gider, app onu IdP'ye yönlendirir
- **IdP-initiated**: Kullanıcı Okta dashboard'undan tile'a tıklar

### Güvenlik zorunlulukları

```typescript
// WRONG — XML imzası kontrol edilmiyor, forge edilebilir
const assertion = parseSamlResponse(req.body.SAMLResponse);
const email = assertion.nameId;
loginUser(email); // TEHLIKELI: saldırgan istediği email'i enjekte eder

// RIGHT — IdP sertifikası ile imzayı doğrula, replay koruması
import { validate } from "@node-saml/node-saml";
const result = await saml.validatePostResponse(req.body);
if (!result.profile) throw new Error("Invalid SAML");
// Replay koruması: assertion ID'yi cache'te tut, bir kere kullan
if (await replayCache.has(result.profile.assertionId)) {
  throw new Error("SAML assertion replay detected");
}
await replayCache.set(result.profile.assertionId, true, { ttl: 600 });
// NotBefore / NotOnOrAfter kontrolü — node-saml otomatik yapıyor
```

### Sertifika rotasyonu

IdP sertifikaları 1–3 yıl sonra expire olur. Otomatik metadata refresh şart.

## OIDC Flow Matrix

| Use case | Flow | Neden |
|---|---|---|
| SPA, mobile, CLI | Authorization Code + PKCE | Güvenli default, secret yok |
| Server-to-server | Client Credentials | Kullanıcı yok, servis kimliği |
| TV, IoT | Device Code | Klavye yok, QR/code flow |
| Legacy SPA | Implicit | **KULLANMA** — token URL'de leak |
| Hybrid | Code + token | Eski, önerilmez |

```typescript
// WRONG — implicit flow, access_token URL fragment'inde
window.location = `${idp}/authorize?response_type=token&...`;

// RIGHT — Authorization Code + PKCE (authorize isteği)
const verifier = generateRandomString(64);
const challenge = base64url(sha256(verifier)); // S256
const state = generateRandomString(32); // CSRF koruması için
sessionStorage.setItem("pkce_verifier", verifier);
sessionStorage.setItem("oauth_state", state);
window.location =
  `${idp}/authorize?response_type=code&code_challenge=${challenge}` +
  `&code_challenge_method=S256&client_id=${clientId}` +
  `&redirect_uri=${encodeURIComponent(redirect)}&state=${state}`;
```

**Callback tarafi — state ve PKCE verifier dogrulamasi (cok kritik):**

```typescript
// app/api/auth/callback/route.ts (Next.js)
import { z } from "zod";
import { NextResponse } from "next/server";

const CallbackSchema = z.object({
  code: z.string().min(1),
  state: z.string().min(1),
});

export async function GET(req: Request) {
  const url = new URL(req.url);
  const parsed = CallbackSchema.safeParse({
    code: url.searchParams.get("code"),
    state: url.searchParams.get("state"),
  });
  if (!parsed.success) {
    return NextResponse.json(
      { data: null, error: { code: "BAD_CALLBACK", message: "Missing code/state" } },
      { status: 400 }
    );
  }

  // 1) State dogrulama — CSRF koruması
  const storedState = await getStoredState(req); // secure cookie'den
  if (!storedState || storedState !== parsed.data.state) {
    // state mismatch = potansiyel CSRF, asla sessizce dusurme
    return NextResponse.json(
      { data: null, error: { code: "STATE_MISMATCH", message: "CSRF check failed" } },
      { status: 400 }
    );
  }
  await clearStoredState(req); // single-use

  // 2) PKCE verifier ile token endpoint'e POST (redirect_uri MUTLAKA ayni olmali)
  const verifier = await getStoredVerifier(req);
  if (!verifier) {
    return NextResponse.json(
      { data: null, error: { code: "VERIFIER_MISSING", message: "Session expired" } },
      { status: 400 }
    );
  }

  const tokenRes = await fetch(`${idp}/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code: parsed.data.code,
      redirect_uri: redirect,
      client_id: clientId,
      code_verifier: verifier,
    }),
  });

  // 3) Token response'u Zod ile validate et (external boundary)
  const TokenSchema = z.object({
    access_token: z.string(),
    id_token: z.string(),
    expires_in: z.number().int(),
    token_type: z.literal("Bearer"),
  });
  const tokens = TokenSchema.parse(await tokenRes.json());

  // 4) Session ID regenerate (fixation koruması)
  //    Access token ASLA response body'de client'a gitmez.
  await createServerSession(tokens);

  // 5) Redirect (open redirect koruması — dogrulanan next URL)
  return NextResponse.redirect(new URL("/dashboard", req.url));
}
```

**State dogrulama kuralları:**
- State **secure, httpOnly, SameSite=Lax** cookie'de saklanir (NOT localStorage — XSS ile okunabilir)
- Single-use: callback'te kullaninca cookie silinir
- Minimum 32 byte entropi (crypto.randomBytes(32))
- State mismatch = HARD FAIL, asla sessizce gec

## JIT (Just-in-Time) Provisioning

İlk login sırasında SAML/OIDC claim'lerinden user record oluştur.
SCIM yoksa JIT ile başla, ama deprovisioning problemi devam eder — SCIM hala gerekli.

## Session Güvenliği

```typescript
// WRONG — login sonrası aynı session ID (fixation attack)
req.session.userId = user.id;

// RIGHT — session ID regenerate et
await new Promise((r) => req.session.regenerate(r));
req.session.userId = user.id;
req.session.loginAt = Date.now();
```

## Magic Link Güvenliği

- Single-use token (kullanılınca invalidate)
- Kısa TTL (15 dakika max)
- Opsiyonel IP binding (mobile switching'e dikkat)
- Rate limit (email başına dakikada 1)

## Ters Örnek vs Doğru Mimari

```
WRONG: OIDC implicit + SCIM yok
  → token URL'de leak
  → İşten ayrılan çalışan hala erişiyor
  → GDPR/SOC2 fail

RIGHT: OIDC Code+PKCE + SAML fallback + SCIM
  → Modern ve kurumsal uyumlu
  → Deprovisioning otomatik
  → Audit trail tam
```

## Claude Kurallari

- OIDC implicit flow **asla** kullanma — her zaman Authorization Code + PKCE
- SAML response'larını **mutlaka** IdP sertifikası ile doğrula
- SAML assertion replay koruması için assertion ID cache'i şart
- SCIM PATCH'te `active=false` geldiğinde session/token'ları **anında** iptal et
- SCIM hard-delete yapma — soft-delete + audit trail
- `externalId` sakla, user matching'de email'e güvenme
- Login sonrası session ID **regenerate** et (session fixation)
- Magic link token'ları single-use + kısa TTL + rate limited
- Enterprise müşteri geliyorsa SCIM + SAML + OIDC üçünü de destekle
- IdP metadata'sını otomatik refresh et (sertifika rotasyonu)
