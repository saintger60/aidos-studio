---
id: file-media
title: File Upload & Media Protocol
triggers: [file upload, media, image upload, s3, cdn, cloudinary, imagekit, transcoding, ffmpeg, dosya yukleme]
domains: [infrastructure, backend]
taskTypes: [feature]
weight: 8
---

# File Upload & Media Protocol

## Upload Strategy

```
Small files (<5MB):     Direct upload to server -> move to storage
Large files (>5MB):     Presigned URL -> direct to S3/Cloudflare R2
Images:                 Upload -> optimize -> CDN
Video:                  Upload -> transcode (background job)
```

## Storage Secimi

| Service | Kullanim | Maliyet |
|---------|---------|---------|
| Supabase Storage | Supabase projeler | Generous free tier |
| Cloudflare R2 | En ucuz, no egress fee | $0.015/GB/month |
| AWS S3 | Standart, her sey destekler | $0.023/GB + egress |
| UploadThing | Next.js odakli, basit API | Free tier mevcut |

## Image Processing

```
Upload sonrasi otomatik:
1. Resize: thumbnail (150px), medium (600px), large (1200px)
2. Format: WebP (fallback: JPEG)
3. Quality: 80% (visually lossless)
4. Strip metadata (EXIF — privacy)
5. CDN'e deploy

Frontend'de:
- next/image veya responsive srcset
- Blur placeholder (LQIP — Low Quality Image Placeholder)
- Lazy loading (viewport'a girince yukle)
- Max display size limit (hero: 1200px, thumb: 150px)
```

## Upload UX
```
1. Drag & drop zone + click to browse
2. File type validation (client-side — server-side'da da ZORUNLU)
3. Size limit goster ("Max 10MB")
4. Progress bar (buyuk dosyalar icin)
5. Preview (upload oncesi onizleme)
6. Cancel butonu
7. Error: "Dosya cok buyuk" / "Bu dosya turu desteklenmiyor"
8. Success: checkmark + preview
```

## Guvenlik
```
1. File type validation: extension + MIME type + magic bytes
2. Virus scan (buyuk projeler icin — ClamAV)
3. Max file size: server-side enforced
4. Filename sanitization (path traversal onleme)
5. Private files: signed URL ile erisim (expire: 1 saat)
6. ASLA kullanici upload'unu public/static'e koyma
```
