---
id: wcag22-protocol
title: WCAG 2.2 AA Compliance
triggers: [wcag, a11y, accessibility, aria, screen reader, wcag 2.2, contrast, keyboard nav]
domains: [ux, frontend, compliance]
taskTypes: [audit, feature]
weight: 8
---

# WCAG 2.2 AA Compliance Protocol

WCAG 2.2 (Ekim 2023) = 2.1'in süper seti, 9 yeni Success Criteria eklendi. **AA seviyesi legal minimum** (EAA 2025, ADA, Section 508). Auto-tool'lar ihlallerin sadece %40'ını yakalar — manual + screen reader test şart.

## WCAG 2.2 Yeni SC'ler (vs 2.1)

| SC | Seviye | Konu |
|---|---|---|
| 2.4.11 Focus Not Obscured (Minimum) | AA | Sticky header focus'u örtmesin |
| 2.4.12 Focus Not Obscured (Enhanced) | AAA | Tamamen görünür olsun |
| 2.4.13 Focus Appearance | AAA | Outline en az 2px + 3:1 kontrast |
| 2.5.7 Dragging Movements | AA | Drag'in alternatifi olsun (button) |
| 2.5.8 Target Size (Minimum) | AA | **24x24 CSS px** minimum |
| 3.2.6 Consistent Help | A | Yardım linki her sayfada aynı yerde |
| 3.3.7 Redundant Entry | A | Aynı bilgiyi tekrar istemeе |
| 3.3.8 Accessible Authentication (Min) | AA | Bilişsel test yok (captcha, hatırla) |
| 3.3.9 Accessible Authentication (Enh) | AAA | Object recognition da yok |

## 2.4.11 Focus Not Obscured

```css
/* WRONG - sticky header focus'u kapatir */
header { position: sticky; top: 0; height: 80px; }

/* RIGHT - scroll-padding focus'u icin alan birakir */
html { scroll-padding-top: 80px; }
:focus-visible { scroll-margin-top: 80px; }
```

## 2.5.8 Target Size 24x24

```css
/* WRONG - 16px icon button, parmakla ulasilmaz */
button.icon { width: 16px; height: 16px; padding: 0; }

/* RIGHT - gorsel kucuk olabilir ama hit area 24x24+ */
button.icon {
  min-width: 24px;
  min-height: 24px;
  padding: 8px;         /* 16 icon + 8 padding = 32x32 */
}
/* Alternatif: inline spacing exception — 24px aradan fazla varsa kucuk olabilir */
```

> **WCAG 24 vs Apple HIG 44 — Production hedef:**
>
> WCAG 2.2 SC 2.5.8 minimum **24×24 CSS px** dir, ama bu yalnizca yasal
> taban. Apple Human Interface Guidelines ve Material Design **44×44** /
> **48×48** dp onerir cunku gercek parmak hit oranlari 24px'te %30 daha
> fazla yanlis dokunma uretiyor.
>
> **DevOS production-grade hedefi: 40-44 CSS px.** WCAG 24 = "compliant
> minimum", 40-44 = "Apple/Google quality". Tailwind `min-h-10 min-w-10`
> (40px) veya `min-h-11 min-w-11` (44px) varsayilan.
>
> 24px sadece **inline spacing exception**'ta kabul edilir (paragraf
> icindeki link gibi, ardisik link'lerle arasinda ≥24px bos varsa).

## 3.3.8 Accessible Authentication

```html
<!-- WRONG - bilissel yuk (matematik, captcha) -->
<label>What is 7 + 3?</label>
<input type="text">

<!-- RIGHT - password manager + WebAuthn + magic link -->
<input type="email" autocomplete="username">
<input type="password" autocomplete="current-password">
<!-- veya passkey -->
<button onclick="navigator.credentials.get({publicKey: ...})">Sign in with passkey</button>
```

## Focus Management (SPA)

```tsx
// Route degisiminde focus'u sayfa baslıgına al, screen reader okur
import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'

export function PageTitle({ children }: { children: string }) {
  const ref = useRef<HTMLHeadingElement>(null)
  const { pathname } = useLocation()
  useEffect(() => {
    ref.current?.focus()
    document.title = `${children} · MyApp`
  }, [pathname, children])
  return <h1 ref={ref} tabIndex={-1}>{children}</h1>
}
```

