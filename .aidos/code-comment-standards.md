---
id: code-comment-standards
title: Code Comment Standards
triggers: [comments, jsdoc, tsdoc, docstring, why comments, code comments]
domains: [engineering, documentation]
taskTypes: [docs, refactor]
weight: 5
---

# Code Comment Standards — Ne Zaman Yorum Yazilir?

> Kotu yorum yoktan betterdir, ama iyi kod coğu yorumdan iyidir. Yorum "NEDEN" anlatmalidir, "NE" yapildigini degil.

---

## Temel Kural: WHAT Degil WHY

```typescript
// WRONG: Kod zaten ne yaptigini gosteriyor — yorum tekrar
i++; // i'yi 1 artir
const users = await userRepository.findAll(); // tum kullanicilari getir
if (age >= 18) allowAccess(); // 18+ ise erisime izin ver

// RIGHT: Kod neden boyle yazildigini anlatmiyor — yorum gerekli
// XOR swap kullaniyoruz cunku bu hot path'te branch predictor basarisizligina
// neden olan gecici degisken maliyetini elimine ediyor (N>10000 benchmark: %23 daha hizli)
a = a ^ b;
b = a ^ b;
a = a ^ b;

// 30-gun bekleme suresi: Yasal gereksinim (GDPR Art. 17 + is kurali #LEGAL-142)
// Kullanici hesabini silebilir ama 30 gun icerisinde geri alabilir
const DELETION_GRACE_PERIOD_DAYS = 30;

// Safari 15.4 oncesi ResizeObserver loop limitinin asilmasi bir hata olarak raporlanir
// ancak aslinda normaldi — bu gozardi etme ozellikle bu browser versiyonu icin
if (e.message === 'ResizeObserver loop limit exceeded') return;
```

---

## TSDoc / JSDoc — Public API Zorunlu

```typescript
// Public fonksiyon/method/class icin TSDoc ZORUNLU
// Internal private metodlar icin opsiyonel

/**
 * Kullanici sifresi icin Argon2id hash uretir.
 *
 * @param password - Duz metin sifre (min 12 karakter)
 * @returns Argon2id formatinda hash string
 * @throws {ValidationError} Sifre minimum uzunlugu karsilamiyorsa
 *
 * @example
 * const hash = await hashPassword('my-secure-password');
 * // '$argon2id$v=19$m=65536,t=3,p=4$...'
 */
async function hashPassword(password: string): Promise<string> {
  if (password.length < 12) throw new ValidationError('Password too short');
  return argon2.hash(password, { type: argon2.argon2id });
}

/**
 * Siparis icin toplam vergi hesaplar.
 *
 * Hesaplama kurali: Vergi = subtotal * (1 + rate) - subtotal
 * Yuvarlamasiz hesap yapilir, son adimda banker's rounding uygulanir.
 * Kaynak: Muhasebe kurali #ACC-089, guncellenme: 2025-03
 *
 * @param subtotal - Vergisiz toplam (cents cinsinden, float precision hatasini onlemek icin)
 * @param region - ISO 3166-1 alpha-2 bolge kodu
 */
function calculateTax(subtotal: number, region: TaxRegion): Money { ... }
```

---

## TODO / FIXME Kurallari

```typescript
// WRONG: Ticket'siz TODO — kimse sahiplenmez, forever'a kalir
// TODO: Bunu duzelt
// FIXME: Bu cok yavas
// HACK: Bilemiyorum neden calisiyor

// RIGHT: Ticket + tarih + sahip
// TODO(#1247): Rate limiting henuz uygulanmadi — Q2 2026
// FIXME(#1301): N+1 query sorunu — @saintger sahip, oncelik: yuksek
// HACK(#1205): Stripe webhook imza dogrulamasi gecici olarak devre disi
//              Neden: SDK v4 ile uyumsuzluk. SDK guncellendikten sonra kaldir.
//              Tarih: 2026-03-15, @saintger
```

---

## Yorumlanan Kod — YASAK

```typescript
// WRONG: Yorumlanan kod main branch'te
// const oldCalculation = price * 1.08;
// function legacyFormat(date) { return moment(date).format('DD/MM/YYYY'); }
// if (process.env.ENABLE_EXPERIMENTAL) { ... }

// NEDEN YASAK:
// - Git history her versiyonu sakliyor — git log ile bulunabilir
// - Yorumlanan kod neden var, ne zaman silinecek — belirsiz
// - Code review'u kirletiyor
// - "Guvenlik icin birakalim" diyenlere: git revert daha guvenli

// Eger kodu geri almak istiyorsaniz: git revert, git checkout -- file
```

---

## Block Comment — Karar Noktalari

