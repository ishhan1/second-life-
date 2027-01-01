import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import {
  addSellerCredit,
  createOrderTransaction,
  getCreditBalance,
  getCreditHistory,
  getImpactStats,
  getListingById,
  getOrders,
  initDatabase,
  insertListing,
  queryListings,
} from './server/db.ts';
import {
  composePickupMessage,
  generateItemAdvice,
  gradeItemPhoto,
  parseSmartSearch,
} from './server/ai.ts';
import {
  calculateBuyerEarnedCredits,
  calculateFairPrice,
  calculateMaxCreditDiscount,
  calculateSellerBonusCredits,
  MIN_PRICE_NPR,
} from './shared/pricing.ts';
import { CATEGORIES, NEPAL_CITIES, PARTS_PRICES_NPR } from './shared/catalog.ts';
import type { CategoryId, Lane, Listing, Order, PartCondition, WorksStatus } from './shared/types.ts';

initDatabase();

const app = express();
app.use(express.json({ limit: '10mb' }));

const APP_ROOT = path.dirname(fileURLToPath(import.meta.url));

// Serve real demo item photos from /demo-images/ (read-only static assets)
const demoImagesDir = path.resolve(APP_ROOT, 'demo-images');
app.get('/demo-images/:filename', (req, res) => {
  const filename = path.basename(String(req.params.filename || ''));
  if (!/\.(jpg|jpeg|png|webp)$/i.test(filename)) {
    res.status(404).end();
    return;
  }
  const resolved = path.resolve(demoImagesDir, filename);
  if (!resolved.startsWith(demoImagesDir + path.sep) || !fs.existsSync(resolved)) {
    res.status(404).end();
    return;
  }
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.sendFile(resolved);
});

// Health check
app.get('/api/health', (_req, res) => {
  const visionProvider = process.env.GEMINI_API_KEY?.trim()
    ? 'gemini'
    : process.env.ANTHROPIC_API_KEY?.trim()
      ? 'anthropic'
      : 'none';
  res.json({
    ok: true,
    visionProvider,
    aiReady: visionProvider !== 'none',
  });
});

// Listings list with search + section + lane + category + city + price + parts filters
app.get('/api/listings', (req, res) => {
  const listings = queryListings({
    q: typeof req.query.q === 'string' ? req.query.q : undefined,
    section: typeof req.query.section === 'string' ? req.query.section : undefined,
    lane: typeof req.query.lane === 'string' ? req.query.lane : undefined,
    category: typeof req.query.category === 'string' ? req.query.category : undefined,
    city: typeof req.query.city === 'string' ? req.query.city : undefined,
    priceRange: typeof req.query.priceRange === 'string' ? req.query.priceRange : undefined,
    partsOnly: req.query.parts === 'true' || req.query.parts === '1',
  });
  res.json({ listings });
});

app.get('/api/listings/:id', (req, res) => {
  const item = getListingById(req.params.id);
  if (!item) {
    res.status(404).json({ error: 'Item not found.' });
    return;
  }
  res.json({ listing: item });
});

