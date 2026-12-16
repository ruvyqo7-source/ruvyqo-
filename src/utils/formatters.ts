export function formatDuration(minutes: number): string {
  const safe = Math.max(10, Math.round(minutes));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${String(m).padStart(2, '0')}m`;
}

function getLocalIsoDate(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatJourneyDate(isoDate: string): string {
  if (!isoDate) return '';
  if (isoDate === getLocalIsoDate(0)) return 'Today';
  if (isoDate === getLocalIsoDate(1)) return 'Tomorrow';
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

export function suggestContributionPerSeat(distanceKm: number): number {
  const clamped = Math.max(10, distanceKm);
  if (clamped <= 40) {
    return Math.round((clamped * 4.2) / 10) * 10;
  }
  return Math.round((clamped * 2.75) / 10) * 10;
}
