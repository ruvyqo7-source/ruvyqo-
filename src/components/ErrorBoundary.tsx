import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected application error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('RUVYQO ErrorBoundary caught:', error, info);
  }

  handleClearCacheAndReload = async (): Promise<void> => {
    try {
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      localStorage.removeItem('ruvyqo_recent_searches');
    } catch {
      // Proceed to reload even if cache cleanup is restricted
    }
    window.location.reload();
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 text-center">
            <div className="w-12 h-12 rounded-xl bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold text-[#101D35] mb-2">Something went wrong</h1>
            <p className="text-sm text-slate-600 mb-6 break-words">
              {this.state.message.startsWith('{')
                ? 'A database permission or validation check prevented this action.'
                : this.state.message}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#101D35] text-white text-sm font-semibold hover:bg-[#18294A] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Reload RUVYQO
              </button>
              <button
                type="button"
                onClick={() => void this.handleClearCacheAndReload()}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 text-[#101D35] text-sm font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Clear Cache &amp; Reload
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
