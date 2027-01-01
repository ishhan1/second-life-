import { Camera, Home, ReceiptText, User } from 'lucide-react';
import type { Language } from '../../shared/types.ts';
import { t } from '../../shared/i18n.ts';

export type NavTab = 'home' | 'sell' | 'orders' | 'profile';

interface BottomNavProps {
  active: NavTab;
  lang: Language;
  ordersCount: number;
  onSelect: (tab: NavTab) => void;
}

export function BottomNav({ active, lang, ordersCount, onSelect }: BottomNavProps) {
  const labels = t(lang);

  return (
    <nav
      aria-label="Primary"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#e5eae6] bg-white/95 backdrop-blur-md pb-safe"
    >
      <div className="mx-auto grid h-16 max-w-2xl grid-cols-4 items-center px-2">
        <button
          type="button"
          onClick={() => onSelect('home')}
          className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl transition-transform duration-150 active:scale-95 ${
            active === 'home' ? 'text-green-700' : 'text-[#5b695f] hover:text-[#142018]'
          }`}
        >
          <Home className="h-5 w-5" strokeWidth={active === 'home' ? 2.4 : 1.9} />
          <span className="text-[11px] font-semibold leading-none">{labels.home}</span>
        </button>

        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={() => {
              navigator.vibrate?.(12);
              onSelect('sell');
            }}
            aria-label={labels.sell}
            className="-mt-6 flex h-14 w-14 flex-col items-center justify-center rounded-full bg-green-700 text-white shadow-lg shadow-green-900/20 ring-4 ring-white transition-transform duration-150 hover:bg-green-800 active:scale-95"
          >
            <Camera className="h-6 w-6" strokeWidth={2.2} />
          </button>
        </div>

        <button
          type="button"
          onClick={() => onSelect('orders')}
          className={`relative flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl transition-transform duration-150 active:scale-95 ${
            active === 'orders' ? 'text-green-700' : 'text-[#5b695f] hover:text-[#142018]'
          }`}
        >
          <div className="relative">
            <ReceiptText className="h-5 w-5" strokeWidth={active === 'orders' ? 2.4 : 1.9} />
            {ordersCount > 0 && (
              <span className="absolute -right-2 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-green-700 px-1 text-[10px] font-bold text-white tabular-nums">
                {ordersCount}
              </span>
            )}
          </div>
          <span className="text-[11px] font-semibold leading-none">{labels.orders}</span>
        </button>

        <button
          type="button"
          onClick={() => onSelect('profile')}
          className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl transition-transform duration-150 active:scale-95 ${
            active === 'profile' ? 'text-green-700' : 'text-[#5b695f] hover:text-[#142018]'
          }`}
        >
          <User className="h-5 w-5" strokeWidth={active === 'profile' ? 2.4 : 1.9} />
          <span className="text-[11px] font-semibold leading-none">{labels.profile}</span>
        </button>
      </div>
    </nav>
  );
}
