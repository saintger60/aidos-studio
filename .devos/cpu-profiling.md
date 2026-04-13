---
id: cpu-profiling
title: CPU Profiling & Flame Graph
triggers: [cpu profiling, flame graph, perf, profiler, hotspot, cpu bound, profiling]
domains: [performance, observability]
taskTypes: [performance-tuning, bugfix]
weight: 5
---

# CPU Profiling & Flame Graph Protocol

"Slow" şikayeti → tahmin yürütme, **profile al**. Flame graph'ı yanlış okumak daha kötüsü. Production profiling sürekli açık olmalı; incident anında "profile yok" durumuna düşme.

## Ne Zaman Profile?

- P95/P99 latency sıçraması
- CPU %80+ sürekli
- Tek endpoint yavaş (başkaları normal)
- Memory leak (heap büyüyor)
- Event loop lag (Node.js `monitorEventLoopDelay`)
- Bundle size veya render süresi (browser)

## Tool Listesi (dil bazında)

| Dil | Tool | Kullanım |
|---|---|---|
| Node.js | `node --cpu-prof app.js` | CPU samples → `.cpuprofile` |
| Node.js | `clinic.js doctor / flame / bubbleprof` | Otomatik diagnosis |
| Node.js | `0x` | Tek komut flamegraph |
| Python | `py-spy record -o out.svg --pid 1234` | Sampling, prod-safe |
| Python | `cProfile + snakeviz` | Dev detaylı |
| Python | `scalene` | CPU + GPU + memory birlikte |
| Go | `import _ "net/http/pprof"` | `/debug/pprof/profile` |
| Go | `go tool pprof` | CPU/heap/block/mutex |
| Java | `async-profiler` | JIT-aware flame graph |
| Browser | Chrome DevTools Performance | Runtime + paint + layout |
| Browser | React Profiler | Component render time |

## Flame Graph Nasıl Okunur?

```
|---- http handler --------------------|  <- top of stack, bos vs dolu
|-- parse ----||-- db.query ----------||
              |-- json.stringify ---||
```

- **X-axis = time** (toplam sample sayısı), **call sequence DEĞİL** (sol-sağ alfabetik)
- **Y-axis = stack depth** (alt çağıran, üst çağrılan)
- **Genişlik = toplam süre** (self + çocuklar)
- **Geniş plato = hot path**, oraya optimize et
- **Yüksek stack = derin recursion / derin call chain**
- **Renk = rastgele** (bazı tool'lar package'a göre renklendirir — sadece gözü yormasın diye)

Aranacak pattern'ler:
1. **Geniş plato tek fonksiyon** → O(n²) algoritma, regex backtracking
2. **Yüksek kule** → derin recursion, middleware zinciri
3. **Tekrar eden merdiven** → N+1 query, for-loop içinde sync I/O
4. **JIT / GC baloncukları** → memory pressure, allocation hot path

## Node.js Örneği

```bash
# WRONG - micro-benchmark izole calistirip kazanimi asiyorsun
node -e "console.time('x'); for(let i=0;i<1e6;i++) doThing(); console.timeEnd('x')"

# RIGHT - prod-like load altinda profile al
autocannon -c 100 -d 30 http://localhost:3000/api/search &
node --cpu-prof --cpu-prof-dir=./profiles app.js
# profiles/CPU.*.cpuprofile dosyasini Chrome DevTools > Performance > Load
```

```js
// clinic.js akisi
npm i -g clinic autocannon
clinic doctor --autocannon [ -c 50 -d 20 / ] -- node app.js
// Sonuc: "You may have a Event Loop issue" + flame grafigi
```

## Go Örneği

```go
import (
  _ "net/http/pprof"
  "net/http"
)

// main icinde
go func() { http.ListenAndServe("localhost:6060", nil) }()
```

```bash
# 30 saniyelik CPU profile
go tool pprof http://localhost:6060/debug/pprof/profile?seconds=30
(pprof) top10
(pprof) list handleSearch
(pprof) web           # browser'da graph
```

