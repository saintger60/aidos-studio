---
id: vendor-selection-protocol
title: Vendor Selection Protocol
triggers: [vendor, vendor selection, buy vs build, rfp, rfi, procurement, third party]
domains: [process, governance]
taskTypes: [discovery, audit]
weight: 4
---

# Vendor Selection Protocol

> Every vendor is a dependency. Choose deliberately, exit cleanly.

---

## 1. Vendor Evaluation Criteria

Score each vendor 1-5 on every dimension before deciding.

| Dimension | Weight | Questions to Answer |
|---|---|---|
| Pricing | 20% | Predictable? Scales with you? Hidden fees? |
| SLA / Reliability | 20% | Uptime guarantee? Historical incident rate? |
| Security | 15% | SOC2? GDPR compliant? Data residency options? |
| Support | 15% | Response time? Human or bot? Escalation path? |
| Documentation | 10% | Can your team self-serve? SDK quality? |
| Scale ceiling | 10% | What breaks at 10x your current load? |
| Integration | 10% | Existing ecosystem fit? Migration complexity? |

**Minimum passing score**: 3.0 weighted average. Do not adopt a vendor scoring below 3.0.

## 2. Build vs Buy Decision Matrix

Build when ALL of the following are true:
- [ ] Core differentiator (users choose you partly because of this)
- [ ] No vendor does it well enough for your use case
- [ ] Team has bandwidth and expertise
- [ ] Long-term maintenance cost < vendor cost

Buy when ANY of the following is true:
- [ ] Commodity infrastructure (auth, email, payments, monitoring)
- [ ] Vendor solution is 80%+ of what you need
- [ ] Build would take >2 weeks of engineering
- [ ] Regulatory/compliance expertise required (payments, identity)

**Default rule**: Buy first. Only build if buy is genuinely insufficient after evaluation.

## 3. Lock-in Risk Assessment

| Lock-in Level | Description | Example | Mitigation |
|---|---|---|---|
| Low | Open standards, easy export | PostgreSQL, S3-compatible storage | Minimal |
| Medium | Proprietary APIs but migratable | Stripe, Resend | Abstraction layer in code |
| High | Deep integration, migration costly | Salesforce, proprietary DB | Contractual exit terms + regular export |
| Critical | No migration path | Proprietary AI training data | Avoid if possible |

**Rule**: No Critical lock-in vendors without explicit founder approval and documented exit strategy.

## 4. Cost Comparison Framework

| Cost Type | Track |
|---|---|
| Initial (setup/migration) | One-time engineering hours + fees |
| Recurring | Monthly/annual subscription at current + 10x scale |
| Switching cost | Engineering days to migrate + downtime risk |
| Hidden costs | Overages, egress fees, support tier, add-ons |

**Rule**: Always model cost at 10x current scale. Many vendors look cheap at $0 and become expensive at scale.

## 5. Three-Vendor Rule

Never select a vendor without comparing at least 3 alternatives.

**Process**:
1. Define requirements (must-have + nice-to-have)
2. Identify 3 vendors meeting must-haves
3. Score all 3 on evaluation matrix
4. Document decision in `docs/vendor-decisions/[category]-[date].md`
5. Review annually or when billing exceeds $500/month

---

## 6. Vendor Categories + Recommendations

### Hosting

| Vendor | Best For | Pricing Model | Lock-in | Recommend |
|---|---|---|---|---|
| Vercel | Next.js, JAMstack | Usage-based | Medium | Yes, for frontend |
| Railway | Full-stack, Docker | Usage-based | Low | Yes, for startups |
| Fly.io | Global edge, containers | Usage-based | Low | Yes, for latency-sensitive |
| AWS | Scale, control, compliance | Complex | High | Only post-PMF |

### Database

| Vendor | Best For | Pricing | Lock-in | Recommend |
|---|---|---|---|---|
| Supabase | Postgres + realtime + auth | Free tier + usage | Low | Yes, for most apps |
| Neon | Serverless Postgres, branching | Usage-based | Low | Yes, for serverless |
| PlanetScale | MySQL, high-scale reads | Usage-based | Medium | For MySQL teams |
| Self-hosted Postgres | Full control, no vendor | Infra cost only | None | Post-PMF with DevOps |

### Auth

| Vendor | Best For | Pricing | Lock-in | Recommend |
|---|---|---|---|---|
| Clerk | DX, UI components, orgs | Per MAU | Medium | Yes, for B2B SaaS |
| Supabase Auth | Tight Supabase integration | Included | Low | If using Supabase |
| NextAuth / Auth.js | Open source, flexible | Free | None | If you want control |
| Auth0 | Enterprise, compliance | Per MAU (expensive) | High | Enterprise only |

