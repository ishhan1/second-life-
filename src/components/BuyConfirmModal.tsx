import { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  MessageSquare,
  Phone,
  Sparkles,
  X,
} from 'lucide-react';
import { formatNPR } from '../../shared/catalog.ts';
import { t } from '../../shared/i18n.ts';
import { calculateMaxCreditDiscount } from '../../shared/pricing.ts';
import type { Language, Listing, Order } from '../../shared/types.ts';

interface BuyConfirmModalProps {
  item: Listing;
  creditBalance: number;
  lang: Language;
  onClose: () => void;
  onOrderConfirmed: (order: Order, newBalance: number) => void;
}

export function BuyConfirmModal({
  item,
  creditBalance,
  lang,
  onClose,
  onOrderConfirmed,
}: BuyConfirmModalProps) {
  const labels = t(lang);
  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [useCredits, setUseCredits] = useState(false); // OFF by default
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<Order | null>(null);

  // AI pickup message composer
  const [draftingSms, setDraftingSms] = useState(false);
  const [smsText, setSmsText] = useState<string | null>(null);
  const [smsError, setSmsError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const maxOff = calculateMaxCreditDiscount(item.priceNpr, creditBalance);
  const discount = useCredits ? maxOff : 0;
  const finalPrice = Math.max(0, item.priceNpr - discount);

  async function handleConfirm(e: React.FormEvent) {
    e.preventDefault();
    if (!buyerName.trim() || buyerPhone.trim().length < 7) {
      setError('Please enter your name and phone number.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          listingId: item.id,
          buyerName: buyerName.trim(),
          buyerPhone: buyerPhone.trim(),
          useCredits,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not confirm request.');
        return;
      }
      navigator.vibrate?.(20);
      setConfirmed(data.order);
      onOrderConfirmed(data.order, data.newCreditBalance);
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDraftSms() {
    if (!confirmed || draftingSms) return;
    setDraftingSms(true);
    setSmsError(null);
    try {
      const res = await fetch('/api/ai/pickup-message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          listingTitle: confirmed.listingTitle,
          sellerName: confirmed.sellerName,
          buyerName: confirmed.buyerName,
          city: confirmed.listingCity,
          area: item.area,
          finalPriceNpr: confirmed.finalPriceNpr,
          pickupNote: confirmed.pickupNote,
          lang,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSmsError(data.error || 'Could not draft message right now.');
        return;
      }
      setSmsText(data.message);
    } catch {
      setSmsError('Network error. Please try again.');
    } finally {
      setDraftingSms(false);
    }
  }

  async function handleCopy() {
    if (!smsText) return;
    try {
      await navigator.clipboard.writeText(smsText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable in some browsers
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-sheet-up max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl sm:p-6 pb-safe">
        {/* Mobile grab handle */}
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[#d4dcd6] sm:hidden" />

        {confirmed ? (
          <div className="text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-green-700">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h2 className="mt-3 text-xl font-bold text-[#142018]">{labels.orderSuccess}</h2>
            <p className="mt-1 text-sm text-[#526056]">
              {labels.cashOnPickup}
            </p>

            <div className="mt-4 rounded-2xl bg-[#f5f7f5] p-4 text-left text-sm space-y-2">
              <div className="flex justify-between gap-2">
                <span className="text-[#5b695f]">Item</span>
                <span className="font-semibold text-[#142018] text-right">{confirmed.listingTitle}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5b695f]">Total due (cash)</span>
                <span className="font-bold text-[#142018] tabular-nums">{formatNPR(confirmed.finalPriceNpr)}</span>
              </div>
              {confirmed.creditsUsed > 0 && (
                <div className="flex justify-between text-green-700">
                  <span>Credits used</span>
                  <span className="font-semibold tabular-nums">-{formatNPR(confirmed.creditsUsed)}</span>
                </div>
              )}
              {confirmed.creditsEarnedBuyer > 0 && (
                <div className="flex justify-between text-green-700">
                  <span>Credits earned</span>
                  <span className="font-semibold tabular-nums">+{confirmed.creditsEarnedBuyer}</span>
                </div>
              )}
              <div className="border-t border-[#e1e7e2] pt-2.5">
                <p className="text-xs font-semibold text-[#5b695f]">{labels.sellerContact}</p>
                <p className="mt-0.5 font-bold text-[#142018]">{confirmed.sellerName}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <a
                    href={`tel:${confirmed.sellerPhone}`}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-green-700 px-3.5 text-xs font-bold text-white"
                  >
                    <Phone className="h-3.5 w-3.5" />
                    <span className="tabular-nums">{confirmed.sellerPhone}</span>
                  </a>
                  <button
                    type="button"
                    disabled={draftingSms}
                    onClick={handleDraftSms}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-white px-3.5 text-xs font-bold text-[#142018] ring-1 ring-[#d6ded8] disabled:opacity-50"
                  >
                    {draftingSms ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5 text-green-700" />
                    )}
                    <span>{labels.aiDraftSms}</span>
                  </button>
                </div>
                <p className="mt-2 text-xs text-[#4e5d52]">{confirmed.pickupNote}</p>

                {smsError && (
                  <p className="mt-2 text-xs font-medium text-[#9a3412]">{smsError}</p>
                )}

                {smsText && (
                  <div className="animate-fade-in mt-3 rounded-xl bg-white p-3 ring-1 ring-[#dbe3dc]">
                    <p className="text-xs leading-relaxed text-[#1f2e24]">{smsText}</p>
                    <div className="mt-2.5 flex items-center gap-2">
                      <a
                        href={`sms:${confirmed.sellerPhone}?body=${encodeURIComponent(smsText)}`}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#142018] px-3 text-xs font-semibold text-white"
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        <span>{labels.sendSms}</span>
                      </a>
                      <button
                        type="button"
                        onClick={handleCopy}
                        className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-[#f2f5f2] px-3 text-xs font-semibold text-[#142018]"
                      >
                        {copied ? <Check className="h-3.5 w-3.5 text-green-700" /> : <Copy className="h-3.5 w-3.5" />}
                        <span>{copied ? labels.copiedMsg : labels.copyMsg}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="mt-5 min-h-[50px] w-full rounded-2xl bg-green-700 text-base font-bold text-white hover:bg-green-800 active:scale-[0.98]"
            >
              {labels.backToHome}
            </button>
          </div>
        ) : (
          <form onSubmit={handleConfirm}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[#142018]">{labels.confirmPurchase}</h2>
                <p className="text-xs text-[#5b695f]">{item.city} · {labels.cashOnPickup}</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="flex h-11 w-11 items-center justify-center rounded-full text-[#5c6b60] hover:bg-[#f2f5f2]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-3 rounded-2xl bg-[#f5f7f5] p-3.5">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-sm font-semibold text-[#142018]">{item.title}</p>
                <p className="text-lg font-bold text-[#142018] tabular-nums shrink-0">
                  {formatNPR(item.priceNpr)}
                </p>
              </div>
              <p className="mt-1 text-xs text-[#526056]">{item.priceReason}</p>
            </div>

            {maxOff > 0 && (
              <label className="mt-4 flex min-h-[52px] cursor-pointer items-center justify-between gap-3 rounded-2xl bg-[#f0fdf4] px-4 py-3">
                <div>
                  <p className="text-sm font-semibold text-green-900">
                    {labels.useCredits} ({formatNPR(maxOff)} {labels.off})
                  </p>
                  <p className="text-xs text-green-800/80 tabular-nums">
                    Balance: {creditBalance} credits · max 10% off
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={useCredits}
                  onChange={(e) => setUseCredits(e.target.checked)}
                  className="h-5 w-5 accent-green-700"
                />
              </label>
            )}

            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#3f4d43]">
                  {labels.yourName}
                </label>
                <input
                  type="text"
                  required
                  autoComplete="name"
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  placeholder="e.g. Ram Shrestha"
                  className="min-h-[48px] w-full rounded-xl border border-[#d6ded8] px-3.5 text-[15px] text-[#142018] focus:border-green-700 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#3f4d43]">
                  {labels.yourPhone}
                </label>
                <input
                  type="tel"
                  required
                  autoComplete="tel"
                  inputMode="tel"
                  value={buyerPhone}
                  onChange={(e) => setBuyerPhone(e.target.value)}
                  placeholder="98XXXXXXXX"
                  className="min-h-[48px] w-full rounded-xl border border-[#d6ded8] px-3.5 text-[15px] text-[#142018] tabular-nums focus:border-green-700 focus:outline-none"
                />
              </div>
            </div>

            {error && (
              <p className="mt-3 text-sm font-medium text-[#c2410c]">{error}</p>
            )}

            <div className="mt-5 flex items-center justify-between text-sm font-semibold">
              <span className="text-[#47554b]">Pay on pick-up</span>
              <span className="text-xl font-bold text-[#142018] tabular-nums">
                {formatNPR(finalPrice)}
              </span>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-3 min-h-[52px] w-full rounded-2xl bg-green-700 text-base font-bold text-white transition-transform duration-150 hover:bg-green-800 active:scale-[0.98] disabled:opacity-60"
            >
              {submitting ? '...' : labels.confirmBtn}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
