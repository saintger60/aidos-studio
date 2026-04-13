---
id: product-brief-generator
title: Product Brief Generator
triggers: [product brief, brief, product doc, product spec, product discovery]
domains: [process, documentation]
taskTypes: [docs, discovery]
weight: 5
---

# Product Brief Generator (GAP 7)

> ui-brief.json'un urun versiyonu.
> Discovery fazinda olusturulur, her feature task'inda okunur.

## .devos/product-brief.json

```json
{
  "project": {
    "name": "FarmMarket",
    "oneLiner": "Ciftciler icin online pazar yeri",
    "coreValue": "Ciftcilerin aracisiz tuketiciye ulasmasi"
  },

  "targetUsers": [
    {
      "persona": "Ciftci Ahmet",
      "age": "35-55",
      "techLevel": "basic",
      "goals": ["Urunlerini satmak", "Adil fiyat almak"],
      "frustrations": ["Karmasik arayuzler", "Komisyon oranlari"],
      "context": "Tarlada, mobil telefon, tek el"
    },
    {
      "persona": "Tuketici Elif",
      "age": "25-40",
      "techLevel": "intermediate",
      "goals": ["Taze urun almak", "Ciftciyi desteklemek"],
      "frustrations": ["Teslimat suresi belirsiz", "Urun kalitesi garantisiz"]
    }
  ],

  "successMetrics": {
    "northStar": "Aylik aktif ciftci sayisi",
    "secondary": [
      "Haftalik siparis sayisi",
      "Ortalama sepet tutari",
      "Ciftci retention (D30)"
    ]
  },

  "scope": {
    "mvp": ["Auth", "Urun listeleme", "Siparis", "Odeme"],
    "v2": ["Chat", "Teslimat takibi", "Puanlama"],
    "notDoing": ["Toptan satis", "B2B", "Lojistik yonetimi"]
  },

  "constraints": {
    "mustSupport": ["Turkce", "Mobil oncelikli", "Dusuk internet hizi"],
    "mustAvoid": ["Cok adimli surecler", "Zorunlu kayit (browse icin)"],
    "legal": ["KVKK", "E-ticaret mevzuati"]
  }
}
```

## Discovery'de Nasil Olusturulur

Faz 1-2'de kullanici projeyi anlatirken:
1. Persona'lari cikart (kullanici anlattiysa)
2. Core value belirle
3. MVP scope belirle
4. "Yapilmayacaklar" listele (scope creep onleme)
5. Kisitlari not al
6. .devos/product-brief.json yaz
7. Kullaniciya goster, onayla

## Claude Her Feature Task'inda

```
1. product-brief.json oku
2. Bu feature hangi persona icin? → o persona'nin techLevel'ina uy
3. Bu feature MVP'de mi v2'de mi? → MVP disiysa YAPMA
4. "notDoing" listesinde mi? → listedelyse KESINLIKLE YAPMA
5. Basari metrigi ne? → feature bu metrige hizmet etmeli
6. Kisitlam ne? → "dusuk internet" → lazy load + small bundle
```

## Claude Kurallari
1. Feature task oncesi product-brief.json oku
2. Scope disindaki is → kullaniciya sor, onaysiz YAPMA
3. "notDoing" listesindeki is → REDDET
4. Belirsiz istek → product-brief ile GROUND et (generic cevap YASAK)
5. Yeni persona kesfedilirse → product-brief guncelle
