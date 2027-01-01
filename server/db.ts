import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import type { CreditEntry, ImpactStats, Lane, Listing, Order, SelectedPart } from '../shared/types.ts';
import { getSeedListings } from './seed.ts';

const MODULE_DIR = path.dirname(fileURLToPath(import.meta.url));
const APP_ROOT = path.basename(MODULE_DIR) === 'server' ? path.resolve(MODULE_DIR, '..') : MODULE_DIR;

const DATA_DIR = path.resolve(APP_ROOT, 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'secondlife.db');
export const db = new DatabaseSync(DB_PATH);

export function initDatabase(): void {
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

  const countRow = db.prepare('SELECT COUNT(*) as c FROM listings').get() as { c: number };
  if (countRow.c === 0) {
    seedInitialData();
  }
}

function seedInitialData(): void {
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
      item.area ?? '',
      item.imageUrl,
      item.visualKey ?? '',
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

  const creditCount = db.prepare('SELECT COUNT(*) as c FROM credit_ledger').get() as { c: number };
  if (creditCount.c === 0) {
    db.prepare('INSERT INTO credit_ledger (id, delta, reason, created_at) VALUES (?, ?, ?, ?)').run(
      'crd-seed-welcome',
      40,
      'Starter reuse credits (repaired phone & recycled battery)',
      new Date(Date.now() - 3 * 86400000).toISOString()
    );
  }
}

function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

const DEMO_IMAGES_DIR = path.resolve(APP_ROOT, 'demo-images');
const DEMO_IMAGE_MAP_PATH = path.join(DEMO_IMAGES_DIR, 'image-map.json');

function resolveDemoImageUrl(listingId: string, storedImageUrl: string | null): string | null {
  // Keep user-captured live camera photos untouched with no filters
  if (storedImageUrl && storedImageUrl.startsWith('data:image/')) {
    return storedImageUrl;
  }

  // Look up real demo photo file in the single swappable map inside /demo-images/
  try {
    if (fs.existsSync(DEMO_IMAGE_MAP_PATH)) {
      const rawMap = JSON.parse(fs.readFileSync(DEMO_IMAGE_MAP_PATH, 'utf8')) as Record<string, string>;
      const filename = rawMap[listingId];
      if (typeof filename === 'string' && filename.trim().length > 0) {
        const cleanName = path.basename(filename.trim());
        const resolved = path.resolve(DEMO_IMAGES_DIR, cleanName);
        if (
          resolved.startsWith(DEMO_IMAGES_DIR + path.sep) &&
          fs.existsSync(resolved) &&
          fs.statSync(resolved).isFile()
        ) {
          return `/demo-images/${encodeURIComponent(cleanName)}`;
        }
      }
    }
  } catch {
    // Missing or unreadable map falls back to null (plain gray box with item name)
  }

  return null;
}

function mapListingRow(row: Record<string, unknown>): Listing {
  const id = String(row.id);
  const listedAt = String(row.listed_at);
  const daysUnsold = Math.max(
    0,
    Math.floor((Date.now() - new Date(listedAt).getTime()) / (1000 * 60 * 60 * 24))
  );
  const storedImg = row.image_url ? String(row.image_url) : null;
  return {
    id,
    title: String(row.title),
    nepaliName: String(row.nepali_name),
    itemType: String(row.item_type),
    category: String(row.category) as Listing['category'],
    lane: String(row.lane) as Lane,
    city: String(row.city),
    area: row.area ? String(row.area) : undefined,
    imageUrl: resolveDemoImageUrl(id, storedImg),
    visualKey: row.visual_key ? String(row.visual_key) : undefined,
    originalPriceNpr: Number(row.original_price_npr),
    priceNpr: Number(row.price_npr),
    conditionScore: Number(row.condition_score),
    worksStatus: String(row.works_status) as Listing['worksStatus'],
    fillPercent: Number(row.fill_percent),
    purchaseDate: String(row.purchase_date),
    expiryDate: row.expiry_date ? String(row.expiry_date) : null,
    problemTag: row.problem_tag ? String(row.problem_tag) : null,
    isPartsListing: Number(row.is_parts_listing) === 1,
    parts: safeJsonParse<SelectedPart[]>(String(row.parts_json), []),
    priceReason: String(row.price_reason),
    aiIssues: safeJsonParse<string[]>(String(row.ai_issues_json), []),
    aiConfidence: Number(row.ai_confidence),
    aiReason: String(row.ai_reason),
    sellerName: String(row.seller_name),
    sellerPhone: String(row.seller_phone),
    pickupNote: String(row.pickup_note),
    status: String(row.status) as Listing['status'],
    listedAt,
    daysUnsold,
    feedAudienceOnly: Number(row.feed_audience_only) === 1,
    sealed: Number(row.sealed) === 1,
  };
}

