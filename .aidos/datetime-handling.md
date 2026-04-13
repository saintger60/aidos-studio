---
id: datetime-handling
title: Date/Time Handling Pitfalls
triggers: [datetime, date, time, timezone, tz, dst, iso 8601, utc, temporal, date-fns, dayjs, luxon]
domains: [engineering]
taskTypes: [bugfix, feature]
weight: 8
---

# Date/Time Handling Pitfalls

## Neden Kritik?

Tarih/saat hataları production'da sinsi bir şekilde kendini gösterir: "dün" gibi
görünen kayıtlar, DST geçişinde kaybolan saatler, timezone'suz DB kayıtları,
kullanıcının farklı bir ülkede görmesi beklenmeyen zaman dilimleri.

---

## Sık Karşılaşılan Bug'lar

```typescript
// BUG 1: new Date("2024-01-15") UTC midnight parse eder, LOCAL değil
const d = new Date("2024-01-15");
console.log(d.toISOString()); // "2024-01-15T00:00:00.000Z"
// İstanbul'da (+3) bu tarih 14 Ocak 21:00 görünür!

// BUG 2: Date arithmetic across DST
const day = new Date("2026-03-08"); // ABD DST başlangıcından önce
day.setDate(day.getDate() + 1); // +24 saat ≠ bir gün sonra (23 saat)
// DST geçişinde "aynı gün" 23 veya 25 saat olabilir

// BUG 3: Timezone-naive string karşılaştırması
const a = "2024-03-10 02:30"; // hangi timezone?
const b = "2024-03-10 02:30"; // farklı timezone?
a === b; // true — ama gerçekte farklı anlar

// BUG 4: DST gap — bu an hiç var olmadı
// 14 Mart 2026 02:30 ABD EST → saatler 02:00'den 03:00'e atlar
// 02:30 yoktur, Date bu anı yanlış yorumlar
```

---

## Depolama Kuralları

```sql
-- YANLIS: timezone bilgisiz
created_at TIMESTAMP  -- hangi timezone? belirsiz

-- DOGRU: always UTC
created_at TIMESTAMPTZ  -- PostgreSQL: timezone-aware, UTC olarak saklar
user_timezone VARCHAR(50)  -- kullanıcının tercih ettiği timezone ayrı sütunda sakla
-- Örnek: "Europe/Istanbul", "America/New_York"
```

```typescript
// YANLIS: local date'i DB'ye yaz
const record = {
  createdAt: new Date().toLocaleDateString(), // "4/12/2026" — hangi TZ?
};

// DOGRU: always UTC ISO string veya Date objesi (Prisma/Drizzle UTC'ye çevirir)
const record = {
  createdAt: new Date().toISOString(), // "2026-04-12T10:00:00.000Z" — açık
};
```

---

## Temporal API (Tercih Edilen — Now Baseline)

```typescript
// Temporal: modern, immutable, timezone-aware
import { Temporal } from "@js-temporal/polyfill"; // veya native (Node 22+)

// Şu anki UTC zamanı
const now = Temporal.Now.instant();
console.log(now.toString()); // "2026-04-12T10:00:00Z"

// Kullanıcının timezone'unda şu an
const userTz = "Europe/Istanbul";
const localNow = Temporal.Now.zonedDateTimeISO(userTz);
console.log(localNow.toString()); // "2026-04-12T13:00:00+03:00[Europe/Istanbul]"

// Güvenli gün ekleme (DST farkındalıklı)
const tomorrow = localNow.add({ days: 1 }); // saati korur, DST'yi hesaplar

// DST-safe karşılaştırma
const a = Temporal.ZonedDateTime.from("2026-03-14T01:00:00[America/New_York]");
const b = Temporal.ZonedDateTime.from("2026-03-14T04:00:00[America/New_York]");
Temporal.ZonedDateTime.compare(a, b); // -1 (a önce)

// DB'den UTC instant olarak oku, kullanıcı TZ'ye çevir
function toUserTz(utcIso: string, userTimezone: string): string {
  const instant = Temporal.Instant.from(utcIso);
  const zdt = instant.toZonedDateTimeISO(userTimezone);
  return zdt.toLocaleString("tr-TR", { dateStyle: "long", timeStyle: "short" });
}
```

