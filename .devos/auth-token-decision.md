---
id: auth-token-decision
title: Auth Token Decision Framework
triggers: [jwt, session, token, cookie, refresh token, access token, auth token, stateless]
domains: [auth, security]
taskTypes: [feature, discovery]
weight: 8
---

# Auth Token Decision Framework — JWT vs Session

> "JWT mi kullanalim?" sorusu mimari bir karardır. Yanlis secim = iptal edilemeyen tokenlar veya olceklenemeyen session store.

---

## JWT — JSON Web Token

### Avantajlar
- Stateless — server tarafinda storage yok
- Microservice uyumlu — her servis bagimsiz dogrulayabilir
- Mobile-friendly — offline dogrulama mumkun
- Cross-domain — CORS sorunu yok

### Dezavantajlar
- **Iptal edilemez** — suresi dolana kadar gecerli
- Token buyuklugu — her request'e ekleniyor, cookie'den buyuk
- Secret rotation zor — tum aktif tokenlar gecersiz olur
- Payload gizli degil — base64 encode, sifreli degil (JWE farkli)

```typescript
// JWT Structure: header.payload.signature
// Payload ornegi (base64 decode edilebilir — SIFRELI DEGIL)
{
  "sub": "user_123",
  "role": "admin",
  "email": "user@example.com", // Hassas veri koymak YANLIS
  "iat": 1712880000,
  "exp": 1712883600  // 1 saat
}

// WRONG: Hassas veri JWT payload'unda
const token = jwt.sign({
  userId: user.id,
  password_hash: user.passwordHash,  // ASLA
  ssn: user.ssn,                     // ASLA
  credit_card: user.card,            // ASLA
}, secret);

// RIGHT: Sadece kimlik bilgileri
const token = jwt.sign({
  sub: user.id,
  role: user.role,
  iat: Math.floor(Date.now() / 1000),
}, secret, { expiresIn: '1h' });
```

---

## Session Token

### Avantajlar
- **Aninda iptal edilebilir** — logout = DB'den sil
- Payload guvenligi — client sadece opaque ID tutar
- Sunucu tarafli kontrol — session bilgisi her zaman guncel

### Dezavantajlar
- Stateful — session store gerekli (Redis, DB)
- Horizontal scaling zorluğu — sticky session veya shared store
- CSRF riski (cookie-based)
- Microservice'te zor — tum servisler ayni session store'a erisemeyebilir

```typescript
// Session-based auth
import session from 'express-session';
import RedisStore from 'connect-redis';

app.use(session({
  store: new RedisStore({ client: redis }),
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: true,      // HTTPS zorunlu
    httpOnly: true,    // XSS korumasi
    sameSite: 'strict', // CSRF korumasi
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 gun
  },
}));

// Aninda iptal:
await redis.del(`sess:${sessionId}`);
```

---

## Refresh Token Pattern

```typescript
// Access token: Kisa sureli (15 dakika), JWT
// Refresh token: Uzun sureli (30 gun), opaque, DB'de sakli

interface TokenPair {
  accessToken: string;  // JWT, 15 dakika
  refreshToken: string; // UUID, 30 gun, DB'de hash olarak
}

async function login(email: string, password: string): Promise<TokenPair> {
  const user = await validateCredentials(email, password);
  const accessToken = jwt.sign({ sub: user.id, role: user.role }, JWT_SECRET, { expiresIn: '15m' });
  const refreshToken = crypto.randomUUID();
  await db.refreshTokens.create({
    token: await bcrypt.hash(refreshToken, 10), // Hash olarak sakla
    userId: user.id,
    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
  });
  return { accessToken, refreshToken };
}

async function refreshAccessToken(refreshToken: string): Promise<string> {
  const tokens = await db.refreshTokens.findMany({ where: { userId: /* decoded */ } });
  const valid = tokens.find(t => bcrypt.compare(refreshToken, t.token));
  if (!valid || valid.expiresAt < new Date()) throw new UnauthorizedError();
  // Token rotation: Eski refresh token'i sil, yenisini olustur
  await db.refreshTokens.delete({ where: { id: valid.id } });
  return generateNewTokenPair(valid.userId);
}
```

---

## Token Rotation Strategy