export function queryListings(filters: {
  q?: string;
  section?: string;
  lane?: string;
  category?: string;
  city?: string;
  priceRange?: string;
  partsOnly?: boolean;
}): Listing[] {
  const clauses: string[] = [];
  const params: (string | number)[] = [];

  if (filters.section === 'hazardous') {
    clauses.push("lane = 'hazardous'");
  } else if (filters.section === 'electronics_parts') {
    clauses.push(
      "(category IN ('electronics', 'home_appliances') OR is_parts_listing = 1)"
    );
  } else if (filters.section === 'animal_feed') {
    clauses.push("lane = 'animal_feed'");
  }

  if (filters.lane && filters.lane !== 'all') {
    clauses.push('lane = ?');
    params.push(filters.lane);
  }
  if (filters.category && filters.category !== 'all') {
    clauses.push('category = ?');
    params.push(filters.category);
  }
  if (filters.city && filters.city !== 'all') {
    clauses.push('city = ?');
    params.push(filters.city);
  }
  if (filters.partsOnly) {
    clauses.push('is_parts_listing = 1');
  }
  if (filters.priceRange === 'under500') {
    clauses.push('price_npr < 500');
  } else if (filters.priceRange === 'under2000') {
    clauses.push('price_npr < 2000');
  } else if (filters.priceRange === 'above2000') {
    clauses.push('price_npr >= 2000');
  }
  if (filters.q && filters.q.trim().length > 0) {
    const like = `%${filters.q.trim().toLowerCase()}%`;
    clauses.push(
      '(LOWER(title) LIKE ? OR LOWER(nepali_name) LIKE ? OR LOWER(item_type) LIKE ? OR LOWER(parts_json) LIKE ? OR LOWER(city) LIKE ?)'
    );
    params.push(like, like, like, like, like);
  }

  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  // Hazardous items are ALWAYS pinned first on every list and category view
  const sql = `
    SELECT * FROM listings
    ${whereSql}
    ORDER BY
      CASE WHEN lane = 'hazardous' THEN 0 ELSE 1 END ASC,
      CASE WHEN status = 'available' THEN 0 ELSE 1 END ASC,
      listed_at DESC
  `;

  const rows = db.prepare(sql).all(...params) as Record<string, unknown>[];
  return rows.map(mapListingRow);
}

export function getListingById(id: string): Listing | null {
  const row = db.prepare('SELECT * FROM listings WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  return row ? mapListingRow(row) : null;
}

export function insertListing(listing: Listing): Listing {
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
    listing.area ?? '',
    listing.imageUrl,
    listing.visualKey ?? '',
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

export function getCreditBalance(): number {
  const row = db.prepare('SELECT COALESCE(SUM(delta), 0) as balance FROM credit_ledger').get() as { balance: number };
  return Math.max(0, Number(row.balance));
}

export function getCreditHistory(): CreditEntry[] {
  const rows = db
    .prepare('SELECT id, delta, reason, created_at FROM credit_ledger ORDER BY created_at DESC LIMIT 30')
    .all() as Record<string, unknown>[];
  return rows.map((r) => ({
    id: String(r.id),
    delta: Number(r.delta),
    reason: String(r.reason),
    createdAt: String(r.created_at),
  }));
}

export function getOrders(): Order[] {
  const rows = db.prepare('SELECT * FROM orders ORDER BY created_at DESC').all() as Record<string, unknown>[];
  return rows.map((r) => ({
    id: String(r.id),
    listingId: String(r.listing_id),
    listingTitle: String(r.listing_title),
    listingCity: String(r.listing_city),
    listingLane: String(r.listing_lane) as Lane,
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
    status: 'confirmed',
    createdAt: String(r.created_at),
  }));
}

export function getImpactStats(): ImpactStats {
  const listed = (db.prepare('SELECT COUNT(*) as c FROM listings').get() as { c: number }).c;
  const sold = (db.prepare("SELECT COUNT(*) as c FROM listings WHERE status = 'sold'").get() as { c: number }).c;
  const hazardous = (db.prepare("SELECT COUNT(*) as c FROM listings WHERE lane = 'hazardous'").get() as { c: number }).c;
  const parts = (db.prepare('SELECT COUNT(*) as c FROM listings WHERE is_parts_listing = 1').get() as { c: number }).c;
  const feed = (db.prepare("SELECT COUNT(*) as c FROM listings WHERE lane = 'animal_feed'").get() as { c: number }).c;
  return {
    itemsListed: Number(listed),
    itemsSold: Number(sold),
    hazardousKeptOut: Number(hazardous),
    partsListings: Number(parts),
    feedListings: Number(feed),
  };
}

export function createOrderTransaction(order: Order): void {
  db.exec('BEGIN IMMEDIATE');
  try {
    const row = db.prepare('SELECT status FROM listings WHERE id = ?').get(order.listingId) as
      | { status: string }
      | undefined;
    if (!row || row.status !== 'available') {
      throw new Error('ITEM_UNAVAILABLE');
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
      db.prepare('INSERT INTO credit_ledger (id, delta, reason, created_at) VALUES (?, ?, ?, ?)').run(
        `crd-use-${order.id}`,
        -order.creditsUsed,
        `Used on ${order.listingTitle}`,
        order.createdAt
      );
    }
    if (order.creditsEarnedBuyer > 0) {
      db.prepare('INSERT INTO credit_ledger (id, delta, reason, created_at) VALUES (?, ?, ?, ?)').run(
        `crd-buy-${order.id}`,
        order.creditsEarnedBuyer,
        `Earned buying ${order.listingTitle}`,
        order.createdAt
      );
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function addSellerCredit(listingTitle: string, delta: number, idSuffix: string): void {
  db.prepare('INSERT INTO credit_ledger (id, delta, reason, created_at) VALUES (?, ?, ?, ?)').run(
    `crd-sell-${idSuffix}`,
    delta,
    `Listed ${listingTitle} safely`,
    new Date().toISOString()
  );
}
