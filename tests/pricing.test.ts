import assert from 'node:assert/strict';
import { calculateFairPrice, calculateMaxCreditDiscount, MIN_PRICE_NPR } from '../shared/pricing.ts';
import { formatNPR, CATEGORIES } from '../shared/catalog.ts';
import { getSeedListings } from '../server/seed.ts';

function monthsAgoIso(months: number): string {
  const d = new Date();
  d.setMonth(d.getMonth() - months);
  return d.toISOString().slice(0, 10);
}

// 1. Dead earbud with nothing reusable -> Rs 50 minimum
const deadEarbud = calculateFairPrice({
  itemType: 'earbuds',
  lane: 'repairable',
  originalPriceNpr: 1500,
  conditionScore: 25,
  worksStatus: 'no',
  fillPercent: 100,
  purchaseDate: monthsAgoIso(18),
});
assert.equal(deadEarbud.suggestedPriceNpr, 50, `Expected Rs 50 for dead earbud, got ${deadEarbud.suggestedPriceNpr}`);
assert.ok(deadEarbud.isScrap, 'Expected scrap pricing flag');

// 1b. Dead phone with working screen & speaker -> priced by parts, well above Rs 50
const deadPhoneParts = calculateFairPrice({
  itemType: 'smartphone',
  lane: 'repairable',
  originalPriceNpr: 15000,
  conditionScore: 40,
  worksStatus: 'no',
  sellAsParts: true,
  selectedParts: [
    { partId: 'screen', condition: 'good' },
    { partId: 'speaker', condition: 'good' },
  ],
});
assert.ok(deadPhoneParts.isParts, 'Expected parts pricing flag');
assert.ok(
  deadPhoneParts.suggestedPriceNpr > 500,
  `Expected dead phone parts price well above Rs 50, got ${deadPhoneParts.suggestedPriceNpr}`
);

// 2. Half-full, sealed, 1-year-old paint bucket originally Rs 4,000 -> well below half (Rs 2,000) with clear reason
const paintBucket = calculateFairPrice({
  itemType: 'wall_paint',
  lane: 'hazardous',
  originalPriceNpr: 4000,
  conditionScore: 72,
  worksStatus: 'yes',
  fillPercent: 50,
  purchaseDate: monthsAgoIso(12),
});
assert.ok(
  paintBucket.suggestedPriceNpr < 2000 && paintBucket.suggestedPriceNpr >= MIN_PRICE_NPR,
  `Expected paint bucket well below Rs 2,000, got ${paintBucket.suggestedPriceNpr}`
);
assert.ok(paintBucket.reason.includes('50% left'), 'Expected fill level in price reason');

// 3. Working table fan in good shape priced above a fan that spins slowly
const goodFan = calculateFairPrice({
  itemType: 'table_fan',
  lane: 'repairable',
  originalPriceNpr: 3200,
  conditionScore: 80,
  worksStatus: 'yes',
  purchaseDate: monthsAgoIso(12),
});
const slowFan = calculateFairPrice({
  itemType: 'table_fan',
  lane: 'repairable',
  originalPriceNpr: 3200,
  conditionScore: 52,
  worksStatus: 'partly',
  purchaseDate: monthsAgoIso(24),
});
assert.ok(
  goodFan.suggestedPriceNpr > slowFan.suggestedPriceNpr,
  `Expected good fan (${goodFan.suggestedPriceNpr}) > slow fan (${slowFan.suggestedPriceNpr})`
);
assert.ok(
  slowFan.suggestedPriceNpr <= 3200 * 0.4,
  'Expected partly working fan capped at 40% of original'
);

// 4. Buyer with 40 credits buying a Rs 200 item -> at most Rs 20 off
const maxDiscount = calculateMaxCreditDiscount(200, 40);
assert.equal(maxDiscount, 20, `Expected max Rs 20 discount, got ${maxDiscount}`);

// 5. Seed data checks: hazardous items first, no item below Rs 50, >= 3 items per category
const seeds = getSeedListings();
assert.equal(seeds[0].lane, 'hazardous', 'Expected hazardous item pinned first');
assert.ok(seeds.every((s) => s.priceNpr >= 50), 'No item may ever be priced below Rs 50');

for (const cat of CATEGORIES) {
  const count = seeds.filter((s) => s.category === cat.id).length;
  assert.ok(count >= 3, `Category ${cat.id} should have >= 3 items, found ${count}`);
}

const partsCount = seeds.filter((s) => s.isPartsListing).length;
assert.ok(partsCount >= 3, `Expected >= 3 parts listings, found ${partsCount}`);

// 5b. Verify Main Sections each have >= 3 items and key hazardous items are flagged
const hazardousCount = seeds.filter((s) => s.lane === 'hazardous').length;
const elecPartsCount = seeds.filter(
  (s) => s.category === 'electronics' || s.category === 'home_appliances' || s.isPartsListing
).length;
const feedCount = seeds.filter((s) => s.lane === 'animal_feed').length;
assert.ok(hazardousCount >= 3, `Expected >= 3 hazardous items, found ${hazardousCount}`);
assert.ok(elecPartsCount >= 3, `Expected >= 3 electronics & parts items, found ${elecPartsCount}`);
assert.ok(feedCount >= 3, `Expected >= 3 animal feed items, found ${feedCount}`);

for (const id of ['item-gas-regulator', 'item-engine-oil', 'item-printer-cartridge', 'item-old-battery']) {
  const found = seeds.find((s) => s.id === id);
  assert.ok(found && found.lane === 'hazardous', `Expected ${id} to be hazardous`);
}

// 6. Nepali number grouping formatter
assert.equal(formatNPR(1500), 'Rs 1,500');
assert.equal(formatNPR(125000), 'Rs 1,25,000');

console.log('ALL TESTS PASSED:', {
  deadEarbud: formatNPR(deadEarbud.suggestedPriceNpr),
  deadPhoneParts: formatNPR(deadPhoneParts.suggestedPriceNpr),
  paintBucket: formatNPR(paintBucket.suggestedPriceNpr),
  goodFan: formatNPR(goodFan.suggestedPriceNpr),
  slowFan: formatNPR(slowFan.suggestedPriceNpr),
  maxCreditOffOnRs200: formatNPR(maxDiscount),
  seededItems: seeds.length,
  hazardousCount,
  elecPartsCount,
  feedCount,
  partsListings: partsCount,
});
