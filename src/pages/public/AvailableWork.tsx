import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  collection,
  limit,
  onSnapshot,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import {
  ArrowRight,
  Bell,
  Briefcase,
  CheckCircle2,
  Compass,
  Disc,
  Layers,
  LayoutGrid,
  ListChecks,
  MapPin,
  Navigation,
  Package,
  PenTool,
  Scissors,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Tag,
  TrendingUp,
  User as UserIcon,
  Wrench,
  X,
} from 'lucide-react';
import { db, handleFirestoreError, loginWithGoogle, OperationType } from '../../firebase';
import { Application, Work } from '../../types';
import { useAuth } from '../../AuthContext';
import { calculateDistance } from '../../lib/geo';
import { cn } from '../../lib/utils';
import { MarketplaceWorkCard } from '../../components/MarketplaceWorkCard';
import {
  HERO_FEATURED_VISUALS,
  inferWorkCategory,
  MARKETPLACE_CATEGORIES,
  MarketplaceCategoryId,
  POPULAR_CATEGORY_IDS,
  PROMO_THUMBS,
  resolveCategoryFromParam,
} from '../../data/marketplaceCategories';

const CATEGORY_ICON_MAP: Record<MarketplaceCategoryId, React.ReactNode> = {
  all: <LayoutGrid size={16} />,
  stitching: <Scissors size={16} />,
  packaging: <Package size={16} />,
  embroidery: <PenTool size={16} />,
  button: <Disc size={16} />,
  label: <Tag size={16} />,
  finishing: <Layers size={16} />,
  sorting: <ListChecks size={16} />,
  assembly: <Wrench size={16} />,
  other: <Briefcase size={16} />,
};

