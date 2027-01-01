import {
  AlertTriangle,
  Armchair,
  BatteryCharging,
  Bike,
  BookOpen,
  Briefcase,
  Cpu,
  Droplets,
  Fan,
  Flame,
  Hammer,
  Laptop,
  Paintbrush,
  Radio,
  Shirt,
  Smartphone,
  Sun,
  Tv,
  Utensils,
  Wheat,
  Wrench,
} from 'lucide-react';
import type { CategoryId, Lane } from '../../shared/types.ts';

interface ItemVisualFallbackProps {
  visualKey?: string;
  category: CategoryId;
  lane: Lane;
  title: string;
}

function resolveIcon(visualKey: string | undefined, category: CategoryId, lane: Lane) {
  const key = (visualKey || '').toLowerCase();
  if (key.includes('paint') || key.includes('brush')) return Paintbrush;
  if (key.includes('solvent') || key.includes('oil') || key.includes('water_tank')) return Droplets;
  if (key.includes('battery') || key.includes('power_bank')) return BatteryCharging;
  if (key.includes('fan')) return Fan;
  if (key.includes('laptop') || key.includes('desktop')) return Laptop;
  if (key.includes('phone') || key.includes('charger')) return Smartphone;
  if (key.includes('tv')) return Tv;
  if (key.includes('radio')) return Radio;
  if (key.includes('solar')) return Sun;
  if (key.includes('gas') || key.includes('stove') || key.includes('kettle') || key.includes('rice')) return Flame;
  if (key.includes('cooker') || key.includes('jug') || key.includes('thermos')) return Utensils;
  if (key.includes('chair') || key.includes('table') || key.includes('shelf') || key.includes('mattress')) return Armchair;
  if (key.includes('bag')) return Briefcase;
  if (key.includes('jacket') || key.includes('blanket')) return Shirt;
  if (key.includes('bike') || key.includes('tire') || key.includes('helmet')) return Bike;
  if (key.includes('book') || key.includes('notebook') || key.includes('calc')) return BookOpen;
  if (key.includes('hammer') || key.includes('wire') || key.includes('tile')) return Hammer;
  if (key.includes('biscuit') || key.includes('chiura') || key.includes('grain') || key.includes('veg')) return Wheat;

  if (lane === 'hazardous') return AlertTriangle;
  if (lane === 'animal_feed') return Wheat;

  switch (category) {
    case 'electronics':
      return Cpu;
    case 'home_appliances':
      return Fan;
    case 'kitchen':
      return Utensils;
    case 'furniture':
      return Armchair;
    case 'clothes_bags':
      return Shirt;
    case 'tools_building':
      return Wrench;
    case 'vehicles_bikes':
      return Bike;
    case 'books_study':
      return BookOpen;
    case 'farm_feed':
      return Wheat;
    default:
      return Wrench;
  }
}

function getToneClasses(category: CategoryId, lane: Lane) {
  if (lane === 'hazardous') {
    return { bg: 'bg-gradient-to-br from-[#fff2e8] to-[#f8e1d2]', icon: 'text-[#b44314]', text: 'text-[#6c2b12]' };
  }
  if (lane === 'animal_feed') {
    return { bg: 'bg-gradient-to-br from-[#f2f6e8] to-[#e1ebce]', icon: 'text-[#446616]', text: 'text-[#2b4010]' };
  }
  if (category === 'electronics' || category === 'home_appliances') {
    return { bg: 'bg-gradient-to-br from-[#eef3f1] to-[#dce6e1]', icon: 'text-[#295140]', text: 'text-[#1c3228]' };
  }
  if (category === 'kitchen' || category === 'furniture') {
    return { bg: 'bg-gradient-to-br from-[#f4f1ec] to-[#e7e0d6]', icon: 'text-[#5b4c39]', text: 'text-[#3a3023]' };
  }
  return { bg: 'bg-gradient-to-br from-[#eff3f0] to-[#dfe7e1]', icon: 'text-[#2f5d3a]', text: 'text-[#1c3021]' };
}

export function ItemVisualFallback({ visualKey, category, lane, title }: ItemVisualFallbackProps) {
  const Icon = resolveIcon(visualKey, category, lane);
  const tone = getToneClasses(category, lane);

  return (
    <div
      role="img"
      aria-label={title}
      className={`flex h-full w-full flex-col items-center justify-center gap-2 ${tone.bg} p-4 text-center`}
    >
      <Icon className={`h-9 w-9 ${tone.icon} opacity-80`} strokeWidth={1.6} />
      <span className={`line-clamp-2 max-w-[90%] text-[12px] font-semibold leading-snug ${tone.text}`}>
        {title}
      </span>
    </div>
  );
}
