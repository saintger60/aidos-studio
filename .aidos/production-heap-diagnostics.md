---
id: production-heap-diagnostics
title: Production Memory Diagnostics
triggers: [memory leak, heap, heap dump, oom, memory profiling, gc, memory diagnostics, node heap]
domains: [observability, performance]
taskTypes: [bugfix, performance-tuning]
weight: 5
---

# Production Memory Diagnostics

## Senaryo

Production'da Node.js process bellek kullanımı sürekli artıyor. Restart sonrası
tekrarlanıyor. Debugger bağlayamazsın, heap dump yok, loglarda bir ipucu yok.
Bu kılavuz o durumda ne yapacağını tarif eder.

---

## Araçlar

| Araç | Ne Zaman |
|------|----------|
| `v8.writeHeapSnapshot()` | Programmatik snapshot — kod içinde |
| `--heapsnapshot-signal=SIGUSR2` | Signal ile tetikle — kod değişikliği gerekmez |
| `--inspect` | Chrome DevTools canlı bağlantısı — güvenli tünel zorunlu |
| `clinic.js heap` | Zaman içinde bellek büyümesini profille |
| `0x` | Flame graph — CPU + GC vizualizasyon |

---

## Snapshot Alma Yöntemleri

### 1. Signal ile (En Pratik — Kod Değişikliği Gerekmez)

```bash
# Node.js başlatırken flag ekle
node --heapsnapshot-signal=SIGUSR2 server.js

# Production'da PID bul
ps aux | grep node
# veya
cat /var/run/app.pid

# Snapshot tetikle
kill -USR2 <pid>
# Dosya: /proc/<pid>/cwd/Heap.{date}.heapsnapshot
# veya process.cwd() altında
```

### 2. Programmatik (HTTP Endpoint ile)

```typescript
import v8 from "v8";
import fs from "fs";
import path from "path";

// GUVENLIK: sadece admin token ile erişilebilir
app.get("/admin/heap-snapshot", authenticateAdmin, async (req, res) => {
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const filename = `heap-${timestamp}.heapsnapshot`;
  const filepath = path.join("/tmp", filename);

  // Snapshot yaz
  const snapshotPath = v8.writeHeapSnapshot(filepath);
  const stat = fs.statSync(snapshotPath);

  res.json({
    file: snapshotPath,
    sizeMB: (stat.size / 1024 / 1024).toFixed(1),
  });

  // Büyük dosya — S3'e yükle + local sil
  if (stat.size > 50 * 1024 * 1024) {
    await uploadToS3(snapshotPath, filename);
    fs.unlinkSync(snapshotPath); // local'i temizle
  }
});
```

### 3. Threshold Bazlı Otomatik Snapshot

```typescript
import v8 from "v8";

const HEAP_THRESHOLD_MB = 1024; // 1 GB

setInterval(() => {
  const usage = process.memoryUsage();
  const heapMB = usage.heapUsed / 1024 / 1024;

  if (heapMB > HEAP_THRESHOLD_MB) {
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    const filepath = `/tmp/auto-heap-${timestamp}.heapsnapshot`;
    v8.writeHeapSnapshot(filepath);
    console.error(`[HEAP] Threshold exceeded (${heapMB.toFixed(0)}MB), snapshot: ${filepath}`);

    // Bir sonraki snapshot için threshold'u yükselt (spam önle)
    HEAP_THRESHOLD_MB *= 1.5;
  }
}, 30_000); // 30 saniyede bir kontrol
```

---

## S3'e Güvenli Upload

```typescript
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import fs from "fs";

const s3 = new S3Client({ region: "eu-west-1" });

async function uploadHeapSnapshot(localPath: string, filename: string): Promise<string> {
  const body = fs.createReadStream(localPath);
  const key = `heap-snapshots/${process.env.NODE_ENV}/${filename}`;

  await s3.send(new PutObjectCommand({
    Bucket: process.env.HEAP_SNAPSHOT_BUCKET!,
    Key: key,
    Body: body,
    ServerSideEncryption: "AES256",  // şifrele — heap kişisel veri içerebilir
    // 7 gün sonra otomatik sil (S3 lifecycle rule ile)
  }));

  // Local dosyayı temizle
  fs.unlinkSync(localPath);
  const s3Url = `s3://${process.env.HEAP_SNAPSHOT_BUCKET}/${key}`;
  console.log(`[HEAP] Snapshot uploaded: ${s3Url}`);
  return s3Url;
}
```

---

## Analiz: Chrome DevTools

```
1. Chrome aç → F12 → Memory tab
2. "Load" → .heapsnapshot dosyasını yükle
3. Görünüm seçenekleri:
   - Summary: constructor'a göre grupla — en büyük sınıfları bul
   - Comparison: iki snapshot karşılaştır — büyüyen objeleri bul
   - Retainers: referans zincirini takip et — kim tutuyor?

