import { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall.ts';

interface PWAInstallButtonProps {
  label: string;
  compact?: boolean;
}

export function PWAInstallButton({ label, compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={
          compact
            ? 'inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-green-700 px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap shrink-0 hover:bg-green-800 active:scale-[0.98] transition'
            : 'inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-green-700 px-5 py-3 text-sm font-semibold text-white hover:bg-green-800 active:scale-[0.98] transition'
        }
      >
        <Download className="h-4 w-4 shrink-0" />
        <span>{label}</span>
      </button>
    );
  }

  // Always offer a helpful Add to Home Screen guide button on non-standalone profile / iOS
  if (isIOS || !compact) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowGuide(true)}
          className={
            compact
              ? 'inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#f0fdf4] px-3 py-1.5 text-xs font-semibold text-green-800 whitespace-nowrap shrink-0 hover:bg-green-100 transition'
              : 'inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#f0fdf4] px-5 py-3 text-sm font-semibold text-green-800 hover:bg-green-100 active:scale-[0.98] transition'
          }
        >
          <Smartphone className="h-4 w-4 shrink-0" />
          <span>{label}</span>
        </button>

        {showGuide && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 p-4">
            <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-xl">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-lg font-bold text-[#142018]">Add to Home Screen</h3>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  aria-label="Close"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[#47554b]">
                {isIOS
                  ? 'Tap Share in Safari, then choose Add to Home Screen to open Second Life Nepal full screen like a phone app.'
                  : 'Open your browser menu (⋮) and tap Install app or Add to Home Screen for fast full-screen access on mobile data.'}
              </p>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="mt-5 min-h-[46px] w-full rounded-2xl bg-green-700 text-sm font-semibold text-white hover:bg-green-800"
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
