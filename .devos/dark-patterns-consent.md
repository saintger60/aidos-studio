---
id: dark-patterns-consent
title: Dark Patterns + Consent UX + DSA/DMA
triggers: [dark patterns, consent ux, cookie banner, dsa, dma, consent mode, ethical design]
domains: [ux, compliance, privacy]
taskTypes: [design, security-review]
weight: 6
---

# Dark Patterns Avoidance + Consent UX + EU DSA/DMA Compliance

## Dark Pattern Nedir?

Harry Brignull'un tanımı: kullanıcıyı bilerek yanlış tercihe yönlendiren UI/UX.
Bugün **EU DSA** bunu açıkça yasaklıyor — küresel cironun **%6'sına kadar** ceza.

## Taksonomi (Brignull + Mathur et al.)

1. **Trick questions** — "Bülten almamak istemiyorum" checkbox
2. **Sneak into basket** — Sepete istenmeyen ürün
3. **Roach motel** — Kayıt 10 sn, iptal 10 adım
4. **Privacy Zuckering** — Gizli kişisel veri toplama
5. **Price comparison prevention** — Fiyat karşılaştırması zorlaştırma
6. **Misdirection** — Dikkat dağıtma
7. **Hidden costs** — Kargo/vergi son adımda ortaya çıkar
8. **Bait and switch** — Farklı sonuç üreten aksiyon
9. **Confirmshaming** — "Hayır, para kazanmak istemiyorum"
10. **Disguised ads** — Reklam içerik gibi görünür
11. **Forced continuity** — Ücretsiz deneme otomatik ücretliye döner
12. **Friend spam** — Kişi listesi istila

## EU DSA (Digital Services Act) 2024

- Dark pattern'leri **açıkça yasaklıyor**
- Very Large Online Platforms (VLOP) için ek yükümlülükler
- Ceza: **global ciro %6'sı**

## EU DMA (Digital Markets Act)

- Gatekeeper platformlar (Apple, Google, Meta, MS, Amazon, ByteDance)
- Interoperability zorunluluğu
- Default'u kullanıcı seçmeli (choice screen)

## GDPR Consent (Madde 4(11), 7)

Geçerli consent için 6 şart:

1. **Freely given** — zorlanmamış, "kabul et yoksa site kapanır" ilgisiz
2. **Specific** — her amaç için ayrı
3. **Informed** — ne için olduğu anlaşılır
4. **Unambiguous** — aktif aksiyon, pre-tick YASAK
5. **Separate** — diğer terms'ten ayrı
6. **Withdrawable** — geri almak kabul etmek kadar kolay

## Cookie Consent Done Right

```tsx
// WRONG — pre-ticked, "reject all" butonu yok, sadece "accept all"
<div className="cookie-banner">
  <p>Bu site çerez kullanır.</p>
  <input type="checkbox" checked readOnly /> Analytics {/* YASAK */}
  <input type="checkbox" checked readOnly /> Marketing {/* YASAK */}
  <button>Tamam</button> {/* Tek buton = zorlama */}
</div>

// RIGHT — granular, equal weight, reject all mevcut
<div className="cookie-banner" role="dialog" aria-labelledby="cc-title">
  <h2 id="cc-title">Çerez tercihleri</h2>
  <p>Hangi çerezlere izin vermek istersiniz?</p>

  <fieldset>
    <label><input type="checkbox" checked disabled /> Zorunlu (her zaman aktif)</label>
    <label><input type="checkbox" name="analytics" /> Analytics</label>
    <label><input type="checkbox" name="marketing" /> Marketing</label>
  </fieldset>

  {/* İki buton aynı vurguda — reject all kabul kadar kolay */}
  <div className="actions">
    <button className="primary" onClick={acceptAll}>Hepsini kabul et</button>
    <button className="primary" onClick={rejectAll}>Hepsini reddet</button>
    <button onClick={saveSelection}>Seçimi kaydet</button>
  </div>

  <a href="/privacy">Gizlilik politikası</a>
</div>
```

Consent withdraw kolaylığı: footer'da her zaman "Cookie tercihleri" linki.

## Subscription UX — "Click to Cancel"

**FTC Click-to-Cancel Rule** + EU consumer law:
İptal kayıttan **en az aynı kolaylıkta** olmalı.

