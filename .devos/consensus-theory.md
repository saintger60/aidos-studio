---
id: consensus-theory
title: Distributed Consensus
triggers: [raft, paxos, consensus, vector clocks, distributed systems, leader election, crdt, lamport]
domains: [backend, infrastructure]
taskTypes: [discovery, feature]
weight: 5
---

# Distributed Consensus (Raft, Paxos, Vector Clocks)

> Consensus'u "kendimiz yazariz" diyen her ekip split-brain'de yanar. Teoriyi bil, kutuphaneyi kullan.

## The Problem

N node var, her biri fail edebilir, ag mesaji kaybolabilir. Hepsi **ayni degere** nasil karar verir? Bu consensus'tur.

Kullanim alanlari: leader election, distributed lock, config/metadata store, replicated state machine.

## FLP Impossibility Theorem (1985)

Fischer–Lynch–Paterson: **tamamen asenkron** bir sistemde, tek bir node bile fail edebilirse, deterministic consensus **imkansizdir**.

Pratikte: timeout'lar + randomization ile "pratik olarak kesin" consensus elde ederiz. FLP, bir algoritmanin niye partial synchrony varsayimina dayandigini acikliyor.

## Paxos (Lamport, 1989)

Orijinal consensus algoritmasi. Roller: Proposer, Acceptor, Learner. 2-phase: Prepare → Accept. **Dogru implement etmek cehennem**. Multi-Paxos, EPaxos, Fast Paxos varyantlari var.

Kullanim: Google Chubby, Spanner. Yeni proje **Paxos yazmasin** — Raft veya hazir kutuphane.

## Raft (Ongaro & Ousterhout, 2014) — Understandable

Raft, Paxos'u ogretilebilir hale getirmek icin tasarlandi. 3 alt-problem:

### 1. Leader Election

- Her node **term** numarasina sahiptir (monotonic).
- Leader heartbeat gonderir. Kaybolursa follower'lar **randomized election timeout** (150-300ms) sonra candidate olur.
- Candidate: term++, kendi icin oy ver, RequestVote RPC'si yolla.
- **Majority** (N/2 + 1) oy alirsa leader.
- Split vote olursa yeni random timeout → tekrar.

### 2. Log Replication

- Client → leader. Leader log'a append, AppendEntries RPC ile follower'lara gonderir.
- **Majority** acknowledge edince entry **committed**. State machine'e uygulanir.
- Follower crash/slow olsa bile leader retry eder, eventually catches up.

### 3. Safety

- **Election Safety**: bir term'de en fazla bir leader.
- **Leader Completeness**: committed entry asla kaybolmaz.
- **State Machine Safety**: ayni index'te ayni komut.

## Leader Election Algoritmalari

| Algoritma | Ozet | Kullanim |
|---|---|---|
| **Bully** | En yuksek ID kazanir | Kucuk cluster, simple |
| **Ring** | Halka boyunca mesaj | Klasik, nadir |
| **Raft** | Randomized timeout + vote | Modern default |
| **ZAB** | ZooKeeper'in Paxos-benzeri | ZooKeeper |

## Split-Brain & Fencing Tokens

Split-brain = 2 node kendini leader saniyor. Sebep: network partition, yanlis timeout, slow GC pause.

**Fix**:
1. **Quorum** — sadece majority (N/2 + 1) leader olabilir. Even N kotu — 4 node'da partition 2-2 olursa ikisi de quorum yok.
2. **Fencing token** — her leader monotonically increasing bir token alir. Storage, eski token ile gelen yazimi reddeder.

```
WRONG:
Leader A (token=7) GC pause 30s
Leader B elected (token=8)
A wakes, writes "x=1" with token 7  ← storage should REJECT
```

```python
# RIGHT — storage enforces fencing
def write(key, value, leader_token):
    if leader_token < storage.max_seen_token:
        raise StaleFencingToken()  # eski leader, red
    storage.max_seen_token = leader_token
    storage.write(key, value)
```

## CAP & PACELC

- **CAP**: partition'da (P) Consistency (C) veya Availability (A)'dan birini sec. Partition olmadiginda ikisine de sahip olabilirsin.
- **PACELC**: P yoksa bile **Latency (L)** ve **Consistency (C)** arasinda tradeoff var.

