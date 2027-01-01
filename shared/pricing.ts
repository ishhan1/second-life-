import { PARTS_PRICES_NPR, formatNPR, getTypicalPriceNpr } from './catalog.ts';
import type { Lane, PartCondition, PriceResult, SelectedPart, WorksStatus } from './types.ts';

export const MIN_PRICE_NPR = 50;

export const PART_CONDITION_MULTIPLIER: Record<PartCondition, number> = {
  good: 0.65,
  fair: 0.45,
  not_sure: 0.3,
};

export function roundPriceNpr(price: number): number {
  if (price <= MIN_PRICE_NPR) return MIN_PRICE_NPR;
  if (price > 100) {
    return Math.round(price / 5) * 5;
  }
  return Math.round(price);
}

export function computeYearsOld(purchaseDate?: string | null, referenceDate = new Date()): number {
  if (!purchaseDate) return 0;
  const parsed = new Date(purchaseDate);
  if (Number.isNaN(parsed.getTime())) return 0;
  const diffMs = referenceDate.getTime() - parsed.getTime();
  if (diffMs <= 0) return 0;
  return Math.min(10, diffMs / (1000 * 60 * 60 * 24 * 365.25));
}

export function computeDaysToExpiry(expiryDate?: string | null, referenceDate = new Date()): number | null {
  if (!expiryDate) return null;
  const parsed = new Date(expiryDate);
  if (Number.isNaN(parsed.getTime())) return null;
  return Math.round((parsed.getTime() - referenceDate.getTime()) / (1000 * 60 * 60 * 24));
}

export interface CalculatePriceInput {
  itemType: string;
  lane: Lane;
  originalPriceNpr?: number | null;
  conditionScore: number;
  worksStatus: WorksStatus;
  fillPercent?: number;
  purchaseDate?: string | null;
  expiryDate?: string | null;
  sellAsParts?: boolean;
  selectedParts?: Array<{
    partId: string;
    condition: PartCondition;
    aiNote?: string;
  }>;
  referenceDate?: Date;
}