```tsx
// WRONG — iptal için telefon etmeli, 5 ekran, confirmshaming
// → regülatör fail + kullanıcı nefreti

// RIGHT — tek buton iptal, onay, bitti
function CancelButton() {
  const [step, setStep] = useState<"idle" | "confirm" | "done">("idle");
  if (step === "done") return <p>Aboneliğiniz iptal edildi. Dönem sonuna kadar erişiminiz var.</p>;
  if (step === "confirm")
    return (
      <>
        <p>Aboneliğinizi iptal etmek istediğinizden emin misiniz?</p>
        <button onClick={confirm}>Evet, iptal et</button>
        <button onClick={() => setStep("idle")}>Vazgeç</button>
      </>
    );
  return <button onClick={() => setStep("confirm")}>Aboneliği iptal et</button>;
}
```

## Form Design Anti-Patterns

```tsx
// WRONG
<input placeholder="Email" required /> {/* required * işareti yok */}
{/* Sadece submit sonrası hata */}
{/* Invalid input diğer field'ları siliyor */}

// RIGHT
<label htmlFor="email">
  Email <span aria-label="zorunlu">*</span>
</label>
<input
  id="email"
  type="email"
  required
  aria-required="true"
  aria-invalid={hasError}
  aria-describedby="email-help"
  onBlur={validateInline}  // inline validation, submit beklemez
/>
<small id="email-help">ornek@firma.com</small>
{hasError && <p role="alert">Geçerli bir email girin</p>}
```

### Prensipler

- Label üstte (mobile uyumlu)
- Tek kolon (göz akışı daha hızlı)
- Inline validation (blur'da)
- Progressive disclosure (gerektiğinde açıl)
- Smart defaults (ülke = geo-IP, para = locale)
- Required işareti açık

## Confirmshaming → Neutral Copy

```
WRONG: "Hayır, para kazanmak istemiyorum"
WRONG: "Kaydolmak istemiyorum, öğrenme fırsatını kaçırmaya hazırım"

RIGHT: "Hayır, teşekkürler"
RIGHT: "Devam et" / "Şimdi değil"
```

## Error Recovery

- **Undo** — silme gibi aksiyonlar snackbar'da 5–10 sn undo
- **Confirmation** — yıkıcı aksiyonlar için (account delete)
- **Clear messaging** — "Bir şeyler yanlış" değil, "Email geçersiz: @ eksik"
- **Preserve input** — hata sonrası form'u silme

## Accessible Consent Dialog (A11Y)

```tsx
<div role="dialog" aria-modal="true" aria-labelledby="t" aria-describedby="d">
  <h2 id="t">Çerez tercihleri</h2>
  <p id="d">Sitenin çalışması için zorunlu çerezler her zaman aktiftir...</p>
  {/* focus trap, ESC ile kapanmaz (GDPR: aktif seçim şart) */}
</div>
```

## Ters Örnek

```
WRONG:
  - Pre-ticked "Marketing emails" checkbox
  - Confirmshaming kapat butonu
  - İptal için 5 ekran roach motel
  - Hidden shipping cost son adımda
  → DSA ceza + kullanıcı terk + marka zararı

RIGHT:
  - Reject all = Accept all (equal weight)
  - Neutral copy
  - Tek tıkla iptal
  - Fiyat şeffaflığı — toplam baştan
  → Yasal uyum + kullanıcı güveni
```

## Claude Kurallari

- Pre-ticked checkbox **asla** — GDPR ihlali, DSA fail
- "Reject all" butonu "Accept all" ile **aynı vurguda** olmalı
- Consent withdraw, consent vermek kadar **kolay** olmalı (footer link)
- Subscription iptali kayıttan **daha zor** olmamalı (FTC click-to-cancel)
- Confirmshaming copy **yasak** — neutral dil ("Hayır, teşekkürler")
- Hidden cost yok — toplam fiyat ilk ekranda görünsün
- Form'da label üstte, required işareti açık, inline validation
- Hata sonrası **input'u asla silme** — kullanıcı veri kaybını affetmez
- Yıkıcı aksiyonlarda undo (snackbar) veya confirmation
- Dark pattern detection'ı PR review'ında zorunlu — designer + eng birlikte
