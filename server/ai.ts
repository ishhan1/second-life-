import { GoogleGenAI } from '@google/genai';
import { CATEGORIES, NEPAL_CITIES } from '../shared/catalog.ts';
import type {
  AIGradeResult,
  AIItemAdviceResult,
  AIPickupMessageResult,
  AISmartSearchResult,
  CategoryId,
  Lane,
  Language,
  Listing,
  MainSection,
  PartCondition,
  RepairFeasibility,
  WorksStatus,
} from '../shared/types.ts';

const GEMINI_MODEL = 'gemini-helium';

const GRADE_SYSTEM_PROMPT = `You are a careful, honest secondhand item condition grader for "Second Life Nepal".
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

const GRADE_JSON_SCHEMA = {
  type: 'object',
  properties: {
    item_type: { type: 'string' },
    brand: { type: 'string' },
    title_en: { type: 'string' },
    title_ne: { type: 'string' },
    estimated_category: {
      type: 'string',
      enum: CATEGORIES.map((c) => c.id),
    },
    estimated_original_price_npr: { type: 'number' },
    repair_feasibility: {
      type: 'string',
      enum: ['easy', 'moderate', 'parts_only', 'dispose'],
    },
    safety_tip: { type: 'string' },
    lane: { type: 'string', enum: ['hazardous', 'repairable', 'animal_feed'] },
    condition_score: { type: 'number' },
    works: { type: 'boolean' },
    visible_issues: { type: 'array', items: { type: 'string' } },
    confidence: { type: 'number' },
    reason: { type: 'string' },
    mismatch_warning: { type: 'string' },
    detected_parts: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          partId: { type: 'string' },
          label: { type: 'string' },
          condition: { type: 'string', enum: ['good', 'fair', 'not_sure'] },
          note: { type: 'string' },
        },
        required: ['partId', 'label', 'condition'],
      },
    },
  },
  required: ['item_type', 'lane', 'condition_score', 'works', 'visible_issues', 'confidence', 'reason'],
};

const ADVICE_JSON_SCHEMA = {
  type: 'object',
  properties: {
    headline: { type: 'string' },
    summary: { type: 'string' },
    estimatedRepairCostNpr: { type: 'string' },
    bullets: { type: 'array', items: { type: 'string' } },
    caution: { type: 'string' },
  },
  required: ['headline', 'summary', 'bullets'],
};

const SMART_SEARCH_JSON_SCHEMA = {
  type: 'object',
  properties: {
    q: { type: 'string' },
    section: { type: 'string', enum: ['all', 'hazardous', 'electronics_parts', 'animal_feed'] },
    city: { type: 'string' },
    priceRange: { type: 'string', enum: ['all', 'under500', 'under2000', 'above2000'] },
    partsOnly: { type: 'boolean' },
    explanation: { type: 'string' },
  },
  required: ['q', 'section', 'city', 'priceRange', 'partsOnly', 'explanation'],
};

const PICKUP_MESSAGE_JSON_SCHEMA = {
  type: 'object',
  properties: {
    message: { type: 'string' },
  },
  required: ['message'],
};

const REQUIRED_FIELDS = [
  'item_type',
  'lane',
  'condition_score',
  'works',
  'visible_issues',
  'confidence',
  'reason',
] as const;

export interface GradeRequestInput {
  imageDataUrl: string;
  worksStatus: WorksStatus;
  fillPercent: number;
  purchaseDate: string;
  expiryDate?: string;
  problemTag?: string;
  selectedPartIds?: string[];
  sellerHint?: string;
}

function getGeminiClient(): GoogleGenAI {
  const geminiKey = process.env.GEMINI_API_KEY?.trim() ?? '';
  if (!geminiKey) {
    throw new Error('NO_VISION_API_KEY');
  }
  return new GoogleGenAI({
    apiKey: geminiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function getPreferredProvider(): 'gemini' | 'anthropic' | null {
  if (process.env.GEMINI_API_KEY?.trim()) return 'gemini';
  if (process.env.ANTHROPIC_API_KEY?.trim()) return 'anthropic';
  return null;
}

function parseDataUrl(dataUrl: string): { mimeType: string; base64: string } {
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
  if (match) {
    return { mimeType: match[1], base64: match[2] };
  }
  throw new Error('INVALID_IMAGE_DATA');
}

function parseJsonObject(text: string): Record<string, unknown> {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) {
    throw new Error('INVALID_AI_JSON');
  }
  return JSON.parse(candidate.slice(start, end + 1)) as Record<string, unknown>;
}

function extractAndValidateGradeJson(text: string): Record<string, unknown> {
  const parsed = parseJsonObject(text);
  for (const field of REQUIRED_FIELDS) {
    if (!(field in parsed) || parsed[field] === undefined || parsed[field] === null) {
      throw new Error(`MISSING_FIELD_${field}`);
    }
  }
  if (typeof parsed.item_type !== 'string' || !parsed.item_type.trim()) {
    throw new Error('INVALID_FIELD_item_type');
  }
  if (!['hazardous', 'repairable', 'animal_feed'].includes(String(parsed.lane).toLowerCase())) {
    throw new Error('INVALID_FIELD_lane');
  }
  if (typeof parsed.condition_score !== 'number' || !Number.isFinite(parsed.condition_score)) {
    throw new Error('INVALID_FIELD_condition_score');
  }
  if (typeof parsed.works !== 'boolean') {
    throw new Error('INVALID_FIELD_works');
  }
  if (!Array.isArray(parsed.visible_issues)) {
    throw new Error('INVALID_FIELD_visible_issues');
  }
  if (typeof parsed.confidence !== 'number' || !Number.isFinite(parsed.confidence)) {
    throw new Error('INVALID_FIELD_confidence');
  }
  if (typeof parsed.reason !== 'string' || !parsed.reason.trim()) {
    throw new Error('INVALID_FIELD_reason');
  }
  return parsed;
}

function normalizeGrade(
  raw: Record<string, unknown>,
  provider: 'gemini' | 'anthropic',
  worksStatus: WorksStatus
): AIGradeResult {
  const laneRaw = String(raw.lane).toLowerCase();
  const lane: Lane =
    laneRaw === 'hazardous' || laneRaw === 'animal_feed' ? laneRaw : 'repairable';

  const condition_score = Math.max(0, Math.min(100, Math.round(Number(raw.condition_score))));
  const confidence = Math.max(0, Math.min(1, Math.round(Number(raw.confidence) * 100) / 100));

  const issues = Array.isArray(raw.visible_issues)
    ? raw.visible_issues.map((i) => String(i).trim()).filter(Boolean).slice(0, 8)
    : [];

  const detectedParts = Array.isArray(raw.detected_parts)
    ? raw.detected_parts
        .map((p) => {
          const obj = p as Record<string, unknown>;
          const condRaw = String(obj.condition ?? 'not_sure').toLowerCase();
          const condition: PartCondition =
            condRaw === 'good' || condRaw === 'fair' ? condRaw : 'not_sure';
          return {
            partId: String(obj.partId ?? '').trim(),
            label: String(obj.label ?? obj.partId ?? '').trim(),
            condition,
            note: obj.note ? String(obj.note).trim() : undefined,
          };
        })
        .filter((p) => p.partId.length > 0)
    : undefined;

  const mismatchRaw = raw.mismatch_warning;
  const mismatch_warning =
    typeof mismatchRaw === 'string' &&
    mismatchRaw.trim().length > 0 &&
    mismatchRaw.toLowerCase() !== 'null'
      ? mismatchRaw.trim()
      : null;

  const brandRaw = typeof raw.brand === 'string' ? raw.brand.trim() : '';
  const validCategoryIds = CATEGORIES.map((c) => c.id);
  const estCategoryRaw = String(raw.estimated_category ?? '').trim() as CategoryId;
  const estimated_category = validCategoryIds.includes(estCategoryRaw)
    ? estCategoryRaw
    : undefined;

  const estPriceNum = Number(raw.estimated_original_price_npr);
  const estimated_original_price_npr =
    Number.isFinite(estPriceNum) && estPriceNum >= 100 && estPriceNum <= 500000
      ? Math.round(estPriceNum)
      : undefined;

  const feasRaw = String(raw.repair_feasibility ?? '').toLowerCase();
  const repair_feasibility: RepairFeasibility | undefined =
    feasRaw === 'easy' ||
    feasRaw === 'moderate' ||
    feasRaw === 'parts_only' ||
    feasRaw === 'dispose'
      ? (feasRaw as RepairFeasibility)
      : undefined;

  return {
    item_type: String(raw.item_type).trim(),
    brand: brandRaw || 'Not sure',
    title_en: typeof raw.title_en === 'string' && raw.title_en.trim() ? raw.title_en.trim() : undefined,
    title_ne: typeof raw.title_ne === 'string' && raw.title_ne.trim() ? raw.title_ne.trim() : undefined,
    estimated_category,
    estimated_original_price_npr,
    repair_feasibility,
    safety_tip:
      typeof raw.safety_tip === 'string' && raw.safety_tip.trim()
        ? raw.safety_tip.trim().slice(0, 220)
        : undefined,
    lane,
    condition_score,
    works: worksStatus === 'no' ? false : Boolean(raw.works),
    visible_issues: issues,
    confidence,
    reason: String(raw.reason).trim(),
    mismatch_warning,
    detected_parts: detectedParts,
    needs_retake: confidence < 0.6,
    provider,
  };
}

async function callJsonTextAI(
  systemInstruction: string,
  userText: string,
  schema: Record<string, unknown>
): Promise<string> {
  const provider = getPreferredProvider();
  if (!provider) {
    throw new Error('NO_VISION_API_KEY');
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);

  try {
    if (provider === 'gemini') {
      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: GEMINI_MODEL,
        system_instruction: systemInstruction,
        input: userText,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema,
        },
        generation_config: {
          thinking_level: 'low',
        },
        store: false,
      });
      return interaction.output_text ?? '';
    }

    const anthropicKey = process.env.ANTHROPIC_API_KEY?.trim() ?? '';
    const model = process.env.ANTHROPIC_MODEL?.trim() || 'claude-sonnet-4-5';
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': anthropicKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model,
        max_tokens: 700,
        system: `${systemInstruction}\nReturn ONLY raw JSON.`,
        messages: [{ role: 'user', content: userText }],
      }),
    });
    if (!response.ok) {
      const errBody = await response.text();
      throw new Error(`ANTHROPIC_API_ERROR_${response.status}: ${errBody.slice(0, 200)}`);
    }
    const payload = (await response.json()) as {
      content?: Array<{ type: string; text?: string }>;
    };
    return payload.content?.find((b) => b.type === 'text')?.text ?? '';
  } finally {
    clearTimeout(timeout);
  }
}

async function callVisionOnce(
  mimeType: string,
  base64: string,
  userContext: string,
  provider: 'gemini' | 'anthropic'
): Promise<string> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);

  try {
    if (provider === 'gemini') {
      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: GEMINI_MODEL,
        system_instruction: GRADE_SYSTEM_PROMPT,
        input: [
          {
            type: 'image',
            mime_type: mimeType,
            data: base64,
          },
          {
            type: 'text',
            text: `${userContext}\n\nInspect the photo carefully. Return ONLY valid JSON matching the schema.`,
          },
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: GRADE_JSON_SCHEMA,
        },
        generation_config: {
          thinking_level: 'low',
        },
        store: false,
      });

      return interaction.output_text ?? '';
    }

    const anthropicKey = process.env.ANTHROPIC_API_KEY?.trim() ?? '';
    const model = process.env.ANTHROPIC_MODEL?.trim() || 'claude-sonnet-4-5';
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': anthropicKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model,
        max_tokens: 900,
        system: GRADE_SYSTEM_PROMPT,
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'image',
                source: {
                  type: 'base64',
                  media_type: mimeType,
                  data: base64,
                },
              },
              {
                type: 'text',
                text: `${userContext}\n\nInspect the photo carefully. Return ONLY valid JSON with all required fields.`,
              },
            ],
          },
        ],
      }),
    });

    if (!response.ok) {
      const errBody = await response.text();
      throw new Error(`ANTHROPIC_API_ERROR_${response.status}: ${errBody.slice(0, 200)}`);
    }

    const payload = (await response.json()) as {
      content?: Array<{ type: string; text?: string }>;
    };
    return payload.content?.find((b) => b.type === 'text')?.text ?? '';
  } finally {
    clearTimeout(timeout);
  }
}

export async function gradeItemPhoto(input: GradeRequestInput): Promise<AIGradeResult> {
  const { mimeType, base64 } = parseDataUrl(input.imageDataUrl);
  const provider = getPreferredProvider();
  if (!provider) {
    throw new Error('NO_VISION_API_KEY');
  }

  const userContext = [
    `Seller answers:`,
    `- Does it work? ${input.worksStatus}`,
    `- Amount / fill level left: ${input.fillPercent}%`,
    `- Purchase date: ${input.purchaseDate || 'Not provided'}`,
    input.expiryDate ? `- Expiry date: ${input.expiryDate}` : null,
    input.problemTag ? `- Problem tag: ${input.problemTag}` : null,
    input.sellerHint ? `- Seller note: ${input.sellerHint}` : null,
    input.selectedPartIds && input.selectedPartIds.length > 0
      ? `- Parts seller wants to sell: ${input.selectedPartIds.join(', ')}`
      : null,
  ]
    .filter(Boolean)
    .join('\n');

  let lastValidationErr: Error | null = null;
  for (let attempt = 1; attempt <= 2; attempt++) {
    const promptNote =
      attempt === 1
        ? userContext
        : `${userContext}\n\nCRITICAL: Return ONLY a raw JSON object with item_type, brand, lane, condition_score, works, visible_issues, confidence, and reason.`;

    const rawText = await callVisionOnce(mimeType, base64, promptNote, provider);
    try {
      const validated = extractAndValidateGradeJson(rawText);
      return normalizeGrade(validated, provider, input.worksStatus);
    } catch (err) {
      lastValidationErr = err instanceof Error ? err : new Error('INVALID_AI_JSON');
    }
  }

  throw new Error(`INVALID_AI_RESPONSE: ${lastValidationErr?.message ?? 'Invalid JSON'}`);
}

export async function generateItemAdvice(params: {
  listing: Listing;
  mode: 'repair' | 'price' | 'safety' | 'custom';
  question?: string;
  lang: Language;
}): Promise<AIItemAdviceResult> {
  const { listing, mode, question, lang } = params;
  const languageLabel = lang === 'ne' ? 'simple everyday Nepali (Devanagari script)' : 'simple everyday English';

  const systemInstruction = `You are a practical local repair technician and honest buyer advisor for Second Life Nepal.