// Backend-only AI analyze route (+ /api/ai/grade alias) + deterministic pricing
async function handleAnalyze(req: express.Request, res: express.Response) {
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
      sellerHint,
    } = req.body ?? {};

    if (typeof imageDataUrl !== 'string' || !imageDataUrl.startsWith('data:image/')) {
      res.status(400).json({ error: 'Please capture or upload a clear photo first.' });
      return;
    }

    const validWorks: WorksStatus =
      worksStatus === 'yes' || worksStatus === 'partly' || worksStatus === 'no'
        ? worksStatus
        : 'yes';

    const parsedFill = Math.max(1, Math.min(100, Number(fillPercent) || 100));
    const safeParts: Array<{ partId: string; condition: PartCondition }> = Array.isArray(selectedParts)
      ? selectedParts
          .map((p: Record<string, unknown>) => ({
            partId: String(p.partId ?? ''),
            condition: (p.condition === 'good' || p.condition === 'fair' ? p.condition : 'not_sure') as PartCondition,
          }))
          .filter((p) => PARTS_PRICES_NPR.some((cfg) => cfg.id === p.partId))
      : [];

    const grade = await gradeItemPhoto({
      imageDataUrl,
      worksStatus: validWorks,
      fillPercent: parsedFill,
      purchaseDate: typeof purchaseDate === 'string' ? purchaseDate : '',
      expiryDate: typeof expiryDate === 'string' ? expiryDate : undefined,
      problemTag: typeof problemTag === 'string' ? problemTag : undefined,
      selectedPartIds: safeParts.map((p) => p.partId),
      sellerHint: typeof sellerHint === 'string' ? sellerHint : undefined,
    });

    // If confidence < 0.6, reject and ask for a better photo (do not publish)
    if (grade.confidence < 0.6) {
      res.json({
        grade: { ...grade, needs_retake: true },
        price: null,
        error: 'Please retake the photo. It looks unclear or the item could not be identified.',
      });
      return;
    }

    // Merge AI part condition observations (AI marks unreadable parts as not_sure)
    const mergedParts = safeParts.map((sp) => {
      const obs = grade.detected_parts?.find((d) => d.partId === sp.partId);
      return {
        partId: sp.partId,
        condition: obs ? obs.condition : sp.condition,
        aiNote: obs?.note,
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
      purchaseDate: typeof purchaseDate === 'string' ? purchaseDate : '',
      expiryDate: typeof expiryDate === 'string' ? expiryDate : undefined,
      sellAsParts: Boolean(sellAsParts && validWorks === 'no'),
      selectedParts: mergedParts,
    });

    res.json({ grade, price });
  } catch (err) {
    const message = err instanceof Error ? err.message : '';
    if (message === 'NO_VISION_API_KEY') {
      res.status(503).json({
        error: 'Vision AI key is not configured on the server. Add ANTHROPIC_API_KEY or GEMINI_API_KEY in Secrets.',
      });
      return;
    }
    if (message === 'INVALID_IMAGE_DATA') {
      res.status(400).json({ error: 'Invalid photo format. Please retake or upload a JPG/PNG photo.' });
      return;
    }
    if (err instanceof Error && err.name === 'AbortError') {
      res.status(504).json({ error: 'The internet is slow or AI took too long to answer. Please try again.' });
      return;
    }
    if (message.startsWith('INVALID_AI_RESPONSE')) {
      res.status(502).json({ error: 'Please try again. The AI reply was incomplete.' });
      return;
    }
    res.status(502).json({ error: 'Please try again. Could not reach the AI grading service.' });
  }
}

app.post('/api/analyze', handleAnalyze);
app.post('/api/ai/grade', handleAnalyze);

function sendAIError(res: express.Response, err: unknown, fallbackMsg: string) {
  const message = err instanceof Error ? err.message : '';
  if (message === 'NO_VISION_API_KEY') {
    res.status(503).json({
      error: 'Gemini API key is not configured yet. Add GEMINI_API_KEY in Settings > Secrets.',
    });
    return;
  }
  if (/API_KEY_INVALID|PERMISSION_DENIED|\b403\b/.test(message)) {
    res.status(403).json({
      error: 'Please check your GEMINI_API_KEY in Settings > Secrets.',
    });
    return;
  }
  if (/RESOURCE_EXHAUSTED|\b429\b/.test(message)) {
    res.status(429).json({
      error: 'AI quota reached for right now. Please try again shortly.',
    });
    return;
  }
  if (err instanceof Error && err.name === 'AbortError') {
    res.status(504).json({
      error: 'Slow connection or AI took too long. Please try again.',
    });
    return;
  }
  res.status(502).json({ error: fallbackMsg });
}

// AI buyer & repair advisor for a specific listing
app.post('/api/ai/item-advice', async (req, res) => {
  try {
    const { listingId, mode, question, lang } = req.body ?? {};
    if (!listingId || typeof listingId !== 'string') {
      res.status(400).json({ error: 'Listing ID is required.' });
      return;
    }
    const listing = getListingById(listingId);
    if (!listing) {
      res.status(404).json({ error: 'Listing not found.' });
      return;
    }
    const safeMode =
      mode === 'repair' || mode === 'price' || mode === 'safety' || mode === 'custom'
        ? mode
        : 'repair';
    const safeLang = lang === 'ne' ? 'ne' : 'en';
    const safeQuestion = typeof question === 'string' ? question.trim().slice(0, 200) : undefined;

    const advice = await generateItemAdvice({
      listing,
      mode: safeMode,
      question: safeQuestion,
      lang: safeLang,
    });
    res.json({ advice });
  } catch (err) {
    sendAIError(res, err, 'Could not get AI advice right now. Please try again.');
  }
});

