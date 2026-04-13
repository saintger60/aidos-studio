---
id: ai-integration-protocol
title: AI / LLM Integration Protocol
triggers: [ai, llm, openai, anthropic, claude, gpt, embeddings, vector, rag, prompt, ai integration]
domains: [ai, backend]
taskTypes: [feature, infra-setup]
weight: 8
---

# AI / LLM Integration Protocol

## Model Selection
```
| Use Case | Model | Neden |
|----------|-------|-------|
| Complex reasoning | Claude Opus | En yetenekli |
| General tasks | Claude Sonnet | Denge: yetenek + maliyet |
| Simple/bulk tasks | Claude Haiku | En ucuz, en hizli |
| Embedding | text-embedding-3-small | Ucuz, yeterli |
| Image generation | DALL-E 3 / Midjourney | Kalite |
| Speech-to-text | Whisper | Acik kaynak, iyi kalite |
| Text-to-speech | ElevenLabs / OpenAI TTS | Dogal ses |
```

## Prompt Management
```
Prompt'lari kod icinde hardcode etme:
  - prompts/ klasorunde .md dosyalari
  - Version kontrolunde (git)
  - Template degiskenler: {{user_input}}, {{context}}
  - System prompt ayri, user prompt ayri

Prompt testing:
  - Her prompt degisikliginde regression test
  - Eval framework (expected output vs actual)
  - A/B test (yeni prompt vs eski)
```

## RAG (Retrieval-Augmented Generation)
```
Pipeline:
  1. Document ingestion (PDF, web, DB)
  2. Chunking (500-1000 token, overlap 100)
  3. Embedding (text-embedding-3-small)
  4. Vector DB (Pinecone / Supabase pgvector / ChromaDB)
  5. Query: embed question → similarity search → context → LLM

Kurallar:
  - Chunk size: 500-1000 token (cok buyuk = noise, cok kucuk = context loss)
  - Top-K: 3-5 chunk (daha fazlasi = noise)
  - Reranking: cohere rerank veya cross-encoder
  - Citation: her cevap icin kaynak goster
```

## AI Safety & Guardrails
```
- Input validation: max length, injection detection
- Output filtering: PII detection, harmful content check
- Rate limiting: per-user AI call limiti
- Cost cap: per-user daily/monthly token limit
- Fallback: AI fail ederse graceful degradation
- Human-in-the-loop: kritik kararlarda insan onayi
- Audit log: tum AI call'lari logla (input + output)
```

## Cost Management
```
Token budget per-call:
  Haiku:  ~$0.001 per call
  Sonnet: ~$0.01 per call
  Opus:   ~$0.10 per call

Optimizasyonlar:
  - Cache: ayni input → cache'den don
  - Streaming: uzun cevaplarda UX iyilestirmesi
  - Model tiering: basit = Haiku, complex = Sonnet
  - Prompt compression: gereksiz context'i kirp
  - Batch API: toplu islemler icin %50 ucuz
```

## .env.example
```
ANTHROPIC_API_KEY=
AI_MODEL_DEFAULT=claude-sonnet-4-6
AI_MAX_TOKENS=4096
AI_TEMPERATURE=0.7
AI_DAILY_BUDGET_USD=10
VECTOR_DB_URL=
EMBEDDING_MODEL=text-embedding-3-small
```

## Claude Kurallari
1. AI feature → rate limit + cost cap ZORUNLU
2. User input → LLM'e gondermeden validation
3. LLM output → PII + harmful content check
4. Prompt → prompts/ klasorunde, hardcode YASAK
5. RAG → citation (kaynak goster) ZORUNLU
6. AI fail → graceful fallback (bos ekran YASAK)