## Browser — Chrome DevTools

1. **Performance tab** → Record → kullanıcı senaryosunu yap → Stop
2. **Main** track: ana thread aktivitesi
3. **Bottom-up**: self-time'a göre sırala, en ağır fonksiyon tepedе
4. **Flame chart**: timeline'daki her frame
5. **LCP/INP/CLS marker'ları** Web Vitals'a bağlı

React özel:
```tsx
// React DevTools Profiler sekmesi
<Profiler id="List" onRender={(id, phase, actual) => {
  if (actual > 16) console.warn(`${id} took ${actual}ms`)  // 60fps budget
}}>
  <List items={items} />
</Profiler>
```

## Sık Görülen Hot Path'ler

```js
// 1. Sync I/O event loop'ta
fs.readFileSync('./config.json')    // WRONG - her istekte okur
const config = fs.readFileSync(...) // RIGHT - startup'ta bir kez

// 2. Regex catastrophic backtracking
/^(a+)+$/.test('a'.repeat(30) + '!')  // WRONG - eksponansiyel
// RIGHT - anchor + possessive/atomic group veya string metodu

// 3. JSON.parse dev payload
JSON.parse(multiMBString)  // WRONG - main thread blokaji
// RIGHT - stream parser (JSONStream), ya da worker thread

// 4. N+1 ORM
for (const post of posts) post.author = await User.findById(post.authorId)
// RIGHT - eager load: Post.findAll({ include: [User] })

// 5. React gereksiz re-render
<List items={items.filter(...)} />   // WRONG - her render'da yeni ref
// RIGHT - useMemo
const filtered = useMemo(() => items.filter(...), [items])
```

## Production Continuous Profiling

- **Pyroscope** (Grafana) — eBPF + Node/Python/Go, flame graph tarihsel
- **Datadog Continuous Profiler** — APM ile entegre
- **Parca** — open source, Kubernetes-native
- **Google Cloud Profiler** — GCP entegre

Overhead < %2; 7/24 açık tut, incident olunca "geçen hafta vs bugün" kıyasla.

## Sampling vs Instrumentation

- **Sampling** (py-spy, pprof, async-profiler): periyodik stack snapshot, düşük overhead (< %5)
- **Instrumentation** (old cProfile): her call event, yüksek overhead ama tam doğruluk

Production → **sampling**. Dev → instrumentation kabul edilebilir.

## Step-by-Step Süreç

1. **Reproduce**: local/staging'de prod-like load üret (autocannon, k6)
2. **Baseline**: mevcut P50/P95/P99 ölç
3. **Capture**: 30-60 saniyelik profile
4. **Flame graph**: en geniş plato'yu bul
5. **Hypothesis**: "Bu fonksiyon çünkü X"
6. **Fix**: tek değişiklik yap
7. **Verify**: aynı yük altında tekrar profile + latency ölç
8. **Regression test**: benchmark CI'a ekle

**Yanlış**: devtools'ta localhost kısa test → prod'da fark yok. **Doğru**: tcpcopy/goreplay ile prod trafik kopyası, staging'de replay + profile.

## Claude Kurallari

- Performance şikayetinde önce **profile al**, sonra değişiklik öner
- Flame graph'ta X ekseni **time**, Y ekseni **stack depth** — call sequence değil
- Production'da continuous profiler (Pyroscope/Datadog) aktif olsun
- Micro-benchmark'a güvenme; prod-like load altında ölç
- Fix'ten sonra **aynı yükte** tekrar profile; kazanımı doğrula
- Node.js event loop lag > 100ms → profile tetikle
- Go'da `net/http/pprof`'u prod'da aç (internal network'e bağla)
- Regex'ler catastrophic backtracking için `re2`/`hyperscan` veya linter
- React'te `useMemo`/`useCallback`'i profile sonrası ekle (premature optimization yok)
- Flame graph'ı Git'e koymaya gerek yok ama sonuçları postmortem'e yaz
