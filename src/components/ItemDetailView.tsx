import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Loader2,
  MapPin,
  Phone,
  ShieldAlert,
  Sparkles,
  Wheat,
  Wrench,
} from 'lucide-react';
import { DISPOSAL_POINTS, formatNPR } from '../../shared/catalog.ts';
import { t } from '../../shared/i18n.ts';
import type { AIItemAdviceResult, Language, Listing } from '../../shared/types.ts';
import { ItemVisualFallback } from './ItemVisualFallback.tsx';

interface ItemDetailViewProps {
  item: Listing;
  lang: Language;
  onBack: () => void;
  onBuy: (item: Listing) => void;
}

export function ItemDetailView({ item, lang, onBack, onBuy }: ItemDetailViewProps) {
  const [imgError, setImgError] = useState(false);
  const [adviceLoading, setAdviceLoading] = useState(false);
  const [adviceError, setAdviceError] = useState<string | null>(null);
  const [advice, setAdvice] = useState<AIItemAdviceResult | null>(null);
  const [activeMode, setActiveMode] = useState<'repair' | 'price' | 'safety' | 'custom' | null>(null);
  const [question, setQuestion] = useState('');

  const labels = t(lang);
  const showImage = Boolean(item.imageUrl && !imgError);
  const isSold = item.status === 'sold';
  const showDisposalPoints = item.lane === 'hazardous' && (item.daysUnsold ?? 0) >= 14;

  const savingsPct =
    item.originalPriceNpr > item.priceNpr && item.originalPriceNpr > 0
      ? Math.round(((item.originalPriceNpr - item.priceNpr) / item.originalPriceNpr) * 100)
      : 0;

  const scoreColor =
    item.conditionScore >= 70
      ? 'bg-green-700'
      : item.conditionScore >= 45
        ? 'bg-amber-600'
        : 'bg-[#c2410c]';

  async function requestAdvice(mode: 'repair' | 'price' | 'safety' | 'custom', customQ?: string) {
    if (adviceLoading) return;
    setActiveMode(mode);
    setAdviceLoading(true);
    setAdviceError(null);
    try {
      const res = await fetch('/api/ai/item-advice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          listingId: item.id,
          mode,
          question: customQ?.trim() || undefined,
          lang,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAdviceError(data.error || 'Could not load AI check right now.');
        setAdvice(null);
        return;
      }
      setAdvice(data.advice);
    } catch {
      setAdviceError('Network error. Please check your connection and try again.');
    } finally {
      setAdviceLoading(false);
    }
  }

  return (
    <div className="animate-fade-in mx-auto max-w-2xl pb-32">
      {/* Compact Sticky Back Bar */}
      <div className="sticky top-0 z-20 flex items-center justify-between bg-white/95 px-4 py-2.5 backdrop-blur-md pt-safe">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#f3f6f3] px-3.5 text-sm font-semibold text-[#142018] active:scale-[0.97]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{labels.back}</span>
        </button>

        {item.lane === 'hazardous' && (
          <span className="inline-flex items-center gap-1 rounded-lg bg-[#c2410c] px-2.5 py-1 text-xs font-bold text-white">
            <AlertTriangle className="h-3.5 w-3.5" />
            <span>{labels.hazardous}</span>
          </span>
        )}
        {item.lane === 'animal_feed' && (
          <span className="inline-flex items-center gap-1 rounded-lg bg-[#3f6212] px-2.5 py-1 text-xs font-semibold text-white">
            <Wheat className="h-3.5 w-3.5" />
            <span>{labels.animalFeed}</span>
          </span>
        )}
        {item.lane === 'repairable' && (
          <span className="inline-flex items-center gap-1 rounded-lg bg-[#eaf3ec] px-2.5 py-1 text-xs font-semibold text-green-800">
            <Wrench className="h-3.5 w-3.5" />
            <span>{item.isPartsListing ? labels.partsOnly : labels.repairable}</span>
          </span>
        )}
      </div>

      {/* Large Photo */}
      <div className="aspect-[4/3] w-full overflow-hidden bg-[#eef2ee] sm:rounded-3xl sm:mx-4 sm:w-auto">
        {showImage ? (
          <img
            src={item.imageUrl!}
            alt={item.title}
            referrerPolicy="no-referrer"
            decoding="async"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <ItemVisualFallback
            visualKey={item.visualKey}
            category={item.category}
            lane={item.lane}
            title={item.title}
          />
        )}
      </div>

      <div className="px-4 pt-5 sm:px-6">
        {/* Price & Title */}
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-3xl font-bold tracking-tight text-[#142018] tabular-nums">
            {formatNPR(item.priceNpr)}
          </p>
          <span className="text-xs text-[#5c6b60] tabular-nums">
            New: {formatNPR(item.originalPriceNpr)}
            {savingsPct >= 15 ? ` · -${savingsPct}% ${labels.saveVsNew}` : ''}
          </span>
        </div>

        <h1 className="mt-2 text-xl font-bold leading-snug text-[#142018]">
          {item.title}
        </h1>
        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-[#4e5d52]">
          {item.nepaliName && <span>{item.nepaliName}</span>}
          {item.nepaliName && <span aria-hidden="true">·</span>}
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5" />
            {item.city}{item.area ? `, ${item.area}` : ''}
          </span>
          {item.fillPercent < 100 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{item.fillPercent}% left</span>
            </>
          )}
        </div>

        {/* One-line price reason */}
        <p className="mt-4 rounded-2xl bg-[#f4f7f4] px-4 py-3 text-[15px] font-medium text-[#1e2d23]">
          {item.priceReason}
        </p>

        {/* Condition Score Bar */}
        <div className="mt-5">
          <div className="flex items-center justify-between text-sm font-semibold">
            <span className="text-[#142018]">{labels.score}</span>
            <span className="tabular-nums text-[#142018]">{item.conditionScore} / 100</span>
          </div>
          <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-[#e6ece7]">
            <div
              className={`h-full rounded-full transition-all duration-300 ${scoreColor}`}
              style={{ width: `${Math.max(4, item.conditionScore)}%` }}
            />
          </div>
          {item.aiReason && (
            <p className="mt-2 text-sm text-[#526056]">{item.aiReason}</p>
          )}
          {item.aiIssues.length > 0 && (
            <p className="mt-1.5 text-xs text-[#647368]">
              Visible notes: {item.aiIssues.join(' · ')}
            </p>
          )}
        </div>

        {/* AI Check & Repair Guide (Live Gemini API) */}
        <section className="mt-6 rounded-2xl bg-[#f4f7f4] p-4">
          <div className="flex items-center gap-2 text-sm font-bold text-[#142018]">
            <Sparkles className="h-4 w-4 text-green-700" />
            <span>{labels.aiAdvisorTitle}</span>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {(
              [
                { id: 'repair', label: labels.aiRepairBtn },
                { id: 'price', label: labels.aiPriceBtn },
                { id: 'safety', label: labels.aiSafetyBtn },
              ] as const
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                disabled={adviceLoading}
                onClick={() => requestAdvice(btn.id)}
                className={`min-h-[42px] rounded-xl px-3 text-xs font-semibold transition-transform duration-150 active:scale-[0.97] whitespace-nowrap ${
                  activeMode === btn.id && (advice || adviceLoading)
                    ? 'bg-[#142018] text-white'
                    : 'bg-white text-[#1e2d23] hover:bg-[#e7ece8]'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (question.trim()) {
                requestAdvice('custom', question);
              }
            }}
            className="mt-3 flex items-center gap-2"
          >
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={labels.aiAskPlaceholder}
              className="min-h-[44px] flex-1 min-w-0 rounded-xl border border-[#d6ded8] bg-white px-3 text-sm text-[#142018] placeholder:text-[#6b7a70] focus:border-green-700 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!question.trim() || adviceLoading}
              className="min-h-[44px] shrink-0 rounded-xl bg-green-700 px-4 text-xs font-bold text-white disabled:opacity-45 whitespace-nowrap"
            >
              {labels.aiAskBtn}
            </button>
          </form>

          {adviceLoading && (
            <div className="mt-3 flex items-center gap-2 text-xs font-medium text-[#4e5d52]">
              <Loader2 className="h-4 w-4 animate-spin text-green-700" />
              <span>{labels.aiThinking}</span>
            </div>
          )}

          {adviceError && (
            <p className="animate-fade-in mt-3 rounded-xl bg-[#fff4ec] px-3 py-2.5 text-xs font-medium text-[#9a3412]">
              {adviceError}
            </p>
          )}

          {advice && !adviceLoading && (
            <div className="animate-fade-in mt-3 rounded-xl bg-white p-3.5 text-sm text-[#1c2b21]">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-bold text-[#142018]">{advice.headline}</p>
                {advice.estimatedRepairCostNpr && (
                  <span className="text-xs font-bold text-green-800 tabular-nums">
                    {advice.estimatedRepairCostNpr}
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[#425147]">{advice.summary}</p>
              {advice.bullets.length > 0 && (
                <ul className="mt-2.5 space-y-1 text-[12.5px] text-[#35443a]">
                  {advice.bullets.map((b, i) => (
                    <li key={i}>• {b}</li>
                  ))}
                </ul>
              )}
              {advice.caution && (
                <p className="mt-2.5 text-xs font-semibold text-[#9a3412]">{advice.caution}</p>
              )}
            </div>
          )}
        </section>

        {/* Parts breakdown table (for repair shops) */}
        {item.isPartsListing && item.parts.length > 0 && (
          <div className="mt-6">
            <h2 className="text-sm font-bold text-[#142018]">{labels.partsOnlyNotice}</h2>
            <div className="mt-2 divide-y divide-[#e6ece7] rounded-2xl bg-[#f5f7f5] px-4">
              {item.parts.map((part) => (
                <div key={part.partId} className="flex items-center justify-between py-3 text-sm">
                  <div>
                    <p className="font-semibold text-[#142018]">{part.label}</p>
                    <p className="text-xs text-[#5b695f]">
                      Condition: {part.condition === 'not_sure' ? 'Not sure' : part.condition}
                      {part.aiNote ? ` · ${part.aiNote}` : ''}
                    </p>
                  </div>
                  <span className="font-bold text-[#142018] tabular-nums shrink-0 pl-3">
                    {formatNPR(part.calculatedPriceNpr)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Lane-specific notices */}
        {item.lane === 'hazardous' && (
          <div className="mt-5 rounded-2xl bg-[#fff4ec] p-4 text-sm text-[#9a3412]">
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
              <p className="font-medium">{labels.hazardNotice}</p>
            </div>
          </div>
        )}

        {item.lane === 'animal_feed' && (
          <div className="mt-5 rounded-2xl bg-[#f4f7ee] p-4 text-sm text-[#365314]">
            <p className="font-medium">{labels.feedNotice}</p>
            {item.expiryDate && (
              <p className="mt-1 text-xs tabular-nums">Printed date: {item.expiryDate}</p>
            )}
          </div>
        )}

        {item.lane === 'repairable' && !item.isPartsListing && (
          <div className="mt-5 rounded-2xl bg-[#f5f7f5] px-4 py-3 text-sm text-[#334237]">
            <span className="font-semibold">{labels.soldAsIs}</span>
            {item.problemTag ? ` · ${item.problemTag}` : ''}
          </div>
        )}

        {/* Proper Disposal Point for hazardous items unsold > 14 days */}
        {showDisposalPoints && (
          <div className="mt-5 rounded-2xl border border-[#fed7aa] bg-[#fffaf5] p-4">
            <h2 className="text-sm font-bold text-[#9a3412]">
              {labels.disposalWarning}
            </h2>
            <div className="mt-3 space-y-2.5">
              {DISPOSAL_POINTS.slice(0, 2).map((pt) => (
                <div key={pt.name} className="text-xs text-[#7c2d12]">
                  <p className="font-semibold">{pt.name}</p>
                  <p>{pt.area}, {pt.city} · {pt.hours}</p>
                  <p className="opacity-80">{pt.accepts}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Seller / Pickup summary with mobile tel: action */}
        <div className="mt-6 border-t border-[#e7ece8] pt-4 text-sm text-[#47554b]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-semibold text-[#142018]">{labels.pickupNote}</p>
              <p className="mt-1">{item.pickupNote}</p>
              <p className="mt-1 text-xs text-[#647368]">
                {item.sellerName} · Purchased {item.purchaseDate}
              </p>
            </div>
            <a
              href={`tel:${item.sellerPhone}`}
              className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-[#f2f5f2] px-3 text-xs font-bold text-green-800 whitespace-nowrap"
            >
              <Phone className="h-3.5 w-3.5" />
              <span>{labels.callSeller}</span>
            </a>
          </div>
        </div>
      </div>

      {/* Fixed Bottom Buy Action */}
      <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#e5eae6] bg-white/95 px-4 py-3 backdrop-blur-md pb-safe">
        <div className="mx-auto flex max-w-2xl items-center gap-3">
          <div className="shrink-0">
            <p className="text-xs text-[#5b695f]">{item.area || item.city}</p>
            <p className="text-lg font-bold text-[#142018] tabular-nums">
              {formatNPR(item.priceNpr)}
            </p>
          </div>
          <button
            type="button"
            disabled={isSold}
            onClick={() => onBuy(item)}
            className={`min-h-[50px] flex-1 rounded-2xl text-base font-bold transition-transform duration-150 active:scale-[0.98] ${
              isSold
                ? 'cursor-not-allowed bg-[#dde3de] text-[#66756b]'
                : 'bg-green-700 text-white hover:bg-green-800'
            }`}
          >
            {isSold ? labels.sold : labels.buy}
          </button>
        </div>
      </div>
    </div>
  );
}
