import { useState } from 'react';
import { Download, PlusSquare, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall.ts';

interface PWAInstallButtonProps {
  variant?: 'default' | 'subtle' | 'dark';
}

export function PWAInstallButton({ variant = 'default' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, promptInstall } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  const btnClass =
    variant === 'dark'
      ? 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-white/15 bg-white/10 text-white text-xs font-semibold hover:bg-white/15 transition-colors whitespace-nowrap shrink-0'
      : variant === 'subtle'
        ? 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-[#101D35] text-xs font-semibold hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0'
        : 'inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#13B8A6] text-[#091326] text-xs font-bold hover:bg-[#19CBB7] transition-colors whitespace-nowrap shrink-0';

  if (isInstallable) {
    return (
      <button type="button" onClick={() => void promptInstall()} className={btnClass}>
        <Download className="w-3.5 h-3.5" />
        <span>Install app</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button type="button" onClick={() => setShowIOSGuide(true)} className={btnClass}>
          <Smartphone className="w-3.5 h-3.5" />
          <span>Install app</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 bg-[#091326]/70 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-slate-200 max-w-sm w-full p-6 shadow-2xl space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-[#101D35] font-display">Install RUVYQO on iOS</h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Add RUVYQO to your Home Screen for quick standalone access.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close install instructions"
                  className="p-1.5 rounded-xl text-slate-400 hover:text-[#101D35] hover:bg-slate-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <ol className="space-y-3 text-sm text-[#101D35]">
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-[#DFF8F4] text-[#0D8A7C] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                    1
                  </span>
                  <span>
                    Tap the <Share className="w-4 h-4 inline-block text-[#0D8A7C] mx-0.5 align-text-bottom" />{' '}
                    <strong>Share</strong> button in Safari&apos;s toolbar.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-[#DFF8F4] text-[#0D8A7C] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                    2
                  </span>
                  <span>
                    Scroll down and tap <PlusSquare className="w-4 h-4 inline-block text-[#0D8A7C] mx-0.5 align-text-bottom" />{' '}
                    <strong>Add to Home Screen</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-[#DFF8F4] text-[#0D8A7C] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                    3
                  </span>
                  <span>
                    Tap <strong>Add</strong> in the top-right corner to install RUVYQO.
                  </span>
                </li>
              </ol>

              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full py-2.5 rounded-xl bg-[#101D35] text-white text-xs font-semibold hover:bg-[#18294A] transition-colors"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
