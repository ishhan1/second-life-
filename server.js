// server.ts
import "dotenv/config";
import express from "express";
import fs2 from "node:fs";
import path2 from "node:path";
import crypto from "node:crypto";
import os from "node:os";
import { fileURLToPath as fileURLToPath2 } from "node:url";

// server/db.ts
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";

// shared/catalog.ts
var CATEGORIES = [
  { id: "electronics", en: "Electronics", ne: "\u0907\u0932\u0947\u0915\u094D\u091F\u094D\u0930\u094B\u0928\u093F\u0915\u094D\u0938", shortEn: "Electronics", shortNe: "\u0907\u0932\u0947\u0915\u094D\u091F\u094D\u0930\u094B\u0928\u093F\u0915\u094D\u0938" },
  { id: "home_appliances", en: "Home Appliances", ne: "\u0918\u0930\u0947\u0932\u0941 \u0909\u092A\u0915\u0930\u0923", shortEn: "Appliances", shortNe: "\u0909\u092A\u0915\u0930\u0923" },
  { id: "kitchen", en: "Kitchen & Utensils", ne: "\u092D\u093E\u0928\u094D\u0938\u093E \u0930 \u092D\u093E\u0901\u0921\u093E", shortEn: "Kitchen", shortNe: "\u092D\u093E\u0928\u094D\u0938\u093E" },
  { id: "furniture", en: "Furniture", ne: "\u092B\u0930\u094D\u0928\u093F\u091A\u0930", shortEn: "Furniture", shortNe: "\u092B\u0930\u094D\u0928\u093F\u091A\u0930" },
  { id: "clothes_bags", en: "Clothes & Bags", ne: "\u0915\u092A\u0921\u093E \u0930 \u091D\u094B\u0932\u093E", shortEn: "Bags & Clothes", shortNe: "\u0915\u092A\u0921\u093E" },
  { id: "tools_building", en: "Tools & Building", ne: "\u0914\u091C\u093E\u0930 \u0930 \u0928\u093F\u0930\u094D\u092E\u093E\u0923", shortEn: "Tools & Paint", shortNe: "\u0914\u091C\u093E\u0930" },
  { id: "vehicles_bikes", en: "Vehicles & Bikes", ne: "\u0938\u093E\u0907\u0915\u0932 \u0930 \u0938\u0935\u093E\u0930\u0940", shortEn: "Bikes", shortNe: "\u0938\u093E\u0907\u0915\u0932" },
  { id: "books_study", en: "Books & Study", ne: "\u0915\u093F\u0924\u093E\u092C \u0930 \u092A\u0922\u093E\u0907", shortEn: "Books", shortNe: "\u0915\u093F\u0924\u093E\u092C" },
  { id: "farm_feed", en: "Farm & Animal Feed", ne: "\u092A\u0936\u0941 \u0926\u093E\u0928\u093E \u0930 \u0916\u0947\u0924\u0940", shortEn: "Animal Feed", shortNe: "\u0926\u093E\u0928\u093E" }
];
var NEPAL_CITIES = [
  "Kathmandu",
  "Lalitpur",
  "Bhaktapur",
  "Pokhara",
  "Biratnagar",
  "Chitwan",
  "Butwal"
];
var TYPICAL_PRICES_NPR = {
  // Hazardous & Building
  paint_bucket: 4e3,
  wall_paint: 4e3,
  paint: 4e3,
  solvent: 1200,
  engine_oil: 1600,
  battery: 1500,
  inverter_battery: 18e3,
  printer_cartridge: 2200,
  printer: 18e3,
  paint_brushes: 600,
  hammer: 800,
  tiles: 2500,
  electric_wires: 2800,
  // Electronics & Appliances
  earbuds: 1500,
  phone: 15e3,
  smartphone: 15e3,
  laptop: 65e3,
  desktop_pc: 48e3,
  television: 32e3,
  power_bank: 2400,
  mobile_charger: 800,
  charger: 800,
  radio: 2200,
  calculator: 1200,
  solar_panel: 12e3,
  solar_lamp: 1800,
  // Home Appliances
  table_fan: 3200,
  fan: 3200,
  ceiling_fan: 4500,
  room_cooler: 14500,
  air_conditioner: 58e3,
  refrigerator: 36e3,
  washing_machine: 42e3,
  rice_cooker: 3800,
  pressure_cooker: 3500,
  electric_kettle: 1800,
  // Kitchen & Plastic
  water_jug: 1200,
  thermos_flask: 1600,
  gas_regulator: 900,
  gas_stove: 4200,
  water_tank: 8500,
  plastic_buckets: 900,
  // Furniture & Bedding
  wooden_chair: 3500,
  study_table: 8500,
  shelf: 6e3,
  mattress: 9500,
  // Clothes & Bags
  school_bag: 1800,
  jacket: 3500,
  blanket: 2800,
  shoes: 3e3,
  // Vehicles & Bikes
  bicycle: 14e3,
  helmet: 2500,
  bike_parts: 1800,
  tire_tube: 2200,
  // Books
  school_books: 1200,
  notebooks: 500,
  // Animal Feed
  biscuits: 400,
  chiura: 500,
  grain: 900,
  vegetable_scraps: 300
};
var PARTS_PRICES_NPR = [
  { id: "screen", label: "Screen / Display", nepali: "\u0938\u094D\u0915\u094D\u0930\u093F\u0928", basePriceNpr: 2400, groups: ["phone", "laptop", "electronics"] },
  { id: "battery", label: "Battery", nepali: "\u092C\u094D\u092F\u093E\u091F\u094D\u0930\u0940", basePriceNpr: 1100, groups: ["phone", "laptop", "electronics"] },
  { id: "camera", label: "Camera Module", nepali: "\u0915\u094D\u092F\u093E\u092E\u0947\u0930\u093E", basePriceNpr: 950, groups: ["phone", "laptop"] },
  { id: "speaker", label: "Speaker", nepali: "\u0938\u094D\u092A\u093F\u0915\u0930", basePriceNpr: 550, groups: ["phone", "laptop", "electronics"] },
  { id: "charging_port", label: "Charging Port / Board", nepali: "\u091A\u093E\u0930\u094D\u091C\u093F\u0919 \u092C\u094B\u0930\u094D\u0921", basePriceNpr: 600, groups: ["phone", "laptop", "electronics"] },
  { id: "motherboard", label: "Motherboard", nepali: "\u092E\u0926\u0930\u092C\u094B\u0930\u094D\u0921", basePriceNpr: 3200, groups: ["phone", "laptop", "electronics"] },
  { id: "ram_ssd", label: "RAM / Hard Disk", nepali: "\u0930\u094D\u200D\u092F\u093E\u092E / \u0939\u093E\u0930\u094D\u0921 \u0921\u093F\u0938\u094D\u0915", basePriceNpr: 2800, groups: ["laptop", "desktop"] },
  { id: "compressor", label: "Compressor", nepali: "\u0915\u092E\u094D\u092A\u094D\u0930\u0947\u0938\u0930", basePriceNpr: 5200, groups: ["appliance"] },
  { id: "drum", label: "Washing Drum", nepali: "\u0935\u093E\u0938\u093F\u0919 \u0921\u094D\u0930\u092E", basePriceNpr: 4200, groups: ["appliance"] },
  { id: "motor", label: "Motor Coil", nepali: "\u092E\u094B\u091F\u0930", basePriceNpr: 1200, groups: ["fan", "appliance"] },
  { id: "fan_blades", label: "Fan Blades", nepali: "\u092A\u0902\u0916\u093E\u0915\u094B \u092A\u093E\u0924", basePriceNpr: 450, groups: ["fan"] }
];
function formatNPR(amount) {
  const rounded = Math.round(Number.isFinite(amount) ? amount : 0);
  const sign = rounded < 0 ? "-" : "";
  const abs = Math.abs(rounded);
  const str = String(abs);
  if (str.length <= 3) return `${sign}Rs ${str}`;
  const lastThree = str.slice(-3);
  const rest = str.slice(0, -3);
  const groupedRest = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",");
  return `${sign}Rs ${groupedRest},${lastThree}`;
}
function getTypicalPriceNpr(itemType) {
  const normalized = itemType.toLowerCase().trim().replace(/[\s-]+/g, "_");
  if (TYPICAL_PRICES_NPR[normalized]) {
    return TYPICAL_PRICES_NPR[normalized];
  }
  for (const [key, value] of Object.entries(TYPICAL_PRICES_NPR)) {
    if (normalized.includes(key) || key.includes(normalized)) {
      return value;
    }
  }
  return 1e3;
}

// shared/pricing.ts
var MIN_PRICE_NPR = 50;
var PART_CONDITION_MULTIPLIER = {
  good: 0.65,
  fair: 0.45,
  not_sure: 0.3
};
function roundPriceNpr(price) {
  if (price <= MIN_PRICE_NPR) return MIN_PRICE_NPR;
  if (price > 100) {
    return Math.round(price / 5) * 5;
  }
  return Math.round(price);
}
function computeYearsOld(purchaseDate, referenceDate = /* @__PURE__ */ new Date()) {
  if (!purchaseDate) return 0;
  const parsed = new Date(purchaseDate);
  if (Number.isNaN(parsed.getTime())) return 0;
  const diffMs = referenceDate.getTime() - parsed.getTime();
  if (diffMs <= 0) return 0;
  return Math.min(10, diffMs / (1e3 * 60 * 60 * 24 * 365.25));
}
function computeDaysToExpiry(expiryDate, referenceDate = /* @__PURE__ */ new Date()) {
  if (!expiryDate) return null;
  const parsed = new Date(expiryDate);
  if (Number.isNaN(parsed.getTime())) return null;
  return Math.round((parsed.getTime() - referenceDate.getTime()) / (1e3 * 60 * 60 * 24));
}
function calculateFairPrice(input) {
  const hasSellerPrice = typeof input.originalPriceNpr === "number" && Number.isFinite(input.originalPriceNpr) && input.originalPriceNpr > 0;
  const original = hasSellerPrice ? Math.round(input.originalPriceNpr) : getTypicalPriceNpr(input.itemType);
  const priceSource = hasSellerPrice ? "seller" : "table";
  const score = Math.max(0, Math.min(100, Math.round(input.conditionScore)));
  const fillPercent = Math.max(1, Math.min(100, Math.round(input.fillPercent ?? 100)));
  const yearsOld = computeYearsOld(input.purchaseDate, input.referenceDate);
  if (input.worksStatus === "no" && input.sellAsParts && input.selectedParts && input.selectedParts.length > 0) {
    const partsBreakdown = [];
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
        aiNote: sel.aiNote
      });
    }
    if (partsBreakdown.length > 0) {
      const sum = partsBreakdown.reduce((acc, p) => acc + p.calculatedPriceNpr, 0);
      const suggested2 = Math.max(MIN_PRICE_NPR, roundPriceNpr(sum));
      const minAllowed2 = Math.max(MIN_PRICE_NPR, roundPriceNpr(suggested2 * 0.8));
      const maxAllowed2 = Math.max(suggested2, roundPriceNpr(suggested2 * 1.2));
      const partNames = partsBreakdown.map((p) => p.label.split("/")[0].trim()).join(", ");
      return {
        suggestedPriceNpr: suggested2,
        minAllowedNpr: minAllowed2,
        maxAllowedNpr: maxAllowed2,
        capNpr: maxAllowed2,
        originalPriceUsedNpr: original,
        priceSource,
        reason: `Parts only (${partNames}), priced from parts sheet at ${formatNPR(suggested2)}.`,
        isScrap: false,
        isParts: true,
        partsBreakdown
      };
    }
  }
  if (input.worksStatus === "no") {
    const scrapRate = 0.05 + score / 100 * 0.05;
    const rawScrap = original <= 2e3 && score <= 35 ? MIN_PRICE_NPR : original * scrapRate;
    const hardCap = Math.max(MIN_PRICE_NPR, Math.floor(original * 0.1 / 5) * 5);
    const cappedScrap = Math.min(rawScrap, original * 0.1);
    const rounded2 = roundPriceNpr(cappedScrap);
    const suggested2 = Math.max(MIN_PRICE_NPR, Math.min(rounded2, hardCap));
    const minAllowed2 = Math.max(MIN_PRICE_NPR, roundPriceNpr(suggested2 * 0.8));
    const maxAllowed2 = Math.max(suggested2, Math.min(roundPriceNpr(suggested2 * 1.2), hardCap));
    const isAtMinimum = suggested2 === MIN_PRICE_NPR;
    return {
      suggestedPriceNpr: suggested2,
      minAllowedNpr: minAllowed2,
      maxAllowedNpr: maxAllowed2,
      capNpr: hardCap,
      originalPriceUsedNpr: original,
      priceSource,
      reason: isAtMinimum ? `Not working, sold for scrap or repair \u2014 set to Rs 50 minimum.` : `Not working, sold for parts or repair (${Math.round(scrapRate * 100)}% scrap cap), ${formatNPR(suggested2)}.`,
      isScrap: true,
      isParts: false,
      partsBreakdown: []
    };
  }
  let running = original * (score / 100);
  running = running * (fillPercent / 100);
  const ageDiscountRate = Math.min(0.75, Math.max(0, yearsOld * 0.1));
  running = running * (1 - ageDiscountRate);
  let expiryNote = "";
  if (input.lane === "animal_feed") {
    const daysToExpiry = computeDaysToExpiry(input.expiryDate, input.referenceDate);
    if (daysToExpiry !== null && daysToExpiry <= 0) {
      running = running * 0.25;
      expiryNote = "expired \u2014 animal feed only";
    } else if (daysToExpiry !== null && daysToExpiry <= 14) {
      running = running * 0.4;
      expiryNote = "near expiry \u2014 animal feed only";
    } else {
      running = running * 0.3;
      expiryNote = "animal feed lane discount";
    }
  }
  let capNpr = original;
  let partlyCapped = false;
  if (input.worksStatus === "partly") {
    capNpr = Math.max(MIN_PRICE_NPR, Math.floor(original * 0.4 / 5) * 5);
    if (running > original * 0.4) {
      running = original * 0.4;
      partlyCapped = true;
    }
  }
  const rounded = roundPriceNpr(running);
  const suggested = Math.max(MIN_PRICE_NPR, input.worksStatus === "partly" ? Math.min(rounded, capNpr) : rounded);
  const minAllowed = Math.max(MIN_PRICE_NPR, roundPriceNpr(suggested * 0.8));
  const maxAllowed = input.worksStatus === "partly" ? Math.max(suggested, Math.min(roundPriceNpr(suggested * 1.2), capNpr)) : Math.max(suggested, roundPriceNpr(suggested * 1.2));
  const parts = [];
  if (input.lane === "animal_feed") {
    parts.push(expiryNote || "Animal feed discount applied");
  } else if (input.worksStatus === "partly") {
    parts.push(partlyCapped ? "Partly working (capped at 40%)" : "Partly working");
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
  const reason = suggested === MIN_PRICE_NPR ? `${parts.join(", ")} \u2014 set to Rs 50 minimum.` : `${parts.join(", ")} from ${formatNPR(original)} original.`;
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
    partsBreakdown: []
  };
}
function calculateMaxCreditDiscount(itemPriceNpr, creditBalance) {
  const safePrice = Math.max(0, Math.floor(itemPriceNpr));
  const safeBalance = Math.max(0, Math.floor(creditBalance));
  const tenPercentCap = Math.floor(safePrice * 0.1);
  return Math.max(0, Math.min(safeBalance, tenPercentCap));
}
function calculateSellerBonusCredits(lane) {
  return lane === "hazardous" ? 10 : 5;
}
function calculateBuyerEarnedCredits(finalPriceNpr) {
  return Math.floor(Math.max(0, finalPriceNpr) / 100);
}