## Focus Trap (Modal)

```tsx
// WRONG - modal acik ama Tab arka plana kacıyor
<div className="modal">{children}</div>

// RIGHT - focus modal icine kilitli, Esc kapatir
import { FocusTrap } from 'focus-trap-react'
<FocusTrap focusTrapOptions={{ escapeDeactivates: true, returnFocusOnDeactivate: true }}>
  <div role="dialog" aria-modal="true" aria-labelledby="modal-title">
    <h2 id="modal-title">Onay</h2>
    {children}
    <button onClick={close}>Kapat</button>
  </div>
</FocusTrap>
```

## Screen Reader Test Matrisi

| OS | SR | Browser | Kullanım |
|---|---|---|---|
| macOS | VoiceOver | Safari | **zorunlu** (primary Mac) |
| iOS | VoiceOver | Safari | **zorunlu** (mobile A11y) |
| Windows | NVDA (ücretsiz) | Firefox/Chrome | **zorunlu** (primary Windows) |
| Windows | JAWS | Chrome | Enterprise gerektiğinde |
| Android | TalkBack | Chrome | **zorunlu** (mobile) |

Komutlar:
- **VoiceOver**: `Cmd+F5` aç/kapa, `Ctrl+Opt+←/→` gez, `Ctrl+Opt+U` rotor
- **NVDA**: `Insert+N` menü, `H` başlık, `F` form field, `D` landmark

## Manuel Checklist

- [ ] **Keyboard only**: Tab, Shift+Tab, Esc, Enter, Space, Arrow — mouse'a dokunma
- [ ] **Skip link**: "Skip to main content" ilk Tab'da görünür
- [ ] **Heading structure**: `h1` bir kez, seviyelere atlama yok (`h2 → h4` ❌)
- [ ] **Form errors**: `aria-live="polite"` + `aria-describedby` error'a işaret eder
- [ ] **Color contrast**: normal text 4.5:1, large text 3:1, UI components 3:1
- [ ] **Zoom 200%**: yatay scroll yok, içerik kaybolmaz
- [ ] **Motion**: `prefers-reduced-motion` respect edilir
- [ ] **Focus visible**: her interactive element'te belirgin outline

## div onClick — Yanlış vs Doğru

```tsx
// WRONG - keyboard ile erisilemez, screen reader tanimaz
<div onClick={handleClick} className="btn">Sil</div>

// RIGHT - semantic + keyboard + ARIA
<button type="button" onClick={handleClick} className="btn">Sil</button>

// Eger gercekten div lazimsa (nadir):
<div role="button" tabIndex={0}
     onClick={handleClick}
     onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleClick() }}>
  Sil
</div>
```

## Form Errors — Live Region

```tsx
<form onSubmit={handleSubmit} noValidate>
  <label htmlFor="email">E-posta</label>
  <input id="email" type="email"
         aria-invalid={!!errors.email}
         aria-describedby={errors.email ? 'email-err' : undefined} />
  {errors.email && (
    <span id="email-err" role="alert" aria-live="assertive">
      {errors.email}
    </span>
  )}
</form>
```

## Otomatik Test'ler

CI: `axe-core-cli --tags wcag2a,wcag2aa,wcag22aa`, `pa11y-ci`, `@lhci/cli` a11y kategorisi.
Unit: `jest-axe` ile her component testinde `expect(await axe(container)).toHaveNoViolations()`.

## Claude Kurallari

- Her yeni component'e `jest-axe` ile unit a11y test yaz
- `div onClick` ASLA; her zaman semantic element (`<button>`, `<a>`, `<input>`)
- Interactive target minimum **24x24 CSS px** hit area (padding dahil)
- Modal'da focus trap + Escape + return focus zorunlu
- Route değişiminde `<h1>` focus'u programmatic al
- Form error'u `role="alert"` + `aria-live` + `aria-describedby` ile bağla
- Auth'ta captcha/matematik sorusu yok; passkey/magic link/password manager ile uyum
- VoiceOver + NVDA + TalkBack'te manuel test listesi ship öncesi
- Color contrast 4.5:1 normal text, 3:1 large/UI; token'da değerleri kilitle
- CI'da axe-core + Lighthouse a11y ≥ 95 gate
