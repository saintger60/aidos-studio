---
id: support-protocol
title: Customer Support & Success
triggers: [support, helpdesk, ticketing, zendesk, customer support, sla]
domains: [process]
taskTypes: [docs, infra-setup]
weight: 3
---

# Customer Support & Success Protocol

## Support Channels
```
Tier 1 (Self-service):
  - Knowledge base / Help center (help.app.com)
  - FAQ section
  - In-app tooltips + contextual help
  - AI chatbot (common questions)

Tier 2 (Human support):
  - Live chat (Intercom / Zendesk)
  - Email (support@app.com)
  - Ticket system

Tier 3 (Engineering escalation):
  - Bug reports → engineering team
  - Data issues → database team
  - Security → security team
```

## SLA Definitions
```
P0 (Critical): 1 saat response, 4 saat resolution
P1 (High):     4 saat response, 24 saat resolution
P2 (Medium):   24 saat response, 72 saat resolution
P3 (Low):      48 saat response, 1 hafta resolution
```

## Knowledge Base Structure
```
help.app.com/
  getting-started/
    quick-start-guide
    create-account
    first-steps
  features/
    feature-1-guide
    feature-2-guide
  billing/
    plans-pricing
    payment-methods
    invoices
  troubleshooting/
    common-issues
    error-codes
  api/
    authentication
    endpoints
```

## Feedback Loop
```
User feedback → categorize → prioritize → implement → notify user

Channels:
  - In-app feedback widget (Canny / UserVoice)
  - Support ticket patterns (recurring issues)
  - App store reviews
  - Social media mentions
  - NPS surveys (quarterly)

Kural: Top 5 recurring issue = sprint backlog item
```

## Status Page
```
status.app.com:
  - Service components (API, Web, Mobile, Database)
  - Real-time status (operational / degraded / outage)
  - Incident history
  - Maintenance schedule
  - Subscribe to updates (email/webhook)
  
Tool: Betteruptime / Statuspage / Instatus
```

## Claude Kurallari
1. Yeni proje → /help veya /faq sayfasi ZORUNLU
2. Error mesaji → error code + help link
3. SaaS → status page ZORUNLU (Betteruptime free tier)
4. User feedback → in-app widget ZORUNLU
5. API → error code reference dokumani ZORUNLU
