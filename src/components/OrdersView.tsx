import { Phone, ReceiptText } from 'lucide-react';
import { formatNPR } from '../../shared/catalog.ts';
import { t } from '../../shared/i18n.ts';
import type { Language, Order } from '../../shared/types.ts';

interface OrdersViewProps {
  orders: Order[];
  lang: Language;
  onGoHome: () => void;
}

export function OrdersView({ orders, lang, onGoHome }: OrdersViewProps) {
  const labels = t(lang);

  return (
    <main className="mx-auto max-w-2xl px-4 pb-28 pt-5 sm:px-6">
      <h1 className="text-2xl font-bold text-[#142018]">{labels.myOrders}</h1>

      {orders.length === 0 ? (
        <div className="mt-8 rounded-3xl bg-[#f5f7f5] px-6 py-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-green-700 shadow-xs">
            <ReceiptText className="h-6 w-6" />
          </div>
          <p className="mt-4 text-sm text-[#4e5d52]">{labels.noOrders}</p>
          <button
            type="button"
            onClick={onGoHome}
            className="mt-5 min-h-[44px] rounded-xl bg-green-700 px-5 text-sm font-semibold text-white hover:bg-green-800"
          >
            {labels.backToHome}
          </button>
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {orders.map((ord) => (
            <article key={ord.id} className="rounded-2xl bg-[#f5f7f5] p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-[15px] font-bold text-[#142018]">{ord.listingTitle}</h2>
                  <p className="mt-0.5 text-xs text-[#5b695f]">
                    {ord.listingCity} · Cash on pick-up
                  </p>
                </div>
                <span className="text-base font-bold text-[#142018] tabular-nums shrink-0">
                  {formatNPR(ord.finalPriceNpr)}
                </span>
              </div>

              {ord.creditsUsed > 0 && (
                <p className="mt-2 text-xs font-medium text-green-700 tabular-nums">
                  Credits applied: -{formatNPR(ord.creditsUsed)}
                </p>
              )}

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#e1e7e2] pt-3 text-xs text-[#47554b]">
                <span>{ord.sellerName}</span>
                <a
                  href={`tel:${ord.sellerPhone}`}
                  className="inline-flex items-center gap-1 font-semibold text-green-700"
                >
                  <Phone className="h-3.5 w-3.5" />
                  <span className="tabular-nums">{ord.sellerPhone}</span>
                </a>
              </div>
              <p className="mt-1.5 text-xs text-[#5b695f]">{ord.pickupNote}</p>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
