---
id: file-upload-security
title: File Upload Security
triggers: [file upload, upload, mime, magic bytes, malware scan, antivirus, s3 upload, presigned url, yukle, dosya]
domains: [security, backend]
taskTypes: [feature, security-review]
weight: 8
---

# File Upload Security Protocol

Dosya upload = en istismar edilen vektörlerden biri. "Sadece resim kabul ediyorum" Content-Type header'ına güvenmek demektir — **yalan söyler**. SVG XSS, polyglot, zip bomb, path traversal; hepsi gerçek production exploitleri.

## Saldırı Vektörleri

| Vektör | Örnek |
|---|---|
| SVG XSS | `<svg><script>alert(document.cookie)</script></svg>` |
| Polyglot | GIF89a başlıklı PHP payload (`<?php`) |
| Decompression bomb | 42KB zip → 4.5PB açıldığında |
| Path traversal | filename=`../../etc/passwd` |
| Content-Type smuggling | Header `image/png`, body HTML |
| EXIF leak | GPS koordinatı public CDN'de |
| Executable upload | `.php`, `.jsp`, `.aspx` → RCE |
| ImageMagick RCE | CVE-2016-3714 ("ImageTragick") |
| ZIP slip | arşivde `../../evil.sh` |

## Savunma Katmanları

1. **Extension allowlist** (blocklist değil)
2. **Magic byte check** (gerçek tür)
3. **Size limit** (server + reverse proxy)
4. **Re-encode** (metadata temizle, exploit neutralize)
5. **EXIF strip**
6. **Random filename**
7. **Webroot dışında sakla** + signed URL ile serve
8. **Antivirus scan** (ClamAV)
9. **Separate CDN domain** (cookie isolation)
10. **CSP frame restriction**

## Magic Byte Check

```js
// WRONG - Content-Type header'ina guven, user yalan soyler
if (req.file.mimetype === 'image/png') saveFile(req.file)

// RIGHT - gercek dosya turu icerik'ten okunur
import { fileTypeFromBuffer } from 'file-type'

const ALLOWED = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif'])

const type = await fileTypeFromBuffer(req.file.buffer)
if (!type || !ALLOWED.has(type.mime)) {
  throw new Error('invalid_file_type')
}
// type.ext de dogru uzantiyi verir (user'in .jpg yazmasina bakma)
```

Python: `magic.from_buffer(bytes, mime=True)` aynı mantık.

## Re-encode (exploit neutralize)

```js
// WRONG - kullanicinin png'sini dogrudan kaydet, polyglot kaliyor
fs.writeFileSync(`./uploads/${name}`, buffer)

// RIGHT - sharp ile re-encode → binary temizlenir
import sharp from 'sharp'

const cleaned = await sharp(req.file.buffer, { failOn: 'error', limitInputPixels: 25_000_000 })
  .rotate()              // EXIF orientation uygula
  .resize(2048, 2048, { fit: 'inside', withoutEnlargement: true })
  .toFormat('webp', { quality: 85 })
  .withMetadata({ exif: {} })   // EXIF temizle
  .toBuffer()

// cleaned = sadece piksel verisi, enjekte edilmis kod yok
```

**limitInputPixels** = decompression bomb koruması. 25M piksel limit kritik.

## SVG — Özel Durum

SVG = XML = `<script>` çalışır. İki seçenek:

```js
// 1) SVG'yi tamamen reddet
const BLOCKED = new Set(['image/svg+xml'])

// 2) Veya DOMPurify ile sanitize (sadece gerekiyorsa)
import DOMPurify from 'isomorphic-dompurify'
const clean = DOMPurify.sanitize(svgString, {
  USE_PROFILES: { svg: true, svgFilters: true },
  FORBID_TAGS: ['script', 'foreignObject'],
  FORBID_ATTR: ['onload', 'onerror', 'onclick']
})
```

Sadece sanitize yetmez — ayrıca **farklı domain'den serve et**:
```
uploads.example.com  (cookie yok, CSP strict)
```
Aynı origin'den SVG servis etmek XSS riskidir.

## Filename Güvenliği

```js
// WRONG - user filename'i direkt kullan
const path = `./uploads/${req.file.originalname}`
// ../../etc/passwd, "; rm -rf /", null byte (%00) bypass

// RIGHT - rastgele ID + temizlenmis uzanti
import { randomUUID } from 'crypto'
const safeExt = type.ext.replace(/[^a-z0-9]/gi, '').slice(0, 5)
const filename = `${randomUUID()}.${safeExt}`
const path = path.join('/var/uploads', filename)

// path traversal son kontrolu
if (!path.startsWith('/var/uploads/')) throw new Error('bad path')
```

## Size Limit (katmanlı)

Nginx `client_max_body_size 10M`, Express `multer({ limits: { fileSize: 10*1024*1024 } })`. **Decompression bomb** için zip açmadan önce `uncompressedSize` toplamını kontrol et (>100MB reddet).

## S3 Presigned URL (önerilen)

Upload backend'inden geçmez, doğrudan S3'e gider; server'ı offload eder.

