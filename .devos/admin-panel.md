---
id: admin-panel
title: Admin Panel Protocol
triggers: [admin panel, admin, dashboard, retool, refine, admin ui, backoffice]
domains: [backend, frontend]
taskTypes: [feature]
weight: 6
---

# Admin Panel Protocol

## Admin Panel Gerekliligi

```
Her B2C / B2B proje icin admin panel ZORUNLU:
- Kullanici yonetimi (listele, ban, role degistir)
- Icerik moderasyonu (onayla, reddet, sil)
- Sistem ayarlari (feature flags, config)
- Analytics dashboard (KPI'lar)
- Log viewer (hata ve islem loglari)
```

## Admin Panel Secenekleri

| Secenek | Kullanim | Complexity |
|---------|---------|-----------|
| Custom build | Tam kontrol, proje icinde | Yuksek |
| Retool / Appsmith | Hizli, drag-drop | Dusuk |
| AdminJS | Node.js projeleri | Orta |
| Django Admin | Django projeleri (built-in) | Dusuk |
| Rails Admin | Rails projeleri | Dusuk |
| Filament | Laravel projeleri | Dusuk |

## RBAC (Role-Based Access Control)

```
Roller:
  super_admin  → Her seye erisim
  admin        → Kullanici ve icerik yonetimi
  moderator    → Icerik moderasyonu
  support      → Kullanici bilgilerini goruntuleme (duzenleme yok)
  viewer       → Salt okunur erisim

Her API endpoint icin:
  @Roles('admin', 'super_admin')
  veya
  permission-based: 'users.write', 'content.delete'
```

## Audit Trail
```
Her admin islem loglanmali:
{
  "actor": "admin@email.com",
  "action": "user.ban",
  "target": "user:123",
  "changes": { "status": { "from": "active", "to": "banned" } },
  "reason": "Spam activity",
  "ip": "192.168.1.1",
  "timestamp": "2026-04-11T10:30:00Z"
}

- Log'lar immutable (silme/degistirme YASAK)
- Retention: min 1 yil
- Aranabilir (actor, action, target, tarih araliği)
```

## Claude Kurallari
1. Auth sistemi varsa -> admin role ZORUNLU
2. CRUD API -> admin endpoint'leri de ekle
3. User yonetimi -> ban/unban + role change + audit log
4. Sensitive islem -> audit trail ZORUNLU
5. Admin sayfasi -> auth guard + role check ZORUNLU
