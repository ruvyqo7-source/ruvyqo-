import { MAHARASHTRA_HUBS } from '../data/maharashtraRoutes.ts';

interface RouteMapSvgProps {
  fromCity: string;
  toCity: string;
  intermediateStops?: string[];
  distanceKm: number;
  durationMinutes: number;
  pickupPoint?: string;
  dropPoint?: string;
}

export function RouteMapSvg({
  fromCity,
  toCity,
  intermediateStops = [],
  distanceKm,
  durationMinutes,
  pickupPoint,
  dropPoint,
}: RouteMapSvgProps) {
  const fromHub = MAHARASHTRA_HUBS.find((h) => h.name.toLowerCase() === fromCity.toLowerCase()) || {
    x: 24,
    y: 58,
    name: fromCity,
  };
  const toHub = MAHARASHTRA_HUBS.find((h) => h.name.toLowerCase() === toCity.toLowerCase()) || {
    x: 72,
    y: 38,
    name: toCity,
  };

  const dx = toHub.x - fromHub.x;
  const dy = toHub.y - fromHub.y;
  const isVeryShort = Math.hypot(dx, dy) < 8;

  const p1x = isVeryShort ? 18 : fromHub.x;
  const p1y = isVeryShort ? 62 : fromHub.y;
  const p2x = isVeryShort ? 82 : toHub.x;
  const p2y = isVeryShort ? 36 : toHub.y;

  const midX = (p1x + p2x) / 2;
  const midY = (p1y + p2y) / 2 - (isVeryShort ? 10 : 8);

  const hours = Math.floor(durationMinutes / 60);
  const mins = durationMinutes % 60;
  const durationLabel = hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-200 bg-white">
        <span className="text-xs font-medium text-slate-700">
          {fromCity} to {toCity}
        </span>
        <span className="text-xs font-mono-tabular text-slate-600">
          {distanceKm} km · {durationLabel}
        </span>
      </div>

      <div className="relative h-44 w-full bg-[#F1F5F9]">
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="w-full h-full"
          role="img"
          aria-label={`Route map from ${fromCity} to ${toCity}`}
        >
          {/* Subtle coordinate grid */}
          <defs>
            <pattern id="ruvyqo-grid" width="10" height="10" patternUnits="userSpaceOnUse">
              <path d="M 10 0 L 0 0 0 10" fill="none" stroke="rgba(15,23,42,0.05)" strokeWidth="0.35" />
            </pattern>
          </defs>
          <rect width="100" height="100" fill="url(#ruvyqo-grid)" />

          {/* Stylized Maharashtra western-to-vidarbha terrain silhouette */}
          <path
            d="M 10 42 Q 16 28 32 24 L 62 20 Q 82 18 92 28 L 88 46 Q 68 58 52 72 L 38 90 Q 24 84 18 68 Z"
            fill="rgba(255,255,255,0.72)"
            stroke="rgba(15,23,42,0.10)"
            strokeWidth="0.6"
          />

          {/* Reference city dots */}
          {!isVeryShort &&
            MAHARASHTRA_HUBS.filter((h) => h.type === 'intercity').map((hub) => (
              <g key={hub.name}>
                <circle cx={hub.x} cy={hub.y} r="1.1" fill="rgba(100,116,139,0.45)" />
                <text
                  x={hub.x}
                  y={hub.y - 2.3}
                  textAnchor="middle"
                  fontSize="2.7"
                  fill="rgba(71,85,105,0.75)"
                  fontFamily="DM Sans, sans-serif"
                >
                  {hub.name.split(' ')[0]}
                </text>
              </g>
            ))}

          {/* Route curve */}
          <path
            d={`M ${p1x} ${p1y} Q ${midX} ${midY} ${p2x} ${p2y}`}
            fill="none"
            stroke="#0D9488"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <path
            d={`M ${p1x} ${p1y} Q ${midX} ${midY} ${p2x} ${p2y}`}
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="0.5"
            strokeDasharray="1.8 1.8"
          />

          {/* Intermediate stop ticks */}
          {intermediateStops.slice(0, 4).map((_, idx) => {
            const t = (idx + 1) / (Math.min(intermediateStops.length, 4) + 1);
            const sx = (1 - t) * (1 - t) * p1x + 2 * (1 - t) * t * midX + t * t * p2x;
            const sy = (1 - t) * (1 - t) * p1y + 2 * (1 - t) * t * midY + t * t * p2y;
            return <circle key={idx} cx={sx} cy={sy} r="1.4" fill="#FFFFFF" stroke="#0D9488" strokeWidth="0.8" />;
          })}

          {/* Origin & Destination pins */}
          <circle cx={p1x} cy={p1y} r="2.6" fill="#0F172A" stroke="#FFFFFF" strokeWidth="0.9" />
          <circle cx={p2x} cy={p2y} r="2.6" fill="#0D9488" stroke="#FFFFFF" strokeWidth="0.9" />
        </svg>
      </div>

      {(pickupPoint || dropPoint || intermediateStops.length > 0) && (
        <div className="px-4 py-3 bg-white border-t border-slate-200 space-y-1.5 text-xs text-slate-600">
          {pickupPoint && (
            <div className="flex items-start justify-between gap-4">
              <span className="text-slate-500 shrink-0">Pickup</span>
              <span className="font-medium text-slate-900 text-right">{pickupPoint}</span>
            </div>
          )}
          {intermediateStops.length > 0 && (
            <div className="flex items-start justify-between gap-4">
              <span className="text-slate-500 shrink-0">Stops</span>
              <span className="text-slate-700 text-right">{intermediateStops.join(' · ')}</span>
            </div>
          )}
          {dropPoint && (
            <div className="flex items-start justify-between gap-4">
              <span className="text-slate-500 shrink-0">Drop</span>
              <span className="font-medium text-slate-900 text-right">{dropPoint}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
