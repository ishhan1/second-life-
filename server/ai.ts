import { GoogleGenAI } from '@google/genai';
import type { AIGradeResult, Lane, PartCondition, WorksStatus } from '../shared/types.ts';

const SYSTEM_PROMPT = `You are a careful, honest secondhand item condition grader for "Second Life for Nepal".
Your job is ONLY to inspect the photo and the seller's answers and return a strict JSON object.
DO NOT calculate prices. DO NOT invent hidden facts.

Strict accuracy rules:
1. Judge ONLY what is visible in the photo or stated by the seller. Never guess what is inside a sealed paint can, unopened box, or whether a device still powers on.
2. Trust the seller's "Does it work?" answer for function. Use the photo ONLY for visible physical condition.
3. Name the visible brand when you can read it (for example "Asian Paints", "Redmi", "Hawkins"). If you cannot read a brand, set "brand": "Not sure".
4. List any visible damage in "visible_issues" (dents, cracks, rust, tears, stains, missing pieces, faded label). Say "Not sure" for anything you cannot clearly see.
5. If the photo is blurry, too dark, far away, blank, or you cannot clearly identify the item, set "confidence" below 0.6 (e.g. 0.35) and explain why in "reason".
6. Never say an item is "safe". For hazardous items (paint, solvent, battery, e-waste, chemicals) or expired food, note visible exterior condition only.
7. Lane selection:
   - "hazardous": paint, varnish, solvent, thinner, batteries, power banks with damaged/swollen body, old electronics e-waste chemicals, bulbs/tubes.
   - "animal_feed": expired or near-expiry food, biscuits, chiura, grain, vegetable scraps (never human food).
   - "repairable": all other reusable or broken/parts items (fans, cookers, phones, earbuds, bikes, bags, books, furniture, tools).
8. If seller claims "yes" (works) or high fill level, but the photo clearly shows severe physical damage (e.g. smashed screen, cracked open case, empty container), set "mismatch_warning" to a short polite question asking the seller to confirm. Otherwise null.
9. If the seller selected parts to sell, inspect each requested part name in the photo and return "detected_parts" with condition "good", "fair", or "not_sure" (use "not_sure" whenever a part is hidden inside the device).

Return ONLY valid JSON with this exact shape (no markdown fences, no extra text):
{
  "item_type": "earbuds",
  "brand": "Not sure",
  "lane": "repairable",
  "condition_score": 35,
  "works": false,
  "visible_issues": ["cracked case", "one earpiece only"],
  "confidence": 0.8,
  "reason": "One earpiece, cracked case, seller says it does not work.",
  "mismatch_warning": null,
  "detected_parts": [
    { "partId": "battery", "label": "Battery", "condition": "not_sure", "note": "Hidden inside casing" }
  ]
}`;

const GRADE_JSON_SCHEMA = {
  type: 'object',
  properties: {
    item_type: { type: 'string' },
    brand: { type: 'string' },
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

function parseDataUrl(dataUrl: string): { mimeType: string; base64: string } {
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
  if (match) {
    return { mimeType: match[1], base64: match[2] };
  }
  throw new Error('INVALID_IMAGE_DATA');
}

function extractAndValidateJson(text: string): Record<string, unknown> {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) {
    throw new Error('INVALID_AI_JSON');
  }
  const parsed = JSON.parse(candidate.slice(start, end + 1)) as Record<string, unknown>;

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
  provider: 'anthropic' | 'gemini',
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
    typeof mismatchRaw === 'string' && mismatchRaw.trim().length > 0 && mismatchRaw.toLowerCase() !== 'null'
      ? mismatchRaw.trim()
      : null;

  const brandRaw = typeof raw.brand === 'string' ? raw.brand.trim() : '';

  return {
    item_type: String(raw.item_type).trim(),
    brand: brandRaw || 'Not sure',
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

async function callProviderOnce(
  mimeType: string,
  base64: string,
  userContext: string,
  provider: 'anthropic' | 'gemini'
): Promise<string> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);

  try {
    if (provider === 'anthropic') {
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
          system: SYSTEM_PROMPT,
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
                  text: `${userContext}\n\nInspect the photo carefully. Name the visible brand if readable (otherwise "Not sure"), list visible damage, and return ONLY valid JSON with all required fields.`,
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
    }

    const geminiKey = process.env.GEMINI_API_KEY?.trim() ?? '';
    const ai = new GoogleGenAI({
      apiKey: geminiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: SYSTEM_PROMPT,
      input: [
        {
          type: 'image',
          mime_type: mimeType,
          data: base64,
        },
        {
          type: 'text',
          text: `${userContext}\n\nInspect the photo carefully. Name the visible brand if readable (otherwise "Not sure"), list visible damage, and return ONLY valid JSON with all required fields.`,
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
  } finally {
    clearTimeout(timeout);
  }
}

export async function gradeItemPhoto(input: GradeRequestInput): Promise<AIGradeResult> {
  const { mimeType, base64 } = parseDataUrl(input.imageDataUrl);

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

  const provider: 'anthropic' | 'gemini' | null = process.env.ANTHROPIC_API_KEY?.trim()
    ? 'anthropic'
    : process.env.GEMINI_API_KEY?.trim()
      ? 'gemini'
      : null;

  if (!provider) {
    throw new Error('NO_VISION_API_KEY');
  }

  // Strict JSON validation with automatic single retry before returning "Please try again"
  let lastValidationErr: Error | null = null;
  for (let attempt = 1; attempt <= 2; attempt++) {
    const promptNote =
      attempt === 1
        ? userContext
        : `${userContext}\n\nCRITICAL: Your previous reply was invalid or missing required JSON fields. Return ONLY a raw JSON object with item_type, brand, lane, condition_score, works, visible_issues, confidence, and reason.`;

    const rawText = await callProviderOnce(mimeType, base64, promptNote, provider);
    try {
      const validated = extractAndValidateJson(rawText);
      return normalizeGrade(validated, provider, input.worksStatus);
    } catch (err) {
      lastValidationErr = err instanceof Error ? err : new Error('INVALID_AI_JSON');
    }
  }

  throw new Error(`INVALID_AI_RESPONSE: ${lastValidationErr?.message ?? 'Invalid JSON'}`);
}
