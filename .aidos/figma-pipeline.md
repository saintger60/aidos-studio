---
id: figma-pipeline
title: Figma to Code Pipeline
triggers: [figma, figma to code, design handoff, dev mode, design tokens, component mapping, code connect]
domains: [design, frontend]
taskTypes: [design, feature]
weight: 7
---

# Figma -> Code Pipeline

## Kullanici Figma URL Paylastiginda

### Adim 1: Design Context Al
```
Figma URL'inden:
1. get_design_context ile kod + screenshot + hints al
2. get_metadata ile component bilgisi al
3. Code Connect varsa mevcut component mapping'i kullan
```

### Adim 2: Proje Token'lari ile Eslestir
```
Figma'daki renk -> .devos/design-tokens.json'daki en yakin renk
Figma'daki spacing -> token spacing degerleri
Figma'daki font -> token typography degerleri

ASLA raw hex color kullanma — DAIMA token referansi
ASLA pixel degeri hardcode etme — DAIMA spacing token
```

### Adim 3: Component Uret
```
1. Mevcut component library'de benzer var mi? -> REUSE
2. Yoksa yeni component olustur
3. Props interface tanimla
4. Responsive variants ekle
5. Dark mode variant ekle
6. Accessibility props ekle
```

### Adim 4: Review
```
- Screenshot ile karsilastir (visual diff)
- Token kullanimi dogru mu?
- Responsive break point'lerde dogru mu?
- Dark mode'da dogru mu?
- Accessibility: role, label, contrast
```
