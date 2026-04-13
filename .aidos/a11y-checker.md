---
id: a11y-checker
title: Accessibility (a11y) Protocol
triggers: [a11y, accessibility, axe, wcag, screen reader, aria, keyboard, focus]
domains: [ux, frontend]
taskTypes: [audit, feature]
weight: 8
---

# Accessibility (a11y) Protocol

> WCAG 2.1 Level AA uyumluluk ZORUNLU. Bu kontroller gate'in parcasi.

## Her UI Component Icin Zorunlu

### 1. Semantic HTML
```
- <button> for actions (not <div onClick>)
- <a> for navigation (not <span onClick>)
- <nav>, <main>, <aside>, <header>, <footer> landmark'lari
- <h1>-<h6> hierarchy (skip etme, sirasini bozma)
- <label> for every <input> (htmlFor ile bagli)
- <ul>/<ol> for lists (not div > div)
```

### 2. ARIA (sadece gerektiginde)
```
- aria-label: gorunur label yoksa
- aria-describedby: ek aciklama gereken alanlar
- aria-expanded: acilir/kapanir elementler
- aria-live: dinamik icerik degisiklikleri
- role: custom component'ler icin
- ASLA aria-label ile gorunur text'i tekrarlama
```

### 3. Keyboard Navigation
```
- Tab order mantikli (tabIndex kullanmayi minimize et)
- Enter/Space ile buton aktivasyonu
- Escape ile modal/dropdown kapatma
- Arrow keys ile menu/list navigasyonu
- Focus visible (outline: ASLA kaldirma, style et)
- Focus trap: modal acikken arka plan tab edilemez
```

### 4. Color & Contrast
```
- Normal text: min 4.5:1 contrast ratio
- Large text (18px+): min 3:1 contrast ratio
- UI components: min 3:1 contrast ratio
- ASLA sadece renk ile bilgi verme (icon/text ekle)
- Color blind safe palette kullan
```

### 5. Images & Media
```
- Her <img> icin alt text (dekoratif ise alt="")
- Video: captions/subtitles
- Audio: transcript
- SVG icons: aria-hidden="true" + sr-only text
```

### 6. Forms
```
- Her input'un label'i olmali
- Error mesajlari aria-describedby ile bagli
- Required alanlar aria-required="true"
- Validation hatalari aninda gosterilmeli
- Form submit sonrasi focus yonetimi
```

### 7. Responsive & Dynamic
```
- 200% zoom'da icerik kaybolmamali
- Text resize 200%'e kadar desteklenmeli
- prefers-reduced-motion: animasyonlari kapat
- prefers-contrast: high contrast variant
- Touch target: min 44x44px
```

## Gate Entegrasyonu

Adapter'a gore a11y test araci:
- **nextjs/react**: eslint-plugin-jsx-a11y + axe-core
- **flutter**: flutter accessibility checker
- **swiftui**: Xcode Accessibility Inspector
- **android**: Accessibility Scanner

Gate step (enterprise preset):
```json
{
  "name": "Accessibility Check",
  "cmd": "npx eslint --rule '{\"jsx-a11y/alt-text\": \"error\", \"jsx-a11y/label-has-associated-control\": \"error\"}'",
  "devSkip": true
}
```

## Checklist (Her UI PR Icin)

- [ ] Keyboard ile tum islemler yapilabiliyor
- [ ] Screen reader ile anlamli okuma
- [ ] 4.5:1 contrast ratio (normal text)
- [ ] Focus indicator gorunur
- [ ] Form error'lari accessible
- [ ] Images'da alt text var
- [ ] No content hidden at 200% zoom
- [ ] prefers-reduced-motion destegi
