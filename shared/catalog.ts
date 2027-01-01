import type { CategoryId, Lane } from './types.ts';

export interface CategoryMeta {
  id: CategoryId;
  en: string;
  ne: string;
  shortEn: string;
  shortNe: string;
}

export const CATEGORIES: CategoryMeta[] = [
  { id: 'electronics', en: 'Electronics', ne: 'इलेक्ट्रोनिक्स', shortEn: 'Electronics', shortNe: 'इलेक्ट्रोनिक्स' },
  { id: 'home_appliances', en: 'Home Appliances', ne: 'घरेलु उपकरण', shortEn: 'Appliances', shortNe: 'उपकरण' },
  { id: 'kitchen', en: 'Kitchen & Utensils', ne: 'भान्सा र भाँडा', shortEn: 'Kitchen', shortNe: 'भान्सा' },
  { id: 'furniture', en: 'Furniture', ne: 'फर्निचर', shortEn: 'Furniture', shortNe: 'फर्निचर' },
  { id: 'clothes_bags', en: 'Clothes & Bags', ne: 'कपडा र झोला', shortEn: 'Bags & Clothes', shortNe: 'कपडा' },
  { id: 'tools_building', en: 'Tools & Building', ne: 'औजार र निर्माण', shortEn: 'Tools & Paint', shortNe: 'औजार' },
  { id: 'vehicles_bikes', en: 'Vehicles & Bikes', ne: 'साइकल र सवारी', shortEn: 'Bikes', shortNe: 'साइकल' },
  { id: 'books_study', en: 'Books & Study', ne: 'किताब र पढाइ', shortEn: 'Books', shortNe: 'किताब' },
  { id: 'farm_feed', en: 'Farm & Animal Feed', ne: 'पशु दाना र खेती', shortEn: 'Animal Feed', shortNe: 'दाना' },
];

export const NEPAL_CITIES = [
  'Kathmandu',
  'Lalitpur',
  'Bhaktapur',
  'Pokhara',
  'Biratnagar',
  'Chitwan',
  'Butwal',
] as const;

export const TYPICAL_PRICES_NPR: Record<string, number> = {
  // Hazardous & Building
  paint_bucket: 4000,
  wall_paint: 4000,
  paint: 4000,
  solvent: 1200,
  engine_oil: 1600,
  battery: 1500,
  inverter_battery: 18000,
  printer_cartridge: 2200,
  printer: 18000,
  paint_brushes: 600,
  hammer: 800,
  tiles: 2500,
  electric_wires: 2800,
  // Electronics & Appliances
  earbuds: 1500,
  phone: 15000,
  smartphone: 15000,
  laptop: 65000,
  desktop_pc: 48000,
  television: 32000,
  power_bank: 2400,
  mobile_charger: 800,
  charger: 800,
  radio: 2200,
  calculator: 1200,
  solar_panel: 12000,
  solar_lamp: 1800,
  // Home Appliances
  table_fan: 3200,
  fan: 3200,
  ceiling_fan: 4500,
  room_cooler: 14500,
  air_conditioner: 58000,
  refrigerator: 36000,
  washing_machine: 42000,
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
  shelf: 6000,
  mattress: 9500,
  // Clothes & Bags
  school_bag: 1800,
  jacket: 3500,
  blanket: 2800,
  shoes: 3000,
  // Vehicles & Bikes
  bicycle: 14000,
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
  vegetable_scraps: 300,
};

export interface MarketPricePreset {
  itemType: string;
  label: string;
  nepali: string;
  category: CategoryId;
  typicalNpr: number;
  defaultLane: Lane;
}

export const MARKET_PRICE_PRESETS: MarketPricePreset[] = [
  { itemType: 'wall_paint', label: 'Wall Paint Bucket (4L)', nepali: 'भित्ते रङ्ग', category: 'tools_building', typicalNpr: 4000, defaultLane: 'hazardous' },
  { itemType: 'earbuds', label: 'Wireless Earbuds', nepali: 'इयरबड्स', category: 'electronics', typicalNpr: 1500, defaultLane: 'repairable' },
  { itemType: 'smartphone', label: 'Android Smartphone', nepali: 'मोबाइल फोन', category: 'electronics', typicalNpr: 15000, defaultLane: 'repairable' },
  { itemType: 'laptop', label: 'Laptop', nepali: 'ल्यापटप', category: 'electronics', typicalNpr: 65000, defaultLane: 'repairable' },
  { itemType: 'table_fan', label: 'Table Fan', nepali: 'टेबल पंखा', category: 'home_appliances', typicalNpr: 3200, defaultLane: 'repairable' },
  { itemType: 'ceiling_fan', label: 'Ceiling Fan', nepali: 'सिलिङ पंखा', category: 'home_appliances', typicalNpr: 4500, defaultLane: 'repairable' },
  { itemType: 'pressure_cooker', label: 'Pressure Cooker', nepali: 'प्रेसर कुकर', category: 'kitchen', typicalNpr: 3500, defaultLane: 'repairable' },
  { itemType: 'rice_cooker', label: 'Rice Cooker', nepali: 'राइस कुकर', category: 'home_appliances', typicalNpr: 3800, defaultLane: 'repairable' },
  { itemType: 'power_bank', label: 'Power Bank', nepali: 'पावर बैंक', category: 'electronics', typicalNpr: 2400, defaultLane: 'hazardous' },
  { itemType: 'mobile_charger', label: 'Mobile Charger', nepali: 'चार्जर', category: 'electronics', typicalNpr: 800, defaultLane: 'repairable' },
  { itemType: 'battery', label: 'Used Battery', nepali: 'ब्याट्री', category: 'electronics', typicalNpr: 1500, defaultLane: 'hazardous' },
  { itemType: 'bicycle', label: 'Bicycle', nepali: 'साइकल', category: 'vehicles_bikes', typicalNpr: 14000, defaultLane: 'repairable' },
  { itemType: 'school_bag', label: 'School Bag', nepali: 'स्कुल झोला', category: 'clothes_bags', typicalNpr: 1800, defaultLane: 'repairable' },
  { itemType: 'chiura', label: 'Expired Chiura / Grain', nepali: 'चिउरा / अन्न', category: 'farm_feed', typicalNpr: 500, defaultLane: 'animal_feed' },
];