```js
// WRONG - client-side CONTENT_TYPE'i guvenmek
const url = await s3.getSignedUrl('putObject', { Bucket, Key: req.body.filename })

// RIGHT - POST policy + conditions (boyut, MIME, prefix)
import { createPresignedPost } from '@aws-sdk/s3-presigned-post'

const { url, fields } = await createPresignedPost(s3Client, {
  Bucket: 'uploads',
  Key: `u/${userId}/${randomUUID()}`,   // kullanici kendi prefix'ine yazabilir
  Expires: 300,                          // 5 dakika TTL
  Conditions: [
    ['content-length-range', 0, 10 * 1024 * 1024],   // max 10MB
    ['starts-with', '$Content-Type', 'image/'],       // sadece image/*
    ['starts-with', '$key', `u/${userId}/`]           // prefix lock
  ],
  Fields: { acl: 'private' }
})

return res.json({ url, fields })
```

Upload sonrası S3 event → Lambda → magic byte + re-encode + virus scan.

## Minimum-Dependency Magic Byte Snippet (Library Yokken)

DevOS'un `startup-mvp` preset'inde `file-type` paketi **otomatik yüklü
değildir**. Küçük bir upload endpoint'i için ek dependency istemezseniz
aşağıdaki hand-roll resmen **bless edilmiş**. PNG / JPEG / GIF / WebP
tanıma için yeterli. SVG ve PDF için ayrıca XML/text sniff gerek.

```typescript
// lib/magic-bytes.ts — sıfır dependency, PNG/JPEG/GIF/WebP/SVG tanıma
export type DetectedMime =
  | "image/png"
  | "image/jpeg"
  | "image/gif"
  | "image/webp"
  | "image/svg+xml"
  | "application/pdf"
  | null;

export function detectMime(buf: Uint8Array): DetectedMime {
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf.length >= 8 &&
    buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 &&
    buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a
  ) return "image/png";

  // JPEG: FF D8 FF
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff)
    return "image/jpeg";

  // GIF87a / GIF89a
  if (
    buf.length >= 6 &&
    buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x38 &&
    (buf[4] === 0x37 || buf[4] === 0x39) && buf[5] === 0x61
  ) return "image/gif";

  // WebP: "RIFF"....."WEBP"
  if (
    buf.length >= 12 &&
    buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46 &&
    buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50
  ) return "image/webp";

  // PDF: "%PDF-"
  if (
    buf.length >= 5 &&
    buf[0] === 0x25 && buf[1] === 0x50 && buf[2] === 0x44 && buf[3] === 0x46 &&
    buf[4] === 0x2d
  ) return "application/pdf";

  // SVG: XML / "<svg" prefix (text sniff — hem UTF-8 BOM hem düz <svg)
  const start = new TextDecoder("utf-8", { fatal: false })
    .decode(buf.subarray(0, Math.min(buf.length, 1024)))
    .trim()
    .toLowerCase();
  if (start.startsWith("<?xml") || start.startsWith("<svg")) return "image/svg+xml";

  return null;
}
```

**Wrong:** Content-Type header'ına güven
```typescript
if (req.headers.get("content-type") === "image/png") { /* kabul */ }
```

**Right:** Magic byte üzerinden doğrula
```typescript
import { detectMime } from "@/lib/magic-bytes";

const buf = new Uint8Array(await req.arrayBuffer());
const actual = detectMime(buf);

// Header'la çakışma zaten saldırı işareti
const claimed = req.headers.get("content-type");
if (claimed && !claimed.startsWith(actual ?? "")) {
  return new Response("Content-Type smuggling detected", { status: 400 });
}

// Allowlist — SVG reddedilir (XSS riski)
const allowed = ["image/png", "image/jpeg", "image/gif", "image/webp"];
if (!actual || !allowed.includes(actual)) {
  return new Response("Unsupported type", { status: 415 });
}
```

**Ne zaman `file-type` kütüphanesine geçmeli:**
- ZIP / Office (docx/xlsx) / Video / Audio desteği
- 100+ format coverage gereken CMS tipi proje
- Enterprise preset (DevOS suggest eder)

## Antivirus + CDN Separation

```js
import NodeClam from 'clamscan'
const clam = await new NodeClam().init({ clamdscan: { host: 'clamd', port: 3310 } })
const { isInfected } = await clam.scanBuffer(buf)
if (isInfected) throw new Error('infected')
```

`uploads.example.com` ayrı subdomain → CloudFront, **zero cookie**, strict CSP. SVG script'i `app.example.com` cookie'sine erişemez (same-origin policy).

## Son Akış (özet)

1. multer memory → 2. `fileTypeFromBuffer` magic byte → 3. sharp re-encode + strip EXIF → 4. ClamAV scan → 5. random UUID filename → 6. S3 `putObject` (private ACL) → 7. signed GET URL döndür.

## Claude Kurallari

- Content-Type header'ına ASLA güvenme; magic byte (`file-type`, `python-magic`) zorunlu
- Image'ları her zaman re-encode et (sharp/Pillow) — EXIF + exploit temizliği
- SVG'yi default reddet; gerekirse DOMPurify + ayrı subdomain
- Filename = random UUID; user input dosya sistemine asla geçmesin
- Size limit hem nginx hem app seviyesinde; decompression bomb için pixel limit
- Upload'ları webroot **dışında** sakla; signed URL ile serve et
- `uploads.example.com` ayrı subdomain; cookie isolation zorunlu
- S3 presigned POST + conditions (max size, MIME prefix, key prefix) kullan
- ClamAV scan pipeline'a ekle; virus = hard fail
- EXIF GPS koordinatı dahil metadata her zaman strip
- `.php`, `.jsp`, `.aspx` gibi executable uzantılar allowlist'te ASLA yok
