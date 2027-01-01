export type Lane = 'hazardous' | 'repairable' | 'animal_feed';

export type MainSection = 'hazardous' | 'electronics_parts' | 'animal_feed' | 'all';

export type WorksStatus = 'yes' | 'partly' | 'no';

export type PartCondition = 'good' | 'fair' | 'not_sure';

export type Language = 'en' | 'ne';

export type CategoryId =
  | 'electronics'
  | 'home_appliances'
  | 'kitchen'
  | 'furniture'
  | 'clothes_bags'
  | 'tools_building'
  | 'vehicles_bikes'
  | 'books_study'
  | 'farm_feed';

export interface SelectedPart {
  partId: string;
  label: string;
  condition: PartCondition;
  basePriceNpr: number;
  calculatedPriceNpr: number;
  aiNote?: string;
}

export type RepairFeasibility = 'easy' | 'moderate' | 'parts_only' | 'dispose';

export interface AIGradeResult {
  item_type: string;
  brand?: string;
  title_en?: string;
  title_ne?: string;
  estimated_category?: CategoryId;
  estimated_original_price_npr?: number;
  safety_tip?: string;
  repair_feasibility?: RepairFeasibility;
  lane: Lane;
  condition_score: number;
  works: boolean;
  visible_issues: string[];
  confidence: number;
  reason: string;
  detected_parts?: Array<{
    partId: string;
    label: string;
    condition: PartCondition;
    note?: string;
  }>;
  mismatch_warning?: string | null;
  needs_retake?: boolean;
  provider?: 'gemini' | 'anthropic';
}

export interface AIItemAdviceResult {
  headline: string;
  summary: string;
  estimatedRepairCostNpr?: string | null;
  bullets: string[];
  caution?: string | null;
}

export interface AISmartSearchResult {
  q: string;
  section: MainSection;
  city: string;
  priceRange: 'all' | 'under500' | 'under2000' | 'above2000';
  partsOnly: boolean;
  explanation: string;
}

export interface AIPickupMessageResult {
  message: string;
}

export interface PriceResult {
  suggestedPriceNpr: number;
  minAllowedNpr: number;
  maxAllowedNpr: number;
  capNpr: number;
  originalPriceUsedNpr: number;
  priceSource: 'seller' | 'table';
  reason: string;
  isScrap: boolean;
  isParts: boolean;
  partsBreakdown: SelectedPart[];
}

export interface Listing {
  id: string;
  title: string;
  nepaliName: string;
  itemType: string;
  category: CategoryId;
  lane: Lane;
  city: string;
  area?: string;
  imageUrl: string | null;
  visualKey?: string;
  originalPriceNpr: number;
  priceNpr: number;
  conditionScore: number;
  worksStatus: WorksStatus;
  fillPercent: number;
  purchaseDate: string;
  expiryDate?: string | null;
  problemTag?: string | null;
  isPartsListing: boolean;
  parts: SelectedPart[];
  priceReason: string;
  aiIssues: string[];
  aiConfidence: number;
  aiReason: string;
  sellerName: string;
  sellerPhone: string;
  pickupNote: string;
  status: 'available' | 'sold';
  listedAt: string;
  daysUnsold?: number;
  feedAudienceOnly?: boolean;
  sealed?: boolean;
}

export interface Order {
  id: string;
  listingId: string;
  listingTitle: string;
  listingCity: string;
  listingLane: Lane;
  buyerName: string;
  buyerPhone: string;
  sellerName: string;
  sellerPhone: string;
  pickupNote: string;
  itemPriceNpr: number;
  creditsUsed: number;
  finalPriceNpr: number;
  creditsEarnedBuyer: number;
  creditsEarnedSeller: number;
  status: 'confirmed';
  createdAt: string;
}

export interface CreditEntry {
  id: string;
  delta: number;
  reason: string;
  createdAt: string;
}

export interface ImpactStats {
  itemsListed: number;
  itemsSold: number;
  hazardousKeptOut: number;
  partsListings: number;
  feedListings: number;
}

export interface ProfileState {
  balance: number;
  history: CreditEntry[];
  impact: ImpactStats;
}
