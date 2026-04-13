---
id: onboarding-protocol
title: Onboarding & First-Time UX
triggers: [onboarding, first time ux, welcome flow, activation, empty state, tour, tutorial]
domains: [ux, frontend]
taskTypes: [feature, design]
weight: 7
---

# Onboarding & First-Time UX Protocol

## Progressive Disclosure

```
ASLA tum ozellikleri bir anda gosterme.
Kullaniciyi adim adim yonlendir:

Adim 1: Core value (30 saniye icinde "aha moment")
Adim 2: Temel setup (min gerekli bilgi)
Adim 3: Ilk basari (bir sey yaratmak/tamamlamak)
Adim 4: Kesif (ek ozellikleri kesfet)
```

## Onboarding Patterns

### 1. Welcome Screen
```
- App adı + kisa deger onerisi (1 cumle)
- 3 feature highlight (icon + 1 cumle)
- CTA: "Baslayalim" veya "Kayit Ol"
- Skip option (DAIMA mevcut)
```

### 2. Setup Wizard
```
- Max 3-5 adim (progress indicator ile)
- Her adimda 1 sey sor (overload etme)
- "Sonra yaparim" / Skip option her adimda
- Son adim: "Hazirsimiz!" + ana ekrana yonlendir
```

### 3. Empty State Onboarding
```
- Ilk girigte bos liste yerine rehber goster
- "Ilk [X]'inizi ekleyin" CTA
- Ornek data gosterme secenegi (demo mode)
- Tooltip/popover ile arayuz tanitimi
```

### 4. Contextual Tips
```
- Ilk kullanmda tooltips (1 kez goster, tekrarlama)
- "Biliyor muydunuz?" bildirim (haftada 1 max)
- Feature discovery: yeni ozellik badge'i
- Kapat/dismiss mumkun OLMALI
```

## Checklist Pattern

```
Yeni kullanici icin gorev listesi:
☑ Profil resmini ekle
☐ Ilk urununu ekle
☐ Odeme yontemini ayarla
☐ Takim uyelerini davet et

Progress: 1/4 tamamlandi [████░░░░░░░░░░░░]

- Gorsel progress bar
- Tamamlananlari goster (motivasyon)
- Her item tiklanabilir (direkt yonlendirme)
- %100'de kutlama (confetti, badge, vb.)
```

## Metrics

```
Onboarding basarisi olcumleri:
- Completion rate: kac kullanici onboarding'i bitirdi
- Time to first value: ilk degerli aksiyona kadar sure
- Drop-off points: hangi adimda terk ediliyor
- Activation rate: onboarding sonrasi aktif kullanim
```

## Claude Kurallari
1. Yeni proje -> onboarding flow ZORUNLU (welcome + 3 adim max)
2. Yeni liste sayfasi -> empty state ile rehber
3. Yeni form -> progressive disclosure (adim adim)
4. Yeni ozellik -> contextual tip (ilk kullandimda)
5. Onboarding'de ASLA zorunlu adim koyma (skip DAIMA mevcut)