// server/seed.ts
function daysAgoIso(days) {
  return new Date(Date.now() - days * 864e5).toISOString();
}
function monthsAgoDate(months) {
  const d = /* @__PURE__ */ new Date();
  d.setMonth(d.getMonth() - months);
  return d.toISOString().slice(0, 10);
}
function daysFromNowDate(days) {
  return new Date(Date.now() + days * 864e5).toISOString().slice(0, 10);
}
function getSeedListings() {
  const paintPrice = calculateFairPrice({
    itemType: "wall_paint",
    lane: "hazardous",
    originalPriceNpr: 4e3,
    conditionScore: 72,
    worksStatus: "yes",
    fillPercent: 50,
    purchaseDate: monthsAgoDate(12)
  });
  const deadEarbudPrice = calculateFairPrice({
    itemType: "earbuds",
    lane: "repairable",
    originalPriceNpr: 1500,
    conditionScore: 25,
    worksStatus: "no",
    fillPercent: 100,
    purchaseDate: monthsAgoDate(18)
  });
  const redmiPartsPrice = calculateFairPrice({
    itemType: "smartphone",
    lane: "repairable",
    originalPriceNpr: 15e3,
    conditionScore: 40,
    worksStatus: "no",
    sellAsParts: true,
    selectedParts: [
      { partId: "battery", condition: "good", aiNote: "Looks flat, no swelling visible" },
      { partId: "speaker", condition: "good", aiNote: "Grille clean and intact" },
      { partId: "camera", condition: "fair", aiNote: "Outer lens clear; cannot test focus" }
    ]
  });
  const laptopPartsPrice = calculateFairPrice({
    itemType: "laptop",
    lane: "repairable",
    originalPriceNpr: 65e3,
    conditionScore: 45,
    worksStatus: "no",
    sellAsParts: true,
    selectedParts: [
      { partId: "ram_ssd", condition: "good", aiNote: "Removed cleanly, contacts intact" },
      { partId: "battery", condition: "fair", aiNote: "Normal wear on casing" },
      { partId: "speaker", condition: "not_sure", aiNote: "Hidden under chassis, seller states working" }
    ]
  });
  const ceilingFanPartsPrice = calculateFairPrice({
    itemType: "ceiling_fan",
    lane: "repairable",
    originalPriceNpr: 4500,
    conditionScore: 42,
    worksStatus: "no",
    sellAsParts: true,
    selectedParts: [
      { partId: "motor", condition: "good", aiNote: "Copper housing intact" },
      { partId: "fan_blades", condition: "fair", aiNote: "Minor scratches on blade edge" }
    ]
  });
  const goodFanPrice = calculateFairPrice({
    itemType: "table_fan",
    lane: "repairable",
    originalPriceNpr: 3200,
    conditionScore: 80,
    worksStatus: "yes",
    purchaseDate: monthsAgoDate(12)
  });
  const slowFanPrice = calculateFairPrice({
    itemType: "table_fan",
    lane: "repairable",
    originalPriceNpr: 3200,
    conditionScore: 52,
    worksStatus: "partly",
    purchaseDate: monthsAgoDate(24)
  });
  const raw = [
    // --- HAZARDOUS (PINNED FIRST) ---
    {
      id: "item-paint-bucket",
      title: "Asian Paints Wall Paint (4L Bucket)",
      nepaliName: "\u092D\u093F\u0924\u094D\u0924\u0947 \u0930\u0919\u094D\u0917",
      itemType: "wall_paint",
      category: "tools_building",
      lane: "hazardous",
      city: "Kathmandu",
      area: "Baneshwor",
      imageUrl: null,
      visualKey: "paint_bucket",
      originalPriceNpr: 4e3,
      priceNpr: paintPrice.suggestedPriceNpr,
      priceReason: paintPrice.reason,
      conditionScore: 72,
      worksStatus: "yes",
      fillPercent: 50,
      purchaseDate: monthsAgoDate(12),
      problemTag: null,
      isPartsListing: false,
      parts: [],
      aiIssues: ["paint marks on rim", "about half full per seller"],
      aiConfidence: 0.91,
      aiReason: "Sealed 4L emulsion bucket, minor splatters outside; cannot verify paint thickness inside.",
      sellerName: "Sujan Maharjan",
      sellerPhone: "9841002211",
      pickupNote: "Pick up near New Baneshwor Chowk before 6 PM.",
      status: "available",
      listedAt: daysAgoIso(2),
      sealed: true
    },
    {
      id: "item-power-bank",
      title: "Power Bank 10,000mAh (Swollen Case)",
      nepaliName: "\u092A\u093E\u0935\u0930 \u092C\u0948\u0902\u0915",
      itemType: "power_bank",
      category: "electronics",
      lane: "hazardous",
      city: "Lalitpur",
      area: "Pulchowk",
      imageUrl: null,
      visualKey: "power_bank",
      originalPriceNpr: 2400,
      conditionScore: 30,
      worksStatus: "no",
      fillPercent: 100,
      purchaseDate: monthsAgoDate(26),
      problemTag: "Battery drains fast",
      isPartsListing: false,
      aiIssues: ["bulging seam", "scratched casing"],
      aiConfidence: 0.88,
      aiReason: "Lithium battery casing shows visible wear; handle as hazardous e-waste.",
      sellerName: "Rina Shakya",
      sellerPhone: "9803112299",
      pickupNote: "Do not charge; drop-off or safe recycler pickup only.",
      status: "available",
      listedAt: daysAgoIso(18)
    },
    {
      id: "item-solvent-can",
      title: "Wood Thinner & Solvent Tin (60% left)",
      nepaliName: "\u0925\u093F\u0928\u0930 / \u0930\u0938\u093E\u092F\u0928",
      itemType: "solvent",
      category: "tools_building",
      lane: "hazardous",
      city: "Kathmandu",
      area: "Kalimati",
      imageUrl: null,
      visualKey: "solvent",
      originalPriceNpr: 1200,
      conditionScore: 65,
      worksStatus: "yes",
      fillPercent: 60,
      purchaseDate: monthsAgoDate(10),
      isPartsListing: false,
      aiIssues: ["rust spots near cap"],
      aiConfidence: 0.84,
      aiReason: "Metal solvent tin with intact lid; keep away from heat and drains.",
      sellerName: "Dipak Thapa",
      sellerPhone: "9851099887",
      pickupNote: "Bring a sturdy bag. Pickup near Kalimati vegetable market.",
      status: "available",
      listedAt: daysAgoIso(16),
      sealed: true
    },
    {
      id: "item-old-battery",
      title: "Inverter Battery (Used, Needs Recycle)",
      nepaliName: "\u092C\u094D\u092F\u093E\u091F\u094D\u0930\u0940",
      itemType: "battery",
      category: "electronics",
      lane: "hazardous",
      city: "Bhaktapur",
      area: "Sallaghari",
      imageUrl: null,
      visualKey: "battery",
      originalPriceNpr: 18e3,
      conditionScore: 28,
      worksStatus: "no",
      fillPercent: 100,
      purchaseDate: monthsAgoDate(48),
      problemTag: "Won\u2019t turn on",
      isPartsListing: false,
      aiIssues: ["corrosion around terminals", "heavy dust"],
      aiConfidence: 0.86,
      aiReason: "Lead-acid battery suitable for authorized recycling only.",
      sellerName: "Prakash Shrestha",
      sellerPhone: "9841223344",
      pickupNote: "Heavy item; two people needed to lift from ground floor.",
      status: "available",
      listedAt: daysAgoIso(4)
    },
    // --- ELECTRONICS (7 items total including 2 hazardous above) ---
    {
      id: "item-dead-earbuds",
      title: "Dead Wireless Earbuds (One Side Only)",
      nepaliName: "\u0907\u092F\u0930\u092C\u0921\u094D\u0938",
      itemType: "earbuds",
      category: "electronics",
      lane: "repairable",
      city: "Kathmandu",
      area: "Koteshwor",
      imageUrl: "/src/assets/images/dead_earbuds_1798791984818.jpg",
      originalPriceNpr: 1500,
      priceNpr: deadEarbudPrice.suggestedPriceNpr,
      priceReason: deadEarbudPrice.reason,
      conditionScore: 25,
      worksStatus: "no",
      fillPercent: 100,
      purchaseDate: monthsAgoDate(18),
      problemTag: "Missing piece / cap",
      isPartsListing: false,
      aiIssues: ["cracked case", "one earpiece only"],
      aiConfidence: 0.87,
      aiReason: "One earpiece, cracked case, seller says it does not work.",
      sellerName: "Aashish Gurung",
      sellerPhone: "9818004455",
      pickupNote: "Pickup near Koteshwor Bhatbhateni.",
      status: "available",
      listedAt: daysAgoIso(1)
    },
    {
      id: "item-redmi-parts",
      title: "Redmi Note 11 \u2014 Parts Only (Good Battery & Speaker)",
      nepaliName: "\u092E\u094B\u092C\u093E\u0907\u0932 \u092A\u093E\u0930\u094D\u091F\u094D\u0938",
      itemType: "smartphone",
      category: "electronics",
      lane: "repairable",
      city: "Kathmandu",
      area: "New Road",
      imageUrl: "/src/assets/images/broken_phone_parts_1798791987311.jpg",
      originalPriceNpr: 15e3,
      priceNpr: redmiPartsPrice.suggestedPriceNpr,
      priceReason: redmiPartsPrice.reason,
      conditionScore: 40,
      worksStatus: "no",
      fillPercent: 100,
      purchaseDate: monthsAgoDate(20),
      problemTag: "Cracked outer body",
      isPartsListing: true,
      parts: redmiPartsPrice.partsBreakdown,
      aiIssues: ["smashed front glass", "back cover removed for photo"],
      aiConfidence: 0.89,
      aiReason: "Screen glass is shattered; seller lists battery, speaker, and camera as working parts.",
      sellerName: "Bikash Tamang",
      sellerPhone: "9849123456",
      pickupNote: "Repair shops welcome. Meet at New Road Pako gate.",
      status: "available",
      listedAt: daysAgoIso(1)
    },
    {
      id: "item-laptop-parts",
      title: "Dead Dell Inspiron Laptop \u2014 RAM/SSD & Battery",
      nepaliName: "\u0932\u094D\u092F\u093E\u092A\u091F\u092A \u092A\u093E\u0930\u094D\u091F\u094D\u0938",
      itemType: "laptop",
      category: "electronics",
      lane: "repairable",
      city: "Lalitpur",
      area: "Kumaripati",
      imageUrl: null,
      visualKey: "laptop_parts",
      originalPriceNpr: 65e3,
      priceNpr: laptopPartsPrice.suggestedPriceNpr,
      priceReason: laptopPartsPrice.reason,
      conditionScore: 45,
      worksStatus: "no",
      fillPercent: 100,
      purchaseDate: monthsAgoDate(42),
      problemTag: "Won\u2019t turn on",
      isPartsListing: true,
      parts: laptopPartsPrice.partsBreakdown,
      aiIssues: ["hinge crack", "missing keyboard key"],
      aiConfidence: 0.78,
      aiReason: "Laptop motherboard dead per seller; internal RAM/SSD and battery offered for repair shops.",
      sellerName: "Niraj Adhikari",
      sellerPhone: "9851223388",
      pickupNote: "Available for inspection in Kumaripati, Lalitpur.",
      status: "available",
      listedAt: daysAgoIso(3)
    },
    {
      id: "item-mobile-charger",
      title: "Fast Mobile Charger (USB-C, Works)",
      nepaliName: "\u092E\u094B\u092C\u093E\u0907\u0932 \u091A\u093E\u0930\u094D\u091C\u0930",
      itemType: "mobile_charger",
      category: "electronics",
      lane: "repairable",
      city: "Pokhara",
      area: "Lakeside",
      imageUrl: null,
      visualKey: "charger",
      originalPriceNpr: 800,
      conditionScore: 76,
      worksStatus: "yes",
      fillPercent: 100,
      purchaseDate: monthsAgoDate(9),
      isPartsListing: false,
      aiIssues: ["light scuffs on adapter"],
      aiConfidence: 0.9,
      aiReason: "Adapter prongs straight, cable jacket intact.",
      sellerName: "Sita Poudel",
      sellerPhone: "9806554433",
      pickupNote: "Lakeside Hallan Chowk pickup.",
      status: "available",
      listedAt: daysAgoIso(2)
    },
    {
      id: "item-fm-radio",
      title: "Portable FM Radio (Battery Door Loose)",
      nepaliName: "\u0930\u0947\u0921\u093F\u092F\u094B",
      itemType: "radio",
      category: "electronics",
      lane: "repairable",
      city: "Chitwan",
      area: "Narayangadh",
      imageUrl: null,
      visualKey: "radio",
      originalPriceNpr: 2200,
      conditionScore: 58,
      worksStatus: "partly",
      fillPercent: 100,
      purchaseDate: monthsAgoDate(30),
      problemTag: "Loose handle / hinge",
      isPartsListing: false,
      aiIssues: ["missing latch tape", "antenna slightly bent"],
      aiConfidence: 0.82,
      aiReason: "Radio body worn; works on plug-in power.",
      sellerName: "Hari Bhandari",
      sellerPhone: "9845001122",
      pickupNote: "Near Sahid Chowk, Narayangadh.",
      status: "available",
      listedAt: daysAgoIso(5)
    },
    // --- HOME APPLIANCES (5 items) ---
    {
      id: "item-table-fan-good",
      title: "Table Fan \u2014 Pankha (Good Shape)",
      nepaliName: "\u091F\u0947\u092C\u0932 \u092A\u0902\u0916\u093E",
      itemType: "table_fan",
      category: "home_appliances",
      lane: "repairable",
      city: "Kathmandu",
      area: "Lazimpat",
      imageUrl: "/src/assets/images/table_fan_1798791985761.jpg",
      originalPriceNpr: 3200,
      priceNpr: goodFanPrice.suggestedPriceNpr,
      priceReason: goodFanPrice.reason,
      conditionScore: 80,
      worksStatus: "yes",
      fillPercent: 100,
      purchaseDate: monthsAgoDate(12),
      isPartsListing: false,
      aiIssues: ["light dust on base"],
      aiConfidence: 0.92,
      aiReason: "Grill intact, blades clean, seller confirms all 3 speeds work smoothly.",
      sellerName: "Kabita Rai",
      sellerPhone: "9841778899",
      pickupNote: "Pick up near Lazimpat Big Mart.",
      status: "available",
      listedAt: daysAgoIso(1)
    },
    {
      id: "item-table-fan-slow",
      title: "Table Fan \u2014 Pankha (Spins Slowly)",
      nepaliName: "\u092A\u0902\u0916\u093E",
      itemType: "table_fan",
      category: "home_appliances",
      lane: "repairable",
      city: "Lalitpur",
      area: "Patan",
      imageUrl: null,
      visualKey: "table_fan",
      originalPriceNpr: 3200,
      priceNpr: slowFanPrice.suggestedPriceNpr,
      priceReason: slowFanPrice.reason,
      conditionScore: 52,
      worksStatus: "partly",
      fillPercent: 100,
      purchaseDate: monthsAgoDate(24),
      problemTag: "Spins slowly",
      isPartsListing: false,
      aiIssues: ["dust on metal guard", "yellowed switch button"],
      aiConfidence: 0.85,
      aiReason: "Fan works partly and spins slowly per seller; likely needs capacitor or oiling.",
      sellerName: "Ramesh Karki",
      sellerPhone: "9808112233",
      pickupNote: "Pickup near Lagankhel bus park.",
      status: "available",
      listedAt: daysAgoIso(3)
    },
    {
      id: "item-ceiling-fan-parts",
      title: "Ceiling Fan \u2014 Working Motor & Blades Parts",
      nepaliName: "\u0938\u093F\u0932\u093F\u0919 \u092A\u0902\u0916\u093E \u092A\u093E\u0930\u094D\u091F\u094D\u0938",
      itemType: "ceiling_fan",
      category: "home_appliances",
      lane: "repairable",
      city: "Pokhara",
      area: "Mahendrapul",
      imageUrl: null,
      visualKey: "ceiling_fan_parts",
      originalPriceNpr: 4500,
      priceNpr: ceilingFanPartsPrice.suggestedPriceNpr,
      priceReason: ceilingFanPartsPrice.reason,
      conditionScore: 42,
      worksStatus: "no",
      fillPercent: 100,
      purchaseDate: monthsAgoDate(36),
      problemTag: "No sound / loose wire",
      isPartsListing: true,
      parts: ceilingFanPartsPrice.partsBreakdown,
      aiIssues: ["downrod missing", "paint faded on canopy"],
      aiConfidence: 0.81,
      aiReason: "Incomplete fan offered as motor coil and blade parts for electricians.",
      sellerName: "Santosh Gurung",
      sellerPhone: "9846009988",
      pickupNote: "Pickup at Mahendrapul hardware lane.",
      status: "available",
      listedAt: daysAgoIso(4)
    },
    {
      id: "item-rice-cooker",
      title: "Rice Cooker 1.8L (Lid Latch Loose)",
      nepaliName: "\u0930\u093E\u0907\u0938 \u0915\u0941\u0915\u0930",
      itemType: "rice_cooker",
      category: "home_appliances",
      lane: "repairable",
      city: "Kathmandu",
      area: "Chabahil",
      imageUrl: null,
      visualKey: "rice_cooker",
      originalPriceNpr: 3800,
      conditionScore: 68,
      worksStatus: "yes",
      fillPercent: 100,
      purchaseDate: monthsAgoDate(18),
      isPartsListing: false,
      aiIssues: ["minor scratches on inner pot"],
      aiConfidence: 0.86,
      aiReason: "Clean exterior, plug cable intact.",
      sellerName: "Meena Lama",
      sellerPhone: "9841334455",
      pickupNote: "Chabahil Ganeshsthan pickup.",
      status: "available",
      listedAt: daysAgoIso(2)
    },
    {
      id: "item-electric-kettle",
      title: "Stainless Electric Kettle (1.5L)",
      nepaliName: "\u0915\u093F\u091F\u094D\u0932\u0940",
      itemType: "electric_kettle",
      category: "home_appliances",
      lane: "repairable",
      city: "Biratnagar",
      area: "Traffic Chowk",
      imageUrl: null,
      visualKey: "kettle",
      originalPriceNpr: 1800,
      conditionScore: 70,
      worksStatus: "yes",
      fillPercent: 100,
      purchaseDate: monthsAgoDate(11),
      isPartsListing: false,
      aiIssues: ["light scale marks inside"],
      aiConfidence: 0.83,
      aiReason: "Handle and base look clean and intact.",
      sellerName: "Anita Yadav",
      sellerPhone: "9804005566",
      pickupNote: "Pick up near Traffic Chowk.",
      status: "available",
      listedAt: daysAgoIso(6)
    },
    // --- KITCHEN & UTENSILS (4 items) ---
    {
      id: "item-pressure-cooker",
      title: "Pressure Cooker 5L (Hawkins Style)",
      nepaliName: "\u092A\u094D\u0930\u0947\u0938\u0930 \u0915\u0941\u0915\u0930",
      itemType: "pressure_cooker",
      category: "kitchen",
      lane: "repairable",
      city: "Kathmandu",
      area: "Balaju",
      imageUrl: "/src/assets/images/pressure_cooker_1798791986783.jpg",
      originalPriceNpr: 3500,
      conditionScore: 74,
      worksStatus: "yes",
      fillPercent: 100,
      purchaseDate: monthsAgoDate(22),
      isPartsListing: false,
      aiIssues: ["everyday cooking scuffs"],
      aiConfidence: 0.91,
      aiReason: "Handles tight, whistle weight present, normal surface wear.",
      sellerName: "Sunita Magar",
      sellerPhone: "9841667788",
      pickupNote: "Balaju Bypass pickup after 4 PM.",
      status: "available",
      listedAt: daysAgoIso(1)
    },
    {
      id: "item-steel-jug",
      title: "Steel Water Jug (Gagri Style)",
      nepaliName: "\u0938\u094D\u091F\u093F\u0932 \u091C\u0917",
      itemType: "water_jug",
      category: "kitchen",
      lane: "repairable",
      city: "Bhaktapur",
      area: "Suryabinayak",
      imageUrl: null,
      visualKey: "water_jug",
      originalPriceNpr: 1200,
      conditionScore: 82,
      worksStatus: "yes",
      fillPercent: 100,
      purchaseDate: monthsAgoDate(14),
      isPartsListing: false,
      aiIssues: ["small dent near base"],
      aiConfidence: 0.88,
      aiReason: "Clean stainless jug, lid fits securely.",
      sellerName: "Nabin Koju",
      sellerPhone: "9849887766",
      pickupNote: "Suryabinayak Chowk pickup.",
      status: "available",
      listedAt: daysAgoIso(3)
    },
    {
      id: "item-thermos-flask",
      title: "Hot Water Thermos Flask (1L)",
      nepaliName: "\u0925\u0930\u094D\u092E\u0938",
      itemType: "thermos_flask",
      category: "kitchen",
      lane: "repairable",
      city: "Pokhara",
      area: "Prithvi Chowk",
      imageUrl: null,
      visualKey: "thermos",
      originalPriceNpr: 1600,
      conditionScore: 60,
      worksStatus: "partly",
      fillPercent: 100,
      purchaseDate: monthsAgoDate(20),
      problemTag: "Missing piece / cap",
      isPartsListing: false,
      aiIssues: ["outer cup missing"],
      aiConfidence: 0.84,
      aiReason: "Inner stopper intact; keeps warm water about 4 hours per seller.",
      sellerName: "Kiran BK",
      sellerPhone: "9806112244",
      pickupNote: "Pickup near Prithvi Chowk.",
      status: "available",
      listedAt: daysAgoIso(5)
    },
    {
      id: "item-gas-regulator",
      title: "Cooking Gas Regulator (Unused Spare)",
      nepaliName: "\u0917\u094D\u092F\u093E\u0938 \u0930\u0947\u0917\u0941\u0932\u0947\u091F\u0930",
      itemType: "gas_regulator",
      category: "kitchen",
      lane: "hazardous",
      city: "Kathmandu",
      area: "Maharajgunj",
      imageUrl: null,
      visualKey: "gas_regulator",
      originalPriceNpr: 900,
      conditionScore: 86,
      worksStatus: "yes",
      fillPercent: 100,
      purchaseDate: monthsAgoDate(6),
      isPartsListing: false,
      aiIssues: ["no box"],
      aiConfidence: 0.85,
      aiReason: "Clean knob and body; seller advises leak-testing with soap water before use.",
      sellerName: "Govinda Khadka",
      sellerPhone: "9841443322",
      pickupNote: "Maharajgunj Chakrapath area.",
      status: "available",
      listedAt: daysAgoIso(4)
    },
    // --- TOOLS & BUILDING (4 items total including paint + solvent above) ---
    {
      id: "item-paint-brushes",
      title: "Paint Brushes & Roller Set (3 pcs)",
      nepaliName: "\u0930\u0919\u094D\u0917 \u092C\u094D\u0930\u0936",
      itemType: "paint_brushes",
      category: "tools_building",
      lane: "repairable",
      city: "Kathmandu",
      area: "Gongabu",
      imageUrl: null,
      visualKey: "brushes",
      originalPriceNpr: 600,
      conditionScore: 65,
      worksStatus: "yes",
      fillPercent: 100,
      purchaseDate: monthsAgoDate(10),
      isPartsListing: false,
      aiIssues: ["dried paint tips on handle"],
      aiConfidence: 0.84,
      aiReason: "Bristles usable after light wash.",
      sellerName: "Bimal Pariyar",
      sellerPhone: "9841990011",
      pickupNote: "Gongabu Chowk pickup.",
      status: "available",
      listedAt: daysAgoIso(2)
    },
    {
      id: "item-hammer-tiles",
      title: "Claw Hammer & 6 Extra Wall Tiles",
      nepaliName: "\u0939\u0925\u094C\u0921\u093E \u0930 \u091F\u093E\u092F\u0932",
      itemType: "tiles",
      category: "tools_building",
      lane: "repairable",
      city: "Lalitpur",
      area: "Imadol",
      imageUrl: null,
      visualKey: "hammer",
      originalPriceNpr: 2500,
      conditionScore: 80,
      worksStatus: "yes",
      fillPercent: 100,
      purchaseDate: monthsAgoDate(8),
      isPartsListing: false,
      aiIssues: ["dusty tile edges"],
      aiConfidence: 0.89,
      aiReason: "Steel hammer intact and extra bathroom tiles uncracked.",
      sellerName: "Sagar Basnet",
      sellerPhone: "9851188223",
      pickupNote: "Imadol Krishnamandir area.",
      status: "available",
      listedAt: daysAgoIso(3)
    },
    // --- FURNITURE (3 items) ---
    {
      id: "item-wooden-chair",
      title: "Solid Sisau Wooden Chair",
      nepaliName: "\u0915\u093E\u0920\u0915\u094B \u0915\u0941\u0930\u094D\u0938\u0940",
      itemType: "wooden_chair",
      category: "furniture",
      lane: "repairable",
      city: "Kathmandu",
      area: "Patan Dhoka",
      imageUrl: null,
      visualKey: "chair",
      originalPriceNpr: 3500,
      conditionScore: 76,
      worksStatus: "yes",
      fillPercent: 100,
      purchaseDate: monthsAgoDate(24),
      isPartsListing: false,
      aiIssues: ["minor polish wear on armrest"],
      aiConfidence: 0.87,
      aiReason: "All four legs look straight with sturdy joints.",
      sellerName: "Keshav Dhakal",
      sellerPhone: "9841221100",
      pickupNote: "Ground floor pickup in Patan Dhoka.",
      status: "available",
      listedAt: daysAgoIso(2)
    },
    {
      id: "item-study-table",
      title: "Student Study Table (Wood & Metal)",
      nepaliName: "\u092A\u0922\u094D\u0928\u0947 \u091F\u0947\u092C\u0932",
      itemType: "study_table",
      category: "furniture",
      lane: "repairable",
      city: "Pokhara",
      area: "Bagar",
      imageUrl: null,
      visualKey: "table",
      originalPriceNpr: 8500,
      conditionScore: 72,
      worksStatus: "yes",
      fillPercent: 100,
      purchaseDate: monthsAgoDate(18),
      isPartsListing: false,
      aiIssues: ["pen marks on top corner"],
      aiConfidence: 0.86,
      aiReason: "Clean flat surface with stable steel legs.",
      sellerName: "Pooja Subedi",
      sellerPhone: "9846112233",
      pickupNote: "Fits on a tempo or taxi roof.",
      status: "available",
      listedAt: daysAgoIso(4)
    },
    {
      id: "item-book-shelf",
      title: "3-Tier Compact Book Shelf",
      nepaliName: "\u0915\u093F\u0924\u093E\u092C \u0930\u094D\u200D\u092F\u093E\u0915",
      itemType: "shelf",
      category: "furniture",
      lane: "repairable",
      city: "Lalitpur",
      area: "Jawalakhel",
      imageUrl: null,
      visualKey: "shelf",
      originalPriceNpr: 6e3,
      conditionScore: 68,
      worksStatus: "partly",
      fillPercent: 100,
      purchaseDate: monthsAgoDate(30),
      problemTag: "Loose handle / hinge",
      isPartsListing: false,
      aiIssues: ["one rear screw missing"],
      aiConfidence: 0.81,
      aiReason: "Usable shelf, needs one corner screw tightened.",
      sellerName: "Raju Joshi",
      sellerPhone: "9801334455",
      pickupNote: "Near Jawalakhel Zoo gate.",
      status: "available",
      listedAt: daysAgoIso(5)
    },
    // --- CLOTHES & BAGS (3 items) ---
    {
      id: "item-school-bag",
      title: "School Bag \u2014 Waterproof Jhola",
      nepaliName: "\u0938\u094D\u0915\u0941\u0932 \u091D\u094B\u0932\u093E",
      itemType: "school_bag",
      category: "clothes_bags",
      lane: "repairable",
      city: "Kathmandu",
      area: "Samakhusi",
      imageUrl: null,
      visualKey: "school_bag",
      originalPriceNpr: 1800,
      conditionScore: 78,
      worksStatus: "yes",
      fillPercent: 100,
      purchaseDate: monthsAgoDate(12),
      isPartsListing: false,
      aiIssues: ["small zipper paint chip"],
      aiConfidence: 0.89,
      aiReason: "Straps firmly stitched, main pockets clean.",
      sellerName: "Bina Tamang",
      sellerPhone: "9841556677",
      pickupNote: "Pickup near Samakhusi Chowk.",
      status: "available",
      listedAt: daysAgoIso(1)
    },
    {
      id: "item-winter-jacket",
      title: "Padded Winter Jacket (Size L)",
      nepaliName: "\u091C\u093E\u0921\u094B \u091C\u094D\u092F\u093E\u0915\u0947\u091F",
      itemType: "jacket",
      category: "clothes_bags",
      lane: "repairable",
      city: "Kathmandu",
      area: "Boudha",
      imageUrl: null,
      visualKey: "jacket",
      originalPriceNpr: 3500,
      conditionScore: 75,
      worksStatus: "yes",
      fillPercent: 100,
      purchaseDate: monthsAgoDate(15),
      isPartsListing: false,
      aiIssues: ["minor crease near cuff"],
      aiConfidence: 0.85,
      aiReason: "Zipper intact, outer fabric clean.",
      sellerName: "Tenzing Sherpa",
      sellerPhone: "9813776655",
      pickupNote: "Near Boudha Stupa main gate.",
      status: "available",
      listedAt: daysAgoIso(3)
    },
    {
      id: "item-woolen-blanket",
      title: "Double Woolen Blanket (Kambal)",
      nepaliName: "\u0915\u092E\u094D\u092C\u0932",
      itemType: "blanket",
      category: "clothes_bags",
      lane: "repairable",
      city: "Butwal",
      area: "Traffic Chowk",
      imageUrl: null,
      visualKey: "blanket",
      originalPriceNpr: 2800,
      conditionScore: 70,
      worksStatus: "yes",
      fillPercent: 100,
      purchaseDate: monthsAgoDate(22),
      isPartsListing: false,
      aiIssues: ["light lint on border"],
      aiConfidence: 0.83,
      aiReason: "Freshly washed, no visible holes.",
      sellerName: "Gita Neupane",
      sellerPhone: "9847002211",
      pickupNote: "Pickup in Butwal Milanchowk.",
      status: "available",
      listedAt: daysAgoIso(5)
    },
    // --- VEHICLES & BIKES (3 items) ---
    {
      id: "item-bicycle",
      title: 'Commuter Mountain Bicycle (26")',
      nepaliName: "\u0938\u093E\u0907\u0915\u0932",
      itemType: "bicycle",
      category: "vehicles_bikes",
      lane: "repairable",
      city: "Kathmandu",
      area: "Jhamsikhel",
      imageUrl: "/src/assets/images/bicycle_used_1798791987723.jpg",
      originalPriceNpr: 14e3,
      conditionScore: 70,
      worksStatus: "yes",
      fillPercent: 100,
      purchaseDate: monthsAgoDate(24),
      isPartsListing: false,
      aiIssues: ["mud on tires", "worn handlebar grip"],
      aiConfidence: 0.91,
      aiReason: "Frame straight with rear carrier rack; brakes and tires serviceable.",
      sellerName: "Rohan Shrestha",
      sellerPhone: "9801122990",
      pickupNote: "Test ride available near Jhamsikhel road.",
      status: "available",
      listedAt: daysAgoIso(1)
    },
    {
      id: "item-helmet",
      title: "Bike Half Helmet (Clean Visor)",
      nepaliName: "\u0939\u0947\u0932\u092E\u0947\u091F",
      itemType: "helmet",
      category: "vehicles_bikes",
      lane: "repairable",
      city: "Lalitpur",
      area: "Satdobato",
      imageUrl: null,
      visualKey: "helmet",
      originalPriceNpr: 2500,
      conditionScore: 74,
      worksStatus: "yes",
      fillPercent: 100,
      purchaseDate: monthsAgoDate(12),
      isPartsListing: false,
      aiIssues: ["surface scratches on visor"],
      aiConfidence: 0.87,
      aiReason: "No deep cracks seen on shell; chin strap intact.",
      sellerName: "Manoj KC",
      sellerPhone: "9841008877",
      pickupNote: "Satdobato swimming pool gate.",
      status: "available",
      listedAt: daysAgoIso(3)
    },
    {
      id: "item-bike-parts",
      title: "Rear Carrier & Spare Bike Chain",
      nepaliName: "\u0938\u093E\u0907\u0915\u0932 \u092A\u093E\u0930\u094D\u091F\u094D\u0938",
      itemType: "bike_parts",
      category: "vehicles_bikes",
      lane: "repairable",
      city: "Pokhara",
      area: "Chipledhunga",
      imageUrl: null,
      visualKey: "bike_parts",
      originalPriceNpr: 1800,
      conditionScore: 62,
      worksStatus: "partly",
      fillPercent: 100,
      purchaseDate: monthsAgoDate(20),
      problemTag: "Missing piece / cap",
      isPartsListing: false,
      aiIssues: ["surface rust on bolt"],
      aiConfidence: 0.8,
      aiReason: "Metal rack intact; needs mounting nuts.",
      sellerName: "Suman Pun",
      sellerPhone: "9806778899",
      pickupNote: "Chipledhunga taxi stand.",
      status: "available",
      listedAt: daysAgoIso(4)
    },
    // --- BOOKS & STUDY (3 items) ---
    {
      id: "item-school-books",
      title: "Class 10 Science & Math Book Set",
      nepaliName: "\u0915\u093F\u0924\u093E\u092C \u0938\u0947\u091F",
      itemType: "school_books",
      category: "books_study",
      lane: "repairable",
      city: "Kathmandu",
      area: "Putalisadak",
      imageUrl: null,
      visualKey: "books",
      originalPriceNpr: 1200,
      conditionScore: 76,
      worksStatus: "yes",
      fillPercent: 100,
      purchaseDate: monthsAgoDate(12),
      isPartsListing: false,
      aiIssues: ["light pencil notes inside"],
      aiConfidence: 0.9,
      aiReason: "Covers intact, all pages readable.",
      sellerName: "Aakriti Bhattarai",
      sellerPhone: "9841889900",
      pickupNote: "Near Putalisadak Padmodaya school.",
      status: "available",
      listedAt: daysAgoIso(2)
    },
    {
      id: "item-notebooks",
      title: "Unused Spiral Notebooks (Pack of 5)",
      nepaliName: "\u0915\u093E\u092A\u0940\u0939\u0930\u0942",
      itemType: "notebooks",
      category: "books_study",
      lane: "repairable",
      city: "Lalitpur",
      area: "Kupondole",
      imageUrl: null,
      visualKey: "notebooks",
      originalPriceNpr: 500,
      conditionScore: 90,
      worksStatus: "yes",
      fillPercent: 100,
      purchaseDate: monthsAgoDate(6),
      isPartsListing: false,
      aiIssues: [],
      aiConfidence: 0.93,
      aiReason: "Clean unused pages and spiral bindings.",
      sellerName: "Priya Sapkota",
      sellerPhone: "9860112233",
      pickupNote: "Kupondole heights pickup.",
      status: "available",
      listedAt: daysAgoIso(1)
    },
    {
      id: "item-calculator",
      title: "Scientific Calculator (fx-991 Style)",
      nepaliName: "\u0915\u094D\u092F\u093E\u0932\u094D\u0915\u0941\u0932\u0947\u091F\u0930",
      itemType: "calculator",
      category: "books_study",
      lane: "repairable",
      city: "Kathmandu",
      area: "Thapathali",
      imageUrl: null,
      visualKey: "calculator",
      originalPriceNpr: 1200,
      conditionScore: 72,
      worksStatus: "yes",
      fillPercent: 100,
      purchaseDate: monthsAgoDate(18),
      isPartsListing: false,
      aiIssues: ["scratches on slide cover"],
      aiConfidence: 0.88,
      aiReason: "Keys clean, seller confirms solar & battery display work.",
      sellerName: "Ramesh Pokhrel",
      sellerPhone: "9841005544",
      pickupNote: "Thapathali engineering campus gate.",
      status: "available",
      listedAt: daysAgoIso(3)
    },
    // --- FARM & ANIMAL FEED (4 items) ---
    {
      id: "item-expired-biscuits",
      title: "Expired Biscuits Pack (2 kg) \u2014 Animal Feed Only",
      nepaliName: "\u092C\u093F\u0938\u094D\u0915\u0941\u091F (\u092A\u0936\u0941 \u0926\u093E\u0928\u093E)",
      itemType: "biscuits",
      category: "farm_feed",
      lane: "animal_feed",
      city: "Kathmandu",
      area: "Tokha",
      imageUrl: null,
      visualKey: "biscuits",
      originalPriceNpr: 400,
      conditionScore: 60,
      worksStatus: "yes",
      fillPercent: 100,
      purchaseDate: monthsAgoDate(6),
      expiryDate: daysFromNowDate(-10),
      isPartsListing: false,
      aiIssues: ["past printed expiry date"],
      aiConfidence: 0.84,
      aiReason: "Sealed packs past best-before date. AI does not verify safety; strictly for animal feed.",
      sellerName: "Kirana Pasal Tokha",
      sellerPhone: "9841229900",
      pickupNote: "Farm or livestock buyers only. Bring own sack.",
      status: "available",
      listedAt: daysAgoIso(2),
      feedAudienceOnly: true
    },
    {
      id: "item-chiura",
      title: "Flattened Rice \u2014 Chiura (5 kg, Feed Only)",
      nepaliName: "\u091A\u093F\u0909\u0930\u093E (\u0926\u093E\u0928\u093E)",
      itemType: "chiura",
      category: "farm_feed",
      lane: "animal_feed",
      city: "Bhaktapur",
      area: "Thimi",
      imageUrl: null,
      visualKey: "chiura",
      originalPriceNpr: 500,
      conditionScore: 55,
      worksStatus: "yes",
      fillPercent: 80,
      purchaseDate: monthsAgoDate(8),
      expiryDate: daysFromNowDate(-5),
      isPartsListing: false,
      aiIssues: ["softened texture noted by seller"],
      aiConfidence: 0.82,
      aiReason: "Bulk chiura near/past storage date. Listed for poultry/cattle feed only.",
      sellerName: "Laxmi Prajapati",
      sellerPhone: "9841770011",
      pickupNote: "Madhyapur Thimi pickup before noon.",
      status: "available",
      listedAt: daysAgoIso(1),
      feedAudienceOnly: true
    },
    {
      id: "item-broken-grain",
      title: "Mixed Broken Grain \u2014 Kana (10 kg Feed)",
      nepaliName: "\u0905\u0928\u094D\u0928 \u0926\u093E\u0928\u093E",
      itemType: "grain",
      category: "farm_feed",
      lane: "animal_feed",
      city: "Chitwan",
      area: "Bharatpur",
      imageUrl: null,
      visualKey: "grain",
      originalPriceNpr: 900,
      conditionScore: 70,
      worksStatus: "yes",
      fillPercent: 100,
      purchaseDate: monthsAgoDate(4),
      expiryDate: daysFromNowDate(10),
      isPartsListing: false,
      aiIssues: ["mill sweepings grade"],
      aiConfidence: 0.86,
      aiReason: "Dry broken rice & grain sack; follow local animal feed guidelines.",
      sellerName: "Kamal Chaudhary",
      sellerPhone: "9845113355",
      pickupNote: "Bharatpur Hakim Chowk mill.",
      status: "available",
      listedAt: daysAgoIso(3),
      feedAudienceOnly: true
    },
    {
      id: "item-veg-scraps",
      title: "Clean Vegetable Scraps (Crate for Goats/Pigs)",
      nepaliName: "\u0924\u0930\u0915\u093E\u0930\u0940 \u0926\u093E\u0928\u093E",
      itemType: "vegetable_scraps",
      category: "farm_feed",
      lane: "animal_feed",
      city: "Lalitpur",
      area: "Godawari",
      imageUrl: null,
      visualKey: "veg_scraps",
      originalPriceNpr: 300,
      conditionScore: 65,
      worksStatus: "yes",
      fillPercent: 100,
      purchaseDate: monthsAgoDate(0),
      expiryDate: daysFromNowDate(1),
      isPartsListing: false,
      aiIssues: ["same-day fresh scraps"],
      aiConfidence: 0.8,
      aiReason: "Vegetable trimmings for same-day farm feed pickup.",
      sellerName: "Devi Maharjan",
      sellerPhone: "9841661122",
      pickupNote: "Same-day pickup only near Godawari bus stop.",
      status: "available",
      listedAt: daysAgoIso(0),
      feedAudienceOnly: true
    },
    // --- EXTRA SAMPLE ITEMS (Refrigerator, Cooler/AC, Washing Machine, Tires, Solar, TV, Desktop, Gas Stove, Engine Oil, Plastic Tank, Mattress, Wires, Printer & Cartridges) ---
    {
      id: "item-refrigerator",
      title: "Used Refrigerator 190L (Working / Compressor OK)",
      nepaliName: "\u092B\u094D\u0930\u093F\u091C",
      itemType: "refrigerator",
      category: "home_appliances",
      lane: "repairable",
      city: "Kathmandu",
      area: "Kalanki",
      imageUrl: null,
      originalPriceNpr: 36e3,
      conditionScore: 68,
      worksStatus: "yes",
      fillPercent: 100,
      purchaseDate: monthsAgoDate(40),
      isPartsListing: false,
      aiIssues: ["scuffs on door edge", "missing lower vegetable tray"],
      aiConfidence: 0.87,
      aiReason: "Body intact with minor dents; seller confirms cooling and compressor work.",
      sellerName: "Deepak Maharjan",
      sellerPhone: "9841225566",
      pickupNote: "Ground floor Kalanki pickup. Bring a carrier van.",
      status: "available",
      listedAt: daysAgoIso(2)
    },
    {
      id: "item-room-cooler",
      title: "Air Room Cooler (Slow Fan Motor)",
      nepaliName: "\u0915\u0941\u0932\u0930",
      itemType: "room_cooler",
      category: "home_appliances",
      lane: "repairable",
      city: "Chitwan",
      area: "Bharatpur",
      imageUrl: null,
      originalPriceNpr: 14500,
      conditionScore: 54,
      worksStatus: "partly",
      fillPercent: 100,
      purchaseDate: monthsAgoDate(30),
      problemTag: "Spins slowly",
      isPartsListing: false,
      aiIssues: ["faded cooling pads", "dust on vents"],
      aiConfidence: 0.83,
      aiReason: "Shell intact; fan motor runs slowly and needs service or part reuse.",
      sellerName: "Binod Tharu",
      sellerPhone: "9845007788",
      pickupNote: "Pickup near Chaubiskothi, Bharatpur.",
      status: "available",
      listedAt: daysAgoIso(4)
    },
    {
      id: "item-washing-machine",
      title: "Washing Machine \u2014 Motor & Drum Parts",
      nepaliName: "\u0935\u093E\u0938\u093F\u0919 \u092E\u0947\u0938\u093F\u0928",
      itemType: "washing_machine",
      category: "home_appliances",
      lane: "repairable",
      city: "Lalitpur",
      area: "Sanepa",
      imageUrl: null,
      originalPriceNpr: 42e3,
      conditionScore: 46,
      worksStatus: "no",
      fillPercent: 100,
      purchaseDate: monthsAgoDate(48),
      problemTag: "Won\u2019t turn on",
      isPartsListing: true,
      parts: [
        { partId: "drum", label: "Washing Drum", condition: "good", basePriceNpr: 4200, calculatedPriceNpr: 2730, aiNote: "Stainless drum clean" },
        { partId: "motor", label: "Motor Coil", condition: "fair", basePriceNpr: 1200, calculatedPriceNpr: 540, aiNote: "Not sure inside casing" }
      ],
      aiIssues: ["control board dead per seller", "minor rust near bottom rim"],
      aiConfidence: 0.81,
      aiReason: "Electronic panel faulty; offered for steel drum and motor parts.",
      sellerName: "Suman Rajbhandari",
      sellerPhone: "9851109988",
      pickupNote: "Pickup near Sanepa height.",
      status: "available",
      listedAt: daysAgoIso(3)
    },
    {
      id: "item-scooter-tires",
      title: "Used Scooter Tires & Tubes (Pair)",
      nepaliName: "\u091F\u093E\u092F\u0930 \u0930 \u091F\u094D\u092F\u0941\u092C",
      itemType: "tire_tube",
      category: "vehicles_bikes",
      lane: "repairable",
      city: "Kathmandu",
      area: "Teku",
      imageUrl: null,
      originalPriceNpr: 2200,
      conditionScore: 60,
      worksStatus: "yes",
      fillPercent: 100,
      purchaseDate: monthsAgoDate(18),
      isPartsListing: false,
      aiIssues: ["visible tread wear on center"],
      aiConfidence: 0.85,
      aiReason: "Usable spare rubber tread for local bike/scooter repair.",
      sellerName: "Ramesh Workshop",
      sellerPhone: "9841998877",
      pickupNote: "Teku auto lane pickup.",
      status: "available",
      listedAt: daysAgoIso(2)
    },
    {
      id: "item-solar-panel",
      title: "Solar Panel 50W (Small Corner Crack)",
      nepaliName: "\u0938\u094B\u0932\u093E\u0930 \u092A\u094D\u092F\u093E\u0928\u0932",
      itemType: "solar_panel",
      category: "electronics",
      lane: "repairable",
      city: "Pokhara",
      area: "Amarsingh",
      imageUrl: null,
      originalPriceNpr: 12e3,
      conditionScore: 58,
      worksStatus: "partly",
      fillPercent: 100,
      purchaseDate: monthsAgoDate(32),
      problemTag: "Cracked outer body",
      isPartsListing: false,
      aiIssues: ["hairline glass crack on corner", "dusty frame"],
      aiConfidence: 0.84,
      aiReason: "Aluminum frame straight; outputs lower charge per seller.",
      sellerName: "Tika Gurung",
      sellerPhone: "9846223344",
      pickupNote: "Amarsingh Chowk pickup.",
      status: "available",
      listedAt: daysAgoIso(3)
    },
    {
      id: "item-old-tv",
      title: "Old 32-Inch LED TV / Monitor (E-Waste Parts)",
      nepaliName: "\u092A\u0941\u0930\u093E\u0928\u094B \u091F\u093F\u092D\u0940",
      itemType: "television",
      category: "electronics",
      lane: "hazardous",
      city: "Kathmandu",
      area: "Dillibazar",
      imageUrl: null,
      originalPriceNpr: 32e3,
      conditionScore: 34,
      worksStatus: "no",
      fillPercent: 100,
      purchaseDate: monthsAgoDate(54),
      problemTag: "Cracked outer body",
      isPartsListing: false,
      aiIssues: ["vertical display lines", "scratched stand"],
      aiConfidence: 0.86,
      aiReason: "Cracked LCD panel contains harmful parts; handle as hazardous e-waste.",
      sellerName: "Kishor Pandey",
      sellerPhone: "9803445566",
      pickupNote: "Dillibazar Pipalbot pickup.",
      status: "available",
      listedAt: daysAgoIso(5)
    },
    {
      id: "item-desktop-pc",
      title: "Desktop PC \u2014 RAM & Hard Disk Parts",
      nepaliName: "\u0921\u0947\u0938\u094D\u0915\u091F\u092A \u0915\u092E\u094D\u092A\u094D\u092F\u0941\u091F\u0930",
      itemType: "desktop_pc",
      category: "electronics",
      lane: "repairable",
      city: "Kathmandu",
      area: "Putalisadak",
      imageUrl: null,
      originalPriceNpr: 48e3,
      conditionScore: 48,
      worksStatus: "no",
      fillPercent: 100,
      purchaseDate: monthsAgoDate(60),
      problemTag: "Won\u2019t turn on",
      isPartsListing: true,
      parts: [
        { partId: "ram_ssd", label: "RAM / Hard Disk", condition: "good", basePriceNpr: 2800, calculatedPriceNpr: 1820, aiNote: "Contacts look clean" },
        { partId: "motherboard", label: "Motherboard", condition: "not_sure", basePriceNpr: 3200, calculatedPriceNpr: 960, aiNote: "Not sure if board powers on" }
      ],
      aiIssues: ["dusty cabinet fan", "power supply dead"],
      aiConfidence: 0.8,
      aiReason: "Dead PSU per seller; RAM and hard disk offered as repair parts.",
      sellerName: "Pukar Shrestha",
      sellerPhone: "9841776655",
      pickupNote: "Pickup near Putalisadak computer lane.",
      status: "available",
      listedAt: daysAgoIso(2)
    },
    {
      id: "item-gas-stove",
      title: "2-Burner Steel Gas Stove (Check Valve)",
      nepaliName: "\u0917\u094D\u092F\u093E\u0938 \u091A\u0941\u0932\u094D\u0939\u094B",
      itemType: "gas_stove",
      category: "kitchen",
      lane: "hazardous",
      city: "Lalitpur",
      area: "Lagankhel",
      imageUrl: null,
      originalPriceNpr: 4200,
      conditionScore: 68,
      worksStatus: "yes",
      fillPercent: 100,
      purchaseDate: monthsAgoDate(20),
      isPartsListing: false,
      aiIssues: ["light soot marks around right burner"],
      aiConfidence: 0.87,
      aiReason: "Steel body intact; inspect valve and pipe leak before connecting cylinder.",
      sellerName: "Sarita Dangol",
      sellerPhone: "9841009988",
      pickupNote: "Lagankhel Patan Hospital road.",
      status: "available",
      listedAt: daysAgoIso(2)
    },
    {
      id: "item-engine-oil",
      title: "Engine Oil Bottle (Sealed, 40% Left)",
      nepaliName: "\u092E\u094B\u092C\u093F\u0932 / \u0907\u0928\u094D\u091C\u093F\u0928 \u0924\u0947\u0932",
      itemType: "engine_oil",
      category: "tools_building",
      lane: "hazardous",
      city: "Kathmandu",
      area: "Koteshwor",
      imageUrl: null,
      originalPriceNpr: 1600,
      conditionScore: 76,
      worksStatus: "yes",
      fillPercent: 40,
      purchaseDate: monthsAgoDate(6),
      isPartsListing: false,
      aiIssues: ["oil smudge on label"],
      aiConfidence: 0.88,
      aiReason: "Sealed leftover bike engine oil bottle; do not pour into drains.",
      sellerName: "Bishal Auto Care",
      sellerPhone: "9801445599",
      pickupNote: "Sealed cap only. Pickup near Koteshwor garage.",
      status: "available",
      listedAt: daysAgoIso(1),
      sealed: true
    },
    {
      id: "item-water-tank",
      title: "Plastic Water Tank 500L (Good Shape)",
      nepaliName: "\u092A\u093E\u0928\u0940 \u091F\u094D\u092F\u093E\u0919\u094D\u0915\u0940",
      itemType: "water_tank",
      category: "tools_building",
      lane: "repairable",
      city: "Bhaktapur",
      area: "Suryabinayak",
      imageUrl: null,
      originalPriceNpr: 8500,
      conditionScore: 78,
      worksStatus: "yes",
      fillPercent: 100,
      purchaseDate: monthsAgoDate(24),
      isPartsListing: false,
      aiIssues: ["sun fading on top lid"],
      aiConfidence: 0.86,
      aiReason: "No cracks or leaks reported; clean interior.",
      sellerName: "Hari Maya",
      sellerPhone: "9849112200",
      pickupNote: "Bring pickup vehicle to Suryabinayak.",
      status: "available",
      listedAt: daysAgoIso(3)
    },
    {
      id: "item-mattress",
      title: "Single Foam Mattress (Clean Bedding)",
      nepaliName: "\u0921\u0938\u0928\u093E / \u092E\u094D\u092F\u093E\u091F\u094D\u0930\u0947\u0938",
      itemType: "mattress",
      category: "furniture",
      lane: "repairable",
      city: "Kathmandu",
      area: "Baneshwor",
      imageUrl: null,
      originalPriceNpr: 9500,
      conditionScore: 80,
      worksStatus: "yes",
      fillPercent: 100,
      purchaseDate: monthsAgoDate(12),
      isPartsListing: false,
      aiIssues: ["light crease from storage"],
      aiConfidence: 0.84,
      aiReason: "Outer cover clean with no tears visible.",
      sellerName: "Nisha KC",
      sellerPhone: "9860445566",
      pickupNote: "New Baneshwor apartment ground floor.",
      status: "available",
      listedAt: daysAgoIso(2)
    },
    {
      id: "item-electric-wires",
      title: "Unused Electric Wires, Switches & Bulbs",
      nepaliName: "\u092C\u093F\u091C\u0941\u0932\u0940 \u0924\u093E\u0930 \u0930 \u0938\u094D\u0935\u093F\u091A",
      itemType: "electric_wires",
      category: "tools_building",
      lane: "repairable",
      city: "Lalitpur",
      area: "Imadol",
      imageUrl: null,
      originalPriceNpr: 2800,
      conditionScore: 88,
      worksStatus: "yes",
      fillPercent: 100,
      purchaseDate: monthsAgoDate(4),
      isPartsListing: false,
      aiIssues: ["opened coil wrap"],
      aiConfidence: 0.87,
      aiReason: "Leftover building renovation wiring and modular switches.",
      sellerName: "Arjun Neupane",
      sellerPhone: "9851228877",
      pickupNote: "Pickup near Imadol chowk.",
      status: "available",
      listedAt: daysAgoIso(1)
    },
    {
      id: "item-printer-cartridge",
      title: "Printer Toner Cartridge (Used, Empty)",
      nepaliName: "\u092A\u094D\u0930\u093F\u0928\u094D\u091F\u0930 \u0915\u093E\u0930\u094D\u091F\u094D\u0930\u093F\u091C",
      itemType: "printer_cartridge",
      category: "electronics",
      lane: "hazardous",
      city: "Kathmandu",
      area: "Anamnagar",
      imageUrl: null,
      originalPriceNpr: 2200,
      conditionScore: 35,
      worksStatus: "no",
      fillPercent: 10,
      purchaseDate: monthsAgoDate(14),
      isPartsListing: false,
      aiIssues: ["toner dust on seal"],
      aiConfidence: 0.86,
      aiReason: "Empty toner cartridge; keep out of household bin and refill or recycle.",
      sellerName: "Anamnagar Copy Shop",
      sellerPhone: "9841339977",
      pickupNote: "Pick up wrapped in sealed bag.",
      status: "available",
      listedAt: daysAgoIso(16)
    }
  ];
  const soldIds = /* @__PURE__ */ new Set(["item-paint-brushes", "item-notebooks"]);
  return raw.map((item) => {
    const calculated = item.priceNpr !== void 0 && item.priceReason !== void 0 ? {
      suggestedPriceNpr: item.priceNpr,
      reason: item.priceReason,
      partsBreakdown: item.parts ?? []
    } : calculateFairPrice({
      itemType: item.itemType,
      lane: item.lane,
      originalPriceNpr: item.originalPriceNpr,
      conditionScore: item.conditionScore,
      worksStatus: item.worksStatus,
      fillPercent: item.fillPercent,
      purchaseDate: item.purchaseDate,
      expiryDate: item.expiryDate,
      sellAsParts: item.isPartsListing
    });
    return {
      ...item,
      priceNpr: calculated.suggestedPriceNpr,
      priceReason: calculated.reason,
      parts: item.parts && item.parts.length > 0 ? item.parts : calculated.partsBreakdown,
      status: soldIds.has(item.id) ? "sold" : item.status
    };
  });
}