Answer in ${languageLabel}. Keep advice short, mobile-readable, and realistic for Nepal (mention NPR / Rs repair shop ranges where relevant, e.g., New Road, Patan, Pokhara repair shops, Teku/Kalimati recycling points for hazardous waste).
Never claim a hazardous item or expired food is "safe". Be honest when something is only worth scrap or recycling.`;

  const modePrompt =
    mode === 'repair'
      ? 'Give a realistic repair feasibility check and typical Nepali repair cost range in Rs.'
      : mode === 'price'
        ? 'Judge whether this secondhand Rs price is fair compared to its original price, age, fill level, and condition.'
        : mode === 'safety'
          ? 'Give practical inspection, handling, transport, or proper disposal guidance suited for Nepal.'
          : `Answer the buyer's question directly: "${question || 'Is this item worth buying?'}"`;

  const listingSummary = [
    `Item: ${listing.title} (${listing.nepaliName})`,
    `Lane: ${listing.lane} | Category: ${listing.category}`,
    `City: ${listing.city}${listing.area ? `, ${listing.area}` : ''}`,
    `Listed price: Rs ${listing.priceNpr} (New price: Rs ${listing.originalPriceNpr})`,
    `Works status: ${listing.worksStatus} | Condition score: ${listing.conditionScore}/100 | Fill left: ${listing.fillPercent}%`,
    `Purchased: ${listing.purchaseDate}${listing.expiryDate ? ` | Printed expiry: ${listing.expiryDate}` : ''}`,
    listing.problemTag ? `Reported issue: ${listing.problemTag}` : null,
    listing.aiIssues.length > 0 ? `Visible notes: ${listing.aiIssues.join(', ')}` : null,
    listing.isPartsListing && listing.parts.length > 0
      ? `Parts included: ${listing.parts.map((p) => `${p.label} (${p.condition}, Rs ${p.calculatedPriceNpr})`).join('; ')}`
      : null,
  ]
    .filter(Boolean)
    .join('\n');

  const raw = await callJsonTextAI(
    systemInstruction,
    `${listingSummary}\n\nTask: ${modePrompt}\nReturn JSON with headline (max 8 words), summary (2 short sentences max), optional estimatedRepairCostNpr (e.g. "Rs 250 – Rs 500" or ""), bullets (3 crisp tips max), and optional caution.`,
    ADVICE_JSON_SCHEMA
  );

  const parsed = parseJsonObject(raw);
  return {
    headline: String(parsed.headline ?? 'Quick check').trim().slice(0, 90),
    summary: String(parsed.summary ?? '').trim().slice(0, 320),
    estimatedRepairCostNpr:
      typeof parsed.estimatedRepairCostNpr === 'string' && parsed.estimatedRepairCostNpr.trim()
        ? parsed.estimatedRepairCostNpr.trim().slice(0, 60)
        : null,
    bullets: Array.isArray(parsed.bullets)
      ? parsed.bullets.map((b) => String(b).trim()).filter(Boolean).slice(0, 4)
      : [],
    caution:
      typeof parsed.caution === 'string' && parsed.caution.trim()
        ? parsed.caution.trim().slice(0, 220)
        : null,
  };
}

