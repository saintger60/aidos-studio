import type { ApiRoute } from '@/lib/aidos/api-routes';

const METHOD_COLORS: Record<string, string> = {
  GET: 'text-state-ok',
  POST: 'text-amber-bright',
  PUT: 'text-amber',
  PATCH: 'text-amber',
  DELETE: 'text-state-err',
  HEAD: 'text-fg-dim',
  OPTIONS: 'text-fg-dim',
};

export function ApiRouteList({ routes }: { routes: ApiRoute[] }) {
  if (routes.length === 0) {
    return <p className="text-xs text-fg-comment">{'// no API routes found in app/api'}</p>;
  }

  return (
    <ul className="space-y-1.5 text-xs">
      {routes.map((route) => (
        <li key={route.path} className="flex items-start gap-2">
          <div className="flex shrink-0 gap-1">
            {route.methods.length === 0 ? (
              <span className="text-fg-comment">?</span>
            ) : (
              route.methods.map((m) => (
                <span key={m} className={METHOD_COLORS[m] ?? 'text-fg-dim'}>
                  {m}
                </span>
              ))
            )}
          </div>
          <span className="truncate text-fg">{route.path}</span>
        </li>
      ))}
    </ul>
  );
}
