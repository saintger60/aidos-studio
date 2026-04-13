---
id: twelve-factor-app
title: Twelve-Factor App Methodology
triggers: [12 factor, twelve factor, config, env, stateless, disposability, build release run, 12factor]
domains: [devops, backend]
taskTypes: [infra-setup, discovery]
weight: 7
---

# Twelve-Factor App Methodology

> 2011'de Heroku tarafindan tanimlandi. Cloud-native, olceklenebilir uygulama icin temel kontrat.

---

## I. Codebase — Tek Kod Deposu

**TR: Bir uygulama = bir repo. Birden fazla deploy, ayni codebase'den.**

```bash
# WRONG: Ayni uygulama birden fazla repo'da
repo/app-production/
repo/app-staging/       # Farkli repo = farkli kod = drift
repo/app-development/

# RIGHT: Tek repo, ortama gore deploy
repo/my-app/            # Tek kaynak
  ├── .env.production   # Env vars — commit edilmez!
  ├── .env.staging
  └── src/

# Monorepo'da her service kendi codebase'i:
repo/platform/
  ├── apps/api/          # Ayri servis
  ├── apps/web/          # Ayri servis
  └── packages/shared/  # Ortak kod
```

---

## II. Dependencies — Bagimliliklari Acikca Tanimla

**TR: Sistem paketlerine guvenmek yasak. Her bagimlilik manifest dosyasinda olmali.**

```bash
# WRONG: "Sunucuda zaten var" varsayimi
# apt install imagemagick → deployment'ta olmayabilir

# RIGHT: Bagimliligi paket dosyasinda tanimla
# Node.js
npm install sharp              # package.json'a yazilir
# Python
pip install Pillow && pip freeze > requirements.txt
# Go
go get github.com/nfnt/resize  # go.mod'a yazilir

# Dogrulama: Temiz bir ortamda (Docker FROM scratch benzeri) caliyor mu?
docker run --rm node:20-slim sh -c "cd /app && npm ci && npm start"
```

---

## III. Config — Ortam Degiskenleri

**TR: Ortama gore degisen her deger environment variable olmali. Kod icine gommek YASAK.**

```typescript
// WRONG: Config kod icinde sabit
const DB_URL = 'postgres://prod-db:5432/myapp';
const API_KEY = 'sk_live_abc123'; // ASLA commit etme

// WRONG: Ortam bazli if/else
if (process.env.NODE_ENV === 'production') {
  dbUrl = 'postgres://prod-db:5432/myapp';
} else {
  dbUrl = 'postgres://localhost:5432/myapp_dev';
}

// RIGHT: Config tamamen ortam degiskenlerinden
const config = {
  database: {
    url: process.env.DATABASE_URL,   // zorunlu
    poolSize: parseInt(process.env.DB_POOL_SIZE ?? '10'),
  },
  redis: {
    url: process.env.REDIS_URL,      // zorunlu
  },
  jwt: {
    secret: process.env.JWT_SECRET,  // zorunlu
    ttl: process.env.JWT_TTL_SECONDS ?? '3600',
  },
} as const;

// Zorunlu env validation — startup'ta fail fast
const required = ['DATABASE_URL', 'REDIS_URL', 'JWT_SECRET'];
for (const key of required) {
  if (!process.env[key]) throw new Error(`Missing required env: ${key}`);
}
```

```bash
# .env.example — commit edilir, gercek degerler OLMAZ
DATABASE_URL=postgres://localhost:5432/myapp_dev
REDIS_URL=redis://localhost:6379
JWT_SECRET=replace-me-with-secure-random-value

# .gitignore
.env
.env.local
.env.production
```

---

## IV. Backing Services — Dis Servisler Kaynak Olarak

**TR: DB, cache, email, storage — hepsi URL ile baglanilan "kaynak". Lokal ile uzak arasinda fark olmamali.**