export interface PartConfig {
  id: string;
  label: string;
  nepali: string;
  basePriceNpr: number;
  groups: string[];
}

export const PARTS_PRICES_NPR: PartConfig[] = [
  { id: 'screen', label: 'Screen / Display', nepali: 'स्क्रिन', basePriceNpr: 2400, groups: ['phone', 'laptop', 'electronics'] },
  { id: 'battery', label: 'Battery', nepali: 'ब्याट्री', basePriceNpr: 1100, groups: ['phone', 'laptop', 'electronics'] },
  { id: 'camera', label: 'Camera Module', nepali: 'क्यामेरा', basePriceNpr: 950, groups: ['phone', 'laptop'] },
  { id: 'speaker', label: 'Speaker', nepali: 'स्पिकर', basePriceNpr: 550, groups: ['phone', 'laptop', 'electronics'] },
  { id: 'charging_port', label: 'Charging Port / Board', nepali: 'चार्जिङ बोर्ड', basePriceNpr: 600, groups: ['phone', 'laptop', 'electronics'] },
  { id: 'motherboard', label: 'Motherboard', nepali: 'मदरबोर्ड', basePriceNpr: 3200, groups: ['phone', 'laptop', 'electronics'] },
  { id: 'ram_ssd', label: 'RAM / Hard Disk', nepali: 'र्‍याम / हार्ड डिस्क', basePriceNpr: 2800, groups: ['laptop', 'desktop'] },
  { id: 'compressor', label: 'Compressor', nepali: 'कम्प्रेसर', basePriceNpr: 5200, groups: ['appliance'] },
  { id: 'drum', label: 'Washing Drum', nepali: 'वासिङ ड्रम', basePriceNpr: 4200, groups: ['appliance'] },
  { id: 'motor', label: 'Motor Coil', nepali: 'मोटर', basePriceNpr: 1200, groups: ['fan', 'appliance'] },
  { id: 'fan_blades', label: 'Fan Blades', nepali: 'पंखाको पात', basePriceNpr: 450, groups: ['fan'] },
];

export const PROBLEM_TAGS = [
  'Spins slowly',
  'Battery drains fast',
  'Cracked outer body',
  'No sound / loose wire',
  'Won’t turn on',
  'Missing piece / cap',
  'Loose handle / hinge',
  'Heating uneven',
] as const;

export interface DisposalPoint {
  name: string;
  area: string;
  city: string;
  accepts: string;
  hours: string;
}

export const DISPOSAL_POINTS: DisposalPoint[] = [
  {
    name: 'Teku Municipal Transfer Station (Hazardous Bay)',
    area: 'Teku, Ward 12',
    city: 'Kathmandu',
    accepts: 'Paint, solvents, batteries, bulbs, e-waste',
    hours: 'Sun–Fri, 8:00 AM – 4:00 PM',
  },
  {
    name: 'Pulchowk Green Drop-Off Center',
    area: 'Pulchowk, Lalitpur',
    city: 'Lalitpur',
    accepts: 'Old phones, chargers, power banks, batteries',
    hours: 'Sun–Fri, 9:00 AM – 5:00 PM',
  },
  {
    name: 'Kalimati E-Waste & Paint Collection Point',
    area: 'Kalimati Chowk',
    city: 'Kathmandu',
    accepts: 'Leftover paint cans, household chemicals, small electronics',
    hours: 'Mon–Sat, 10:00 AM – 4:00 PM',
  },
];

export function formatNPR(amount: number): string {
  const rounded = Math.round(Number.isFinite(amount) ? amount : 0);
  const sign = rounded < 0 ? '-' : '';
  const abs = Math.abs(rounded);
  const str = String(abs);
  if (str.length <= 3) return `${sign}Rs ${str}`;
  const lastThree = str.slice(-3);
  const rest = str.slice(0, -3);
  const groupedRest = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${sign}Rs ${groupedRest},${lastThree}`;
}

export function getTypicalPriceNpr(itemType: string): number {
  const normalized = itemType.toLowerCase().trim().replace(/[\s-]+/g, '_');
  if (TYPICAL_PRICES_NPR[normalized]) {
    return TYPICAL_PRICES_NPR[normalized];
  }
  for (const [key, value] of Object.entries(TYPICAL_PRICES_NPR)) {
    if (normalized.includes(key) || key.includes(normalized)) {
      return value;
    }
  }
  return 1000;
}
