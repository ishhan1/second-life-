import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  Check,
  Loader2,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  CATEGORIES,
  formatNPR,
  MARKET_PRICE_PRESETS,
  NEPAL_CITIES,
  PARTS_PRICES_NPR,
  PROBLEM_TAGS,
} from '../../shared/catalog.ts';
import { t } from '../../shared/i18n.ts';
import type {
  AIGradeResult,
  CategoryId,
  Language,
  Listing,
  PartCondition,
  PriceResult,
  WorksStatus,
} from '../../shared/types.ts';

interface SellFlowProps {
  lang: Language;
  onCancel: () => void;
  onPublished: (listing: Listing, bonusCredits: number) => void;
}

type SellStep = 'camera' | 'works' | 'details' | 'date' | 'result';

function compressImageToDataUrl(source: HTMLVideoElement | HTMLImageElement, maxLongSide = 1024): string {
  const w = source instanceof HTMLVideoElement ? source.videoWidth : source.naturalWidth;
  const h = source instanceof HTMLVideoElement ? source.videoHeight : source.naturalHeight;
  const longSide = Math.max(w, h);
  const scale = longSide > maxLongSide ? maxLongSide / longSide : 1;
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w * scale));
  canvas.height = Math.max(1, Math.round(h * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.78);
}

export function SellFlow({ lang, onCancel, onPublished }: SellFlowProps) {
  const labels = t(lang);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  const [step, setStep] = useState<SellStep>('camera');
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraState, setCameraState] = useState<'starting' | 'ready' | 'unavailable'>('starting');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);

  // Seller answers (1 quick question per screen)
  const [worksStatus, setWorksStatus] = useState<WorksStatus>('yes');
  const [sellAsParts, setSellAsParts] = useState(false);
  const [selectedPartIds, setSelectedPartIds] = useState<string[]>(['battery', 'speaker', 'camera']);
  const [problemTag, setProblemTag] = useState<string>('');
  const [originalPriceNpr, setOriginalPriceNpr] = useState<string>('');
  const [fillPercent, setFillPercent] = useState<number>(100);
  const [purchaseDate, setPurchaseDate] = useState<string>(() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() - 1);
    return d.toISOString().slice(0, 10);
  });
  const [expiryDate, setExpiryDate] = useState<string>('');
  const [city, setCity] = useState<string>('Kathmandu');
  const [itemTitle, setItemTitle] = useState<string>('');
  const [category, setCategory] = useState<CategoryId>('electronics');
  const [sellerName, setSellerName] = useState<string>('');
  const [sellerPhone, setSellerPhone] = useState<string>('');

  // AI grading & price result
  const [grading, setGrading] = useState(false);
  const [gradeError, setGradeError] = useState<string | null>(null);
  const [grade, setGrade] = useState<AIGradeResult | null>(null);
  const [price, setPrice] = useState<PriceResult | null>(null);
  const [adjustedPrice, setAdjustedPrice] = useState<number>(50);
  const [mismatchConfirmed, setMismatchConfirmed] = useState(false);
  const [publishing, setPublishing] = useState(false);

  function stopCamera() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
  }

  async function startCamera() {
    stopCamera();
    setCameraState('starting');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraState('unavailable');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: facingMode } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => undefined);
      }
      setCameraState('ready');
    } catch {
      setCameraState('unavailable');
    }
  }

  useEffect(() => {
    if (step === 'camera' && !photoDataUrl) {
      startCamera();
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, photoDataUrl, facingMode]);

  function handleCaptureLive() {
    if (!videoRef.current || cameraState !== 'ready') return;
    const dataUrl = compressImageToDataUrl(videoRef.current);
    if (dataUrl) {
      navigator.vibrate?.(15);
      setPhotoDataUrl(dataUrl);
      stopCamera();
      setGradeError(null);
      setGrade(null);
      setPrice(null);
      setStep('works');
    }
  }

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const compressed = compressImageToDataUrl(img);
        if (compressed) {
          setPhotoDataUrl(compressed);
          stopCamera();
          setGradeError(null);
          setGrade(null);
          setPrice(null);
          setStep('works');
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  }

  function handleRetake() {
    setPhotoDataUrl(null);
    setGrade(null);
    setPrice(null);
    setGradeError(null);
    setMismatchConfirmed(false);
    setStep('camera');
  }

  function togglePart(id: string) {
    setSelectedPartIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  async function runAIGrade() {
    if (!photoDataUrl) return;
    setGrading(true);
    setGradeError(null);
    setMismatchConfirmed(false);
    setStep('result');

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 30000);
      let res: Response;
      try {
        res = await fetch('/api/analyze', {
          method: 'POST',
          signal: controller.signal,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageDataUrl: photoDataUrl,
            worksStatus,
            fillPercent,
            purchaseDate,
            expiryDate: expiryDate || undefined,
            problemTag: problemTag || undefined,
            originalPriceNpr: Number(originalPriceNpr) > 0 ? Number(originalPriceNpr) : undefined,
            sellAsParts: worksStatus === 'no' && sellAsParts,
            selectedParts:
              worksStatus === 'no' && sellAsParts
                ? selectedPartIds.map((partId) => ({ partId, condition: 'good' as PartCondition }))
                : [],
            sellerHint: itemTitle.trim() || undefined,
          }),
        });
      } finally {
        clearTimeout(timeout);
      }

      const data = await res.json();
      if (!res.ok) {
        setGradeError(data.error || 'Please try again. Could not analyze photo.');
        return;
      }

      setGrade(data.grade);
      if (data.grade?.needs_retake || data.grade?.confidence < 0.6) {
        setGradeError(data.error || 'Please retake the photo. It looks unclear.');
        setPrice(null);
        return;
      }

      setPrice(data.price);
      setAdjustedPrice(data.price.suggestedPriceNpr);
      if (!itemTitle.trim()) {
        if (lang === 'ne' && data.grade?.title_ne) {
          setItemTitle(data.grade.title_ne);
        } else if (data.grade?.title_en) {
          setItemTitle(data.grade.title_en);
        } else if (data.grade?.item_type) {
          const prettyType = data.grade.item_type
            .replace(/_/g, ' ')
            .replace(/\b\w/g, (c: string) => c.toUpperCase());
          const brandPrefix =
            data.grade.brand && data.grade.brand.toLowerCase() !== 'not sure'
              ? `${data.grade.brand} `
              : '';
          setItemTitle(`${brandPrefix}${prettyType}`);
        }
      }
      if (data.grade?.estimated_category) {
        setCategory(data.grade.estimated_category);
      } else if (data.grade?.lane === 'animal_feed') {
        setCategory('farm_feed');
      } else if (data.grade?.lane === 'hazardous') {
        setCategory(
          data.grade.item_type.includes('paint') || data.grade.item_type.includes('solvent')
            ? 'tools_building'
            : 'electronics'
        );
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        setGradeError('Internet looks slow or AI did not answer in time. Please try again.');
      } else {
        setGradeError('Please try again. Check your internet connection and retry.');
      }
    } finally {
      setGrading(false);
    }
  }

  async function handlePublish() {
    if (!grade || !price || !photoDataUrl || grade.confidence < 0.6) return;
    if (grade.mismatch_warning && !mismatchConfirmed) return;

    setPublishing(true);
    setGradeError(null);
    try {
      const res = await fetch('/api/listings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: itemTitle.trim() || grade.title_en || grade.item_type,
          nepaliName: grade.title_ne || '',
          itemType: grade.item_type,
          category,
          lane: grade.lane,
          city,
          imageUrl: photoDataUrl,
          originalPriceNpr: price.originalPriceUsedNpr,
          priceNpr: adjustedPrice,
          conditionScore: grade.condition_score,
          worksStatus,
          fillPercent,
          purchaseDate,
          expiryDate: expiryDate || null,
          problemTag: problemTag || null,
          isPartsListing: price.isParts,
          selectedParts: price.partsBreakdown.map((p) => ({
            partId: p.partId,
            condition: p.condition,
            aiNote: p.aiNote,
          })),
          aiIssues: grade.visible_issues,
          aiConfidence: grade.confidence,
          aiReason: grade.reason,
          sellerName: sellerName.trim() || 'Local Seller',
          sellerPhone: sellerPhone.trim() || '9841000000',
          pickupNote: `Pick up in ${city}. Pay in cash on pick-up.`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setGradeError(data.error || 'Could not publish item.');
        return;
      }
      navigator.vibrate?.(25);
      onPublished(data.listing, data.sellerBonusEarned ?? 5);
    } catch {
      setGradeError('Network error while publishing. Please try again.');
    } finally {
      setPublishing(false);
    }
  }

  const stepIndex =
    step === 'camera' ? 1 : step === 'works' ? 2 : step === 'details' ? 3 : step === 'date' ? 4 : 5;

  return (
    <div className="mx-auto max-w-xl px-4 pb-28 pt-3">
      {/* Top progress bar */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            if (step === 'camera') onCancel();
            else if (step === 'works') handleRetake();
            else if (step === 'details') setStep('works');
            else if (step === 'date') setStep('details');
            else setStep('date');
          }}
          className="inline-flex min-h-[42px] items-center gap-1 rounded-xl bg-[#f3f6f3] px-3 text-sm font-semibold text-[#142018]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{step === 'camera' ? labels.cancel : labels.back}</span>
        </button>

        <span className="text-xs font-semibold text-[#5b695f] tabular-nums">
          Step {stepIndex} / 5
        </span>
      </div>

      <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#e6ece7]">
        <div
          className="h-full rounded-full bg-green-700 transition-all duration-200"
          style={{ width: `${(stepIndex / 5) * 100}%` }}
        />
      </div>

      {/* STEP 1: LIVE CAMERA */}
      {step === 'camera' && (
        <div className="mt-5">
          <h1 className="text-2xl font-bold text-[#142018]">{labels.openCamera}</h1>
          <p className="mt-1 text-sm text-[#526056]">
            Keep the item bright and centered. No blurry shots.
          </p>

          <div className="relative mt-4 aspect-[4/3] w-full overflow-hidden rounded-3xl bg-[#142018]">
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              className={`h-full w-full object-cover ${cameraState === 'ready' ? 'opacity-100' : 'opacity-0'} ${facingMode === 'user' ? '-scale-x-100' : ''}`}
            />

            {/* Subtle framing corners for easier phone alignment */}
            {cameraState === 'ready' && (
              <>
                <div className="pointer-events-none absolute inset-6 border border-white/25 rounded-2xl" />
                <button
                  type="button"
                  onClick={() => setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))}
                  aria-label={labels.flipCamera}
                  className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm active:scale-95"
                >
                  <RefreshCw className="h-5 w-5" />
                </button>
              </>
            )}

            {cameraState === 'starting' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-white">
                <Loader2 className="h-7 w-7 animate-spin" />
                <p className="text-sm font-medium">Opening phone camera...</p>
              </div>
            )}

            {cameraState === 'unavailable' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center text-white">
                <Camera className="h-10 w-10 text-green-300" />
                <p className="text-sm font-medium">
                  Camera not available here. Use your phone camera or choose a photo below.
                </p>
              </div>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFileUpload}
            className="hidden"
          />
          <input
            ref={galleryInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileUpload}
            className="hidden"
          />

          <div className="mt-5 space-y-2.5">
            {cameraState === 'ready' ? (
              <button
                type="button"
                onClick={handleCaptureLive}
                className="flex min-h-[56px] w-full items-center justify-center gap-2.5 rounded-2xl bg-green-700 text-base font-bold text-white shadow-md hover:bg-green-800 active:scale-[0.97]"
              >
                <Camera className="h-5 w-5" />
                <span>{labels.takePhoto}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex min-h-[56px] w-full items-center justify-center gap-2.5 rounded-2xl bg-green-700 text-base font-bold text-white shadow-md hover:bg-green-800 active:scale-[0.97]"
              >
                <Camera className="h-5 w-5" />
                <span>{labels.takePhoto}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => galleryInputRef.current?.click()}
              className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-[#f2f5f2] text-sm font-semibold text-[#142018] transition hover:bg-[#e7ece8] active:scale-[0.98]"
            >
              <Upload className="h-4.5 w-4.5" />
              <span>{labels.galleryPhoto}</span>
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: DOES IT WORK? + PARTS OPTION */}
      {step === 'works' && (
        <div className="mt-5">
          {photoDataUrl && (
            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl bg-[#eef2ee]">
              <img src={photoDataUrl} alt="Captured item" className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={handleRetake}
                className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-xl bg-black/65 px-3 py-1.5 text-xs font-semibold text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{labels.retakePhoto}</span>
              </button>
            </div>
          )}

          <h1 className="mt-5 text-2xl font-bold text-[#142018]">{labels.doesItWork}</h1>

          <div className="mt-4 grid grid-cols-3 gap-2.5">
            {([
              { id: 'yes', label: labels.yes },
              { id: 'partly', label: labels.partly },
              { id: 'no', label: labels.no },
            ] as const).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setWorksStatus(opt.id);
                  if (opt.id !== 'no') setSellAsParts(false);
                }}
                className={`min-h-[58px] rounded-2xl text-base font-bold transition ${
                  worksStatus === opt.id
                    ? 'bg-green-700 text-white'
                    : 'bg-[#f2f5f2] text-[#142018] hover:bg-[#e7ece8]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {worksStatus === 'partly' && (
            <div className="mt-5">
              <p className="text-sm font-semibold text-[#142018]">{labels.problemTag}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {PROBLEM_TAGS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setProblemTag(tag)}
                    className={`min-h-[40px] rounded-xl px-3 text-xs font-semibold transition ${
                      problemTag === tag
                        ? 'bg-[#142018] text-white'
                        : 'bg-[#f2f5f2] text-[#334237] hover:bg-[#e7ece8]'
                    }`}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>
          )}

          {worksStatus === 'no' && (
            <div className="mt-5 space-y-4">
              <p className="text-sm font-semibold text-[#142018]">{labels.wholeOrParts}</p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setSellAsParts(false)}
                  className={`min-h-[52px] rounded-2xl px-3 text-sm font-bold transition ${
                    !sellAsParts ? 'bg-[#142018] text-white' : 'bg-[#f2f5f2] text-[#142018]'
                  }`}
                >
                  {labels.sellWhole}
                </button>
                <button
                  type="button"
                  onClick={() => setSellAsParts(true)}
                  className={`min-h-[52px] rounded-2xl px-3 text-sm font-bold transition ${
                    sellAsParts ? 'bg-[#142018] text-white' : 'bg-[#f2f5f2] text-[#142018]'
                  }`}
                >
                  {labels.sellParts}
                </button>
              </div>

              {sellAsParts && (
                <div>
                  <p className="text-xs font-semibold text-[#526056]">{labels.pickWorkingParts}</p>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {PARTS_PRICES_NPR.map((part) => {
                      const checked = selectedPartIds.includes(part.id);
                      return (
                        <button
                          key={part.id}
                          type="button"
                          onClick={() => togglePart(part.id)}
                          className={`flex min-h-[46px] items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold transition ${
                            checked
                              ? 'bg-[#f0fdf4] text-green-900 ring-1 ring-green-700'
                              : 'bg-[#f5f7f5] text-[#3f4d43]'
                          }`}
                        >
                          <span className="truncate">{part.label.split('/')[0].trim()}</span>
                          {checked && <Check className="h-4 w-4 shrink-0 text-green-700" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => setStep('details')}
            className="mt-6 min-h-[52px] w-full rounded-2xl bg-green-700 text-base font-bold text-white hover:bg-green-800"
          >
            {labels.next}
          </button>
        </div>
      )}

      {/* STEP 3: ORIGINAL PRICE & AMOUNT LEFT */}
      {step === 'details' && (
        <div className="mt-5 space-y-5">
          <div>
            <h1 className="text-2xl font-bold text-[#142018]">{labels.originalPrice}</h1>
            <p className="mt-1 text-sm text-[#526056]">
              Enter what it cost new, or pick a typical Nepali market price.
            </p>
            <input
              type="number"
              inputMode="numeric"
              min="50"
              value={originalPriceNpr}
              onChange={(e) => setOriginalPriceNpr(e.target.value)}
              placeholder="e.g. 4000"
              className="mt-3 min-h-[54px] w-full rounded-2xl border border-[#d1dad3] bg-white px-4 text-xl font-bold text-[#142018] tabular-nums focus:border-green-700 focus:outline-none"
            />
            <div className="mt-3 flex flex-wrap gap-2">
              {MARKET_PRICE_PRESETS.slice(0, 8).map((preset) => (
                <button
                  key={preset.itemType}
                  type="button"
                  onClick={() => {
                    setOriginalPriceNpr(String(preset.typicalNpr));
                    setCategory(preset.category);
                    if (!itemTitle) setItemTitle(preset.label);
                  }}
                  className="min-h-[38px] rounded-xl bg-[#f3f6f3] px-3 text-xs font-semibold text-[#1e2d23] hover:bg-[#e5ece6]"
                >
                  {preset.label.split('(')[0].trim()} · {formatNPR(preset.typicalNpr)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="fillRange" className="text-base font-bold text-[#142018]">
                {labels.amountLeft}
              </label>
              <span className="text-lg font-bold text-green-700 tabular-nums">{fillPercent}%</span>
            </div>
            <input
              id="fillRange"
              type="range"
              min="10"
              max="100"
              step="5"
              value={fillPercent}
              onChange={(e) => setFillPercent(Number(e.target.value))}
              className="mt-2 w-full accent-green-700"
            />
            <div className="mt-2 grid grid-cols-4 gap-2">
              {[25, 50, 75, 100].map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setFillPercent(v)}
                  className={`min-h-[40px] rounded-xl text-xs font-bold tabular-nums ${
                    fillPercent === v ? 'bg-[#142018] text-white' : 'bg-[#f2f5f2] text-[#334237]'
                  }`}
                >
                  {v}%
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setStep('date')}
            className="min-h-[52px] w-full rounded-2xl bg-green-700 text-base font-bold text-white hover:bg-green-800"
          >
            {labels.next}
          </button>
        </div>
      )}

      {/* STEP 4: PURCHASE DATE, CITY & GRADE */}
      {step === 'date' && (
        <div className="mt-5 space-y-4">
          <h1 className="text-2xl font-bold text-[#142018]">Almost ready</h1>

          <div>
            <label className="mb-1 block text-sm font-semibold text-[#142018]">
              {labels.purchaseDate}
            </label>
            <input
              type="date"
              value={purchaseDate}
              onChange={(e) => setPurchaseDate(e.target.value)}
              className="min-h-[48px] w-full rounded-xl border border-[#d1dad3] px-3.5 text-[15px] text-[#142018]"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-semibold text-[#142018]">
              {labels.expiryDate} <span className="font-normal text-[#647368]">(optional)</span>
            </label>
            <input
              type="date"
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
              className="min-h-[48px] w-full rounded-xl border border-[#d1dad3] px-3.5 text-[15px] text-[#142018]"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-semibold text-[#142018]">
              {labels.cityLabel}
            </label>
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="min-h-[48px] w-full rounded-xl border border-[#d1dad3] bg-white px-3.5 text-[15px] text-[#142018]"
            >
              {NEPAL_CITIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-semibold text-[#142018]">
              {labels.itemTitle} <span className="font-normal text-[#647368]">(optional)</span>
            </label>
            <input
              type="text"
              value={itemTitle}
              onChange={(e) => setItemTitle(e.target.value)}
              placeholder="e.g. Wall paint bucket, Table fan"
              className="min-h-[48px] w-full rounded-xl border border-[#d1dad3] px-3.5 text-[15px] text-[#142018]"
            />
          </div>

          <button
            type="button"
            onClick={runAIGrade}
            className="mt-2 min-h-[54px] w-full rounded-2xl bg-green-700 text-base font-bold text-white hover:bg-green-800 active:scale-[0.98]"
          >
            {labels.analyzeItem}
          </button>
        </div>
      )}

      {/* STEP 5: AI RESULT & PUBLISH */}
      {step === 'result' && (
        <div className="mt-5">
          {grading ? (
            <div className="rounded-3xl bg-[#f5f7f5] px-6 py-14 text-center">
              <Loader2 className="mx-auto h-10 w-10 animate-spin text-green-700" />
              <p className="mt-4 text-base font-semibold text-[#142018]">{labels.gradingLoading}</p>
              <p className="mt-1 text-xs text-[#5b695f]">
                Grading visible condition and calculating fair Rs price.
              </p>
            </div>
          ) : gradeError || !grade || !price ? (
            <div className="rounded-3xl bg-[#fff4ec] p-6 text-center">
              <AlertTriangle className="mx-auto h-10 w-10 text-[#c2410c]" />
              <h2 className="mt-3 text-lg font-bold text-[#9a3412]">
                {grade && grade.confidence < 0.6 ? 'Please retake the photo' : 'Please try again'}
              </h2>
              <p className="mt-2 text-sm text-[#7c2d12]">
                {gradeError || 'The photo was unclear. Take a brighter, closer photo and try again.'}
              </p>
              {grade && grade.confidence < 0.6 && (
                <p className="mt-2 text-xs text-[#9a3412] tabular-nums">
                  Confidence: {Math.round(grade.confidence * 100)}% (minimum 60% required)
                </p>
              )}
              <div className="mt-5 space-y-2.5">
                {!(grade && grade.confidence < 0.6) && (
                  <button
                    type="button"
                    onClick={runAIGrade}
                    className="min-h-[50px] w-full rounded-2xl bg-green-700 text-base font-bold text-white hover:bg-green-800"
                  >
                    Try again
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleRetake}
                  className={`min-h-[50px] w-full rounded-2xl text-base font-bold ${
                    grade && grade.confidence < 0.6
                      ? 'bg-[#c2410c] text-white hover:bg-[#9a3412]'
                      : 'bg-white text-[#9a3412] hover:bg-[#ffe8d9]'
                  }`}
                >
                  {labels.retakePhoto}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {photoDataUrl && (
                <div className="aspect-[16/9] w-full overflow-hidden rounded-2xl bg-[#eef2ee]">
                  <img src={photoDataUrl} alt="Item preview" className="h-full w-full object-cover" />
                </div>
              )}

              {/* Lane & Score summary */}
              <div className="rounded-3xl bg-[#f5f7f5] p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#526056]">
                    {grade.brand && grade.brand.toLowerCase() !== 'not sure'
                      ? `${grade.brand} · ${grade.item_type}`
                      : `Detected: ${grade.item_type}`}
                  </span>
                  {grade.lane === 'hazardous' ? (
                    <span className="inline-flex items-center gap-1 rounded-lg bg-[#c2410c] px-2.5 py-1 text-xs font-bold text-white">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      {labels.hazardous}
                    </span>
                  ) : grade.lane === 'animal_feed' ? (
                    <span className="rounded-lg bg-[#3f6212] px-2.5 py-1 text-xs font-bold text-white">
                      {labels.animalFeed}
                    </span>
                  ) : (
                    <span className="rounded-lg bg-green-700 px-2.5 py-1 text-xs font-bold text-white">
                      {price.isParts ? labels.partsOnly : labels.repairable}
                    </span>
                  )}
                </div>

                <p className="mt-3 text-4xl font-bold tracking-tight text-[#142018] tabular-nums">
                  {formatNPR(adjustedPrice)}
                </p>
                <p className="mt-1.5 text-sm font-medium text-[#223328]">{price.reason}</p>

                <div className="mt-4">
                  <div className="flex justify-between text-xs font-semibold text-[#47554b]">
                    <span>Condition score</span>
                    <span className="tabular-nums">{grade.condition_score} / 100</span>
                  </div>
                  <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-[#dce3de]">
                    <div
                      className="h-full rounded-full bg-green-700"
                      style={{ width: `${grade.condition_score}%` }}
                    />
                  </div>
                  <p className="mt-2 text-xs text-[#5b695f]">{grade.reason}</p>
                </div>

                {/* Extra Gemini AI insights (repairability + practical tip) */}
                {(grade.repair_feasibility || grade.safety_tip || grade.estimated_original_price_npr) && (
                  <div className="mt-3.5 space-y-1.5 border-t border-[#e0e6e1] pt-3 text-xs text-[#3f4d43]">
                    {grade.repair_feasibility && (
                      <p className="flex items-center gap-1.5 font-semibold text-[#142018]">
                        <Sparkles className="h-3.5 w-3.5 text-green-700 shrink-0" />
                        <span>
                          {grade.repair_feasibility === 'easy'
                            ? 'Easy to reuse or fix'
                            : grade.repair_feasibility === 'moderate'
                              ? 'Worth fixing at a local repair shop'
                              : grade.repair_feasibility === 'parts_only'
                                ? 'Best suited for spare parts'
                                : 'Best routed to safe disposal / recycler'}
                        </span>
                      </p>
                    )}
                    {grade.safety_tip && <p>{grade.safety_tip}</p>}
                    {grade.estimated_original_price_npr && !originalPriceNpr && (
                      <p className="text-[#5b695f] tabular-nums">
                        Estimated new price in Nepal: {formatNPR(grade.estimated_original_price_npr)}
                      </p>
                    )}
                  </div>
                )}

                {/* Seller price adjustment within ±20% and respecting caps */}
                {price.maxAllowedNpr > price.minAllowedNpr && (
                  <div className="mt-4 border-t border-[#e0e6e1] pt-3">
                    <div className="flex items-center justify-between text-xs font-semibold text-[#47554b]">
                      <span>{labels.changePrice}</span>
                      <span className="tabular-nums">
                        {formatNPR(price.minAllowedNpr)} – {formatNPR(price.maxAllowedNpr)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={price.minAllowedNpr}
                      max={price.maxAllowedNpr}
                      step={5}
                      value={adjustedPrice}
                      onChange={(e) => setAdjustedPrice(Number(e.target.value))}
                      className="mt-2 w-full accent-green-700"
                    />
                  </div>
                )}
              </div>

              {/* Mismatch check warning */}
              {grade.mismatch_warning && (
                <div className="rounded-2xl bg-[#fff8eb] p-4 text-sm text-[#92400e]">
                  <p className="font-semibold">Please check your answer</p>
                  <p className="mt-1">{grade.mismatch_warning}</p>
                  <label className="mt-3 flex items-center gap-2 font-medium">
                    <input
                      type="checkbox"
                      checked={mismatchConfirmed}
                      onChange={(e) => setMismatchConfirmed(e.target.checked)}
                      className="h-4 w-4 accent-amber-700"
                    />
                    <span>I confirm my answers are accurate</span>
                  </label>
                </div>
              )}

              {/* Lane disclaimers */}
              {grade.lane === 'hazardous' && (
                <div className="flex items-start gap-2 rounded-2xl bg-[#fff4ec] p-3.5 text-xs font-medium text-[#9a3412]">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{labels.hazardNotice}</span>
                </div>
              )}
              {grade.lane === 'animal_feed' && (
                <div className="rounded-2xl bg-[#f4f7ee] p-3.5 text-xs font-medium text-[#365314]">
                  {labels.feedNotice}
                </div>
              )}

              {/* Optional Seller details for buyer pickup */}
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={sellerName}
                  onChange={(e) => setSellerName(e.target.value)}
                  placeholder="Your name"
                  className="min-h-[44px] rounded-xl border border-[#d1dad3] px-3 text-sm"
                />
                <input
                  type="tel"
                  value={sellerPhone}
                  onChange={(e) => setSellerPhone(e.target.value)}
                  placeholder="Phone (98...)"
                  className="min-h-[44px] rounded-xl border border-[#d1dad3] px-3 text-sm tabular-nums"
                />
              </div>

              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as CategoryId)}
                aria-label="Category"
                className="min-h-[44px] w-full rounded-xl border border-[#d1dad3] bg-white px-3 text-sm text-[#142018]"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>{c.en}</option>
                ))}
              </select>

              <button
                type="button"
                disabled={publishing || (Boolean(grade.mismatch_warning) && !mismatchConfirmed)}
                onClick={handlePublish}
                className="min-h-[54px] w-full rounded-2xl bg-green-700 text-base font-bold text-white shadow-md hover:bg-green-800 active:scale-[0.98] disabled:opacity-50"
              >
                {publishing ? 'Publishing...' : labels.publish}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