// AI natural-language search filter parser
app.post('/api/ai/smart-search', async (req, res) => {
  try {
    const { query, lang } = req.body ?? {};
    const cleanQuery = typeof query === 'string' ? query.trim().slice(0, 160) : '';
    if (!cleanQuery) {
      res.status(400).json({ error: 'Enter what you are looking for first.' });
      return;
    }
    const safeLang = lang === 'ne' ? 'ne' : 'en';
    const filters = await parseSmartSearch({ query: cleanQuery, lang: safeLang });
    res.json({ filters });
  } catch (err) {
    sendAIError(res, err, 'Could not run AI search right now. Use normal search instead.');
  }
});

// AI cash-on-pickup SMS/WhatsApp message composer
app.post('/api/ai/pickup-message', async (req, res) => {
  try {
    const { listingTitle, sellerName, buyerName, city, area, finalPriceNpr, pickupNote, lang } =
      req.body ?? {};
    if (!listingTitle || !buyerName) {
      res.status(400).json({ error: 'Order details are missing.' });
      return;
    }
    const result = await composePickupMessage({
      listingTitle: String(listingTitle).slice(0, 100),
      sellerName: String(sellerName ?? 'Seller').slice(0, 60),
      buyerName: String(buyerName).slice(0, 60),
      city: String(city ?? 'Kathmandu').slice(0, 40),
      area: area ? String(area).slice(0, 60) : undefined,
      finalPriceNpr: Math.max(0, Math.round(Number(finalPriceNpr) || 0)),
      pickupNote: String(pickupNote ?? '').slice(0, 180),
      lang: lang === 'ne' ? 'ne' : 'en',
    });
    res.json(result);
  } catch (err) {
    sendAIError(res, err, 'Could not draft message right now. Please try again.');
  }
});

// Deterministic price recalculation (used when seller edits original price or parts before publish)
app.post('/api/pricing/calculate', (req, res) => {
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
    selectedParts,
  } = req.body ?? {};

  const validLane: Lane =
    lane === 'hazardous' || lane === 'animal_feed' ? lane : 'repairable';
  const validWorks: WorksStatus =
    worksStatus === 'yes' || worksStatus === 'partly' || worksStatus === 'no' ? worksStatus : 'yes';

  const price = calculateFairPrice({
    itemType: String(itemType ?? 'item'),
    lane: validLane,
    originalPriceNpr: Number(originalPriceNpr) > 0 ? Number(originalPriceNpr) : null,
    conditionScore: Number(conditionScore) || 50,
    worksStatus: validWorks,
    fillPercent: Number(fillPercent) || 100,
    purchaseDate: typeof purchaseDate === 'string' ? purchaseDate : undefined,
    expiryDate: typeof expiryDate === 'string' ? expiryDate : undefined,
    sellAsParts: Boolean(sellAsParts),
    selectedParts: Array.isArray(selectedParts) ? selectedParts : [],
  });

  res.json({ price });
});