```typescript
// Refresh token rotation — her kullanimda yenisi uretilir
// Eski refresh token kullanilirsa = token theft tespit edilir

// WRONG: Refresh token kullanilabilir durumda birakmak
async function refresh(token: string) {
  const stored = await db.findRefreshToken(token);
  // Token kullanildi ama SILINMEDI — tekrar kullanilabilir
  return generateAccessToken(stored.userId);
}

// RIGHT: Rotation + reuse detection
async function refresh(token: string) {
  const stored = await db.findRefreshToken(token);
  if (!stored) {
    // Token bulunamadi — muhtemelen calinti, tum session'lari iptal et
    await db.revokeAllUserTokens(userId); // Hepsini temizle
    throw new SecurityError('Token reuse detected');
  }
  await db.deleteRefreshToken(token);          // Eskiyi sil
  return generateTokenPair(stored.userId);     // Yeni cift olustur
}
```

---

## Karar Matrisi — Hangi Durumda Ne Kullanilir?

| Senaryo | Tercih | Neden |
|---------|--------|-------|
| Public API (binlerce client) | JWT (short TTL) | Stateless, scalable, no session store |
| Kullanici web uygulamasi (login/logout) | Session (Redis) | Aninda iptal, admin panel icin kritik |
| Mobil uygulama (offline) | JWT + Refresh Token | Offline auth, rotate on connectivity |
| B2B SaaS — admin panel | Session | Admin revocation gerekli |
| B2B SaaS — API key | Opaque API key + DB | Uzun sureli, audit log, iptal edilebilir |
| Microservice inter-service | JWT (internal, short TTL) | Service-to-service, shared secret |
| Healthcare/finance | Session ZORUNLU | Regulatory: instant revocation |

---

## JWT Iptal Stratejileri

```typescript
// Yontem 1: Kisa TTL (en basit)
// 15 dakika access token — iptal gerekmiyor, suresi doluyor
// Dezavantaj: Her 15 dakikada refresh gerekmesi UX etkisi

// Yontem 2: Denylist (jti bazli)
async function logout(token: string) {
  const decoded = jwt.verify(token, secret) as JwtPayload;
  await redis.setex(
    `denylist:${decoded.jti}`,
    decoded.exp - Math.floor(Date.now() / 1000), // TTL = token kalan suresi
    '1',
  );
}
async function validateToken(token: string) {
  const decoded = jwt.verify(token, secret) as JwtPayload;
  if (await redis.exists(`denylist:${decoded.jti}`)) throw new UnauthorizedError();
  return decoded;
}

// Yontem 3: Short-lived + Refresh Rotation (onerilen)
// 15 dakika JWT + 30 gun rotating refresh token
// Logout = refresh token'i DB'den sil
// En iyi trade-off: stateless + revocable
```

---

## Session Storage Secenekleri

```
Redis (Onerilen):
+ Hizli read/write (~1ms)
+ TTL native destegi
+ Cluster modu ile yuksek erisilebilirlik
- Ayri infrastructure

DB (PostgreSQL/MySQL):
+ Mevcut altyapi, ekstra servis yok
+ Transaction ile atom islem
- Daha yavash, index gerekli
- Her request DB hit

JWT-in-Cookie Hybrid:
+ Stateless JWT avantaji
+ Cookie HttpOnly = XSS korumasi
+ Rotation ile revocable
- CSRF korumayi ayrica kur (SameSite=Strict)
```

---

## Claude Kurallari

1. "JWT kullanalim" onerisinde: "Anlik iptal gerekiyor mu?" sorusu sorulmali — evet cevabinda session veya denylist zorunlu.
2. JWT payload'inda sifre hash, SSN, kredi karti, ozel saglik bilgisi koyulamaz — yakalanirsa blokla.
3. Refresh token olmaksizca uzun sureli JWT (>1 saat) kabul edilmez — security risk.
4. Session cookie'lerde `httpOnly: true`, `secure: true`, `sameSite: 'strict'` zorunlu.
5. Refresh token DB'de plaintext saklanamaz — bcrypt veya SHA-256 hash zorunlu.
6. Healthcare / fintech uygulamalarinda JWT-only kabul edilmez — session veya denylist zorunlu (regulatory).
7. Token rotation uygulanmiyorsa refresh token theft senaryosu cozumsuz — rotation zorunlu.
