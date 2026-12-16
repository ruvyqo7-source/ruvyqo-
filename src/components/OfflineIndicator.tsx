import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus.ts';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-amber-50 border-b border-amber-200 text-amber-950"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2.5 text-xs sm:text-sm flex items-center gap-2.5">
        <WifiOff className="w-4 h-4 text-amber-700 shrink-0" />
        <span>
          You are offline. Viewing cached rides and routes — live bookings will resume once you reconnect.
        </span>
      </div>
    </div>
  );
}