### Payment

| Vendor | Best For | Pricing | Lock-in | Recommend |
|---|---|---|---|---|
| Stripe | Global, subscriptions, billing | 2.9% + $0.30 | Medium | Default for most |
| Iyzico | Turkey market | Competitive TR rates | Medium | TR-focused products |
| Paddle | SaaS, Merchant of Record | 5% + $0.50 | Medium | EU/tax complexity |
| LemonSqueezy | Digital products, simple | 5% + $0.50 | Medium | Solo founders |

### Email (Transactional)

| Vendor | Best For | Pricing | Lock-in | Recommend |
|---|---|---|---|---|
| Resend | Developer experience, React email | Usage-based | Low | Default choice |
| Postmark | Deliverability, transactional | Per email | Low | When deliverability critical |
| SendGrid | High volume | Usage-based | Medium | Scale |
| AWS SES | Cheapest at scale | $0.10/1K emails | Medium | Post-PMF, high volume |

### Monitoring

| Vendor | Best For | Pricing | Lock-in | Recommend |
|---|---|---|---|---|
| Sentry | Error tracking, stack traces | Free + usage | Low | Default for errors |
| Better Stack | Uptime + logging | Affordable | Low | Default for uptime |
| Datadog | Full observability, APM | Expensive | High | Post-PMF only |

### Analytics

| Vendor | Best For | Pricing | Lock-in | Recommend |
|---|---|---|---|---|
| PostHog | Product analytics + session replay | Generous free tier | Low | Default choice |
| Plausible | Privacy-first, simple | Flat fee | Low | Simple traffic stats |
| Mixpanel | Event-based, funnels | Free + usage | Medium | If PostHog not enough |

---

## 7. Vendor Contract Red Flags

Reject or renegotiate if any of these appear:

- [ ] Auto-renewal without 60-day notice window
- [ ] No data export provision or export fee
- [ ] Unilateral price change right (especially without 90-day notice)
- [ ] No SLA in writing, or SLA with only "credit" compensation
- [ ] Binding arbitration in unfavorable jurisdiction
- [ ] Data processed outside required region (GDPR/KVKK compliance)
- [ ] No termination for convenience clause

## 8. Exit Strategy per Category

| Category | Migration Difficulty | Exit Plan |
|---|---|---|
| Hosting | Low | Docker containers, redeploy in 1-2 days |
| Database | Medium | pg_dump + restore, test on staging first |
| Auth | High | Migration script, reset-password flow for all users |
| Payment | High | Stripe data export, re-import to new processor |
| Email | Low | DNS switch (MX/SPF/DKIM), 1-2 hours |
| Monitoring | Low | Agent swap, new DSN, 1 day |
| Analytics | Low | Snippet swap, historical data export |

**Rule**: Every new vendor integration requires an exit plan documented before going to production.

---

## Output Schema

`.devos/vendor-matrix.json`

```json
{
  "version": "1.0",
  "project": "",
  "last_reviewed": "",
  "vendors": {
    "hosting": { "selected": "", "score": 0, "monthly_cost": 0, "alternatives_evaluated": [] },
    "database": { "selected": "", "score": 0, "monthly_cost": 0, "alternatives_evaluated": [] },
    "auth": { "selected": "", "score": 0, "monthly_cost": 0, "alternatives_evaluated": [] },
    "payment": { "selected": "", "score": 0, "monthly_cost": 0, "alternatives_evaluated": [] },
    "email": { "selected": "", "score": 0, "monthly_cost": 0, "alternatives_evaluated": [] },
    "monitoring": { "selected": "", "score": 0, "monthly_cost": 0, "alternatives_evaluated": [] },
    "analytics": { "selected": "", "score": 0, "monthly_cost": 0, "alternatives_evaluated": [] }
  },
  "total_monthly_cost": 0,
  "critical_lockins": [],
  "annual_review_date": ""
}
```

---

## Claude Kurallari

- Yeni vendor eklendiginde `.devos/vendor-matrix.json` guncelle — otomatik tracking zorunlu
- 3-vendor kural her zaman uygulanmali — "zaten Stripe kullaniyoruz" bile olsa alternatifler degerlendirilmeli (yilda bir kez)
- Kritik lock-in tespitinde kullaniciya sor, onay almadan uygulama
- Her vendor entegrasyonundan once abstraction layer kontrolu — vendor'a direkt bagli kod yazma
- Monthly cost $500 ustune ciktiginda otomatik review trigg et
- Auth migration icin her zaman "forgot password" flow fallback'i hazirla
