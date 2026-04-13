---
id: background-jobs-protocol
title: Background Jobs Protocol
triggers: [background jobs, queue, worker, bullmq, sidekiq, celery, cron, scheduled job, async task]
domains: [backend]
taskTypes: [feature, infra-setup]
weight: 8
---

# Background Jobs Protocol

## Araç Seçimi

| Araç | Stack | Kullanım |
|------|-------|---------|
| **BullMQ** | Node.js + Redis | Genel amaç, öncelikli kuyruklar |
| **Celery** | Python + Redis/RabbitMQ | Data processing, ML pipelines |
| **Sidekiq** | Ruby + Redis | Rails uygulamaları |
| **Temporal** | Herhangi | Long-running workflows, saga |
| **pg-boss** | Node.js + PostgreSQL | Redis gerektirmeyen ortamlar |

## BullMQ Yapısı

```typescript
import { Queue, Worker, Job } from 'bullmq';

interface EmailJobData {
  userId: string;
  templateId: string;
  variables: Record<string, string>;
}

const emailQueue = new Queue<EmailJobData>('email', {
  connection: redis,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 2000 },
    removeOnComplete: { count: 100 },
    removeOnFail: { count: 500 },
  },
});

// Idempotent job ekleme — aynı job 2 kez eklenmesin
await emailQueue.add('welcome-email', { userId: user.id, templateId: 'welcome', variables: {} }, {
  jobId: `welcome-${user.id}`,
  delay: 5000,
});
```

## Worker

```typescript
const emailWorker = new Worker<EmailJobData>('email', async (job: Job) => {
  await job.updateProgress(10);
  const user = await userService.findById(job.data.userId);
  await job.updateProgress(50);
  await emailService.send({ to: user.email, ...job.data });
  await job.updateProgress(100);
}, {
  connection: redis,
  concurrency: 5,
  limiter: { max: 100, duration: 1000 },
});

emailWorker.on('failed', (job, error) => {
  logger.error('Job failed', { jobId: job?.id, error: error.message });
  if (job?.attemptsMade === job?.opts.attempts) {
    alerting.notify('JOB_EXHAUSTED', { jobId: job.id, queue: 'email' });
  }
});
```

## Cron Scheduling

```typescript
// Merkezi schedule tablosu — kod'a dağıtma
const SCHEDULED_JOBS = [
  { queue: reportQueue,  name: 'daily-report',      cron: '0 9 * * *',   tz: 'Europe/Istanbul' },
  { queue: cleanupQueue, name: 'cleanup-sessions',  cron: '0 * * * *' },
  { queue: billingQueue, name: 'process-invoices',  cron: '0 0 1 * *' },
];

for (const job of SCHEDULED_JOBS) {
  await job.queue.add(job.name, {}, {
    repeat: { cron: job.cron, tz: job.tz },
    jobId: `${job.name}-recurring`,  // unique ID — duplicate önle
  });
}
```

## Retry ve Backoff

```typescript
// Exponential backoff: 1s → 2s → 4s → 8s → 16s → DLQ
const retryOptions = {
  attempts: 5,
  backoff: { type: 'exponential', delay: 1000 },
};

// Permanent error → retry etme
worker.on('failed', async (job, error) => {
  if (error instanceof PermanentError) {
    await job?.discard();  // DLQ'ya at, retry döngüsünü kes
  }
});
```

## Job Monitoring

```typescript
// Bull Board UI — admin panel
import { createBullBoard } from '@bull-board/api';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';
import { ExpressAdapter } from '@bull-board/express';

const serverAdapter = new ExpressAdapter();
serverAdapter.setBasePath('/admin/jobs');
createBullBoard({ queues: [new BullMQAdapter(emailQueue)], serverAdapter });
app.use('/admin/jobs', authMiddleware, serverAdapter.getRouter());
```

Alert thresholds:
- Queue depth > 1000 bekleyen job → alert
- Failure rate > %5 → PagerDuty
- Job duration p95 > configured timeout → uyarı

## Long-Running Jobs (Temporal)

```typescript
// 5 dakikayı aşan iş akışları için Temporal
import { proxyActivities } from '@temporalio/workflow';
const activities = proxyActivities({ startToCloseTimeout: '10 minutes', retry: { maximumAttempts: 3 } });

export async function processOrderWorkflow(orderId: string) {
  await activities.validateOrder(orderId);
  await activities.processPayment(orderId);
  await activities.reserveInventory(orderId);
  await activities.scheduleShipping(orderId);
}
```

---

## Claude Kurallari

1. Job'lar idempotent olmalı — aynı job iki kez çalışsa sonuç aynı olmalı.
2. `jobId` ile duplicate prevention zorunlu — özellikle cron job'lar için.
3. Tüm job failure'ları loglanmalı — exhausted job'lar alert oluşturmalı.
4. Long-running job (>5 dakika) için Temporal veya progress güncelleme zorunlu.
5. Cron zamanlamaları merkezi config'de — kod'a dağılmış schedule yasak.
6. Worker concurrency ve rate limit olmadan production'a deploy etme.
7. Job data PII içeriyorsa `removeOnComplete`/`removeOnFail` aggressive ayarla.