---

## date-fns + date-fns-tz (İkinci Tercih)

```typescript
import { addDays, format, isBefore } from "date-fns";
import { toZonedTime, fromZonedTime, format as tzFormat } from "date-fns-tz";

// YANLIS: timezone bilgisi olmadan işlem
const date = new Date("2026-03-14");
addDays(date, 1); // DST'yi hesaba katmayabilir

// DOGRU: timezone belirterek
const userTz = "America/New_York";
const utcDate = new Date("2026-03-14T06:00:00Z");
const localDate = toZonedTime(utcDate, userTz);
const formatted = tzFormat(localDate, "yyyy-MM-dd HH:mm:ssxxx", { timeZone: userTz });
// "2026-03-14 02:00:00-05:00" → veya DST sonrası -04:00

// Güvenli karşılaştırma
// YANLIS: < veya > kullanmak
const a = new Date("2026-01-01");
const b = new Date("2026-06-01");
if (a < b) { /* string'e dönüştürülebilir, ama tehlikeli */ }

// DOGRU: isBefore / isAfter
import { isBefore, isAfter } from "date-fns";
if (isBefore(a, b)) { /* güvenli */ }
```

---

## Görüntüleme Kuralları

```typescript
// YANLIS: hardcode format
const display = date.toLocaleDateString("en-US"); // kullanıcı TZ veya locale'i yok saydın

// DOGRU: Intl.DateTimeFormat — locale + timezone farkındalıklı
function formatForUser(
  utcIso: string,
  userTimezone: string,
  locale: string
): string {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: userTimezone,
  }).format(new Date(utcIso));
}

formatForUser("2026-04-12T10:00:00Z", "Europe/Istanbul", "tr-TR");
// "12 Nis 2026 13:00"

formatForUser("2026-04-12T10:00:00Z", "America/New_York", "en-US");
// "Apr 12, 2026, 6:00 AM"
```

---

## Cron / Scheduled Job Timezone

```typescript
// YANLIS: timezone belirtilmemiş cron
// "0 9 * * 1" — hangi timezone? UTC mi, server'ın TZ'si mi?
cron.schedule("0 9 * * 1", handler); // tehlikeli, sunucu TZ değişirse kırılır

// DOGRU: her zaman explicit timezone
import { CronJob } from "cron";
const job = new CronJob(
  "0 9 * * 1",     // Pazartesi 09:00
  handler,
  null,
  true,
  "Europe/Istanbul" // explicit TZ
);

// node-cron ile:
cron.schedule("0 9 * * 1", handler, { timezone: "Europe/Istanbul" });
```

---

## Kütüphane Seçimi

| Kütüphane | Durum | Ne Zaman |
|-----------|-------|----------|
| **Temporal API** | Baseline (Node 22+, polyfill mevcut) | Yeni projeler — tercih et |
| **date-fns + date-fns-tz** | Aktif, modüler | Temporal hazır değilse |
| **Luxon** | Aktif | Kapsamlı API istiyorsan |
| **Day.js** | Aktif, küçük | Bundle size kritikse, ama tz eklentisi gerekir |
| **Moment.js** | **DEPRECATED** | Asla yeni kod'da kullanma |

---

## Claude Kurallari

- DB'ye her zaman **UTC** yaz — `TIMESTAMPTZ` (PostgreSQL) veya ISO 8601 string
- Kullanıcı timezone'u ayrı bir sütun/field olarak sakla (`user_timezone`)
- Display katmanında UTC → kullanıcı TZ dönüşümü yap, asla DB'de local saklamayin
- `new Date("YYYY-MM-DD")` — UTC midnight parse eder, local değil; dikkatli kullan
- DST-safe gün ekleme için Temporal veya date-fns-tz kullan — `setDate()` yasak
- Karşılaştırmalar için `<`/`>` değil `isBefore`/`isAfter` veya `Temporal.compare` kullan
- Cron job'larda her zaman explicit timezone belirt
- `Moment.js` kullanma — deprecated, yeni kod'a ekleme
