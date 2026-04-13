---
id: prd-template
title: PRD Template
triggers: [prd, product requirements, spec, product doc, product spec]
domains: [process, documentation]
taskTypes: [docs, discovery]
weight: 5
---

# PRD (Product Requirements Document) Template

> Claude yeni bir proje veya buyuk feature baslatiginda bu sablonu kullanarak
> plan.json ONCESINDE bir PRD olusturur.

## {{FEATURE_NAME}} — PRD

### 1. Ozet
**Ne:** [Feature'in tek cumle aciklamasi]
**Neden:** [Is degeri — kullanici veya sirket icin ne kazandirir]
**Kim icin:** [Hedef kullanici segmenti]
**Basari metrigi:** [Nasil olcecegiz — conversion rate, DAU, NPS, vb.]

### 2. Problem
```
Mevcut durum: [Simdi ne oluyor]
Sorun: [Kullanicinin yasadigi problem]
Kanit: [Data, kullanici geri bildirimi, support ticket sayisi]
```

### 3. Cozum
```
Onerilen cozum: [Ne yapacagiz]
Kapsam: [MVP icinde ne var, ne yok]
Kapsam DISI: [Bilinçli olarak YAPILMAYACAK seyler]
```

### 4. Kullanici Hikayeleri
```
US-1: Kullanici olarak [rol], [eylem] yapabilmeliyim, cunku [neden].
  Kabul kriterleri:
  - [ ] [kriter 1]
  - [ ] [kriter 2]
  - [ ] [kriter 3]

US-2: ...
```

### 5. Tasarim
```
Wireframe/mockup: [Figma link veya aciklama]
Kullanici akisi:
  1. Kullanici [ekran]'a gelir
  2. [Eylem] yapar
  3. Sistem [tepki] verir
  4. Kullanici [sonuc]'u gorur
```

### 6. Teknik Notlar
```
Bagimlilklar: [Bu feature neye bagli — auth, payment, vb.]
API degisiklikleri: [Yeni endpoint veya mevcut degisiklik]
Database degisiklikleri: [Yeni tablo/kolon]
Third-party: [Yeni dis servis entegrasyonu]
```

### 7. Onceliklendirme
```
Oncelik: [P0-Critical / P1-High / P2-Medium / P3-Low]
MVP: [Evet/Hayir]
Tahmini effort: [S/M/L/XL]
```

### 8. Riskler
```
Risk 1: [Aciklama] -> Mitigation: [Ne yapacagiz]
Risk 2: [Aciklama] -> Mitigation: [Ne yapacagiz]
```

### 9. Basari Kriterleri
```
Launch sonrasi 2 hafta:
- [ ] [Metrik 1]: hedef deger
- [ ] [Metrik 2]: hedef deger
- [ ] Kritik bug yok
- [ ] Error rate < %1
```

---

## Claude Kullanim Kurali

1. Buyuk feature (>5 task) -> ONCE PRD olustur, kullaniciya goster
2. Kucuk feature (<5 task) -> PRD atla, direkt plan.json
3. PRD onayi -> plan.json olustur -> implement
4. PRD'deki kapsam DISI maddeleri ASLA implement etme
5. User story'deki kabul kriterlerini test olarak yaz