// Publish a new listing (server re-verifies AI confidence & enforces hard price caps)
app.post('/api/listings', (req, res) => {
  const body = req.body ?? {};
  const title = String(body.title ?? '').trim().slice(0, 100);
  const itemType = String(body.itemType ?? 'item').trim().slice(0, 60);
  const city = String(body.city ?? 'Kathmandu').trim();
  const safeCity = NEPAL_CITIES.includes(city as (typeof NEPAL_CITIES)[number]) ? city : 'Kathmandu';
  const lane: Lane =
    body.lane === 'hazardous' || body.lane === 'animal_feed' ? body.lane : 'repairable';
  const category: CategoryId = CATEGORIES.some((c) => c.id === body.category)
    ? (body.category as CategoryId)
    : lane === 'animal_feed'
      ? 'farm_feed'
      : lane === 'hazardous'
        ? 'tools_building'
        : 'electronics';

  const aiConfidence = Number(body.aiConfidence);
  if (!Number.isFinite(aiConfidence) || aiConfidence < 0.6) {
    res.status(400).json({ error: 'Photo confidence is below 0.6. Please retake a clearer photo.' });
    return;
  }

  const worksStatus: WorksStatus =
    body.worksStatus === 'yes' || body.worksStatus === 'partly' || body.worksStatus === 'no'
      ? body.worksStatus
      : 'yes';

  const fillPercent = Math.max(1, Math.min(100, Math.round(Number(body.fillPercent) || 100)));
  const conditionScore = Math.max(0, Math.min(100, Math.round(Number(body.conditionScore) || 50)));
  const sellAsParts = Boolean(body.isPartsListing && worksStatus === 'no');
  const selectedParts = Array.isArray(body.selectedParts) ? body.selectedParts : [];

  const recalculated = calculateFairPrice({
    itemType,
    lane,
    originalPriceNpr: Number(body.originalPriceNpr) > 0 ? Number(body.originalPriceNpr) : null,
    conditionScore,
    worksStatus,
    fillPercent,
    purchaseDate: typeof body.purchaseDate === 'string' ? body.purchaseDate : undefined,
    expiryDate: typeof body.expiryDate === 'string' ? body.expiryDate : undefined,
    sellAsParts,
    selectedParts,
  });

  // Clamp seller-adjusted price strictly inside allowed range (±20% and never above hard cap or below Rs 50)
  const requestedPrice = Number(body.priceNpr);
  const clampedPrice = Number.isFinite(requestedPrice)
    ? Math.max(
        MIN_PRICE_NPR,
        Math.max(
          recalculated.minAllowedNpr,
          Math.min(Math.round(requestedPrice), recalculated.maxAllowedNpr)
        )
      )
    : recalculated.suggestedPriceNpr;

  if (!title) {
    res.status(400).json({ error: 'Please add a short item name.' });
    return;
  }

  const rawImage = typeof body.imageUrl === 'string' && body.imageUrl.startsWith('data:image/')
    ? body.imageUrl
    : null;

  const listing: Listing = {
    id: `item-${crypto.randomBytes(5).toString('hex')}`,
    title,
    nepaliName: String(body.nepaliName ?? '').trim().slice(0, 50),
    itemType,
    category,
    lane,
    city: safeCity,
    area: String(body.area ?? '').trim().slice(0, 60),
    imageUrl: rawImage,
    originalPriceNpr: recalculated.originalPriceUsedNpr,
    priceNpr: clampedPrice,
    conditionScore,
    worksStatus,
    fillPercent,
    purchaseDate: String(body.purchaseDate ?? new Date().toISOString().slice(0, 10)).slice(0, 20),
    expiryDate: body.expiryDate ? String(body.expiryDate).slice(0, 20) : null,
    problemTag: body.problemTag ? String(body.problemTag).slice(0, 60) : null,
    isPartsListing: recalculated.isParts,
    parts: recalculated.partsBreakdown,
    priceReason: recalculated.reason,
    aiIssues: Array.isArray(body.aiIssues)
      ? body.aiIssues.map((x: unknown) => String(x).slice(0, 80)).slice(0, 6)
      : [],
    aiConfidence,
    aiReason: String(body.aiReason ?? '').trim().slice(0, 280),
    sellerName: String(body.sellerName ?? 'Local Seller').trim().slice(0, 60) || 'Local Seller',
    sellerPhone: String(body.sellerPhone ?? '9841000000').trim().slice(0, 20) || '9841000000',
    pickupNote: String(body.pickupNote ?? `Pickup in ${safeCity}. Pay cash on pickup.`).trim().slice(0, 180),
    status: 'available',
    listedAt: new Date().toISOString(),
    feedAudienceOnly: lane === 'animal_feed',
    sealed: Boolean(body.sealed),
  };

  insertListing(listing);

  // Reward seller bonus on safe hazardous listing immediately upon publish for demo clarity
  const sellerBonus = calculateSellerBonusCredits(lane);
  addSellerCredit(title, sellerBonus, listing.id);

  res.status(201).json({
    listing,
    sellerBonusEarned: sellerBonus,
  });
});