```typescript
// RIGHT: Backing service URL ile konfigure edilir
// Lokal development'ta: redis://localhost:6379
// Production'da: redis://redis-cluster.internal:6379
// Test'te: redis://test-redis:6379
const redis = new Redis(process.env.REDIS_URL);

// DB degisimi: Sadece env var degisir, kod dokunulmaz
const db = new Pool({ connectionString: process.env.DATABASE_URL });
```

---

## V. Build, Release, Run — Kesin Ayirim

**TR: Build = kod + bagimliliklar derle. Release = build + config. Run = production'da calistir.**

```dockerfile
# Build asamasi — artifact uretilir
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci --production
COPY src/ ./src/
RUN npm run build  # Immutable artifact

# Release asamasi — config eklenir (env vars runtime'da)
FROM node:20-alpine AS release
WORKDIR /app
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules

# Run asamasi — env vars inject edilir
ENV NODE_ENV=production
CMD ["node", "dist/main.js"]

# WRONG: Build sirasinda secret inject etme
# RUN DATABASE_URL=xxx npm run build  # Secret image'a gomulur!
```

---

## VI. Processes — Stateless, Share-Nothing

**TR: Her process hafizasiz baslar. State = backing service (DB, Redis). Local dosya/memory cache YASAK.**

```typescript
// WRONG: Local memory state — horizontal scale'de patliyar
const sessionStore = new Map<string, Session>(); // Pod 1'de var, Pod 2'de yok
const fileCache = new LRUCache(); // Restart'ta kaybolur

// RIGHT: State dis serviste
// Session → Redis
// File → S3 / R2 / Blob storage
// Cache → Redis / Memcached
const session = await redis.get(`session:${id}`);
const file = await s3.getObject({ Key: fileKey });
```

---

## VII. Port Binding — Port ile Servis Et

**TR: Uygulama kendi HTTP serverini calistirir, web server'a bagimli degildir.**

```typescript
// RIGHT: Self-contained HTTP server
import express from 'express';
const app = express();
const PORT = parseInt(process.env.PORT ?? '3000');
app.listen(PORT, () => console.log(`Listening on :${PORT}`));
// Nginx/Apache bir proxy olarak one gelir, bagimlilik degil
```

---

## VIII. Concurrency — Process Ile Scale

**TR: Yatay olcekleme = ayni process'ten daha fazla calistir. Thread yerine process.**

```bash
# WRONG: Tek process icinde threading ile scale
# node --max-old-space-size=8192 app.js  # Hafizayi sifdirma = kotu

# RIGHT: Birden fazla process
# Procfile (Heroku/Foreman)
web: node dist/web.js
worker: node dist/worker.js
scheduler: node dist/scheduler.js

# Kubernetes'te replica scaling
kubectl scale deployment api --replicas=5
```

---

## IX. Disposability — Hizli Baslatma, Zarif Kapanma

**TR: Baslatma suresi < 10 saniye. SIGTERM'e gelen islemleri bitir, sonra dur.**

```typescript
// Graceful shutdown
const server = app.listen(PORT);
let isShuttingDown = false;

process.on('SIGTERM', async () => {
  console.log('SIGTERM received, graceful shutdown...');
  isShuttingDown = true;

  // Yeni istek alma — load balancer bizi cikarsin
  server.close(async () => {
    // Devam eden islemleri bitir
    await Promise.all([
      db.end(),
      redis.quit(),
      messageQueue.drain(), // Kuyruktaki isleri bitir
    ]);
    console.log('Shutdown complete');
    process.exit(0);
  });
});

// Health check — shutdown sirasinda 503 don
app.get('/health', (req, res) => {
  if (isShuttingDown) return res.status(503).json({ status: 'shutting_down' });
  return res.json({ status: 'ok' });
});
```

---

## X. Dev/Prod Parity — Ortamlar Arasi Benzerlik

**TR: Dev, staging, prod moabildigince ayni olmali. "Bende calisiyor" sendromunu onler.**

