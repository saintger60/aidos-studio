const PRIORITY_ORDER = ['dev', 'build', 'start', 'test', 'lint', 'format'];

export function ScriptList({ scripts }: { scripts: Record<string, string> }) {
  const entries = Object.entries(scripts);
  if (entries.length === 0) {
    return <p className="text-xs text-fg-comment">{'// no scripts defined'}</p>;
  }

  const sorted = [...entries].sort(([a], [b]) => {
    const ai = PRIORITY_ORDER.indexOf(a);
    const bi = PRIORITY_ORDER.indexOf(b);
    if (ai !== -1 && bi !== -1) return ai - bi;
    if (ai !== -1) return -1;
    if (bi !== -1) return 1;
    return a.localeCompare(b);
  });

  return (
    <ul className="space-y-2 text-xs">
      {sorted.slice(0, 10).map(([name, cmd]) => (
        <li key={name}>
          <div className="flex items-baseline gap-2">
            <span className="text-amber">$</span>
            <span className="text-fg">npm run {name}</span>
          </div>
          <p className="ml-4 truncate text-[10px] text-fg-comment">{`// ${cmd}`}</p>
        </li>
      ))}
      {sorted.length > 10 && (
        <li className="text-[10px] text-fg-comment">{`// + ${sorted.length - 10} more`}</li>
      )}
    </ul>
  );
}