// Create buy confirmation order (server enforces 10% credit cap & balance)
app.post('/api/orders', (req, res) => {
  const { listingId, buyerName, buyerPhone, useCredits } = req.body ?? {};
  if (!listingId || typeof listingId !== 'string') {
    res.status(400).json({ error: 'Listing is required.' });
    return;
  }
  const cleanName = String(buyerName ?? '').trim().slice(0, 80);
  const cleanPhone = String(buyerPhone ?? '').trim().slice(0, 25);
  if (!cleanName || cleanPhone.length < 7) {
    res.status(400).json({ error: 'Please enter your name and phone number.' });
    return;
  }

  const listing = getListingById(listingId);
  if (!listing) {
    res.status(404).json({ error: 'Listing not found.' });
    return;
  }
  if (listing.status !== 'available') {
    res.status(409).json({ error: 'Sorry, this item has already been reserved.' });
    return;
  }

  const balance = getCreditBalance();
  const creditsUsed = useCredits ? calculateMaxCreditDiscount(listing.priceNpr, balance) : 0;
  const finalPriceNpr = Math.max(0, listing.priceNpr - creditsUsed);
  const creditsEarnedBuyer = calculateBuyerEarnedCredits(finalPriceNpr);
  const creditsEarnedSeller = calculateSellerBonusCredits(listing.lane);

  const order: Order = {
    id: `ord-${crypto.randomBytes(4).toString('hex')}`,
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
    status: 'confirmed',
    createdAt: new Date().toISOString(),
  };

  try {
    createOrderTransaction(order);
    res.status(201).json({
      order,
      newCreditBalance: getCreditBalance(),
    });
  } catch (err) {
    if (err instanceof Error && err.message === 'ITEM_UNAVAILABLE') {
      res.status(409).json({ error: 'This item was just reserved by someone else.' });
      return;
    }
    res.status(500).json({ error: 'Could not save your order. Please try again.' });
  }
});

app.get('/api/orders', (_req, res) => {
  res.json({ orders: getOrders() });
});

app.get('/api/profile', (_req, res) => {
  res.json({
    balance: getCreditBalance(),
    history: getCreditHistory(),
    impact: getImpactStats(),
  });
});

// Return JSON 404 for unknown API routes instead of SPA index.html
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API route not found.' });
});

async function startServer() {
  const port = Number(process.env.PORT) || 3000;
  const distDir = path.resolve(APP_ROOT, 'dist');
  const indexHtml = path.join(distDir, 'index.html');
  const hasBuiltDist = fs.existsSync(indexHtml);
  const isCompiledEntry = path.basename(process.argv[1] || '') === 'server.js';
  const isProd = process.env.NODE_ENV === 'production' || (isCompiledEntry && hasBuiltDist);

  if (!isProd) {
    try {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        root: APP_ROOT,
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    } catch (err) {
      if (hasBuiltDist) {
        console.warn('Vite not available; serving prebuilt dist/ bundle instead.');
        app.use(express.static(distDir));
        app.get('*', (_req, res) => {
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
    app.get('*', (_req, res) => {
      res.sendFile(indexHtml);
    });
  }

  const server = app.listen(port, '0.0.0.0', () => {
    const mode = isProd ? 'production' : 'development';
    console.log(`Second Life Nepal server running (${mode}):`);
    console.log(`  - Local : http://localhost:${port}`);
    for (const entries of Object.values(os.networkInterfaces())) {
      if (!entries) continue;
      for (const info of entries) {
        if (info.family === 'IPv4' && !info.internal) {
          console.log(`  - Wi-Fi : http://${info.address}:${port}`);
          break;
        }
      }
    }
  });

  server.on('error', (err: NodeJS.ErrnoException) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`Port ${port} is already in use. Stop the other process or set PORT=3001.`);
    } else {
      console.error('Server failed to start:', err);
    }
    process.exit(1);
  });

  for (const sig of ['SIGINT', 'SIGTERM'] as const) {
    process.on(sig, () => {
      server.close(() => process.exit(0));
    });
  }
}

startServer();
