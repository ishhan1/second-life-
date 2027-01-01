import { AlertTriangle, Cpu, LayoutGrid, Search, Wheat, Wrench, X } from 'lucide-react';
import { NEPAL_CITIES } from '../../shared/catalog.ts';
import { t } from '../../shared/i18n.ts';
import type { Language, Listing, MainSection } from '../../shared/types.ts';
import { ItemCard } from './ItemCard.tsx';

interface HomeViewProps {
  listings: Listing[];
  loading: boolean;
  error: string | null;
  lang: Language;
  search: string;
  section: MainSection;
  partsOnly: boolean;
  city: string;
  priceRange: string;
  onSearchChange: (val: string) => void;
  onSectionChange: (val: MainSection) => void;
  onPartsOnlyChange: (val: boolean) => void;
  onCityChange: (val: string) => void;
  onPriceRangeChange: (val: string) => void;
  onClearFilters: () => void;
  onOpenItem: (item: Listing) => void;
  onBuyItem: (item: Listing) => void;
}

export function HomeView({
  listings,
  loading,
  error,
  lang,
  search,
  section,
  partsOnly,
  city,
  priceRange,
  onSearchChange,
  onSectionChange,
  onPartsOnlyChange,
  onCityChange,
  onPriceRangeChange,
  onClearFilters,
  onOpenItem,
  onBuyItem,
}: HomeViewProps) {
  const labels = t(lang);
  const hasActiveFilters =
    search.trim().length > 0 || section !== 'all' || partsOnly || city !== 'all' || priceRange !== 'all';

  const sections: Array<{ id: MainSection; label: string; icon: typeof AlertTriangle; hazard?: boolean }> = [
    { id: 'hazardous', label: labels.hazardous, icon: AlertTriangle, hazard: true },
    { id: 'electronics_parts', label: labels.electronicsAndParts, icon: Cpu },
    { id: 'animal_feed', label: labels.foodAndAnimalFeed, icon: Wheat },
    { id: 'all', label: labels.allLanes, icon: LayoutGrid },
  ];

  return (
    <main className="mx-auto max-w-6xl px-4 pb-28 pt-3 sm:px-6">
      {/* Search Bar */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-[#5c6b60]" />
        <input
          type="search"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={labels.searchPlaceholder}
          aria-label="Search items"
          className="min-h-[48px] w-full rounded-2xl bg-[#f3f6f3] pl-10 pr-10 text-[15px] text-[#142018] placeholder:text-[#6b7a70] focus:bg-white focus:outline-none focus:ring-2 focus:ring-green-700"
        />
        {search && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            aria-label="Clear search"
            className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-[#5c6b60] hover:bg-black/5"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Four Big Main Sections (replaces category chips) */}
      <div
        className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4"
        role="tablist"
        aria-label="Main sections"
      >
        {sections.map((tab) => {
          const active = section === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                onSectionChange(tab.id);
                if (tab.id !== 'electronics_parts' && tab.id !== 'all') {
                  onPartsOnlyChange(false);
                }
              }}
              className={`flex min-h-[50px] items-center justify-center gap-2 rounded-2xl px-3 text-[13px] font-bold transition active:scale-[0.98] ${
                active
                  ? tab.hazard
                    ? 'bg-[#c2410c] text-white shadow-sm'
                    : 'bg-green-700 text-white shadow-sm'
                  : tab.hazard
                    ? 'bg-[#fff2eb] text-[#9a3412] hover:bg-[#ffe5d6]'
                    : 'bg-[#f2f5f2] text-[#223026] hover:bg-[#e7ece8]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Compact City + Price Range + Optional Parts Filter */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={city}
            onChange={(e) => onCityChange(e.target.value)}
            aria-label="Filter by city"
            className="min-h-[38px] rounded-xl border border-[#d9e1db] bg-white px-2.5 text-[13px] font-medium text-[#142018]"
          >
            <option value="all">{labels.allCities}</option>
            {NEPAL_CITIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={priceRange}
            onChange={(e) => onPriceRangeChange(e.target.value)}
            aria-label="Filter by price"
            className="min-h-[38px] rounded-xl border border-[#d9e1db] bg-white px-2.5 text-[13px] font-medium text-[#142018]"
          >
            <option value="all">{labels.priceAny}</option>
            <option value="under500">{labels.under500}</option>
            <option value="under2000">{labels.under2000}</option>
            <option value="above2000">{labels.above2000}</option>
          </select>

          {(section === 'electronics_parts' || section === 'all') && (
            <button
              type="button"
              onClick={() => onPartsOnlyChange(!partsOnly)}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 text-[13px] font-semibold transition ${
                partsOnly
                  ? 'bg-[#142018] text-white'
                  : 'bg-[#f2f5f2] text-[#2f3d33] hover:bg-[#e7ece8]'
              }`}
            >
              <Wrench className="h-3.5 w-3.5 shrink-0" />
              <span>{labels.partsOnly}</span>
            </button>
          )}
        </div>

        <span className="text-[12px] text-[#5c6b60]">
          {labels.pinnedFirst} · <span className="tabular-nums">{listings.length}</span>
        </span>
      </div>

      {/* Section safety disclaimers */}
      {section === 'hazardous' && (
        <div className="mt-3 rounded-2xl bg-[#fff4ec] px-4 py-3 text-[13px] font-medium text-[#9a3412]">
          {labels.hazardNotice}
        </div>
      )}
      {section === 'animal_feed' && (
        <div className="mt-3 rounded-2xl bg-[#f4f7ee] px-4 py-3 text-[13px] font-medium text-[#365314]">
          {labels.feedNotice}
        </div>
      )}

      {/* Error state */}
      {error && (
        <div className="mt-6 rounded-2xl bg-[#fff4ec] p-5 text-center text-sm text-[#9a3412]">
          {error}
        </div>
      )}

      {/* Loading skeleton */}
      {loading ? (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className="overflow-hidden rounded-2xl bg-[#f4f6f4]">
              <div className="aspect-[4/3] w-full animate-pulse bg-[#e6ebe7]" />
              <div className="space-y-2 p-3">
                <div className="h-4 w-4/5 animate-pulse rounded bg-[#e6ebe7]" />
                <div className="h-3 w-1/2 animate-pulse rounded bg-[#e6ebe7]" />
                <div className="h-10 w-full animate-pulse rounded-xl bg-[#e6ebe7]" />
              </div>
            </div>
          ))}
        </div>
      ) : listings.length === 0 ? (
        <div className="mt-10 rounded-3xl bg-[#f5f7f5] px-6 py-12 text-center">
          <p className="text-base font-semibold text-[#142018]">{labels.noItems}</p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              className="mt-4 min-h-[44px] rounded-xl bg-green-700 px-5 text-sm font-semibold text-white hover:bg-green-800"
            >
              {labels.clearFilters}
            </button>
          )}
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
          {listings.map((item) => (
            <ItemCard
              key={item.id}
              item={item}
              lang={lang}
              onOpen={onOpenItem}
              onBuy={onBuyItem}
            />
          ))}
        </div>
      )}
    </main>
  );
}
