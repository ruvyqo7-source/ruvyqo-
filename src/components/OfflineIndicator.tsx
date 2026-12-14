import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus.ts';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 w-full"
    >
      <div className="px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-sm flex items-center gap-2.5">
        <WifiOff className="w-4 h-4 text-amber-700 shrink-0" />
        <span>
          You are currently offline. Viewing cached rides and routes — live bookings will resume when reconnected.
        </span>
      </div>
    </div>
  );
}
