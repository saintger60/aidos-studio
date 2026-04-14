/**
 * macOS-style window traffic lights — close / minimize / maximize.
 * Decorative only; no click handlers.
 */
export function TrafficLights({ size = 12 }: { size?: number }) {
  const style = { width: size, height: size };
  return (
    <div className="flex items-center gap-[6px]" aria-hidden="true">
      <span className="rounded-full bg-traffic-red" style={style} />
      <span className="rounded-full bg-traffic-yellow" style={style} />
      <span className="rounded-full bg-traffic-green" style={style} />
    </div>
  );
}