export function calculateFairPrice(input: CalculatePriceInput): PriceResult {
  const hasSellerPrice =
    typeof input.originalPriceNpr === 'number' &&
    Number.isFinite(input.originalPriceNpr) &&
    input.originalPriceNpr > 0;

  const original = hasSellerPrice
    ? Math.round(input.originalPriceNpr!)
    : getTypicalPriceNpr(input.itemType);

  const priceSource = hasSellerPrice ? 'seller' : 'table';
  const score = Math.max(0, Math.min(100, Math.round(input.conditionScore)));
  const fillPercent = Math.max(1, Math.min(100, Math.round(input.fillPercent ?? 100)));
  const yearsOld = computeYearsOld(input.purchaseDate, input.referenceDate);

  // Branch A: Non-working item sold as PARTS for repair shops
  if (
    input.worksStatus === 'no' &&
    input.sellAsParts &&
    input.selectedParts &&
    input.selectedParts.length > 0
  ) {
    const partsBreakdown: SelectedPart[] = [];
    for (const sel of input.selectedParts) {
      const cfg = PARTS_PRICES_NPR.find((p) => p.id === sel.partId);
      if (!cfg) continue;
      const mult = PART_CONDITION_MULTIPLIER[sel.condition] ?? 0.3;
      const calculated = Math.max(MIN_PRICE_NPR, roundPriceNpr(cfg.basePriceNpr * mult));
      partsBreakdown.push({
        partId: cfg.id,
        label: cfg.label,
        condition: sel.condition,
        basePriceNpr: cfg.basePriceNpr,
        calculatedPriceNpr: calculated,
        aiNote: sel.aiNote,
      });
    }

    if (partsBreakdown.length > 0) {
      const sum = partsBreakdown.reduce((acc, p) => acc + p.calculatedPriceNpr, 0);
      const suggested = Math.max(MIN_PRICE_NPR, roundPriceNpr(sum));
      const minAllowed = Math.max(MIN_PRICE_NPR, roundPriceNpr(suggested * 0.8));
      const maxAllowed = Math.max(suggested, roundPriceNpr(suggested * 1.2));
      const partNames = partsBreakdown.map((p) => p.label.split('/')[0].trim()).join(', ');
      return {
        suggestedPriceNpr: suggested,
        minAllowedNpr: minAllowed,
        maxAllowedNpr: maxAllowed,
        capNpr: maxAllowed,
        originalPriceUsedNpr: original,
        priceSource,
        reason: `Parts only (${partNames}), priced from parts sheet at ${formatNPR(suggested)}.`,
        isScrap: false,
        isParts: true,
        partsBreakdown,
      };
    }
  }

  // Branch B: Non-working item sold whole -> SCRAP value (5% to 10%, never above 10%)
  if (input.worksStatus === 'no') {
    const scrapRate = 0.05 + (score / 100) * 0.05; // strictly within [0.05, 0.10]
    const rawScrap = original <= 2000 && score <= 35 ? MIN_PRICE_NPR : original * scrapRate;
    const hardCap = Math.max(MIN_PRICE_NPR, Math.floor((original * 0.10) / 5) * 5);
    const cappedScrap = Math.min(rawScrap, original * 0.10);
    const rounded = roundPriceNpr(cappedScrap);
    const suggested = Math.max(MIN_PRICE_NPR, Math.min(rounded, hardCap));
    const minAllowed = Math.max(MIN_PRICE_NPR, roundPriceNpr(suggested * 0.8));
    const maxAllowed = Math.max(suggested, Math.min(roundPriceNpr(suggested * 1.2), hardCap));
    const isAtMinimum = suggested === MIN_PRICE_NPR;

    return {
      suggestedPriceNpr: suggested,
      minAllowedNpr: minAllowed,
      maxAllowedNpr: maxAllowed,
      capNpr: hardCap,
      originalPriceUsedNpr: original,
      priceSource,
      reason: isAtMinimum
        ? `Not working, sold for scrap or repair — set to Rs 50 minimum.`
        : `Not working, sold for parts or repair (${Math.round(scrapRate * 100)}% scrap cap), ${formatNPR(suggested)}.`,
      isScrap: true,
      isParts: false,
      partsBreakdown: [],
    };
  }

  // Standard step-by-step calculation:
  // 1. Start from original price
  // 2. Multiply by condition_score / 100
  let running = original * (score / 100);
  // 3. Multiply by amount left (fill percent)
  running = running * (fillPercent / 100);
  // 4. Subtract age discount (~10% per year of use)
  const ageDiscountRate = Math.min(0.75, Math.max(0, yearsOld * 0.10));
  running = running * (1 - ageDiscountRate);

  // 4b. For animal feed / expired food, apply steep expiry discount
  let expiryNote = '';
  if (input.lane === 'animal_feed') {
    const daysToExpiry = computeDaysToExpiry(input.expiryDate, input.referenceDate);
    if (daysToExpiry !== null && daysToExpiry <= 0) {
      running = running * 0.25;
      expiryNote = 'expired — animal feed only';
    } else if (daysToExpiry !== null && daysToExpiry <= 14) {
      running = running * 0.4;
      expiryNote = 'near expiry — animal feed only';
    } else {
      running = running * 0.3;
      expiryNote = 'animal feed lane discount';
    }
  }

  // 6. If it works only partly, cap at 40% of original price
  let capNpr = original;
  let partlyCapped = false;
  if (input.worksStatus === 'partly') {
    capNpr = Math.max(MIN_PRICE_NPR, Math.floor((original * 0.40) / 5) * 5);
    if (running > original * 0.40) {
      running = original * 0.40;
      partlyCapped = true;
    }
  }

  const rounded = roundPriceNpr(running);
  const suggested = Math.max(MIN_PRICE_NPR, input.worksStatus === 'partly' ? Math.min(rounded, capNpr) : rounded);

  const minAllowed = Math.max(MIN_PRICE_NPR, roundPriceNpr(suggested * 0.8));
  const maxAllowed =
    input.worksStatus === 'partly'
      ? Math.max(suggested, Math.min(roundPriceNpr(suggested * 1.2), capNpr))
      : Math.max(suggested, roundPriceNpr(suggested * 1.2));

  // Build one clear plain reason sentence
  const parts: string[] = [];
  if (input.lane === 'animal_feed') {
    parts.push(expiryNote || 'Animal feed discount applied');
  } else if (input.worksStatus === 'partly') {
    parts.push(partlyCapped ? 'Partly working (capped at 40%)' : 'Partly working');
  } else {
    parts.push(`Score ${score}/100`);
  }
  if (fillPercent < 100) {
    parts.push(`${fillPercent}% left`);
  }
  if (yearsOld >= 0.75) {
    const yrs = Math.round(yearsOld * 10) / 10;
    parts.push(`~${yrs} yr old`);
  }

  const reason =
    suggested === MIN_PRICE_NPR
      ? `${parts.join(', ')} — set to Rs 50 minimum.`
      : `${parts.join(', ')} from ${formatNPR(original)} original.`;

  return {
    suggestedPriceNpr: suggested,
    minAllowedNpr: minAllowed,
    maxAllowedNpr: maxAllowed,
    capNpr,
    originalPriceUsedNpr: original,
    priceSource,
    reason,
    isScrap: false,
    isParts: false,
    partsBreakdown: [],
  };
}

export function calculateMaxCreditDiscount(itemPriceNpr: number, creditBalance: number): number {
  const safePrice = Math.max(0, Math.floor(itemPriceNpr));
  const safeBalance = Math.max(0, Math.floor(creditBalance));
  const tenPercentCap = Math.floor(safePrice * 0.10);
  return Math.max(0, Math.min(safeBalance, tenPercentCap));
}

export function calculateSellerBonusCredits(lane: Lane): number {
  return lane === 'hazardous' ? 10 : 5;
}

export function calculateBuyerEarnedCredits(finalPriceNpr: number): number {
  return Math.floor(Math.max(0, finalPriceNpr) / 100);
}