export default function AvailableWork() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, profile } = useAuth();

  const initialQuery = searchParams.get('q') || '';
  const initialCategory = resolveCategoryFromParam(searchParams.get('category'));

  const [works, setWorks] = useState<Work[]>([]);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [locationQuery, setLocationQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<MarketplaceCategoryId>(initialCategory);

  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [searchRadius, setSearchRadius] = useState<number | null>(null); // null = all distances unless user restricts or enables 2/5km
  const [sortBy, setSortBy] = useState<'nearest' | 'newest' | 'price' | 'quantity'>('newest');

  const [showFiltersPanel, setShowFiltersPanel] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | 'available'>('all');
  const [minRateFilter, setMinRateFilter] = useState<number>(0);

  const [heroSlide, setHeroSlide] = useState(0);
  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [workerApps, setWorkerApps] = useState<Application[]>([]);

  const listingsRef = useRef<HTMLElement>(null);
  const notifContainerRef = useRef<HTMLDivElement>(null);

  // Sync URL query params if navigated from Home editorial tiles or Navbar search
  useEffect(() => {
    const qParam = searchParams.get('q');
    const catParam = searchParams.get('category');
    if (qParam !== null) {
      setSearchQuery(qParam);
    }
    if (catParam !== null) {
      setSelectedCategory(resolveCategoryFromParam(catParam));
    }
  }, [searchParams]);

  // Close notification popover on outside click
  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (notifContainerRef.current && !notifContainerRef.current.contains(e.target as Node)) {
        setShowNotifMenu(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const requestLocation = (restrictRadius = false) => {
    setLocationError(null);
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by your browser.');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
        setSortBy('nearest');
        if (restrictRadius) {
          setSearchRadius(5);
        }
      },
      () => {
        setLocationError('Enable location access to see exact distance in km.');
      }
    );
  };

  useEffect(() => {
    requestLocation(false);
  }, []);

  // Subscribe to real Firestore `work` collection
  useEffect(() => {
    const q = query(collection(db, 'work'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const data = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        })) as Work[];
        setWorks(data);
        setLoading(false);
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, 'work');
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  // Subscribe to signed-in worker's own applications for the notification popover
  useEffect(() => {
    if (!user) {
      setWorkerApps([]);
      return;
    }
    const q = query(
      collection(db, 'applications'),
      where('userId', '==', user.uid),
      orderBy('appliedAt', 'desc'),
      limit(6)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() })) as Application[];
        setWorkerApps(list);
      },
      () => {
        setWorkerApps([]);
      }
    );
    return () => unsub();
  }, [user]);

  // Attach Haversine distance & inferred category strictly from live data
  const enrichedWorks = useMemo(() => {
    return works.map((w) => {
      let distance: number | undefined = undefined;
      if (userLocation && w.location) {
        distance = calculateDistance(
          userLocation.lat,
          userLocation.lng,
          w.location.lat,
          w.location.lng
        );
      }
      const category = inferWorkCategory(w);
      return {
        work: w,
        distance,
        categoryId: category.id,
      };
    });
  }, [works, userLocation]);

  // Category counts from live listings
  const categoryCounts = useMemo(() => {
    const counts: Record<MarketplaceCategoryId, number> = {
      all: enrichedWorks.length,
      stitching: 0,
      packaging: 0,
      embroidery: 0,
      button: 0,
      label: 0,
      finishing: 0,
      sorting: 0,
      assembly: 0,
      other: 0,
    };
    enrichedWorks.forEach(({ categoryId }) => {
      counts[categoryId] = (counts[categoryId] || 0) + 1;
    });
    return counts;
  }, [enrichedWorks]);

  // Real data summaries for Promotional Panels (zero fabricated values)
  const promoSummary = useMemo(() => {
    const openItems = enrichedWorks.filter(
      ({ work }) => work.remainingPieces > 0 && work.status === 'available'
    );
    const newestItem = openItems[0] || enrichedWorks[0] || null;
    const geoItems = enrichedWorks.filter(({ work }) => Boolean(work.location));
    const nearbyWithDist = enrichedWorks
      .filter((item) => item.distance !== undefined)
      .sort((a, b) => (a.distance ?? 9999) - (b.distance ?? 9999));

    const closest = nearbyWithDist[0] || null;
    const withinRadiusCount =
      searchRadius !== null
        ? nearbyWithDist.filter((i) => (i.distance ?? 9999) <= searchRadius).length
        : nearbyWithDist.length;

    return {
      openCount: openItems.length,
      newestWork: newestItem?.work || null,
      geoTaggedCount: geoItems.length,
      closestWork: closest?.work || null,
      closestDistance: closest?.distance,
      nearbyCount: withinRadiusCount,
    };
  }, [enrichedWorks, searchRadius]);

  // Filter & sort listings
  const filteredAndSortedWorks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const locQ = locationQuery.trim().toLowerCase();

    return enrichedWorks
      .filter(({ work, categoryId }) => {
        if (selectedCategory !== 'all' && categoryId !== selectedCategory) {
          return false;
        }
        if (statusFilter === 'available' && !(work.remainingPieces > 0 && work.status === 'available')) {
          return false;
        }
        if (minRateFilter > 0 && work.pricePerPiece < minRateFilter) {
          return false;
        }
        if (q) {
          const catObj = MARKETPLACE_CATEGORIES.find((c) => c.id === categoryId);
          const haystack = `${work.name} ${work.description} ${catObj?.label || ''} ${(work as any).businessName || ''}`.toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        if (locQ) {
          const locHaystack = `${work.name} ${work.description} ${(work as any).area || ''} ${(work as any).city || ''} ${(work as any).businessName || ''}`.toLowerCase();
          if (!locHaystack.includes(locQ)) return false;
        }
        return true;
      })
      .filter(({ distance }) => {
        if (userLocation && searchRadius !== null && distance !== undefined) {
          return distance <= searchRadius;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'nearest') {
          if (a.distance !== undefined && b.distance !== undefined) return a.distance - b.distance;
          if (a.distance !== undefined) return -1;
          if (b.distance !== undefined) return 1;
        }
        if (sortBy === 'price') {
          return b.work.pricePerPiece - a.work.pricePerPiece;
        }
        if (sortBy === 'quantity') {
          return b.work.remainingPieces - a.work.remainingPieces;
        }
        const getTime = (t: any) => {
          if (!t) return 0;
          if (typeof t.toMillis === 'function') return t.toMillis();
          if (t instanceof Date) return t.getTime();
          if (typeof t.seconds === 'number') return t.seconds * 1000;
          return 0;
        };
        return getTime(b.work.createdAt) - getTime(a.work.createdAt);
      });
  }, [
    enrichedWorks,
    selectedCategory,
    statusFilter,
    minRateFilter,
    searchQuery,
    locationQuery,
    userLocation,
    searchRadius,
    sortBy,
  ]);

  const scrollToListings = () => {
    listingsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleCategorySelect = (catId: MarketplaceCategoryId, shouldScroll = false) => {
    setSelectedCategory(catId);
    const nextParams = new URLSearchParams(searchParams);
    if (catId === 'all') {
      nextParams.delete('category');
    } else {
      nextParams.set('category', catId);
    }
    setSearchParams(nextParams, { replace: true });
    if (shouldScroll) {
      setTimeout(scrollToListings, 60);
    }
  };

  const clearAllFilters = () => {
    setSearchQuery('');
    setLocationQuery('');
    setSelectedCategory('all');
    setStatusFilter('all');
    setMinRateFilter(0);
    setSearchRadius(null);
    setSortBy(userLocation ? 'nearest' : 'newest');
    setSearchParams({}, { replace: true });
  };

  const hasActiveFilters =
    Boolean(searchQuery) ||
    Boolean(locationQuery) ||
    selectedCategory !== 'all' ||
    statusFilter !== 'all' ||
    minRateFilter > 0 ||
    searchRadius !== null;

  const activeCategoryDef =
    MARKETPLACE_CATEGORIES.find((c) => c.id === selectedCategory) || MARKETPLACE_CATEGORIES[0];

  const popularCategories = POPULAR_CATEGORY_IDS.map(
    (id) => MARKETPLACE_CATEGORIES.find((c) => c.id === id)!
  ).filter(Boolean);

  const heroSlideData = HERO_FEATURED_VISUALS[heroSlide] || HERO_FEATURED_VISUALS[0];

  return (
    <div className="flex-grow bg-[#F5F5F2] dark:bg-[#08080A] min-h-screen py-5 sm:py-8 px-3 sm:px-6 lg:px-8 transition-colors">
      {/* Large Central Marketplace Sheet */}
      <div className="max-w-[1440px] mx-auto bg-white dark:bg-[#121215] rounded-[24px] sm:rounded-[30px] border border-black/[0.07] dark:border-white/[0.08] shadow-[0_18px_55px_rgba(17,17,17,0.06)] dark:shadow-[0_24px_70px_rgba(0,0,0,0.6)] overflow-hidden transition-colors">
        {/* TOP SEARCH & FILTER HEADER BAR */}
        <header className="px-4 sm:px-6 lg:px-7 py-4 border-b border-black/[0.07] dark:border-white/[0.08] bg-white dark:bg-[#121215]">
          <div className="flex flex-col xl:flex-row xl:items-center gap-3.5">
            {/* Compact Marketplace Label matching left sidebar width */}
            <div className="xl:w-56 shrink-0 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#111111] dark:bg-[#FF6900] text-white flex items-center justify-center font-display font-black text-base tracking-tight">
                  R
                </div>
                <div>
                  <p className="font-display font-bold text-sm text-[#111111] dark:text-white leading-tight whitespace-nowrap">
                    Find Piecework
                  </p>
                  <p className="text-[11px] text-[#5C5B57] dark:text-[#9A9892] whitespace-nowrap">
                    Verified factory batches
                  </p>
                </div>
              </div>

              {/* Mobile notification & profile icons */}
              <div className="flex xl:hidden items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowFiltersPanel((v) => !v)}
                  className={cn(
                    'w-9 h-9 rounded-xl border flex items-center justify-center transition-colors',
                    showFiltersPanel
                      ? 'bg-[#FF6900] text-white border-[#FF6900]'
                      : 'bg-[#F5F5F2] dark:bg-[#1B1B1F] text-[#111111] dark:text-white border-black/[0.08] dark:border-white/[0.08]'
                  )}
                  aria-label="Toggle Filters"
                >
                  <SlidersHorizontal size={16} />
                </button>
                <Link
                  to={user ? '/profile' : '#'}
                  onClick={(e) => {
                    if (!user) {
                      e.preventDefault();
                      loginWithGoogle();
                    }
                  }}
                  className="w-9 h-9 rounded-full overflow-hidden border border-black/[0.1] dark:border-white/[0.12] bg-[#F5F5F2] dark:bg-[#1B1B1F] flex items-center justify-center text-[#111111] dark:text-white"
                  title={user ? 'Worker Profile' : 'Sign in'}
                >
                  {profile?.photoURL || user?.photoURL ? (
                    <img
                      src={profile?.photoURL || user?.photoURL}
                      alt="Worker avatar"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <UserIcon size={16} />
                  )}
                </Link>
              </div>
            </div>

            {/* Horizontal Search + Location + Category + Filter + Sort Controls */}
            <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 items-center">
              {/* Search by work name or skill */}
              <div className="lg:col-span-4 relative">
                <Search
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5C5B57] dark:text-[#9A9892] pointer-events-none"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search work name or skill..."
                  className="w-full pl-10 pr-8 py-2.5 rounded-xl bg-[#F5F5F2] dark:bg-[#1B1B1F] border border-black/[0.07] dark:border-white/[0.08] text-[13px] text-[#111111] dark:text-white placeholder:text-[#787671] focus:outline-none focus:border-[#FF6900] transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5C5B57] hover:text-[#111111] dark:hover:text-white"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              {/* Location Search + Near Me Trigger */}
              <div className="lg:col-span-3 relative flex items-center">
                <MapPin
                  size={15}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#FF6900] pointer-events-none"
                />
                <input
                  type="text"
                  value={locationQuery}
                  onChange={(e) => setLocationQuery(e.target.value)}
                  placeholder={userLocation ? 'Area or GPS active' : 'Location / area...'}
                  className="w-full pl-9 pr-16 py-2.5 rounded-xl bg-[#F5F5F2] dark:bg-[#1B1B1F] border border-black/[0.07] dark:border-white/[0.08] text-[13px] text-[#111111] dark:text-white placeholder:text-[#787671] focus:outline-none focus:border-[#FF6900] transition-colors"
                />
                <button
                  type="button"
                  onClick={() => requestLocation(true)}
                  title={userLocation ? 'Refresh GPS location' : 'Use current location'}
                  className={cn(
                    'absolute right-1.5 px-2 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-colors whitespace-nowrap',
                    userLocation
                      ? 'bg-[#FF6900]/15 text-[#FF6900]'
                      : 'bg-white dark:bg-[#25252B] text-[#111111] dark:text-white border border-black/[0.08] dark:border-white/10 hover:border-[#FF6900]'
                  )}
                >
                  <Navigation size={11} />
                  <span>{userLocation ? 'GPS' : 'Near'}</span>
                </button>
              </div>

              {/* Category Dropdown */}
              <div className="lg:col-span-2">
                <select
                  aria-label="Select work category"
                  value={selectedCategory}
                  onChange={(e) => handleCategorySelect(e.target.value as MarketplaceCategoryId, false)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#F5F5F2] dark:bg-[#1B1B1F] border border-black/[0.07] dark:border-white/[0.08] text-[13px] font-medium text-[#111111] dark:text-white focus:outline-none focus:border-[#FF6900] cursor-pointer transition-colors"
                >
                  {MARKETPLACE_CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.id === 'all' ? 'All Categories' : cat.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Sort Dropdown + Filter Button */}
              <div className="lg:col-span-3 flex items-center gap-2">
                <select
                  aria-label="Sort work listings"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="flex-1 min-w-0 px-3 py-2.5 rounded-xl bg-[#F5F5F2] dark:bg-[#1B1B1F] border border-black/[0.07] dark:border-white/[0.08] text-[13px] font-medium text-[#111111] dark:text-white focus:outline-none focus:border-[#FF6900] cursor-pointer transition-colors"
                >
                  {userLocation && <option value="nearest">Sort: Nearest</option>}
                  <option value="newest">Sort: Newest</option>
                  <option value="price">Sort: Highest Rate</option>
                  <option value="quantity">Sort: Batch Size</option>
                </select>

                <button
                  type="button"
                  onClick={() => setShowFiltersPanel((v) => !v)}
                  className={cn(
                    'hidden xl:inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-[13px] font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer',
                    showFiltersPanel || hasActiveFilters
                      ? 'bg-[#111111] text-white border-[#111111] dark:bg-[#FF6900] dark:border-[#FF6900]'
                      : 'bg-[#F5F5F2] dark:bg-[#1B1B1F] text-[#111111] dark:text-white border-black/[0.08] dark:border-white/[0.08] hover:border-[#FF6900]'
                  )}
                >
                  <SlidersHorizontal size={14} />
                  <span>Filter</span>
                </button>
              </div>
            </div>

            {/* Desktop Notification & Worker Profile Icons */}
            <div ref={notifContainerRef} className="hidden xl:flex items-center gap-2.5 shrink-0 relative">
              <button
                type="button"
                onClick={() => setShowNotifMenu((v) => !v)}
                aria-label="Application notifications"
                className="relative w-10 h-10 rounded-full bg-[#F5F5F2] dark:bg-[#1B1B1F] border border-black/[0.08] dark:border-white/[0.08] flex items-center justify-center text-[#111111] dark:text-white hover:border-[#FF6900] transition-colors cursor-pointer"
              >
                <Bell size={17} />
                {workerApps.length > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#FF6900] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {workerApps.length}
                  </span>
                )}
              </button>

              {user ? (
                <Link
                  to="/profile"
                  title={`${profile?.displayName || user.displayName || 'Worker'} Profile`}
                  className="w-10 h-10 rounded-full overflow-hidden border-2 border-black/[0.08] dark:border-white/[0.12] hover:border-[#FF6900] bg-[#F5F5F2] dark:bg-[#1B1B1F] flex items-center justify-center transition-colors shrink-0"
                >
                  {profile?.photoURL || user.photoURL ? (
                    <img
                      src={profile?.photoURL || user.photoURL}
                      alt="Worker profile"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <UserIcon size={17} className="text-[#111111] dark:text-white" />
                  )}
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => loginWithGoogle()}
                  title="Sign in to apply"
                  className="h-10 px-3.5 rounded-full bg-[#F5F5F2] dark:bg-[#1B1B1F] border border-black/[0.08] dark:border-white/[0.08] hover:border-[#FF6900] text-xs font-semibold text-[#111111] dark:text-white inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <UserIcon size={14} />
                  <span>Sign In</span>
                </button>
              )}

              {/* Notifications Popover */}
              {showNotifMenu && (
                <div className="absolute right-0 top-12 z-40 w-80 bg-white dark:bg-[#18181D] rounded-2xl border border-black/[0.1] dark:border-white/[0.1] shadow-2xl p-4">
                  <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-black/[0.06] dark:border-white/[0.08]">
                    <p className="text-xs font-bold text-[#111111] dark:text-white">
                      Work Application Updates
                    </p>
                    <Link
                      to="/my-work"
                      onClick={() => setShowNotifMenu(false)}
                      className="text-[11px] font-semibold text-[#FF6900] hover:underline"
                    >
                      Open My Work
                    </Link>
                  </div>
                  {!user ? (
                    <div className="py-4 text-center">
                      <p className="text-xs text-[#5C5B57] dark:text-[#9A9892] mb-3">
                        Sign in to track your piecework applications and payouts.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setShowNotifMenu(false);
                          loginWithGoogle();
                        }}
                        className="px-4 py-2 rounded-xl bg-[#FF6900] text-white text-xs font-semibold cursor-pointer"
                      >
                        Sign In with Google
                      </button>
                    </div>
                  ) : workerApps.length === 0 ? (
                    <p className="text-xs text-[#5C5B57] dark:text-[#9A9892] py-4 text-center">
                      No applications submitted yet.
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {workerApps.map((app) => (
                        <Link
                          key={app.id}
                          to="/my-work"
                          onClick={() => setShowNotifMenu(false)}
                          className="block p-2.5 rounded-xl bg-[#F5F5F2] dark:bg-[#202026] hover:border-[#FF6900]/40 border border-transparent transition-colors"
                        >
                          <p className="text-xs font-semibold text-[#111111] dark:text-white truncate">
                            {app.workName}
                          </p>
                          <p className="text-[11px] text-[#5C5B57] dark:text-[#9A9892] mt-0.5 flex items-center justify-between">
                            <span>{(app.productionStage || app.status).replace('_', ' ')}</span>
                            <span className="tabular-nums font-medium">
                              {app.requestedPieces} pcs
                            </span>
                          </p>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Expandable Advanced Filter Drawer */}
          {showFiltersPanel && (
            <div className="mt-4 pt-4 border-t border-black/[0.06] dark:border-white/[0.07] flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-[#5C5B57] dark:text-[#9A9892]">
                    Radius:
                  </span>
                  <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F5F5F2] dark:bg-[#1B1B1F]">
                    {[
                      { label: 'All', value: null },
                      { label: '1 km', value: 1 },
                      { label: '2 km', value: 2 },
                      { label: '5 km', value: 5 },
                    ].map((opt) => (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => {
                          if (opt.value !== null && !userLocation) {
                            requestLocation(false);
                          }
                          setSearchRadius(opt.value);
                        }}
                        className={cn(
                          'px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer',
                          searchRadius === opt.value
                            ? 'bg-white dark:bg-[#2A2A31] text-[#111111] dark:text-white shadow-xs'
                            : 'text-[#5C5B57] dark:text-[#9A9892] hover:text-[#111111] dark:hover:text-white'
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-[#5C5B57] dark:text-[#9A9892]">
                    Availability:
                  </span>
                  <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F5F5F2] dark:bg-[#1B1B1F]">
                    {[
                      { label: 'All Batches', value: 'all' as const },
                      { label: 'Open Only', value: 'available' as const },
                    ].map((st) => (
                      <button
                        key={st.value}
                        type="button"
                        onClick={() => setStatusFilter(st.value)}
                        className={cn(
                          'px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer',
                          statusFilter === st.value
                            ? 'bg-white dark:bg-[#2A2A31] text-[#111111] dark:text-white shadow-xs'
                            : 'text-[#5C5B57] dark:text-[#9A9892] hover:text-[#111111] dark:hover:text-white'
                        )}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <label
                    htmlFor="min-rate-select"
                    className="text-xs font-semibold text-[#5C5B57] dark:text-[#9A9892]"
                  >
                    Min Rate:
                  </label>
                  <select
                    id="min-rate-select"
                    value={minRateFilter}
                    onChange={(e) => setMinRateFilter(Number(e.target.value))}
                    className="px-2.5 py-1.5 rounded-xl bg-[#F5F5F2] dark:bg-[#1B1B1F] border border-black/[0.07] dark:border-white/[0.08] text-xs font-semibold text-[#111111] dark:text-white"
                  >
                    <option value={0}>Any rate</option>
                    <option value={3}>₹3+ / pc</option>
                    <option value={5}>₹5+ / pc</option>
                    <option value={10}>₹10+ / pc</option>
                    <option value={20}>₹20+ / pc</option>
                  </select>
                </div>
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="text-xs font-semibold text-[#FF6900] hover:underline cursor-pointer"
                >
                  Clear all filters
                </button>
              )}
            </div>
          )}
        </header>

        {/* BODY: LEFT VERTICAL CATEGORY SIDEBAR + RIGHT MAIN CONTENT */}
        <div className="flex flex-col lg:flex-row">
          {/* LEFT SIDEBAR — WORK CATEGORIES (Desktop Vertical) */}
          <aside className="hidden lg:block w-64 shrink-0 border-r border-black/[0.06] dark:border-white/[0.07] p-5 bg-[#FAF9F6] dark:bg-[#101013]">
            <div className="mb-4 px-2">
              <h2 className="text-sm font-bold text-[#111111] dark:text-white tracking-tight">
                Work Categories
              </h2>
              <p className="text-[11px] text-[#5C5B57] dark:text-[#9A9892] mt-0.5">
                Filter batches by skill
              </p>
            </div>

            <nav aria-label="Work Categories" className="space-y-1">
              {MARKETPLACE_CATEGORIES.map((cat) => {
                const isActive = selectedCategory === cat.id;
                const count = categoryCounts[cat.id] ?? 0;

                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleCategorySelect(cat.id, true)}
                    className={cn(
                      'w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-[13px] font-medium transition-colors text-left cursor-pointer',
                      isActive
                        ? 'bg-[#111111] text-white dark:bg-[#FF6900] dark:text-white shadow-xs'
                        : 'text-[#3D3C38] dark:text-[#C8C6C0] hover:bg-black/[0.04] dark:hover:bg-white/[0.05] hover:text-[#111111] dark:hover:text-white'
                    )}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={cn(
                          'shrink-0 transition-colors',
                          isActive ? 'text-[#FF6900] dark:text-white' : 'text-[#6E6C66] dark:text-[#8E8C86]'
                        )}
                      >
                        {CATEGORY_ICON_MAP[cat.id]}
                      </span>
                      <span className="truncate">{cat.label}</span>
                    </span>
                    <span
                      className={cn(
                        'text-[11px] font-mono tabular-nums shrink-0',
                        isActive ? 'text-white/80' : 'text-[#85837D]'
                      )}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Mobile Horizontal Category Selector */}
          <div className="lg:hidden px-4 py-3 border-b border-black/[0.06] dark:border-white/[0.07] bg-[#FAF9F6] dark:bg-[#101013] overflow-x-auto">
            <div className="flex items-center gap-2 min-w-max">
              {MARKETPLACE_CATEGORIES.map((cat) => {
                const isActive = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleCategorySelect(cat.id, false)}
                    className={cn(
                      'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer',
                      isActive
                        ? 'bg-[#111111] text-white dark:bg-[#FF6900] dark:text-white'
                        : 'bg-white dark:bg-[#19191E] text-[#3D3C38] dark:text-[#C8C6C0] border border-black/[0.08] dark:border-white/[0.08]'
                    )}
                  >
                    {CATEGORY_ICON_MAP[cat.id]}
                    <span>{cat.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* RIGHT MAIN WORKSPACE */}
          <div className="flex-1 min-w-0 p-4 sm:p-6 lg:p-7 space-y-8">
            {/* ROW 1: FEATURED WORK BANNER (LEFT) + TWO PROMO PANELS (RIGHT) */}
            <section aria-label="Featured opportunities" className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
              {/* Large Visual Hero Banner */}
              <div className="xl:col-span-8 bg-[#F4F0EA] dark:bg-[#18181D] rounded-2xl border border-black/[0.06] dark:border-white/[0.08] overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch min-h-[290px]">
                <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
                  <div>
                    <p className="text-[11px] font-bold tracking-[0.16em] uppercase text-[#FF6900] mb-3">
                      FEATURED OPPORTUNITY
                    </p>
                    <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.5rem] font-extrabold tracking-tight leading-[1.06] text-[#111111] dark:text-white max-w-md [text-wrap:balance]">
                      FIND WORK. EARN BY PIECE.
                    </h1>
                    <p className="mt-3 text-sm sm:text-[15px] text-[#4E4D49] dark:text-[#B4B2AC] leading-relaxed max-w-md">
                      Discover local piece-based work opportunities that match your skills.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <button
                      type="button"
                      onClick={scrollToListings}
                      className="px-5 py-3 rounded-xl bg-[#FF6900] hover:bg-[#E55E00] text-white text-xs sm:text-[13px] font-bold tracking-wide inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
                    >
                      <span>EXPLORE AVAILABLE WORK</span>
                      <ArrowRight size={15} />
                    </button>

                    {/* Slide indicators for featured industrial visuals */}
                    <div className="flex items-center gap-1.5" role="tablist" aria-label="Workshop highlights">
                      {HERO_FEATURED_VISUALS.map((slide, idx) => (
                        <button
                          key={slide.id}
                          type="button"
                          onClick={() => setHeroSlide(idx)}
                          aria-label={slide.caption}
                          aria-selected={heroSlide === idx}
                          className={cn(
                            'h-2 rounded-full transition-all cursor-pointer',
                            heroSlide === idx
                              ? 'w-6 bg-[#FF6900]'
                              : 'w-2 bg-black/20 dark:bg-white/25 hover:bg-black/40'
                          )}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right Authentic Industrial Photograph */}
                <div className="md:col-span-5 relative min-h-[210px] md:min-h-full bg-[#E5E1D8] dark:bg-[#202026] overflow-hidden">
                  <img
                    src={heroSlideData.image}
                    alt={heroSlideData.alt}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="hidden md:block absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-[#F4F0EA] dark:from-[#18181D] to-transparent pointer-events-none" />
                  <div className="absolute inset-x-0 bottom-0 p-3.5 bg-gradient-to-t from-black/75 via-black/30 to-transparent">
                    <p className="text-[11px] font-medium text-white/95 truncate">
                      {heroSlideData.caption}
                    </p>
                  </div>
                </div>
              </div>

              {/* Right Stacked Secondary Promotional Panels (Real Live Data) */}
              <div className="xl:col-span-4 flex flex-col gap-5">
                {/* Panel 1: NEW OPPORTUNITIES */}
                <div className="flex-1 bg-[#FBF4EC] dark:bg-[#1B1918] rounded-2xl border border-black/[0.06] dark:border-white/[0.08] p-5 flex items-center justify-between gap-4">
                  <div className="min-w-0 flex flex-col justify-between h-full">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#FF6900]">
                        NEW OPPORTUNITIES
                      </p>
                      <h2 className="mt-1.5 text-base font-bold text-[#111111] dark:text-white leading-snug line-clamp-1">
                        {loading
                          ? 'Syncing live listings...'
                          : promoSummary.newestWork
                          ? promoSummary.newestWork.name
                          : 'No open batches right now'}
                      </h2>
                      <p className="mt-1 text-xs text-[#5C5B57] dark:text-[#A4A19B] tabular-nums">
                        {loading
                          ? 'Fetching latest batch rates'
                          : promoSummary.newestWork
                          ? `${promoSummary.openCount} active · ₹${promoSummary.newestWork.pricePerPiece} / piece`
                          : 'New factory orders appear automatically'}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCategory('all');
                        setSortBy('newest');
                        scrollToListings();
                      }}
                      className="mt-3 text-xs font-bold text-[#111111] dark:text-white hover:text-[#FF6900] inline-flex items-center gap-1.5 w-fit transition-colors cursor-pointer"
                    >
                      <span>View newest</span>
                      <ArrowRight size={13} />
                    </button>
                  </div>

                  <div className="w-20 h-20 rounded-xl overflow-hidden shrink-0 bg-[#EFE6DC] dark:bg-[#262322] border border-black/[0.06] dark:border-white/[0.08]">
                    <img
                      src={promoSummary.newestWork?.photos?.[0] || PROMO_THUMBS.newOpportunities}
                      alt="Latest factory piecework opportunity"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>

                {/* Panel 2: NEARBY WORK */}
                <div className="flex-1 bg-[#EFF3F6] dark:bg-[#171A1F] rounded-2xl border border-black/[0.06] dark:border-white/[0.08] p-5 flex items-center justify-between gap-4">
                  <div className="min-w-0 flex flex-col justify-between h-full">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#111111] dark:text-[#FF6900]">
                        NEARBY WORK
                      </p>
                      <h2 className="mt-1.5 text-base font-bold text-[#111111] dark:text-white leading-snug line-clamp-1">
                        {userLocation
                          ? promoSummary.closestWork
                            ? promoSummary.closestWork.name
                            : 'GPS Active Near You'
                          : 'Local Dispatch Zones'}
                      </h2>
                      <p className="mt-1 text-xs text-[#5C5B57] dark:text-[#A4A19B] tabular-nums">
                        {userLocation
                          ? promoSummary.closestDistance !== undefined
                            ? `${promoSummary.nearbyCount} matched · Closest ${promoSummary.closestDistance.toFixed(1)} km`
                            : `${promoSummary.geoTaggedCount} location-tagged listings`
                          : locationError || `${promoSummary.geoTaggedCount} geo-tagged batches available`}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (userLocation) {
                          setSortBy('nearest');
                          if (searchRadius === null) setSearchRadius(5);
                          scrollToListings();
                        } else {
                          requestLocation(true);
                        }
                      }}
                      className="mt-3 text-xs font-bold text-[#111111] dark:text-white hover:text-[#FF6900] inline-flex items-center gap-1.5 w-fit transition-colors cursor-pointer"
                    >
                      <span>{userLocation ? 'Browse nearest' : 'Enable location'}</span>
                      <ArrowRight size={13} />
                    </button>
                  </div>

                  <div className="w-20 h-20 rounded-xl overflow-hidden shrink-0 bg-[#E2E7EC] dark:bg-[#22262E] border border-black/[0.06] dark:border-white/[0.08]">
                    <img
                      src={promoSummary.closestWork?.photos?.[0] || PROMO_THUMBS.nearbyWork}
                      alt="Nearby packaging and dispatch work"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* ROW 2: POPULAR WORK CATEGORIES */}
            <section aria-label="Popular work categories">
              <div className="flex items-center justify-between gap-4 mb-4">
                <h2 className="font-display text-lg sm:text-xl font-bold text-[#111111] dark:text-white tracking-tight">
                  Popular work categories
                </h2>
                <button
                  type="button"
                  onClick={() => handleCategorySelect('all', true)}
                  className="text-xs font-bold text-[#FF6900] hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>View all categories</span>
                  <ArrowRight size={13} />
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5 sm:gap-4">
                {popularCategories.map((cat) => {
                  const count = categoryCounts[cat.id] ?? 0;
                  const isActive = selectedCategory === cat.id;

                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => handleCategorySelect(cat.id, true)}
                      style={{
                        ['--tile-bg-light' as any]: cat.tileBgLight || '#F5F5F2',
                        ['--tile-bg-dark' as any]: cat.tileBgDark || '#19191D',
                      }}
                      className={cn(
                        'group text-left rounded-2xl p-3.5 border transition-all duration-200 hover:-translate-y-0.5 cursor-pointer flex flex-col bg-[var(--tile-bg-light)] dark:bg-[var(--tile-bg-dark)]',
                        isActive
                          ? 'border-[#FF6900] ring-1 ring-[#FF6900]/40'
                          : 'border-black/[0.06] dark:border-white/[0.07] hover:border-[#FF6900]/50'
                      )}
                    >
                      <div className="aspect-[4/3] w-full rounded-xl overflow-hidden bg-white dark:bg-[#121215] mb-3 border border-black/[0.04] dark:border-white/[0.05]">
                        {cat.image ? (
                          <img
                            src={cat.image}
                            alt={cat.label}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[#FF6900]">
                            {CATEGORY_ICON_MAP[cat.id]}
                          </div>
                        )}
                      </div>

                      <h3 className="text-[14px] font-bold text-[#111111] dark:text-white leading-snug line-clamp-1 group-hover:text-[#FF6900] transition-colors">
                        {cat.label}
                      </h3>
                      <p className="mt-1 text-[11px] text-[#5C5B57] dark:text-[#9A9892] line-clamp-2 leading-relaxed">
                        {cat.description}
                      </p>
                      <p className="mt-auto pt-2.5 text-[11px] font-semibold text-[#111111] dark:text-[#E2E0DA] tabular-nums">
                        {count > 0
                          ? `${count} ${count === 1 ? 'listing' : 'listings'}`
                          : 'Explore category'}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* ROW 3: AVAILABLE WORK NEAR YOU (MAIN LISTING GRID) */}
            <section ref={listingsRef} id="available-work-listings" className="scroll-mt-24">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 mb-6 border-b border-black/[0.07] dark:border-white/[0.08]">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-[#111111] dark:text-white uppercase">
                      AVAILABLE WORK NEAR YOU
                    </h2>
                    <span className="text-xs font-mono tabular-nums text-[#FF6900] font-bold">
                      ({filteredAndSortedWorks.length})
                    </span>
                  </div>
                  <p className="mt-1 text-xs sm:text-[13px] text-[#5C5B57] dark:text-[#9A9892]">
                    {selectedCategory === 'all'
                      ? 'Showing real-time factory piecework listings across all operations.'
                      : `Filtered by ${activeCategoryDef.label} · ${activeCategoryDef.description}`}
                  </p>
                </div>

                {/* Inline Radius + Status + Clear Controls */}
                <div className="flex flex-wrap items-center gap-2">
                  {userLocation ? (
                    <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F5F5F2] dark:bg-[#1B1B1F] border border-black/[0.06] dark:border-white/[0.08]">
                      {[
                        { label: '1 km', value: 1 },
                        { label: '2 km', value: 2 },
                        { label: '5 km', value: 5 },
                        { label: 'All', value: null },
                      ].map((rad) => (
                        <button
                          key={rad.label}
                          type="button"
                          onClick={() => setSearchRadius(rad.value)}
                          className={cn(
                            'px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer',
                            searchRadius === rad.value
                              ? 'bg-[#FF6900] text-white'
                              : 'text-[#5C5B57] dark:text-[#9A9892] hover:text-[#111111] dark:hover:text-white'
                          )}
                        >
                          {rad.label}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => requestLocation(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F5F5F2] dark:bg-[#1B1B1F] border border-black/[0.08] dark:border-white/[0.08] hover:border-[#FF6900] text-xs font-semibold text-[#111111] dark:text-white transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Navigation size={13} className="text-[#FF6900]" />
                      <span>Use My Location</span>
                    </button>
                  )}

                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={clearAllFilters}
                      className="px-3 py-2 rounded-xl text-xs font-semibold text-[#FF6900] bg-[#FF6900]/10 hover:bg-[#FF6900]/15 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Reset
                    </button>
                  )}
                </div>
              </div>

              {/* Listings Grid (2–3 Columns depending on screen width) */}
              {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                  {[1, 2, 3, 4, 5, 6].map((i) => (
                    <div
                      key={i}
                      className="animate-pulse rounded-2xl bg-[#F5F5F2] dark:bg-[#1B1B1F] border border-black/[0.06] dark:border-white/[0.06] h-[390px]"
                    />
                  ))}
                </div>
              ) : filteredAndSortedWorks.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                  {filteredAndSortedWorks.map(({ work, distance }) => (
                    <MarketplaceWorkCard key={work.id} work={work} distance={distance} />
                  ))}
                </div>
              ) : (
                <div className="text-center py-16 px-6 rounded-2xl bg-[#FAF9F6] dark:bg-[#17171B] border border-black/[0.07] dark:border-white/[0.08]">
                  <div className="w-14 h-14 rounded-2xl bg-[#F5F5F2] dark:bg-[#222228] border border-black/[0.06] dark:border-white/[0.08] flex items-center justify-center mx-auto mb-4 text-[#FF6900]">
                    <MapPin size={24} />
                  </div>
                  <h3 className="text-lg font-bold text-[#111111] dark:text-white">
                    No matching piecework batches found
                  </h3>
                  <p className="mt-1.5 text-sm text-[#5C5B57] dark:text-[#9A9892] max-w-md mx-auto">
                    {searchRadius !== null
                      ? `Try expanding your search distance beyond ${searchRadius} km or clearing your category and keyword filters.`
                      : 'No listings matched your current search criteria. Reset filters to view every open opportunity.'}
                  </p>
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={clearAllFilters}
                      className="mt-5 px-5 py-2.5 rounded-xl bg-[#111111] hover:bg-[#FF6900] dark:bg-[#FF6900] dark:hover:bg-[#E55E00] text-white text-xs font-bold transition-colors cursor-pointer"
                    >
                      Show All Available Work
                    </button>
                  )}
                </div>
              )}
            </section>
          </div>
        </div>

        {/* BOTTOM INFORMATION STRIP (Inspired by Reference Footer Benefits) */}
        <footer className="border-t border-black/[0.07] dark:border-white/[0.08] bg-[#FAF9F6] dark:bg-[#101013] px-5 sm:px-8 py-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-[#FF6900]/10 text-[#FF6900] flex items-center justify-center shrink-0">
                <Compass size={18} />
              </div>
              <div>
                <p className="text-[13px] font-bold text-[#111111] dark:text-white">
                  Local Work Opportunities
                </p>
                <p className="text-xs text-[#5C5B57] dark:text-[#9A9892]">
                  Discover batches close to your area
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-[#FF6900]/10 text-[#FF6900] flex items-center justify-center shrink-0">
                <Briefcase size={18} />
              </div>
              <div>
                <p className="text-[13px] font-bold text-[#111111] dark:text-white">
                  Transparent Piece Rates
                </p>
                <p className="text-xs text-[#5C5B57] dark:text-[#9A9892]">
                  Clear per-piece pay before applying
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-[#FF6900]/10 text-[#FF6900] flex items-center justify-center shrink-0">
                <ShieldCheck size={18} />
              </div>
              <div>
                <p className="text-[13px] font-bold text-[#111111] dark:text-white">
                  Verified Business Listings
                </p>
                <p className="text-xs text-[#5C5B57] dark:text-[#9A9892]">
                  Direct dispatch from reviewed units
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-[#FF6900]/10 text-[#FF6900] flex items-center justify-center shrink-0">
                <TrendingUp size={18} />
              </div>
              <div>
                <p className="text-[13px] font-bold text-[#111111] dark:text-white">
                  Work Progress Tracking
                </p>
                <p className="text-xs text-[#5C5B57] dark:text-[#9A9892]">
                  Track dispatches, checks & payouts
                </p>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
