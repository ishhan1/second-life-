import { useCallback, useEffect, useState } from 'react';
import { Leaf, WifiOff } from 'lucide-react';
import { t } from '../shared/i18n.ts';
import type { Language, Listing, MainSection, Order, ProfileState } from '../shared/types.ts';
import { BottomNav, type NavTab } from './components/BottomNav.tsx';
import { BuyConfirmModal } from './components/BuyConfirmModal.tsx';
import { HomeView } from './components/HomeView.tsx';
import { ItemDetailView } from './components/ItemDetailView.tsx';
import { OrdersView } from './components/OrdersView.tsx';
import { ProfileImpactView } from './components/ProfileImpactView.tsx';
import { SellFlow } from './components/SellFlow.tsx';
import { useOnlineStatus } from './hooks/useOnlineStatus.ts';

export default function App() {
  const isOnline = useOnlineStatus();
  const [lang, setLang] = useState<Language>('en');
  const [tab, setTab] = useState<NavTab>(() => {
    const p = new URLSearchParams(window.location.search).get('tab');
    return p === 'sell' || p === 'orders' || p === 'profile' ? p : 'home';
  });
  const [selectedItem, setSelectedItem] = useState<Listing | null>(null);
  const [buyingItem, setBuyingItem] = useState<Listing | null>(null);

  // Filters (4 main sections, defaulting to All with hazardous items pinned first)
  const [search, setSearch] = useState('');
  const [section, setSection] = useState<MainSection>(() => {
    const s = new URLSearchParams(window.location.search).get('section');
    return s === 'hazardous' || s === 'electronics_parts' || s === 'animal_feed' ? s : 'all';
  });
  const [partsOnly, setPartsOnly] = useState(false);
  const [city, setCity] = useState('all');
  const [priceRange, setPriceRange] = useState('all');

  // Data state
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [profile, setProfile] = useState<ProfileState | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const labels = t(lang);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  }, []);

  const fetchListings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('q', search.trim());
      if (section !== 'all') params.set('section', section);
      if (partsOnly) params.set('parts', 'true');
      if (city !== 'all') params.set('city', city);
      if (priceRange !== 'all') params.set('priceRange', priceRange);

      const res = await fetch(`/api/listings?${params.toString()}`);
      if (!res.ok) throw new Error('Failed to load listings');
      const data = await res.json();
      setListings(data.listings ?? []);
    } catch {
      setError('Could not load items right now. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [search, section, partsOnly, city, priceRange]);

  const fetchOrdersAndProfile = useCallback(async () => {
    try {
      const [ordRes, profRes] = await Promise.all([
        fetch('/api/orders'),
        fetch('/api/profile'),
      ]);
      if (ordRes.ok) {
        const d = await ordRes.json();
        setOrders(d.orders ?? []);
      }
      if (profRes.ok) {
        const d = await profRes.json();
        setProfile(d);
      }
    } catch {
      // Keep cached UI state silently
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchListings();
    }, search ? 180 : 0);
    return () => clearTimeout(timer);
  }, [fetchListings, search]);

  useEffect(() => {
    fetchOrdersAndProfile();
  }, [fetchOrdersAndProfile]);

  function handleClearFilters() {
    setSearch('');
    setSection('all');
    setPartsOnly(false);
    setCity('all');
    setPriceRange('all');
  }

  function handleNavSelect(next: NavTab) {
    setSelectedItem(null);
    setTab(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleOrderConfirmed(order: Order, newBalance: number) {
    setOrders((prev) => [order, ...prev]);
    setListings((prev) =>
      prev.map((l) => (l.id === order.listingId ? { ...l, status: 'sold' } : l))
    );
    setSelectedItem((prev) =>
      prev && prev.id === order.listingId ? { ...prev, status: 'sold' } : prev
    );
    setProfile((prev) => (prev ? { ...prev, balance: newBalance } : prev));
    fetchOrdersAndProfile();
  }

  function handlePublished(listing: Listing, bonusCredits: number) {
    setListings((prev) => {
      const updated = [listing, ...prev];
      return updated.sort((a, b) => {
        if (a.lane === 'hazardous' && b.lane !== 'hazardous') return -1;
        if (a.lane !== 'hazardous' && b.lane === 'hazardous') return 1;
        return 0;
      });
    });
    fetchOrdersAndProfile();
    setTab('home');
    setSelectedItem(listing);
    showToast(`Published! +${bonusCredits} Green Credits earned.`);
  }

  return (
    <div className="min-h-screen bg-white text-[#142018]">
      {/* Compact Top Bar */}
      {!selectedItem && (
        <header className="sticky top-0 z-30 border-b border-[#e8ede9] bg-white/95 backdrop-blur-md pt-safe">
          <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
            <button
              type="button"
              onClick={() => handleNavSelect('home')}
              className="flex items-center gap-2 text-lg font-bold tracking-tight text-[#142018] whitespace-nowrap shrink-0"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-green-700 text-white">
                <Leaf className="h-4.5 w-4.5" />
              </span>
              <span>{labels.appName}</span>
            </button>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setLang((l) => (l === 'en' ? 'ne' : 'en'))}
                aria-label="Toggle language"
                className="min-h-[38px] rounded-xl bg-[#f3f6f3] px-3 text-xs font-bold text-[#142018] whitespace-nowrap shrink-0 hover:bg-[#e6ece7] transition"
              >
                {lang === 'en' ? 'नेपाली' : 'EN'}
              </button>
            </div>
          </div>
        </header>
      )}

      {/* Offline Banner */}
      {!isOnline && (
        <div className="flex items-center justify-center gap-2 bg-amber-600 px-4 py-1.5 text-xs font-semibold text-white">
          <WifiOff className="h-3.5 w-3.5" />
          <span>{labels.offlineBanner}</span>
        </div>
      )}

      {/* Main Content */}
      {selectedItem ? (
        <ItemDetailView
          item={selectedItem}
          lang={lang}
          onBack={() => setSelectedItem(null)}
          onBuy={(it) => setBuyingItem(it)}
        />
      ) : tab === 'home' ? (
        <HomeView
          listings={listings}
          loading={loading}
          error={error}
          lang={lang}
          search={search}
          section={section}
          partsOnly={partsOnly}
          city={city}
          priceRange={priceRange}
          onSearchChange={setSearch}
          onSectionChange={setSection}
          onPartsOnlyChange={setPartsOnly}
          onCityChange={setCity}
          onPriceRangeChange={setPriceRange}
          onClearFilters={handleClearFilters}
          onOpenItem={(it) => {
            setSelectedItem(it);
            window.scrollTo({ top: 0 });
          }}
          onBuyItem={(it) => setBuyingItem(it)}
        />
      ) : tab === 'sell' ? (
        <SellFlow
          lang={lang}
          onCancel={() => handleNavSelect('home')}
          onPublished={handlePublished}
        />
      ) : tab === 'orders' ? (
        <OrdersView
          orders={orders}
          lang={lang}
          onGoHome={() => handleNavSelect('home')}
        />
      ) : (
        <ProfileImpactView profile={profile} lang={lang} />
      )}

      {/* Toast message */}
      {toast && (
        <div className="fixed left-1/2 top-16 z-50 -translate-x-1/2 rounded-2xl bg-[#142018] px-4 py-2.5 text-sm font-semibold text-white shadow-lg">
          {toast}
        </div>
      )}

      {/* Fixed Bottom Navigation (hidden on Item Detail where Buy button is pinned) */}
      {!selectedItem && (
        <BottomNav
          active={tab}
          lang={lang}
          ordersCount={orders.length}
          onSelect={handleNavSelect}
        />
      )}

      {/* Easy Buying Confirmation Modal */}
      {buyingItem && (
        <BuyConfirmModal
          item={buyingItem}
          creditBalance={profile?.balance ?? 0}
          lang={lang}
          onClose={() => setBuyingItem(null)}
          onOrderConfirmed={handleOrderConfirmed}
        />
      )}
    </div>
  );
}