Ornek: Spanner = CP + EL (partition'da consistency, normalde latency). DynamoDB = AP + EL.

## Consistency Models (zayiftan gucluye)

1. **Eventual** — nihayetinde ayni (Cassandra default)
2. **Read-your-writes** — kendi yazdigini goruyorsun
3. **Monotonic reads** — geriye gitmez
4. **Causal** — sebep-sonuc iliskisi korunur (vector clock)
5. **Sequential** — global bir sira var
6. **Linearizable** — gercek-zamanli global sira (en guclu, en pahali)

## Vector Clocks — Causality

Her node bir counter array tutar. Mesaj yollarken kendi counter'ini artirir.

```
Node A: [A:1, B:0, C:0]  ← A yazar
Node B: receives, becomes [A:1, B:1, C:0]  ← B sonra yazar
Node C: [A:0, B:0, C:1]  ← concurrent

[A:1,B:0,C:0] < [A:1,B:1,C:0]  happens-before
[A:1,B:0,C:0] || [A:0,B:0,C:1]  concurrent (conflict)
```

Kullanim: Dynamo, Riak — conflict detection, "last write wins" yerine business logic ile resolve.

## Lamport Timestamps

Single counter, her event'te `++`. Mesaj alirken `max(local, received) + 1`.

Causally related event'leri siralar ama **concurrent olanlari ayirt edemez**. Vector clock gerekli sebep budur.

## HLC (Hybrid Logical Clocks)

Physical time + logical counter. NTP drift'i tolere eder ama causality korur. CockroachDB, YugabyteDB kullanir.

## Real Systems

| System | Consensus | Use |
|---|---|---|
| **etcd** | Raft | k8s metadata, service discovery |
| **Consul** | Raft | service mesh, KV |
| **ZooKeeper** | ZAB | Kafka controller, Hadoop |
| **Spanner** | Paxos + TrueTime (GPS+atomic clock) | Global SQL |
| **CockroachDB** | Raft per range | Distributed SQL |
| **DynamoDB** | Gossip + vector clocks (eventual) | NoSQL AP |

## Wrong vs Right

```go
// WRONG — "startup'ta leader sec", fencing yok
func onStartup() {
    if isFirstNode() {
        becomeLeader()  // split-brain kapilari acik
    }
}
```

```go
// RIGHT — Raft library + fencing token
import "go.etcd.io/etcd/client/v3"

cli, _ := clientv3.New(clientv3.Config{Endpoints: endpoints})
// etcd lease ile leader election
session, _ := concurrency.NewSession(cli, concurrency.WithTTL(10))
election := concurrency.NewElection(session, "/leader/api")

ctx := context.Background()
if err := election.Campaign(ctx, myID); err != nil { return }

// Leader olduk. Her write'ta lease revision fencing token olarak
// downstream'e gonder.
token := session.Lease()
store.Write(key, value, int64(token))
```

## When do you need consensus?

| Ihtiyac | Consensus? |
|---|---|
| Leader election | **Evet** (Raft) |
| Distributed lock | **Evet** (with fencing) |
| Metadata/config store | **Evet** (etcd) |
| Cache invalidation | Gossip yeter |
| Member discovery | Gossip yeter (SWIM) |
| Rate limiting global | Genellikle hayir (best-effort) |

## Claude Kurallari

- **Asla** custom leader election yazma; etcd/Consul/ZK kullan.
- **Her zaman** distributed lock'larda **fencing token** kullan (sadece lock yetmez).
- **Her zaman** quorum icin **odd N** oner (3, 5, 7) — even N partition'da kotu.
- **Asla** wall clock'a guvenme siralama icin; Lamport/Vector/HLC kullan.
- Eventually consistent sistemde conflict'i business logic'te resolve et, "last write wins" son care.
- Kucuk scale'de gossip (SWIM) yeterliyse **consensus'u zorlama** — maliyetli.
- CAP/PACELC'i sist em secimi yaparken referans al (Spanner CP/EL, Dynamo AP/EL).
- Raft implementasyonu gerekirse hashicorp/raft veya etcd-io/raft kullan.
- Partition/fencing testi olmadan distributed lock PR'i **onayla deme**.