export async function parseSmartSearch(params: {
  query: string;
  lang: Language;
}): Promise<AISmartSearchResult> {
  const { query, lang } = params;
  const systemInstruction = `You convert natural English or Nepali search queries into structured marketplace filters for Second Life Nepal.
Available sections: "all", "hazardous", "electronics_parts", "animal_feed".
Available cities: ${NEPAL_CITIES.join(', ')} (or "all" if none mentioned).
Available priceRange: "all", "under500", "under2000", "above2000".
Put only a concise 1-2 word item keyword in "q" (e.g., "fan", "battery", "paint", "phone", "laptop", "cooker", "biscuits", or "" if broad).
Write "explanation" in ${lang === 'ne' ? 'simple Nepali' : 'simple English'} (max 10 words).`;

  const raw = await callJsonTextAI(
    systemInstruction,
    `User search query: "${query.slice(0, 160)}"`,
    SMART_SEARCH_JSON_SCHEMA
  );

  const parsed = parseJsonObject(raw);
  const validSections: MainSection[] = ['all', 'hazardous', 'electronics_parts', 'animal_feed'];
  const rawSection = String(parsed.section ?? 'all') as MainSection;
  const section: MainSection = validSections.includes(rawSection) ? rawSection : 'all';

  const rawCity = String(parsed.city ?? 'all').trim();
  const matchedCity =
    NEPAL_CITIES.find((c) => c.toLowerCase() === rawCity.toLowerCase()) ?? 'all';

  const validRanges = ['all', 'under500', 'under2000', 'above2000'] as const;
  const rawRange = String(parsed.priceRange ?? 'all');
  const priceRange = validRanges.includes(rawRange as (typeof validRanges)[number])
    ? (rawRange as AISmartSearchResult['priceRange'])
    : 'all';

  return {
    q: typeof parsed.q === 'string' ? parsed.q.trim().slice(0, 40) : '',
    section,
    city: matchedCity,
    priceRange,
    partsOnly: Boolean(parsed.partsOnly),
    explanation: String(parsed.explanation ?? 'Filters applied').trim().slice(0, 80),
  };
}

export async function composePickupMessage(params: {
  listingTitle: string;
  sellerName: string;
  buyerName: string;
  city: string;
  area?: string;
  finalPriceNpr: number;
  pickupNote: string;
  lang: Language;
}): Promise<AIPickupMessageResult> {
  const { listingTitle, sellerName, buyerName, city, area, finalPriceNpr, pickupNote, lang } = params;
  const languageLabel = lang === 'ne' ? 'polite everyday Nepali (Devanagari script)' : 'polite everyday English used in Nepal';

  const systemInstruction = `Write a short, friendly SMS/WhatsApp message (max 240 characters) in ${languageLabel} from a buyer to a seller in Nepal confirming cash-on-pickup. No hashtags, no fluff.`;
  const prompt = `Buyer: ${buyerName}\nSeller: ${sellerName}\nItem: ${listingTitle}\nAgreed cash price: Rs ${finalPriceNpr}\nLocation: ${city}${area ? `, ${area}` : ''}\nPickup note: ${pickupNote}`;

  const raw = await callJsonTextAI(systemInstruction, prompt, PICKUP_MESSAGE_JSON_SCHEMA);
  const parsed = parseJsonObject(raw);
  return {
    message: String(parsed.message ?? '').trim().slice(0, 320),
  };
}