```typescript
// Kucuk, odakli block comment kabul edilir:

// Redis key expiry: 5 dakika — kullanici session'i bu sureye esiyor.
// Daha kisa: Too many cache misses altinda uygulama yavas.
// Daha uzun: Memory basinci artar (profil edildi: ~2GB at 10k concurrent)
const SESSION_TTL = 5 * 60;

// Fizibilite notu: Bu endpoint'te pagination olmasi gerekirdi
// ancak mevcut mobil client pagination desteklemiyor (v2.1 oncesi).
// v3.0 mobil release sonrasi paginate edilecek (ticket #INFRA-2043).
// Simdilik limit=1000 ile cap edildi.
app.get('/api/legacy/products', async (req, res) => {
  const products = await db.products.findAll({ limit: 1000 });
  ...
});
```

---

## Business Rule Yorumlari

```typescript
// Is kurallari kod icinde aciklanmali — dokumana git demek yeterli degil

function canUserRequestRefund(order: Order, requestDate: Date): boolean {
  // Is kurali (Musteri Hizmetleri Policy #CS-012, guncelleme: 2025-01):
  // - 30 gun icerisinde tam iade
  // - 31-60 gun: %50 kredi iadesi
  // - 60+ gun: Iade yok
  // Not: Fiziksel urun iadesi icin lojistik onayı da gerekli (ayri kontrol)
  const daysSincePurchase = differenceInDays(requestDate, order.purchasedAt);
  if (daysSincePurchase <= 30) return true;
  if (daysSincePurchase <= 60) return order.type === 'digital'; // Fiziksel iade yok
  return false;
}

// Finansal hesaplamada kesinlikle comment gerekli:
// IEEE 754 float precision sorunu: 0.1 + 0.2 !== 0.3
// Bu yuzden tum para hesaplamalari cents (integer) cinsinden yapilir
// Display icin /100 bolunur, hesaplama icin asla float
const totalCents = itemsCents + shippingCents + taxCents;
```

---

## Hack / Workaround Yorumlari

```typescript
// ZORUNLU: Her hack/workaround ticket link icermeli

// WORKAROUND(#1089): Next.js 13.4 getServerSideProps TypeScript bug'i
// https://github.com/vercel/next.js/issues/38236
// Context'te type assertion gerekiyor, Next 14'te duzeltildi
// Bu satiri Next 14 upgrade sonrasi kaldır — @saintger 2026-02-01
const ctx = context as GetServerSidePropsContext & { req: { rawBody: string } };
```

---

## Inline Yorumlar Okunurlugu Nasil Bozar?

```typescript
// WRONG: Her satira yorum — okunmasi zorlasiyor
const user = await db.findUser(id); // kullaniciy bul
if (!user) {                         // kullanici yoksa
  return null;                       // null don
}
user.lastSeen = new Date();          // son gorulme guncelle
await db.save(user);                 // kaydet
return user;                         // kullaniciy don

// RIGHT: Kod kendini anlatir, yorum gerekmiyor
const user = await db.findUser(id);
if (!user) return null;
user.lastSeen = new Date();
await db.save(user);
return user;
```

---

## Dil Bazinda Standartlar

```python
# Python — Google style docstring
def calculate_discount(price: float, tier: str) -> float:
    """Kullanici katmanina gore indirim uygular.

    Args:
        price: Vergisiz fiyat (TL).
        tier: Kullanici katmani ('standard', 'premium', 'enterprise').

    Returns:
        Indirim uygulanmis fiyat.

    Raises:
        ValueError: Bilinmeyen tier degerinde.

    Example:
        >>> calculate_discount(100.0, 'premium')
        90.0
    """
```

```go
// Go — godoc standardi
// getUserByID kullanici ID'si ile veritabanından kullanici getirir.
// Kullanici bulunamazsa (nil, nil) döner.
// DB hatalarında (nil, error) döner.
func getUserByID(ctx context.Context, id string) (*User, error) { ... }
```

---

## Claude Kurallari

1. "Ne yapildigini" anlatan yorumlar (kod zaten gosteriyor) gozlemlenmeli ve kaldirmasi onerilmeli.
2. Yorumlanan kod (`// old code`) main branch'te kesinlikle olmamali — git history kullanilmali.
3. Ticket olmayan TODO/FIXME yorumlara ticket linki eklenmesi zorunlu.
4. Public API (export edilen fonksiyon, class, type) TSDoc/JSDoc olmadan merge edilmemeli.
5. Hack/workaround kod yorumsuz kabul edilmez — neden var, ne zaman silinecek aciklanmali.
6. Business rule kod icinde comment olarak aciklanmali — sadece "bak: confluence#123" yeterli degil.
7. Inline yorum her satirda olmamali — kod okunurlugunu dusuren yorum kaldirmasi onerilmeli.
