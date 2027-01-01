import { useState } from 'react';
import { AlertTriangle, Wrench, Wheat } from 'lucide-react';
import { formatNPR } from '../../shared/catalog.ts';
import { t } from '../../shared/i18n.ts';
import type { Language, Listing } from '../../shared/types.ts';
import { ItemVisualFallback } from './ItemVisualFallback.tsx';

interface ItemCardProps {
  item: Listing;
  lang: Language;
  onOpen: (item: Listing) => void;
  onBuy: (item: Listing) => void;
}

export function ItemCard({ item, lang, onOpen, onBuy }: ItemCardProps) {
  const [imgError, setImgError] = useState(false);
  const labels = t(lang);
  const showImage = Boolean(item.imageUrl && !imgError);
  const isSold = item.status === 'sold';

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl bg-[#f5f7f5] transition hover:bg-[#eef2ee]">
      <button
        type="button"
        onClick={() => onOpen(item)}
        className="relative aspect-[4/3] w-full overflow-hidden bg-[#eaeFEA] text-left focus-visible:outline-2"
      >
        {showImage ? (
          <img
            src={item.imageUrl!}
            alt={item.title}
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={() => setImgError(true)}
            className={`h-full w-full object-cover transition-transform duration-200 ${isSold ? 'opacity-60 grayscale' : 'hover:scale-[1.02]'}`}
          />
        ) : (
          <ItemVisualFallback
            visualKey={item.visualKey}
            category={item.category}
            lane={item.lane}
            title={item.title}
          />
        )}

        {item.lane === 'hazardous' && (
          <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-lg bg-[#c2410c] px-2 py-1 text-[11px] font-bold text-white shadow-sm">
            <AlertTriangle className="h-3 w-3 shrink-0" />
            <span>{labels.hazardous}</span>
          </span>
        )}
        {item.lane === 'animal_feed' && (
          <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-lg bg-[#3f6212] px-2 py-1 text-[11px] font-semibold text-white shadow-sm">
            <Wheat className="h-3 w-3 shrink-0" />
            <span>{labels.animalFeed}</span>
          </span>
        )}
        {item.lane === 'repairable' && item.isPartsListing && (
          <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-lg bg-[#14532d] px-2 py-1 text-[11px] font-semibold text-white shadow-sm">
            <Wrench className="h-3 w-3 shrink-0" />
            <span>{labels.partsOnly}</span>
          </span>
        )}
        {isSold && (
          <span className="absolute inset-0 flex items-center justify-center bg-black/40 text-sm font-bold text-white">
            {labels.sold}
          </span>
        )}
      </button>

      <div className="flex flex-1 flex-col p-3">
        <button
          type="button"
          onClick={() => onOpen(item)}
          className="text-left"
        >
          <h3 className="line-clamp-2 text-[14px] font-semibold leading-snug text-[#142018]">
            {item.title}
          </h3>
          <div className="mt-1 flex items-center gap-1.5 text-[12px] text-[#526056]">
            <span className="truncate">{item.city}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums shrink-0">{item.conditionScore}/100</span>
          </div>
        </button>

        <div className="mt-auto pt-3 flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-1">
            <span className="text-[18px] font-bold tracking-tight text-[#142018] tabular-nums">
              {formatNPR(item.priceNpr)}
            </span>
            {item.fillPercent < 100 && (
              <span className="text-[11px] font-medium text-[#526056] tabular-nums">
                {item.fillPercent}% left
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={isSold}
            onClick={() => onBuy(item)}
            className={`min-h-[42px] w-full rounded-xl text-[14px] font-semibold transition active:scale-[0.98] ${
              isSold
                ? 'cursor-not-allowed bg-[#dde3de] text-[#66756b]'
                : 'bg-green-700 text-white hover:bg-green-800'
            }`}
          >
            {isSold ? labels.sold : labels.buy}
          </button>
        </div>
      </div>
    </article>
  );
}