```dockerfile
# Docker ile ortam paritesi
# docker-compose.yml (dev)
services:
  postgres:
    image: postgres:16  # Production ile AYNI versiyon
  redis:
    image: redis:7      # Production ile AYNI versiyon
  app:
    build: .
    environment:
      - NODE_ENV=development

# Yaygin anti-pattern: Dev SQLite, Prod PostgreSQL
# SQL syntax farki, feature farki → prod'da surpriz bug
```

---

## XI. Logs — Event Stream Olarak Ele Al

**TR: Log dosyasina yazma. stdout'a yaz. Toplama ortamin sorunudur.**

```typescript
// WRONG: Log dosyasina yazma
import fs from 'fs';
const logStream = fs.createWriteStream('/var/log/app.log');
logStream.write(`${new Date()} - User login: ${userId}\n`);

// RIGHT: stdout'a strukturlu log
// Winston, Pino, Bunyan gibi kutuphaneler stdout'a yazar
import pino from 'pino';
const logger = pino({ level: 'info' }); // stdout'a JSON
logger.info({ userId, event: 'login' }, 'User logged in');

// Toplama ortam saglar: Datadog, CloudWatch, ELK Stack
// docker logs my-container  ← stdout'tan toplaniyor
```

---

## XII. Admin Processes — Tek Seferlik Gorevler

**TR: DB migration, data temizleme, seed — production ortamindan calistir ama ayri process olarak.**

```bash
# WRONG: Migration uygulama baslarken otomatik calisir
# Tehlike: Birden fazla replica ayni anda calistirabilir!
# app.ts: await runMigrations(); → server.listen()

# RIGHT: Ayri one-off command
# Dockerfile CMD'den bagımsız
docker run --rm my-app node dist/migrate.js

# Kubernetes Job olarak
kubectl apply -f migration-job.yaml
kubectl wait --for=condition=complete job/db-migration

# package.json scripts
{
  "scripts": {
    "migrate": "prisma migrate deploy",
    "seed": "tsx scripts/seed.ts",
    "db:reset": "prisma migrate reset --force"
  }
}
```

---

## 12-Factor Audit Checklist

```
[ ] I.   Tek git repo, ortama gore deploy
[ ] II.  package.json / requirements.txt / go.mod tum bagimliliklar
[ ] III. Hicbir secret veya ortam config'i commit edilmemis
[ ] IV.  Dis servisler env var URL ile baglaniyor
[ ] V.   Dockerfile: build / release / run ayri asamalar
[ ] VI.  Local memory/file state yok — Redis/S3 kullaniliyor
[ ] VII. Uygulama kendi portunu bind ediyor
[ ] VIII.Scale = replica arttirma, thread hack degil
[ ] IX.  SIGTERM graceful shutdown uygulanmis
[ ] X.   Dev/prod DB versiyonu ayni
[ ] XI.  Logger stdout'a yaziyor, dosyaya degil
[ ] XII. Migration/seed ayri process, startup'ta degil
```

---

## Claude Kurallari

1. `.env` dosyasi commit edilirse BLOKLA — secret scanner devreye girmeli.
2. `app.listen()` oncesinde `await runMigrations()` gorulurse ayri process onerisi yap (Kural XII).
3. Local memory state (`new Map()` session, `new LRUCache()`) gorulurse Redis onerisi yap (Kural VI).
4. `NODE_ENV === 'production'` ile hardcoded config dallanmasi gorulurse env var kullanimi onerisi yap (Kural III).
5. Dockerfile tek asamali ise multi-stage build onerisi yap — build tool production image'a girmesin (Kural V).
6. Log dosyasina yazma tespit edilirse `pino`/`winston` + stdout migration onerisi yap (Kural XI).
7. SIGTERM handler olmayan servis graceful shutdown eksik olarak isaretlenmeli (Kural IX).
