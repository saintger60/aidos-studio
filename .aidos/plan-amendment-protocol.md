# Plan Amendment Protocol (GAP 2)

> Kullanici proje ortasinda buyuk bir karar degistirmek istediginde.

## Ne Zaman Tetiklenir

- "Supabase yerine Firebase kullanalim"
- "Bu feature'i cikaralim"
- "Mimariyi degistirelim"
- "Farkli bir odeme sistemi kullanalim"

## Akis

### 1. Blast Radius Analizi
```
Kullanici degisiklik istediginde ONCE:
  1. context-map.json oku — hangi dosyalar etkilenecek?
  2. plan.json oku — hangi task'lar etkilenecek?
  3. checkpoint.json oku — etkilenen task'lardan hangileri tamamlanmis?
  4. RAPOR VER:

  "Bu degisiklik su alanlari etkiler:
    - 5 tamamlanmis task yeniden yapilacak (T2.1.1 - T2.1.5)
    - 8 dosya degisecek (auth-service, db-session, 6 component)
    - Tahmini effort: [S/M/L]
    
  Devam etmemi istiyor musun?"
```

### 2. Onay Sonrasi
```
  1. Recovery point olustur: npm run recovery:save "Before [degisiklik]"
  2. ADR kaydet: npm run memory:save-decision "[ne degisti, neden]"
  3. Etkilenen task'lari checkpoint'ta "needs-revert" isaretle
  4. plan.json'a yeni migration task'lari ekle
  5. Yeni task'lardan baslayarak implement et
  6. Her degisiklik sonrasi gate calistir
  7. Tum etkilenen dosyalar icin regression test calistir
```

### 3. plan.json Guncelleme
```json
{
  "amendments": [
    {
      "id": "AMD-001",
      "date": "2026-04-12",
      "description": "Supabase → Firebase migration",
      "reason": "Client requirement change",
      "affectedTasks": ["T2.1.1", "T2.1.2", "T2.1.3"],
      "newTasks": ["T2.2.1", "T2.2.2", "T2.2.3"],
      "adr": "ADR-005"
    }
  ]
}
```

## Claude Kurallari
1. Buyuk degisiklik istenmeden ONCE blast radius analizi yap
2. ONCE recovery point olustur, SONRA degistir
3. ADR ZORUNLU — neden degisti kaydet
4. Etkilenen TUM dosyalari test et (max 5 siniri kalkar)
5. Regression test calistir (npm run test, sadece gate:dev degil)
