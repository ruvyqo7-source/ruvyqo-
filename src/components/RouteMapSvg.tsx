import { MAHARASHTRA_HUBS } from '../data/maharashtraRoutes.ts';
import { formatDuration } from '../utils/formatters.ts';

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
  const durationLabel = formatDuration(durationMinutes);

  return (
    <div className="rounded-2xl border border-mist-border bg-mist overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-mist-border bg-white">
        <span className="text-xs font-semibold text-petrol truncate">
          {fromCity} → {toCity}
        </span>
        <span className="text-xs font-mono-tabular text-petrol-muted shrink-0">
          {distanceKm} km · {durationLabel}
        </span>
      </div>

      <div className="relative h-44 w-full bg-[#EEF2F7]">
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="w-full h-full"
          role="img"
          aria-label={`Route map from ${fromCity} to ${toCity}`}
        >
          <defs>
            <pattern id="ruvyqo-grid" width="10" height="10" patternUnits="userSpaceOnUse">
              <path d="M 10 0 L 0 0 0 10" fill="none" stroke="rgba(16,29,53,0.06)" strokeWidth="0.35" />
            </pattern>
          </defs>
          <rect width="100" height="100" fill="url(#ruvyqo-grid)" />

          <path
            d="M 10 42 Q 16 28 32 24 L 62 20 Q 82 18 92 28 L 88 46 Q 68 58 52 72 L 38 90 Q 24 84 18 68 Z"
            fill="rgba(255,255,255,0.85)"
            stroke="rgba(16,29,53,0.12)"
            strokeWidth="0.6"
          />

          {!isVeryShort &&
            MAHARASHTRA_HUBS.filter((h) => h.type === 'intercity').map((hub) => (
              <g key={hub.name}>
                <circle cx={hub.x} cy={hub.y} r="1.1" fill="rgba(75,92,120,0.45)" />
                <text
                  x={hub.x}
                  y={hub.y - 2.3}
                  textAnchor="middle"
                  fontSize="2.7"
                  fill="rgba(16,29,53,0.72)"
                  fontFamily="DM Sans, sans-serif"
                >
                  {hub.name.split(' ')[0]}
                </text>
              </g>
            ))}

          <path
            d={`M ${p1x} ${p1y} Q ${midX} ${midY} ${p2x} ${p2y}`}
            fill="none"
            stroke="#13B8A6"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
          <path
            d={`M ${p1x} ${p1y} Q ${midX} ${midY} ${p2x} ${p2y}`}
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="0.45"
            strokeDasharray="1.8 1.8"
          />

          {intermediateStops.slice(0, 4).map((_, idx) => {
            const t = (idx + 1) / (Math.min(intermediateStops.length, 4) + 1);
            const sx = (1 - t) * (1 - t) * p1x + 2 * (1 - t) * t * midX + t * t * p2x;
            const sy = (1 - t) * (1 - t) * p1y + 2 * (1 - t) * t * midY + t * t * p2y;
            return <circle key={idx} cx={sx} cy={sy} r="1.4" fill="#FFFFFF" stroke="#0D8A7C" strokeWidth="0.8" />;
          })}

          <circle cx={p1x} cy={p1y} r="2.7" fill="#101D35" stroke="#FFFFFF" strokeWidth="0.9" />
          <circle cx={p2x} cy={p2y} r="2.7" fill="#13B8A6" stroke="#FFFFFF" strokeWidth="0.9" />
        </svg>
      </div>

      {(pickupPoint || dropPoint || intermediateStops.length > 0) && (
        <div className="px-4 py-3 bg-white border-t border-mist-border space-y-1.5 text-xs text-petrol-muted">
          {pickupPoint && (
            <div className="flex items-start justify-between gap-4">
              <span className="shrink-0">Pickup</span>
              <span className="font-semibold text-petrol text-right">{pickupPoint}</span>
            </div>
          )}
          {intermediateStops.length > 0 && (
            <div className="flex items-start justify-between gap-4">
              <span className="shrink-0">Stops</span>
              <span className="text-petrol text-right">{intermediateStops.join(' · ')}</span>
            </div>
          )}
          {dropPoint && (
            <div className="flex items-start justify-between gap-4">
              <span className="shrink-0">Drop</span>
              <span className="font-semibold text-petrol text-right">{dropPoint}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
