import { useSyncExternalStore } from 'react';
import { LoaderCircle } from 'lucide-react';
import { getPendingRequests, subscribeRequestActivity } from '../../services/requestActivity.js';

export default function GlobalLoadingIndicator() {
  const pending = useSyncExternalStore(subscribeRequestActivity, getPendingRequests, () => 0);

  return (
    <div role="status" aria-live="polite" aria-atomic="true" className="pointer-events-none fixed bottom-5 left-1/2 z-[200] -translate-x-1/2">
      {pending > 0 && (
        <div className="flex items-center gap-2.5 whitespace-nowrap rounded-full border border-blue-100 bg-white px-4 py-2.5 text-sm font-medium text-blue-700 shadow-lg">
          <LoaderCircle className="h-5 w-5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
          <span>Đang tải thông tin…</span>
        </div>
      )}
    </div>
  );
}
