import type { DetectedService } from '@/lib/aidos/services';
import { cn } from '@/lib/utils';

const CATEGORY_LABELS: Record<DetectedService['category'], string> = {
  auth: 'auth',
  payments: 'payments',
  database: 'db',
  email: 'email',
  ai: 'ai',
  monitoring: 'monitoring',
  storage: 'storage',
  realtime: 'realtime',
  analytics: 'analytics',
};

export function ServiceGrid({ services }: { services: DetectedService[] }) {
  if (services.length === 0) {
    return (
      <p className="text-xs text-fg-comment">
        {'// no external services detected in package.json'}
      </p>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
      {services.map((svc) => (
        <div
          key={svc.id}
          className="rounded-panel border border-border bg-bg px-3 py-2 transition-colors hover:border-border-strong"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-sm text-fg">{svc.name}</span>
            <span
              className={cn(
                'text-xs',
                svc.envConfigured ? 'text-state-ok' : 'text-state-warn'
              )}
              title={svc.envConfigured ? 'env vars present' : 'env vars missing'}
            >
              {svc.envConfigured ? '●' : '○'}
            </span>
          </div>
          <p className="mt-0.5 text-[10px] text-fg-comment">
            {CATEGORY_LABELS[svc.category]} · v{svc.version}
          </p>
          {!svc.envConfigured && svc.missingEnvVars.length > 0 && (
            <p className="mt-1 truncate text-[10px] text-state-warn">
              missing: {svc.missingEnvVars.join(', ')}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}