Karşılaştırma workflow:
- Snapshot 1: uygulama başladıktan 5 dakika sonra
- Normal iş yükü: 10 dakika
- Snapshot 2: aynı süre sonra
- Comparison view: "+" olanlar (artan) büyük boyutlulara bak
```

---

## Yaygın Production Leak'leri

```typescript
// LEAK 1: Unbounded cache/map
const cache = new Map<string, SomeData>(); // YANLIS: hiç temizlenmiyor
// DOGRU: LRU veya TTL ile sınırla
import LRU from "lru-cache";
const cache = new LRU<string, SomeData>({ max: 500, ttl: 1000 * 60 * 5 });

// LEAK 2: Event listener birikimi
// YANLIS: her request'te listener ekle, kaldırmayı unut
app.use((req, res, next) => {
  req.socket.on("data", handler); // her request'te yeni listener ekleniyor!
  next();
});
// DOGRU: removeListener veya once kullan
app.use((req, res, next) => {
  req.socket.once("data", handler); // bir kere dinle, otomatik kaldır
  // veya: res.on("finish", () => req.socket.removeListener("data", handler));
  next();
});

// LEAK 3: setTimeout/setInterval'da closure capture
// YANLIS: büyük objeyi interval'da tut
const bigData = loadHugeArray(); // 500MB
const interval = setInterval(() => {
  process(bigData); // bigData interval temizlenene kadar GC edilemez
}, 1000);
// DOGRU: zayıf referans veya gerektiğinde yükle
const intervalRef = setInterval(async () => {
  const data = await loadHugeArray(); // her çağrıda yükle, GC edilebilir
  process(data);
}, 1000);

// LEAK 4: Module-level state birikimi
const errorLog: Error[] = []; // YANLIS: modül ömrü boyunca büyür
export function logError(e: Error) { errorLog.push(e); }

// DOGRU: sınırlı buffer
const MAX_ERRORS = 1000;
const errorLog: Error[] = [];
export function logError(e: Error) {
  errorLog.push(e);
  if (errorLog.length > MAX_ERRORS) errorLog.shift(); // sliding window
}

// LEAK 5: Promise chain birikimi
// YANLIS: çözülmemiş promise'ları tutmak
const pending: Promise<void>[] = [];
pending.push(fetch("...").then(handler)); // array büyür, asla temizlenmez
// DOGRU: WeakRef veya fire-and-forget pattern
fetch("...").then(handler).catch(console.error); // tutma
```

---

## Memory Pressure ve Health Check

```typescript
// process.memoryUsage() — health endpoint'te
app.get("/health/memory", (req, res) => {
  const mem = process.memoryUsage();
  const heapUsedMB = mem.heapUsed / 1024 / 1024;
  const heapTotalMB = mem.heapTotal / 1024 / 1024;
  const rssMB = mem.rss / 1024 / 1024;

  const status = heapUsedMB > 800 ? "warning" : "ok"; // 800MB eşik örneği

  res.status(status === "ok" ? 200 : 429).json({
    status,
    heapUsedMB: heapUsedMB.toFixed(1),
    heapTotalMB: heapTotalMB.toFixed(1),
    rssMB: rssMB.toFixed(1),
    heapUtilization: (heapUsedMB / heapTotalMB).toFixed(2),
  });
});

// GC gözlemleme
import { PerformanceObserver } from "perf_hooks";
const gcObserver = new PerformanceObserver((list) => {
  for (const entry of list.getEntries()) {
    if (entry.duration > 100) { // 100ms+ GC pause — alarm
      console.warn(`[GC] Long pause: ${entry.duration.toFixed(0)}ms (${entry.detail?.kind})`);
    }
  }
});
gcObserver.observe({ entryTypes: ["gc"] });
```

---

## Sürekli Gözlem Araçları

```typescript
// Datadog APM — otomatik heap profiling
// package.json: "dd-trace": "^5.0.0"
// server başlangıcında: import "dd-trace/init";
// DD_PROFILING_ENABLED=true env var

// Clinic.js — local profiling
// npx clinic heap -- node server.js
// npx clinic flame -- node server.js
// Rapor otomatik browser'da açılır

// Pyroscope (open-source, self-hosted)
import Pyroscope from "@pyroscope/nodejs";
Pyroscope.init({
  serverAddress: process.env.PYROSCOPE_SERVER!,
  appName: "my-app",
});
Pyroscope.start();
```

---

## Claude Kurallari

- Heap snapshot endpoint'i **admin authentication** arkasına koy — heap kişisel veri içerir
- Snapshot'u **`/tmp`** veya **S3 (kısa TTL + encrypted)** yaz — log'a asla
- S3'e upload sonrası **local dosyayı sil** — disk dolu bırakma
- Threshold bazlı otomatik snapshot: threshold'u her tetiklemede artır — spam önle
- Event listener: `on()` yerine **`once()`** veya **`removeListener()`** — unutulan listener'lar leak
- Module-level array/map'leri **sınırla** (LRU, sliding window) — unbounded birikme leak
- `setInterval` closure'larında büyük obje tutma — her iterasyonda yükle, GC'ye bırak
- `process.memoryUsage()` health endpoint'te izle — Kubernetes liveness probe ile entegre et