// server/db.ts
var MODULE_DIR = path.dirname(fileURLToPath(import.meta.url));
var APP_ROOT = path.basename(MODULE_DIR) === "server" ? path.resolve(MODULE_DIR, "..") : MODULE_DIR;
var DATA_DIR = path.resolve(APP_ROOT, "data");
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
var DB_PATH = path.join(DATA_DIR, "secondlife.db");
var db = new DatabaseSync(DB_PATH);
function initDatabase() {
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS listings (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      nepali_name TEXT NOT NULL,
      item_type TEXT NOT NULL,
      category TEXT NOT NULL,
      lane TEXT NOT NULL,
      city TEXT NOT NULL,
      area TEXT DEFAULT '',
      image_url TEXT,
      visual_key TEXT DEFAULT '',
      original_price_npr INTEGER NOT NULL,
      price_npr INTEGER NOT NULL,
      condition_score INTEGER NOT NULL,
      works_status TEXT NOT NULL,
      fill_percent INTEGER NOT NULL DEFAULT 100,
      purchase_date TEXT NOT NULL,
      expiry_date TEXT,
      problem_tag TEXT,
      is_parts_listing INTEGER NOT NULL DEFAULT 0,
      parts_json TEXT NOT NULL DEFAULT '[]',
      price_reason TEXT NOT NULL,
      ai_issues_json TEXT NOT NULL DEFAULT '[]',
      ai_confidence REAL NOT NULL DEFAULT 0.9,
      ai_reason TEXT NOT NULL DEFAULT '',
      seller_name TEXT NOT NULL,
      seller_phone TEXT NOT NULL,
      pickup_note TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'available',
      listed_at TEXT NOT NULL,
      feed_audience_only INTEGER NOT NULL DEFAULT 0,
      sealed INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      listing_id TEXT NOT NULL,
      listing_title TEXT NOT NULL,
      listing_city TEXT NOT NULL,
      listing_lane TEXT NOT NULL,
      buyer_name TEXT NOT NULL,
      buyer_phone TEXT NOT NULL,
      seller_name TEXT NOT NULL,
      seller_phone TEXT NOT NULL,
      pickup_note TEXT NOT NULL,
      item_price_npr INTEGER NOT NULL,
      credits_used INTEGER NOT NULL DEFAULT 0,
      final_price_npr INTEGER NOT NULL,
      credits_earned_buyer INTEGER NOT NULL DEFAULT 0,
      credits_earned_seller INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'confirmed',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS credit_ledger (
      id TEXT PRIMARY KEY,
      delta INTEGER NOT NULL,
      reason TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);
  const countRow = db.prepare("SELECT COUNT(*) as c FROM listings").get();
  if (countRow.c === 0) {
    seedInitialData();
  }
}
function seedInitialData() {
  const seeds = getSeedListings();
  const stmt = db.prepare(`
    INSERT INTO listings (
      id, title, nepali_name, item_type, category, lane, city, area,
      image_url, visual_key, original_price_npr, price_npr, condition_score,
      works_status, fill_percent, purchase_date, expiry_date, problem_tag,
      is_parts_listing, parts_json, price_reason, ai_issues_json, ai_confidence,
      ai_reason, seller_name, seller_phone, pickup_note, status, listed_at,
      feed_audience_only, sealed
    ) VALUES (
      ?, ?, ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?, ?,
      ?, ?
    )
  `);
  for (const item of seeds) {
    stmt.run(
      item.id,
      item.title,
      item.nepaliName,
      item.itemType,
      item.category,
      item.lane,
      item.city,
      item.area ?? "",
      item.imageUrl,
      item.visualKey ?? "",
      item.originalPriceNpr,
      item.priceNpr,
      item.conditionScore,
      item.worksStatus,
      item.fillPercent,
      item.purchaseDate,
      item.expiryDate ?? null,
      item.problemTag ?? null,
      item.isPartsListing ? 1 : 0,
      JSON.stringify(item.parts),
      item.priceReason,
      JSON.stringify(item.aiIssues),
      item.aiConfidence,
      item.aiReason,
      item.sellerName,
      item.sellerPhone,
      item.pickupNote,
      item.status,
      item.listedAt,
      item.feedAudienceOnly ? 1 : 0,
      item.sealed ? 1 : 0
    );
  }
  const creditCount = db.prepare("SELECT COUNT(*) as c FROM credit_ledger").get();
  if (creditCount.c === 0) {
    db.prepare("INSERT INTO credit_ledger (id, delta, reason, created_at) VALUES (?, ?, ?, ?)").run(
      "crd-seed-welcome",
      40,
      "Starter reuse credits (repaired phone & recycled battery)",
      new Date(Date.now() - 3 * 864e5).toISOString()
    );
  }
}
function safeJsonParse(raw, fallback) {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}
var DEMO_IMAGES_DIR = path.resolve(APP_ROOT, "demo-images");
var DEMO_IMAGE_MAP_PATH = path.join(DEMO_IMAGES_DIR, "image-map.json");
function resolveDemoImageUrl(listingId, storedImageUrl) {
  if (storedImageUrl && storedImageUrl.startsWith("data:image/")) {
    return storedImageUrl;
  }
  try {
    if (fs.existsSync(DEMO_IMAGE_MAP_PATH)) {
      const rawMap = JSON.parse(fs.readFileSync(DEMO_IMAGE_MAP_PATH, "utf8"));
      const filename = rawMap[listingId];
      if (typeof filename === "string" && filename.trim().length > 0) {
        const cleanName = path.basename(filename.trim());
        const resolved = path.resolve(DEMO_IMAGES_DIR, cleanName);
        if (resolved.startsWith(DEMO_IMAGES_DIR + path.sep) && fs.existsSync(resolved) && fs.statSync(resolved).isFile()) {
          return `/demo-images/${encodeURIComponent(cleanName)}`;
        }
      }
    }
  } catch {
  }
  return null;
}
function mapListingRow(row) {
  const id = String(row.id);
  const listedAt = String(row.listed_at);
  const daysUnsold = Math.max(
    0,
    Math.floor((Date.now() - new Date(listedAt).getTime()) / (1e3 * 60 * 60 * 24))
  );
  const storedImg = row.image_url ? String(row.image_url) : null;
  return {
    id,
    title: String(row.title),
    nepaliName: String(row.nepali_name),
    itemType: String(row.item_type),
    category: String(row.category),
    lane: String(row.lane),
    city: String(row.city),
    area: row.area ? String(row.area) : void 0,
    imageUrl: resolveDemoImageUrl(id, storedImg),
    visualKey: row.visual_key ? String(row.visual_key) : void 0,
    originalPriceNpr: Number(row.original_price_npr),
    priceNpr: Number(row.price_npr),
    conditionScore: Number(row.condition_score),
    worksStatus: String(row.works_status),
    fillPercent: Number(row.fill_percent),
    purchaseDate: String(row.purchase_date),
    expiryDate: row.expiry_date ? String(row.expiry_date) : null,
    problemTag: row.problem_tag ? String(row.problem_tag) : null,
    isPartsListing: Number(row.is_parts_listing) === 1,
    parts: safeJsonParse(String(row.parts_json), []),
    priceReason: String(row.price_reason),
    aiIssues: safeJsonParse(String(row.ai_issues_json), []),
    aiConfidence: Number(row.ai_confidence),
    aiReason: String(row.ai_reason),
    sellerName: String(row.seller_name),
    sellerPhone: String(row.seller_phone),
    pickupNote: String(row.pickup_note),
    status: String(row.status),
    listedAt,
    daysUnsold,
    feedAudienceOnly: Number(row.feed_audience_only) === 1,
    sealed: Number(row.sealed) === 1
  };
}
function queryListings(filters) {
  const clauses = [];
  const params = [];
  if (filters.section === "hazardous") {
    clauses.push("lane = 'hazardous'");
  } else if (filters.section === "electronics_parts") {
    clauses.push(
      "(category IN ('electronics', 'home_appliances') OR is_parts_listing = 1)"
    );
  } else if (filters.section === "animal_feed") {
    clauses.push("lane = 'animal_feed'");
  }
  if (filters.lane && filters.lane !== "all") {
    clauses.push("lane = ?");
    params.push(filters.lane);
  }
  if (filters.category && filters.category !== "all") {
    clauses.push("category = ?");
    params.push(filters.category);
  }
  if (filters.city && filters.city !== "all") {
    clauses.push("city = ?");
    params.push(filters.city);
  }
  if (filters.partsOnly) {
    clauses.push("is_parts_listing = 1");
  }
  if (filters.priceRange === "under500") {
    clauses.push("price_npr < 500");
  } else if (filters.priceRange === "under2000") {
    clauses.push("price_npr < 2000");
  } else if (filters.priceRange === "above2000") {
    clauses.push("price_npr >= 2000");
  }
  if (filters.q && filters.q.trim().length > 0) {
    const like = `%${filters.q.trim().toLowerCase()}%`;
    clauses.push(
      "(LOWER(title) LIKE ? OR LOWER(nepali_name) LIKE ? OR LOWER(item_type) LIKE ? OR LOWER(parts_json) LIKE ? OR LOWER(city) LIKE ?)"
    );
    params.push(like, like, like, like, like);
  }
  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
  const sql = `
    SELECT * FROM listings
    ${whereSql}
    ORDER BY
      CASE WHEN lane = 'hazardous' THEN 0 ELSE 1 END ASC,
      CASE WHEN status = 'available' THEN 0 ELSE 1 END ASC,
      listed_at DESC
  `;
  const rows = db.prepare(sql).all(...params);
  return rows.map(mapListingRow);
}
function getListingById(id) {
  const row = db.prepare("SELECT * FROM listings WHERE id = ?").get(id);
  return row ? mapListingRow(row) : null;
}
function insertListing(listing) {
  db.prepare(`
    INSERT INTO listings (
      id, title, nepali_name, item_type, category, lane, city, area,
      image_url, visual_key, original_price_npr, price_npr, condition_score,
      works_status, fill_percent, purchase_date, expiry_date, problem_tag,
      is_parts_listing, parts_json, price_reason, ai_issues_json, ai_confidence,
      ai_reason, seller_name, seller_phone, pickup_note, status, listed_at,
      feed_audience_only, sealed
    ) VALUES (
      ?, ?, ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?, ?,
      ?, ?
    )
  `).run(
    listing.id,
    listing.title,
    listing.nepaliName,
    listing.itemType,
    listing.category,
    listing.lane,
    listing.city,
    listing.area ?? "",
    listing.imageUrl,
    listing.visualKey ?? "",
    listing.originalPriceNpr,
    listing.priceNpr,
    listing.conditionScore,
    listing.worksStatus,
    listing.fillPercent,
    listing.purchaseDate,
    listing.expiryDate ?? null,
    listing.problemTag ?? null,
    listing.isPartsListing ? 1 : 0,
    JSON.stringify(listing.parts),
    listing.priceReason,
    JSON.stringify(listing.aiIssues),
    listing.aiConfidence,
    listing.aiReason,
    listing.sellerName,
    listing.sellerPhone,
    listing.pickupNote,
    listing.status,
    listing.listedAt,
    listing.feedAudienceOnly ? 1 : 0,
    listing.sealed ? 1 : 0
  );
  return listing;
}
function getCreditBalance() {
  const row = db.prepare("SELECT COALESCE(SUM(delta), 0) as balance FROM credit_ledger").get();
  return Math.max(0, Number(row.balance));
}
function getCreditHistory() {
  const rows = db.prepare("SELECT id, delta, reason, created_at FROM credit_ledger ORDER BY created_at DESC LIMIT 30").all();
  return rows.map((r) => ({
    id: String(r.id),
    delta: Number(r.delta),
    reason: String(r.reason),
    createdAt: String(r.created_at)
  }));
}
function getOrders() {
  const rows = db.prepare("SELECT * FROM orders ORDER BY created_at DESC").all();
  return rows.map((r) => ({
    id: String(r.id),
    listingId: String(r.listing_id),
    listingTitle: String(r.listing_title),
    listingCity: String(r.listing_city),
    listingLane: String(r.listing_lane),
    buyerName: String(r.buyer_name),
    buyerPhone: String(r.buyer_phone),
    sellerName: String(r.seller_name),
    sellerPhone: String(r.seller_phone),
    pickupNote: String(r.pickup_note),
    itemPriceNpr: Number(r.item_price_npr),
    creditsUsed: Number(r.credits_used),
    finalPriceNpr: Number(r.final_price_npr),
    creditsEarnedBuyer: Number(r.credits_earned_buyer),
    creditsEarnedSeller: Number(r.credits_earned_seller),
    status: "confirmed",
    createdAt: String(r.created_at)
  }));
}
function getImpactStats() {
  const listed = db.prepare("SELECT COUNT(*) as c FROM listings").get().c;
  const sold = db.prepare("SELECT COUNT(*) as c FROM listings WHERE status = 'sold'").get().c;
  const hazardous = db.prepare("SELECT COUNT(*) as c FROM listings WHERE lane = 'hazardous'").get().c;
  const parts = db.prepare("SELECT COUNT(*) as c FROM listings WHERE is_parts_listing = 1").get().c;
  const feed = db.prepare("SELECT COUNT(*) as c FROM listings WHERE lane = 'animal_feed'").get().c;
  return {
    itemsListed: Number(listed),
    itemsSold: Number(sold),
    hazardousKeptOut: Number(hazardous),
    partsListings: Number(parts),
    feedListings: Number(feed)
  };
}
function createOrderTransaction(order) {
  db.exec("BEGIN IMMEDIATE");
  try {
    const row = db.prepare("SELECT status FROM listings WHERE id = ?").get(order.listingId);
    if (!row || row.status !== "available") {
      throw new Error("ITEM_UNAVAILABLE");
    }
    db.prepare(`
      INSERT INTO orders (
        id, listing_id, listing_title, listing_city, listing_lane,
        buyer_name, buyer_phone, seller_name, seller_phone, pickup_note,
        item_price_npr, credits_used, final_price_npr,
        credits_earned_buyer, credits_earned_seller, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      order.id,
      order.listingId,
      order.listingTitle,
      order.listingCity,
      order.listingLane,
      order.buyerName,
      order.buyerPhone,
      order.sellerName,
      order.sellerPhone,
      order.pickupNote,
      order.itemPriceNpr,
      order.creditsUsed,
      order.finalPriceNpr,
      order.creditsEarnedBuyer,
      order.creditsEarnedSeller,
      order.status,
      order.createdAt
    );
    db.prepare("UPDATE listings SET status = 'sold' WHERE id = ?").run(order.listingId);
    if (order.creditsUsed > 0) {
      db.prepare("INSERT INTO credit_ledger (id, delta, reason, created_at) VALUES (?, ?, ?, ?)").run(
        `crd-use-${order.id}`,
        -order.creditsUsed,
        `Used on ${order.listingTitle}`,
        order.createdAt
      );
    }
    if (order.creditsEarnedBuyer > 0) {
      db.prepare("INSERT INTO credit_ledger (id, delta, reason, created_at) VALUES (?, ?, ?, ?)").run(
        `crd-buy-${order.id}`,
        order.creditsEarnedBuyer,
        `Earned buying ${order.listingTitle}`,
        order.createdAt
      );
    }
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}
function addSellerCredit(listingTitle, delta, idSuffix) {
  db.prepare("INSERT INTO credit_ledger (id, delta, reason, created_at) VALUES (?, ?, ?, ?)").run(
    `crd-sell-${idSuffix}`,
    delta,
    `Listed ${listingTitle} safely`,
    (/* @__PURE__ */ new Date()).toISOString()
  );
}

// server/ai.ts
import { GoogleGenAI } from "@google/genai";
var GEMINI_MODEL = "gemini-helium";
var GRADE_SYSTEM_PROMPT = `You are a careful, honest secondhand item condition grader for "Second Life Nepal".
Your job is ONLY to inspect the photo and the seller's answers and return a strict JSON object.
DO NOT calculate the selling price. DO NOT invent hidden facts.

Strict accuracy rules:
1. Judge ONLY what is visible in the photo or stated by the seller. Never guess what is inside a sealed paint can, unopened box, or whether a device still powers on.
2. Trust the seller's "Does it work?" answer for function. Use the photo ONLY for visible physical condition.
3. Name the visible brand when you can read it (for example "Asian Paints", "Redmi", "Hawkins", "Exide"). If you cannot read a brand, set "brand": "Not sure".
4. List any visible damage in "visible_issues" (dents, cracks, rust, tears, stains, missing pieces, faded label).
5. If the photo is blurry, too dark, far away, blank, or you cannot clearly identify the item, set "confidence" below 0.6 (e.g. 0.35) and explain why in "reason".
6. Never say a hazardous item or expired food is "safe". Note visible exterior condition only.
7. Lane selection:
   - "hazardous": paint, varnish, solvent, thinner, batteries, engine oil, swollen/damaged power banks, old CRT/e-waste chemicals, bulbs/tubes, empty printer cartridges.
   - "animal_feed": expired or near-expiry food, biscuits, chiura, grain, vegetable scraps (never human food).
   - "repairable": all other reusable or broken/parts items (fans, cookers, phones, earbuds, bikes, bags, books, furniture, tools).
8. Provide realistic helper fields for faster mobile listing:
   - "title_en": concise, honest marketplace title (e.g. "Bajaj Table Fan (Minor Dust on Guard)")
   - "title_ne": concise Nepali title in Devanagari
   - "estimated_category": one of electronics, home_appliances, kitchen, furniture, clothes_bags, tools_building, vehicles_bikes, books_study, farm_feed
   - "estimated_original_price_npr": realistic new retail price in Nepal (integer NPR, e.g. 3200 for a table fan)
   - "repair_feasibility": one of easy, moderate, parts_only, dispose
   - "safety_tip": 1 short practical tip for pickup/inspection or safe handling
9. If seller claims "yes" (works) or high fill level, but the photo clearly shows severe physical damage (e.g. smashed screen, swollen battery, cracked open case, empty container), set "mismatch_warning" to a short polite question asking the seller to confirm. Otherwise omit or set "".
10. If the seller selected parts to sell, inspect each requested part name in the photo and return "detected_parts" with condition "good", "fair", or "not_sure" (use "not_sure" whenever a part is hidden inside the device).

Return ONLY valid JSON matching the schema.`;
var GRADE_JSON_SCHEMA = {
  type: "object",
  properties: {
    item_type: { type: "string" },
    brand: { type: "string" },
    title_en: { type: "string" },
    title_ne: { type: "string" },
    estimated_category: {
      type: "string",
      enum: CATEGORIES.map((c) => c.id)
    },
    estimated_original_price_npr: { type: "number" },
    repair_feasibility: {
      type: "string",
      enum: ["easy", "moderate", "parts_only", "dispose"]
    },
    safety_tip: { type: "string" },
    lane: { type: "string", enum: ["hazardous", "repairable", "animal_feed"] },
    condition_score: { type: "number" },
    works: { type: "boolean" },
    visible_issues: { type: "array", items: { type: "string" } },
    confidence: { type: "number" },
    reason: { type: "string" },
    mismatch_warning: { type: "string" },
    detected_parts: {
      type: "array",
      items: {
        type: "object",
        properties: {
          partId: { type: "string" },
          label: { type: "string" },
          condition: { type: "string", enum: ["good", "fair", "not_sure"] },
          note: { type: "string" }
        },
        required: ["partId", "label", "condition"]
      }
    }
  },
  required: ["item_type", "lane", "condition_score", "works", "visible_issues", "confidence", "reason"]
};
var ADVICE_JSON_SCHEMA = {
  type: "object",
  properties: {
    headline: { type: "string" },
    summary: { type: "string" },
    estimatedRepairCostNpr: { type: "string" },
    bullets: { type: "array", items: { type: "string" } },
    caution: { type: "string" }
  },
  required: ["headline", "summary", "bullets"]
};
var SMART_SEARCH_JSON_SCHEMA = {
  type: "object",
  properties: {
    q: { type: "string" },
    section: { type: "string", enum: ["all", "hazardous", "electronics_parts", "animal_feed"] },
    city: { type: "string" },
    priceRange: { type: "string", enum: ["all", "under500", "under2000", "above2000"] },
    partsOnly: { type: "boolean" },
    explanation: { type: "string" }
  },
  required: ["q", "section", "city", "priceRange", "partsOnly", "explanation"]
};
var PICKUP_MESSAGE_JSON_SCHEMA = {
  type: "object",
  properties: {
    message: { type: "string" }
  },
  required: ["message"]
};
var REQUIRED_FIELDS = [
  "item_type",
  "lane",
  "condition_score",
  "works",
  "visible_issues",
  "confidence",
  "reason"
];
function getGeminiClient() {
  const geminiKey = process.env.GEMINI_API_KEY?.trim() ?? "";
  if (!geminiKey) {
    throw new Error("NO_VISION_API_KEY");
  }
  return new GoogleGenAI({
    apiKey: geminiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } }
  });
}
function getPreferredProvider() {
  if (process.env.GEMINI_API_KEY?.trim()) return "gemini";
  if (process.env.ANTHROPIC_API_KEY?.trim()) return "anthropic";
  return null;
}
function parseDataUrl(dataUrl) {
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
  if (match) {
    return { mimeType: match[1], base64: match[2] };
  }
  throw new Error("INVALID_IMAGE_DATA");
}
function parseJsonObject(text) {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    throw new Error("INVALID_AI_JSON");
  }
  return JSON.parse(candidate.slice(start, end + 1));
}
function extractAndValidateGradeJson(text) {
  const parsed = parseJsonObject(text);
  for (const field of REQUIRED_FIELDS) {
    if (!(field in parsed) || parsed[field] === void 0 || parsed[field] === null) {
      throw new Error(`MISSING_FIELD_${field}`);
    }
  }
  if (typeof parsed.item_type !== "string" || !parsed.item_type.trim()) {
    throw new Error("INVALID_FIELD_item_type");
  }
  if (!["hazardous", "repairable", "animal_feed"].includes(String(parsed.lane).toLowerCase())) {
    throw new Error("INVALID_FIELD_lane");
  }
  if (typeof parsed.condition_score !== "number" || !Number.isFinite(parsed.condition_score)) {
    throw new Error("INVALID_FIELD_condition_score");
  }
  if (typeof parsed.works !== "boolean") {
    throw new Error("INVALID_FIELD_works");
  }
  if (!Array.isArray(parsed.visible_issues)) {
    throw new Error("INVALID_FIELD_visible_issues");
  }
  if (typeof parsed.confidence !== "number" || !Number.isFinite(parsed.confidence)) {
    throw new Error("INVALID_FIELD_confidence");
  }
  if (typeof parsed.reason !== "string" || !parsed.reason.trim()) {
    throw new Error("INVALID_FIELD_reason");
  }
  return parsed;
}
function normalizeGrade(raw, provider, worksStatus) {
  const laneRaw = String(raw.lane).toLowerCase();
  const lane = laneRaw === "hazardous" || laneRaw === "animal_feed" ? laneRaw : "repairable";
  const condition_score = Math.max(0, Math.min(100, Math.round(Number(raw.condition_score))));
  const confidence = Math.max(0, Math.min(1, Math.round(Number(raw.confidence) * 100) / 100));
  const issues = Array.isArray(raw.visible_issues) ? raw.visible_issues.map((i) => String(i).trim()).filter(Boolean).slice(0, 8) : [];
  const detectedParts = Array.isArray(raw.detected_parts) ? raw.detected_parts.map((p) => {
    const obj = p;
    const condRaw = String(obj.condition ?? "not_sure").toLowerCase();
    const condition = condRaw === "good" || condRaw === "fair" ? condRaw : "not_sure";
    return {
      partId: String(obj.partId ?? "").trim(),
      label: String(obj.label ?? obj.partId ?? "").trim(),
      condition,
      note: obj.note ? String(obj.note).trim() : void 0
    };
  }).filter((p) => p.partId.length > 0) : void 0;
  const mismatchRaw = raw.mismatch_warning;
  const mismatch_warning = typeof mismatchRaw === "string" && mismatchRaw.trim().length > 0 && mismatchRaw.toLowerCase() !== "null" ? mismatchRaw.trim() : null;
  const brandRaw = typeof raw.brand === "string" ? raw.brand.trim() : "";
  const validCategoryIds = CATEGORIES.map((c) => c.id);
  const estCategoryRaw = String(raw.estimated_category ?? "").trim();
  const estimated_category = validCategoryIds.includes(estCategoryRaw) ? estCategoryRaw : void 0;
  const estPriceNum = Number(raw.estimated_original_price_npr);
  const estimated_original_price_npr = Number.isFinite(estPriceNum) && estPriceNum >= 100 && estPriceNum <= 5e5 ? Math.round(estPriceNum) : void 0;
  const feasRaw = String(raw.repair_feasibility ?? "").toLowerCase();
  const repair_feasibility = feasRaw === "easy" || feasRaw === "moderate" || feasRaw === "parts_only" || feasRaw === "dispose" ? feasRaw : void 0;
  return {
    item_type: String(raw.item_type).trim(),
    brand: brandRaw || "Not sure",
    title_en: typeof raw.title_en === "string" && raw.title_en.trim() ? raw.title_en.trim() : void 0,
    title_ne: typeof raw.title_ne === "string" && raw.title_ne.trim() ? raw.title_ne.trim() : void 0,
    estimated_category,
    estimated_original_price_npr,
    repair_feasibility,
    safety_tip: typeof raw.safety_tip === "string" && raw.safety_tip.trim() ? raw.safety_tip.trim().slice(0, 220) : void 0,
    lane,
    condition_score,
    works: worksStatus === "no" ? false : Boolean(raw.works),
    visible_issues: issues,
    confidence,
    reason: String(raw.reason).trim(),
    mismatch_warning,
    detected_parts: detectedParts,
    needs_retake: confidence < 0.6,
    provider
  };
}
async function callJsonTextAI(systemInstruction, userText, schema) {
  const provider = getPreferredProvider();
  if (!provider) {
    throw new Error("NO_VISION_API_KEY");
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 2e4);
  try {
    if (provider === "gemini") {
      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: GEMINI_MODEL,
        system_instruction: systemInstruction,
        input: userText,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema
        },
        generation_config: {
          thinking_level: "low"
        },
        store: false
      });
      return interaction.output_text ?? "";
    }
    const anthropicKey = process.env.ANTHROPIC_API_KEY?.trim() ?? "";
    const model = process.env.ANTHROPIC_MODEL?.trim() || "claude-sonnet-4-5";
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        "x-api-key": anthropicKey,
        "anthropic-version": "2023-06-01"
      },
      body: JSON.stringify({
        model,
        max_tokens: 700,
        system: `${systemInstruction}
Return ONLY raw JSON.`,
        messages: [{ role: "user", content: userText }]
      })
    });
    if (!response.ok) {
      const errBody = await response.text();
      throw new Error(`ANTHROPIC_API_ERROR_${response.status}: ${errBody.slice(0, 200)}`);
    }
    const payload = await response.json();
    return payload.content?.find((b) => b.type === "text")?.text ?? "";
  } finally {
    clearTimeout(timeout);
  }
}
async function callVisionOnce(mimeType, base64, userContext, provider) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25e3);
  try {
    if (provider === "gemini") {
      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: GEMINI_MODEL,
        system_instruction: GRADE_SYSTEM_PROMPT,
        input: [
          {
            type: "image",
            mime_type: mimeType,
            data: base64
          },
          {
            type: "text",
            text: `${userContext}

Inspect the photo carefully. Return ONLY valid JSON matching the schema.`
          }
        ],
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: GRADE_JSON_SCHEMA
        },
        generation_config: {
          thinking_level: "low"
        },
        store: false
      });
      return interaction.output_text ?? "";
    }
    const anthropicKey = process.env.ANTHROPIC_API_KEY?.trim() ?? "";
    const model = process.env.ANTHROPIC_MODEL?.trim() || "claude-sonnet-4-5";
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        "x-api-key": anthropicKey,
        "anthropic-version": "2023-06-01"
      },
      body: JSON.stringify({
        model,
        max_tokens: 900,
        system: GRADE_SYSTEM_PROMPT,
        messages: [
          {
            role: "user",
            content: [
              {
                type: "image",
                source: {
                  type: "base64",
                  media_type: mimeType,
                  data: base64
                }
              },
              {
                type: "text",
                text: `${userContext}

Inspect the photo carefully. Return ONLY valid JSON with all required fields.`
              }
            ]
          }
        ]
      })
    });
    if (!response.ok) {
      const errBody = await response.text();
      throw new Error(`ANTHROPIC_API_ERROR_${response.status}: ${errBody.slice(0, 200)}`);
    }
    const payload = await response.json();
    return payload.content?.find((b) => b.type === "text")?.text ?? "";
  } finally {
    clearTimeout(timeout);
  }
}
async function gradeItemPhoto(input) {
  const { mimeType, base64 } = parseDataUrl(input.imageDataUrl);
  const provider = getPreferredProvider();
  if (!provider) {
    throw new Error("NO_VISION_API_KEY");
  }
  const userContext = [
    `Seller answers:`,
    `- Does it work? ${input.worksStatus}`,
    `- Amount / fill level left: ${input.fillPercent}%`,
    `- Purchase date: ${input.purchaseDate || "Not provided"}`,
    input.expiryDate ? `- Expiry date: ${input.expiryDate}` : null,
    input.problemTag ? `- Problem tag: ${input.problemTag}` : null,
    input.sellerHint ? `- Seller note: ${input.sellerHint}` : null,
    input.selectedPartIds && input.selectedPartIds.length > 0 ? `- Parts seller wants to sell: ${input.selectedPartIds.join(", ")}` : null
  ].filter(Boolean).join("\n");
  let lastValidationErr = null;
  for (let attempt = 1; attempt <= 2; attempt++) {
    const promptNote = attempt === 1 ? userContext : `${userContext}

CRITICAL: Return ONLY a raw JSON object with item_type, brand, lane, condition_score, works, visible_issues, confidence, and reason.`;
    const rawText = await callVisionOnce(mimeType, base64, promptNote, provider);
    try {
      const validated = extractAndValidateGradeJson(rawText);
      return normalizeGrade(validated, provider, input.worksStatus);
    } catch (err) {
      lastValidationErr = err instanceof Error ? err : new Error("INVALID_AI_JSON");
    }
  }
  throw new Error(`INVALID_AI_RESPONSE: ${lastValidationErr?.message ?? "Invalid JSON"}`);
}
async function generateItemAdvice(params) {
  const { listing, mode, question, lang } = params;
  const languageLabel = lang === "ne" ? "simple everyday Nepali (Devanagari script)" : "simple everyday English";
  const systemInstruction = `You are a practical local repair technician and honest buyer advisor for Second Life Nepal.
Answer in ${languageLabel}. Keep advice short, mobile-readable, and realistic for Nepal (mention NPR / Rs repair shop ranges where relevant, e.g., New Road, Patan, Pokhara repair shops, Teku/Kalimati recycling points for hazardous waste).
Never claim a hazardous item or expired food is "safe". Be honest when something is only worth scrap or recycling.`;
  const modePrompt = mode === "repair" ? "Give a realistic repair feasibility check and typical Nepali repair cost range in Rs." : mode === "price" ? "Judge whether this secondhand Rs price is fair compared to its original price, age, fill level, and condition." : mode === "safety" ? "Give practical inspection, handling, transport, or proper disposal guidance suited for Nepal." : `Answer the buyer's question directly: "${question || "Is this item worth buying?"}"`;
  const listingSummary = [
    `Item: ${listing.title} (${listing.nepaliName})`,
    `Lane: ${listing.lane} | Category: ${listing.category}`,
    `City: ${listing.city}${listing.area ? `, ${listing.area}` : ""}`,
    `Listed price: Rs ${listing.priceNpr} (New price: Rs ${listing.originalPriceNpr})`,
    `Works status: ${listing.worksStatus} | Condition score: ${listing.conditionScore}/100 | Fill left: ${listing.fillPercent}%`,
    `Purchased: ${listing.purchaseDate}${listing.expiryDate ? ` | Printed expiry: ${listing.expiryDate}` : ""}`,
    listing.problemTag ? `Reported issue: ${listing.problemTag}` : null,
    listing.aiIssues.length > 0 ? `Visible notes: ${listing.aiIssues.join(", ")}` : null,
    listing.isPartsListing && listing.parts.length > 0 ? `Parts included: ${listing.parts.map((p) => `${p.label} (${p.condition}, Rs ${p.calculatedPriceNpr})`).join("; ")}` : null
  ].filter(Boolean).join("\n");
  const raw = await callJsonTextAI(
    systemInstruction,
    `${listingSummary}

Task: ${modePrompt}
Return JSON with headline (max 8 words), summary (2 short sentences max), optional estimatedRepairCostNpr (e.g. "Rs 250 \u2013 Rs 500" or ""), bullets (3 crisp tips max), and optional caution.`,
    ADVICE_JSON_SCHEMA
  );
  const parsed = parseJsonObject(raw);
  return {
    headline: String(parsed.headline ?? "Quick check").trim().slice(0, 90),
    summary: String(parsed.summary ?? "").trim().slice(0, 320),
    estimatedRepairCostNpr: typeof parsed.estimatedRepairCostNpr === "string" && parsed.estimatedRepairCostNpr.trim() ? parsed.estimatedRepairCostNpr.trim().slice(0, 60) : null,
    bullets: Array.isArray(parsed.bullets) ? parsed.bullets.map((b) => String(b).trim()).filter(Boolean).slice(0, 4) : [],
    caution: typeof parsed.caution === "string" && parsed.caution.trim() ? parsed.caution.trim().slice(0, 220) : null
  };
}
async function parseSmartSearch(params) {
  const { query, lang } = params;
  const systemInstruction = `You convert natural English or Nepali search queries into structured marketplace filters for Second Life Nepal.
Available sections: "all", "hazardous", "electronics_parts", "animal_feed".
Available cities: ${NEPAL_CITIES.join(", ")} (or "all" if none mentioned).
Available priceRange: "all", "under500", "under2000", "above2000".
Put only a concise 1-2 word item keyword in "q" (e.g., "fan", "battery", "paint", "phone", "laptop", "cooker", "biscuits", or "" if broad).
Write "explanation" in ${lang === "ne" ? "simple Nepali" : "simple English"} (max 10 words).`;
  const raw = await callJsonTextAI(
    systemInstruction,
    `User search query: "${query.slice(0, 160)}"`,
    SMART_SEARCH_JSON_SCHEMA
  );
  const parsed = parseJsonObject(raw);
  const validSections = ["all", "hazardous", "electronics_parts", "animal_feed"];
  const rawSection = String(parsed.section ?? "all");
  const section = validSections.includes(rawSection) ? rawSection : "all";
  const rawCity = String(parsed.city ?? "all").trim();
  const matchedCity = NEPAL_CITIES.find((c) => c.toLowerCase() === rawCity.toLowerCase()) ?? "all";
  const validRanges = ["all", "under500", "under2000", "above2000"];
  const rawRange = String(parsed.priceRange ?? "all");
  const priceRange = validRanges.includes(rawRange) ? rawRange : "all";
  return {
    q: typeof parsed.q === "string" ? parsed.q.trim().slice(0, 40) : "",
    section,
    city: matchedCity,
    priceRange,
    partsOnly: Boolean(parsed.partsOnly),
    explanation: String(parsed.explanation ?? "Filters applied").trim().slice(0, 80)
  };
}
async function composePickupMessage(params) {
  const { listingTitle, sellerName, buyerName, city, area, finalPriceNpr, pickupNote, lang } = params;
  const languageLabel = lang === "ne" ? "polite everyday Nepali (Devanagari script)" : "polite everyday English used in Nepal";
  const systemInstruction = `Write a short, friendly SMS/WhatsApp message (max 240 characters) in ${languageLabel} from a buyer to a seller in Nepal confirming cash-on-pickup. No hashtags, no fluff.`;
  const prompt = `Buyer: ${buyerName}
Seller: ${sellerName}
Item: ${listingTitle}
Agreed cash price: Rs ${finalPriceNpr}
Location: ${city}${area ? `, ${area}` : ""}
Pickup note: ${pickupNote}`;
  const raw = await callJsonTextAI(systemInstruction, prompt, PICKUP_MESSAGE_JSON_SCHEMA);
  const parsed = parseJsonObject(raw);
  return {
    message: String(parsed.message ?? "").trim().slice(0, 320)
  };
}

// server.ts
initDatabase();
var app = express();
app.use(express.json({ limit: "10mb" }));
var APP_ROOT2 = path2.dirname(fileURLToPath2(import.meta.url));
var demoImagesDir = path2.resolve(APP_ROOT2, "demo-images");
app.get("/demo-images/:filename", (req, res) => {
  const filename = path2.basename(String(req.params.filename || ""));
  if (!/\.(jpg|jpeg|png|webp)$/i.test(filename)) {
    res.status(404).end();
    return;
  }
  const resolved = path2.resolve(demoImagesDir, filename);
  if (!resolved.startsWith(demoImagesDir + path2.sep) || !fs2.existsSync(resolved)) {
    res.status(404).end();
    return;
  }
  res.setHeader("Cache-Control", "public, max-age=86400");
  res.sendFile(resolved);
});
app.get("/api/health", (_req, res) => {
  const visionProvider = process.env.GEMINI_API_KEY?.trim() ? "gemini" : process.env.ANTHROPIC_API_KEY?.trim() ? "anthropic" : "none";
  res.json({
    ok: true,
    visionProvider,
    aiReady: visionProvider !== "none"
  });
});
app.get("/api/listings", (req, res) => {
  const listings = queryListings({
    q: typeof req.query.q === "string" ? req.query.q : void 0,
    section: typeof req.query.section === "string" ? req.query.section : void 0,
    lane: typeof req.query.lane === "string" ? req.query.lane : void 0,
    category: typeof req.query.category === "string" ? req.query.category : void 0,
    city: typeof req.query.city === "string" ? req.query.city : void 0,
    priceRange: typeof req.query.priceRange === "string" ? req.query.priceRange : void 0,
    partsOnly: req.query.parts === "true" || req.query.parts === "1"
  });
  res.json({ listings });
});
app.get("/api/listings/:id", (req, res) => {
  const item = getListingById(req.params.id);
  if (!item) {
    res.status(404).json({ error: "Item not found." });
    return;
  }
  res.json({ listing: item });
});
async function handleAnalyze(req, res) {
  try {
    const {
      imageDataUrl,
      worksStatus,
      fillPercent,
      purchaseDate,
      expiryDate,
      problemTag,
      originalPriceNpr,
      sellAsParts,
      selectedParts,
      sellerHint
    } = req.body ?? {};
    if (typeof imageDataUrl !== "string" || !imageDataUrl.startsWith("data:image/")) {
      res.status(400).json({ error: "Please capture or upload a clear photo first." });
      return;
    }
    const validWorks = worksStatus === "yes" || worksStatus === "partly" || worksStatus === "no" ? worksStatus : "yes";
    const parsedFill = Math.max(1, Math.min(100, Number(fillPercent) || 100));
    const safeParts = Array.isArray(selectedParts) ? selectedParts.map((p) => ({
      partId: String(p.partId ?? ""),
      condition: p.condition === "good" || p.condition === "fair" ? p.condition : "not_sure"
    })).filter((p) => PARTS_PRICES_NPR.some((cfg) => cfg.id === p.partId)) : [];
    const grade = await gradeItemPhoto({
      imageDataUrl,
      worksStatus: validWorks,
      fillPercent: parsedFill,
      purchaseDate: typeof purchaseDate === "string" ? purchaseDate : "",
      expiryDate: typeof expiryDate === "string" ? expiryDate : void 0,
      problemTag: typeof problemTag === "string" ? problemTag : void 0,
      selectedPartIds: safeParts.map((p) => p.partId),
      sellerHint: typeof sellerHint === "string" ? sellerHint : void 0
    });
    if (grade.confidence < 0.6) {
      res.json({
        grade: { ...grade, needs_retake: true },
        price: null,
        error: "Please retake the photo. It looks unclear or the item could not be identified."
      });
      return;
    }
    const mergedParts = safeParts.map((sp) => {
      const obs = grade.detected_parts?.find((d) => d.partId === sp.partId);
      return {
        partId: sp.partId,
        condition: obs ? obs.condition : sp.condition,
        aiNote: obs?.note
      };
    });
    const numericOriginal = Number(originalPriceNpr);
    const price = calculateFairPrice({
      itemType: grade.item_type,
      lane: grade.lane,
      originalPriceNpr: Number.isFinite(numericOriginal) && numericOriginal > 0 ? numericOriginal : null,
      conditionScore: grade.condition_score,
      worksStatus: validWorks,
      fillPercent: parsedFill,
      purchaseDate: typeof purchaseDate === "string" ? purchaseDate : "",
      expiryDate: typeof expiryDate === "string" ? expiryDate : void 0,
      sellAsParts: Boolean(sellAsParts && validWorks === "no"),
      selectedParts: mergedParts
    });
    res.json({ grade, price });
  } catch (err) {
    const message = err instanceof Error ? err.message : "";
    if (message === "NO_VISION_API_KEY") {
      res.status(503).json({
        error: "Vision AI key is not configured on the server. Add ANTHROPIC_API_KEY or GEMINI_API_KEY in Secrets."
      });
      return;
    }
    if (message === "INVALID_IMAGE_DATA") {
      res.status(400).json({ error: "Invalid photo format. Please retake or upload a JPG/PNG photo." });
      return;
    }
    if (err instanceof Error && err.name === "AbortError") {
      res.status(504).json({ error: "The internet is slow or AI took too long to answer. Please try again." });
      return;
    }
    if (message.startsWith("INVALID_AI_RESPONSE")) {
      res.status(502).json({ error: "Please try again. The AI reply was incomplete." });
      return;
    }
    res.status(502).json({ error: "Please try again. Could not reach the AI grading service." });
  }
}
app.post("/api/analyze", handleAnalyze);
app.post("/api/ai/grade", handleAnalyze);
function sendAIError(res, err, fallbackMsg) {
  const message = err instanceof Error ? err.message : "";
  if (message === "NO_VISION_API_KEY") {
    res.status(503).json({
      error: "Gemini API key is not configured yet. Add GEMINI_API_KEY in Settings > Secrets."
    });
    return;
  }
  if (/API_KEY_INVALID|PERMISSION_DENIED|\b403\b/.test(message)) {
    res.status(403).json({
      error: "Please check your GEMINI_API_KEY in Settings > Secrets."
    });
    return;
  }
  if (/RESOURCE_EXHAUSTED|\b429\b/.test(message)) {
    res.status(429).json({
      error: "AI quota reached for right now. Please try again shortly."
    });
    return;
  }
  if (err instanceof Error && err.name === "AbortError") {
    res.status(504).json({
      error: "Slow connection or AI took too long. Please try again."
    });
    return;
  }
  res.status(502).json({ error: fallbackMsg });
}
app.post("/api/ai/item-advice", async (req, res) => {
  try {
    const { listingId, mode, question, lang } = req.body ?? {};
    if (!listingId || typeof listingId !== "string") {
      res.status(400).json({ error: "Listing ID is required." });
      return;
    }
    const listing = getListingById(listingId);
    if (!listing) {
      res.status(404).json({ error: "Listing not found." });
      return;
    }
    const safeMode = mode === "repair" || mode === "price" || mode === "safety" || mode === "custom" ? mode : "repair";
    const safeLang = lang === "ne" ? "ne" : "en";
    const safeQuestion = typeof question === "string" ? question.trim().slice(0, 200) : void 0;
    const advice = await generateItemAdvice({
      listing,
      mode: safeMode,
      question: safeQuestion,
      lang: safeLang
    });
    res.json({ advice });
  } catch (err) {
    sendAIError(res, err, "Could not get AI advice right now. Please try again.");
  }
});
app.post("/api/ai/smart-search", async (req, res) => {
  try {
    const { query, lang } = req.body ?? {};
    const cleanQuery = typeof query === "string" ? query.trim().slice(0, 160) : "";
    if (!cleanQuery) {
      res.status(400).json({ error: "Enter what you are looking for first." });
      return;
    }
    const safeLang = lang === "ne" ? "ne" : "en";
    const filters = await parseSmartSearch({ query: cleanQuery, lang: safeLang });
    res.json({ filters });
  } catch (err) {
    sendAIError(res, err, "Could not run AI search right now. Use normal search instead.");
  }
});
app.post("/api/ai/pickup-message", async (req, res) => {
  try {
    const { listingTitle, sellerName, buyerName, city, area, finalPriceNpr, pickupNote, lang } = req.body ?? {};
    if (!listingTitle || !buyerName) {
      res.status(400).json({ error: "Order details are missing." });
      return;
    }
    const result = await composePickupMessage({
      listingTitle: String(listingTitle).slice(0, 100),
      sellerName: String(sellerName ?? "Seller").slice(0, 60),
      buyerName: String(buyerName).slice(0, 60),
      city: String(city ?? "Kathmandu").slice(0, 40),
      area: area ? String(area).slice(0, 60) : void 0,
      finalPriceNpr: Math.max(0, Math.round(Number(finalPriceNpr) || 0)),
      pickupNote: String(pickupNote ?? "").slice(0, 180),
      lang: lang === "ne" ? "ne" : "en"
    });
    res.json(result);
  } catch (err) {
    sendAIError(res, err, "Could not draft message right now. Please try again.");
  }
});
app.post("/api/pricing/calculate", (req, res) => {
  const {
    itemType,
    lane,
    originalPriceNpr,
    conditionScore,
    worksStatus,
    fillPercent,
    purchaseDate,
    expiryDate,
    sellAsParts,
    selectedParts
  } = req.body ?? {};
  const validLane = lane === "hazardous" || lane === "animal_feed" ? lane : "repairable";
  const validWorks = worksStatus === "yes" || worksStatus === "partly" || worksStatus === "no" ? worksStatus : "yes";
  const price = calculateFairPrice({
    itemType: String(itemType ?? "item"),
    lane: validLane,
    originalPriceNpr: Number(originalPriceNpr) > 0 ? Number(originalPriceNpr) : null,
    conditionScore: Number(conditionScore) || 50,
    worksStatus: validWorks,
    fillPercent: Number(fillPercent) || 100,
    purchaseDate: typeof purchaseDate === "string" ? purchaseDate : void 0,
    expiryDate: typeof expiryDate === "string" ? expiryDate : void 0,
    sellAsParts: Boolean(sellAsParts),
    selectedParts: Array.isArray(selectedParts) ? selectedParts : []
  });
  res.json({ price });
});
app.post("/api/listings", (req, res) => {
  const body = req.body ?? {};
  const title = String(body.title ?? "").trim().slice(0, 100);
  const itemType = String(body.itemType ?? "item").trim().slice(0, 60);
  const city = String(body.city ?? "Kathmandu").trim();
  const safeCity = NEPAL_CITIES.includes(city) ? city : "Kathmandu";
  const lane = body.lane === "hazardous" || body.lane === "animal_feed" ? body.lane : "repairable";
  const category = CATEGORIES.some((c) => c.id === body.category) ? body.category : lane === "animal_feed" ? "farm_feed" : lane === "hazardous" ? "tools_building" : "electronics";
  const aiConfidence = Number(body.aiConfidence);
  if (!Number.isFinite(aiConfidence) || aiConfidence < 0.6) {
    res.status(400).json({ error: "Photo confidence is below 0.6. Please retake a clearer photo." });
    return;
  }
  const worksStatus = body.worksStatus === "yes" || body.worksStatus === "partly" || body.worksStatus === "no" ? body.worksStatus : "yes";
  const fillPercent = Math.max(1, Math.min(100, Math.round(Number(body.fillPercent) || 100)));
  const conditionScore = Math.max(0, Math.min(100, Math.round(Number(body.conditionScore) || 50)));
  const sellAsParts = Boolean(body.isPartsListing && worksStatus === "no");
  const selectedParts = Array.isArray(body.selectedParts) ? body.selectedParts : [];
  const recalculated = calculateFairPrice({
    itemType,
    lane,
    originalPriceNpr: Number(body.originalPriceNpr) > 0 ? Number(body.originalPriceNpr) : null,
    conditionScore,
    worksStatus,
    fillPercent,
    purchaseDate: typeof body.purchaseDate === "string" ? body.purchaseDate : void 0,
    expiryDate: typeof body.expiryDate === "string" ? body.expiryDate : void 0,
    sellAsParts,
    selectedParts
  });
  const requestedPrice = Number(body.priceNpr);
  const clampedPrice = Number.isFinite(requestedPrice) ? Math.max(
    MIN_PRICE_NPR,
    Math.max(
      recalculated.minAllowedNpr,
      Math.min(Math.round(requestedPrice), recalculated.maxAllowedNpr)
    )
  ) : recalculated.suggestedPriceNpr;
  if (!title) {
    res.status(400).json({ error: "Please add a short item name." });
    return;
  }
  const rawImage = typeof body.imageUrl === "string" && body.imageUrl.startsWith("data:image/") ? body.imageUrl : null;
  const listing = {
    id: `item-${crypto.randomBytes(5).toString("hex")}`,
    title,
    nepaliName: String(body.nepaliName ?? "").trim().slice(0, 50),
    itemType,
    category,
    lane,
    city: safeCity,
    area: String(body.area ?? "").trim().slice(0, 60),
    imageUrl: rawImage,
    originalPriceNpr: recalculated.originalPriceUsedNpr,
    priceNpr: clampedPrice,
    conditionScore,
    worksStatus,
    fillPercent,
    purchaseDate: String(body.purchaseDate ?? (/* @__PURE__ */ new Date()).toISOString().slice(0, 10)).slice(0, 20),
    expiryDate: body.expiryDate ? String(body.expiryDate).slice(0, 20) : null,
    problemTag: body.problemTag ? String(body.problemTag).slice(0, 60) : null,
    isPartsListing: recalculated.isParts,
    parts: recalculated.partsBreakdown,
    priceReason: recalculated.reason,
    aiIssues: Array.isArray(body.aiIssues) ? body.aiIssues.map((x) => String(x).slice(0, 80)).slice(0, 6) : [],
    aiConfidence,
    aiReason: String(body.aiReason ?? "").trim().slice(0, 280),
    sellerName: String(body.sellerName ?? "Local Seller").trim().slice(0, 60) || "Local Seller",
    sellerPhone: String(body.sellerPhone ?? "9841000000").trim().slice(0, 20) || "9841000000",
    pickupNote: String(body.pickupNote ?? `Pickup in ${safeCity}. Pay cash on pickup.`).trim().slice(0, 180),
    status: "available",
    listedAt: (/* @__PURE__ */ new Date()).toISOString(),
    feedAudienceOnly: lane === "animal_feed",
    sealed: Boolean(body.sealed)
  };
  insertListing(listing);
  const sellerBonus = calculateSellerBonusCredits(lane);
  addSellerCredit(title, sellerBonus, listing.id);
  res.status(201).json({
    listing,
    sellerBonusEarned: sellerBonus
  });
});
app.post("/api/orders", (req, res) => {
  const { listingId, buyerName, buyerPhone, useCredits } = req.body ?? {};
  if (!listingId || typeof listingId !== "string") {
    res.status(400).json({ error: "Listing is required." });
    return;
  }
  const cleanName = String(buyerName ?? "").trim().slice(0, 80);
  const cleanPhone = String(buyerPhone ?? "").trim().slice(0, 25);
  if (!cleanName || cleanPhone.length < 7) {
    res.status(400).json({ error: "Please enter your name and phone number." });
    return;
  }
  const listing = getListingById(listingId);
  if (!listing) {
    res.status(404).json({ error: "Listing not found." });
    return;
  }
  if (listing.status !== "available") {
    res.status(409).json({ error: "Sorry, this item has already been reserved." });
    return;
  }
  const balance = getCreditBalance();
  const creditsUsed = useCredits ? calculateMaxCreditDiscount(listing.priceNpr, balance) : 0;
  const finalPriceNpr = Math.max(0, listing.priceNpr - creditsUsed);
  const creditsEarnedBuyer = calculateBuyerEarnedCredits(finalPriceNpr);
  const creditsEarnedSeller = calculateSellerBonusCredits(listing.lane);
  const order = {
    id: `ord-${crypto.randomBytes(4).toString("hex")}`,
    listingId: listing.id,
    listingTitle: listing.title,
    listingCity: listing.city,
    listingLane: listing.lane,
    buyerName: cleanName,
    buyerPhone: cleanPhone,
    sellerName: listing.sellerName,
    sellerPhone: listing.sellerPhone,
    pickupNote: listing.pickupNote,
    itemPriceNpr: listing.priceNpr,
    creditsUsed,
    finalPriceNpr,
    creditsEarnedBuyer,
    creditsEarnedSeller,
    status: "confirmed",
    createdAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  try {
    createOrderTransaction(order);
    res.status(201).json({
      order,
      newCreditBalance: getCreditBalance()
    });
  } catch (err) {
    if (err instanceof Error && err.message === "ITEM_UNAVAILABLE") {
      res.status(409).json({ error: "This item was just reserved by someone else." });
      return;
    }
    res.status(500).json({ error: "Could not save your order. Please try again." });
  }
});
app.get("/api/orders", (_req, res) => {
  res.json({ orders: getOrders() });
});
app.get("/api/profile", (_req, res) => {
  res.json({
    balance: getCreditBalance(),
    history: getCreditHistory(),
    impact: getImpactStats()
  });
});
app.use("/api", (_req, res) => {
  res.status(404).json({ error: "API route not found." });
});
async function startServer() {
  const port = Number(process.env.PORT) || 3e3;
  const distDir = path2.resolve(APP_ROOT2, "dist");
  const indexHtml = path2.join(distDir, "index.html");
  const hasBuiltDist = fs2.existsSync(indexHtml);
  const isCompiledEntry = path2.basename(process.argv[1] || "") === "server.js";
  const isProd = process.env.NODE_ENV === "production" || isCompiledEntry && hasBuiltDist;
  if (!isProd) {
    try {
      const { createServer: createViteServer } = await import("vite");
      const vite = await createViteServer({
        root: APP_ROOT2,
        server: { middlewareMode: true },
        appType: "spa"
      });
      app.use(vite.middlewares);
    } catch (err) {
      if (hasBuiltDist) {
        console.warn("Vite not available; serving prebuilt dist/ bundle instead.");
        app.use(express.static(distDir));
        app.get("*", (_req, res) => {
          res.sendFile(indexHtml);
        });
      } else {
        console.error('Could not start dev server. Run "npm install && npm run build && npm start".', err);
        process.exit(1);
      }
    }
  } else {
    if (!hasBuiltDist) {
      console.error('Production build not found at dist/index.html. Run "npm run build" first.');
      process.exit(1);
    }
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(indexHtml);
    });
  }
  const server = app.listen(port, "0.0.0.0", () => {
    const mode = isProd ? "production" : "development";
    console.log(`Second Life Nepal server running (${mode}):`);
    console.log(`  - Local : http://localhost:${port}`);
    for (const entries of Object.values(os.networkInterfaces())) {
      if (!entries) continue;
      for (const info of entries) {
        if (info.family === "IPv4" && !info.internal) {
          console.log(`  - Wi-Fi : http://${info.address}:${port}`);
          break;
        }
      }
    }
  });
  server.on("error", (err) => {
    if (err.code === "EADDRINUSE") {
      console.error(`Port ${port} is already in use. Stop the other process or set PORT=3001.`);
    } else {
      console.error("Server failed to start:", err);
    }
    process.exit(1);
  });
  for (const sig of ["SIGINT", "SIGTERM"]) {
    process.on(sig, () => {
      server.close(() => process.exit(0));
    });
  }
}
startServer();
