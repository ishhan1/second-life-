import { useState } from 'react';
import { Check, Copy, Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall.ts';

interface PWAInstallButtonProps {
  label: string;
  compact?: boolean;
}

export function PWAInstallButton({ label, compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  if (isInstalled) return null;

  async function handleCopyUrl() {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Clipboard blocked in some embedded contexts
    }
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={
          compact
            ? 'inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-green-700 px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap shrink-0 hover:bg-green-800 active:scale-[0.97] transition-transform'
            : 'inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-green-700 px-5 py-3 text-sm font-semibold text-white hover:bg-green-800 active:scale-[0.98] transition-transform'
        }
      >
        <Download className="h-4 w-4 shrink-0" />
        <span>{label}</span>
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className={
          compact
            ? 'inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#f0fdf4] px-3 py-1.5 text-xs font-semibold text-green-800 whitespace-nowrap shrink-0 hover:bg-green-100 active:scale-[0.97] transition-transform'
            : 'inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#f0fdf4] px-5 py-3 text-sm font-semibold text-green-800 hover:bg-green-100 active:scale-[0.98] transition-transform'
        }
      >
        <Smartphone className="h-4 w-4 shrink-0" />
        <span>{label}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-[2px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowGuide(false);
          }}
        >
          <div className="animate-sheet-up w-full max-w-sm rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl pb-safe">
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[#d4dcd6] sm:hidden" />

            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-[#142018]">Install on your phone</h3>
                <p className="mt-0.5 text-xs text-[#526056]">Runs full screen and saves data offline.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#5b695f] hover:bg-[#f2f5f2]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-sm text-[#2d3b31]">
              <div className={`rounded-2xl p-3.5 ${!isIOS ? 'bg-[#f0fdf4]' : 'bg-[#f5f7f5]'}`}>
                <p className="font-bold text-[#142018]">Android (Chrome)</p>
                <p className="mt-1 text-xs leading-relaxed text-[#425147]">
                  1. Open this app link in Chrome.<br />
                  2. Tap the menu (⋮) and choose <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                </p>
              </div>

              <div className={`rounded-2xl p-3.5 ${isIOS ? 'bg-[#f0fdf4]' : 'bg-[#f5f7f5]'}`}>
                <p className="font-bold text-[#142018]">iPhone / iPad (Safari)</p>
                <p className="mt-1 text-xs leading-relaxed text-[#425147]">
                  1. Open this app link in Safari.<br />
                  2. Tap <strong>Share</strong>, then tap <strong>Add to Home Screen</strong>.
                </p>
              </div>
            </div>

            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={handleCopyUrl}
                className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-1.5 rounded-2xl bg-[#f2f5f2] text-sm font-semibold text-[#142018] hover:bg-[#e7ece8]"
              >
                {copiedLink ? <Check className="h-4 w-4 text-green-700" /> : <Copy className="h-4 w-4" />}
                <span>{copiedLink ? 'Link copied' : 'Copy app link'}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="min-h-[46px] flex-1 rounded-2xl bg-green-700 text-sm font-bold text-white hover:bg-green-800"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
