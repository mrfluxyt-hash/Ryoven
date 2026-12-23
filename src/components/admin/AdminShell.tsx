import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { collection, onSnapshot, orderBy, query, limit } from 'firebase/firestore';
import {
  Activity,
  BarChart3,
  Bell,
  Briefcase,
  Building2,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  ExternalLink,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Package,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Sun,
  Truck,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../AuthContext';
import { useTheme } from '../../ThemeContext';
import { logout, db } from '../../firebase';
import { cn } from '../../lib/utils';

export type AdminTabId =
  | 'overview'
  | 'workers'
  | 'businesses'
  | 'listings'
  | 'assignments'
  | 'orders'
  | 'materials'
  | 'quality'
  | 'payments'
  | 'reports'
  | 'settings';

interface AdminShellContextValue {
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  activeTab: AdminTabId;
}

const AdminShellContext = createContext<AdminShellContextValue>({
  searchQuery: '',
  setSearchQuery: () => {},
  activeTab: 'overview',
});

export const useAdminShell = () => useContext(AdminShellContext);

interface SidebarItem {
  id: AdminTabId;
  label: string;
  icon: React.ReactNode;
  to: string;
  group: 'core' | 'operations' | 'system';
}

const SIDEBAR_ITEMS: SidebarItem[] = [
  {
    id: 'overview',
    label: 'Overview',
    icon: <LayoutDashboard size={16} />,
    to: '/admin',
    group: 'core',
  },
  {
    id: 'workers',
    label: 'Workers',
    icon: <Users size={16} />,
    to: '/admin?tab=workers',
    group: 'core',
  },
  {
    id: 'businesses',
    label: 'Businesses',
    icon: <Building2 size={16} />,
    to: '/admin?tab=businesses',
    group: 'core',
  },
  {
    id: 'listings',
    label: 'Work Listings',
    icon: <Briefcase size={16} />,
    to: '/admin?tab=listings',
    group: 'core',
  },
  {
    id: 'assignments',
    label: 'Assignments',
    icon: <ClipboardList size={16} />,
    to: '/admin?tab=assignments',
    group: 'core',
  },
  {
    id: 'orders',
    label: 'Orders',
    icon: <Package size={16} />,
    to: '/admin?tab=orders',
    group: 'core',
  },
  {
    id: 'materials',
    label: 'Material Tracking',
    icon: <Truck size={16} />,
    to: '/admin?tab=materials',
    group: 'operations',
  },
  {
    id: 'quality',
    label: 'Quality Control',
    icon: <CheckCircle2 size={16} />,
    to: '/admin?tab=quality',
    group: 'operations',
  },
  {
    id: 'payments',
    label: 'Payments',
    icon: <CreditCard size={16} />,
    to: '/admin?tab=payments',
    group: 'operations',
  },
  {
    id: 'reports',
    label: 'Reports & Analytics',
    icon: <BarChart3 size={16} />,
    to: '/admin?tab=reports',
    group: 'system',
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: <Settings size={16} />,
    to: '/admin?tab=settings',
    group: 'system',
  },
];

const TAB_TITLES: Record<AdminTabId, string> = {
  overview: 'Operations Overview',
  workers: 'Worker Directory',
  businesses: 'Partner Businesses & Admins',
  listings: 'Work Listings',
  assignments: 'Worker Assignments',
  orders: 'Order Lifecycle',
  materials: 'Material Tracking',
  quality: 'Quality Control',
  payments: 'Worker Payments',
  reports: 'Reports & Analytics',
  settings: 'Console Settings',
};

export function AdminShell({ children }: { children: React.ReactNode }) {
  const { user, profile, isAdmin, isSuperAdmin } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [recentAlerts, setRecentAlerts] = useState<
    { id: string; title: string; subtitle: string; href: string }[]
  >([]);

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!isAdmin && !isSuperAdmin) return;
    const q = query(
      collection(db, 'applications'),
      orderBy('appliedAt', 'desc'),
      limit(6)
    );
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const items = snap.docs.map((docSnap) => {
          const data = docSnap.data();
          return {
            id: docSnap.id,
            title: `${data.applicantName || 'Worker'} · ${data.requestedPieces || 0} pcs`,
            subtitle: `${data.workName || 'Piecework batch'} (${(
              data.productionStage ||
              data.status ||
              'pending'
            ).replace(/_/g, ' ')})`,
            href: '/admin/applications',
          };
        });
        setRecentAlerts(items);
      },
      () => {
        setRecentAlerts([]);
      }
    );
    return () => unsubscribe();
  }, [isAdmin, isSuperAdmin]);

  const rawTab = searchParams.get('tab') as AdminTabId | null;

  const getActiveTab = (): AdminTabId => {
    if (location.pathname === '/admin/all-work' || location.pathname === '/admin/add-work' || location.pathname.startsWith('/admin/work/')) {
      return 'listings';
    }
    if (location.pathname === '/admin/applications') {
      return 'orders';
    }
    if (location.pathname === '/admin/requests') {
      return 'businesses';
    }
    if (rawTab && SIDEBAR_ITEMS.some((i) => i.id === rawTab)) {
      return rawTab;
    }
    return 'overview';
  };

  const activeTab = getActiveTab();

  const getPageTitle = () => {
    if (location.pathname === '/admin/add-work') return 'Publish New Work';
    if (location.pathname === '/admin/all-work') return 'All Work Listings';
    if (location.pathname.startsWith('/admin/work/')) return 'Work Batch Details';
    if (location.pathname === '/admin/applications') return 'Production & Orders Control';
    if (location.pathname === '/admin/requests') return 'Super Admin · Access Requests';
    return TAB_TITLES[activeTab];
  };

  const handleLogout = async () => {
    setProfileOpen(false);
    await logout();
    navigate('/');
  };

  const displayName =
    profile?.displayName || user?.displayName || user?.email?.split('@')[0] || 'Admin';

  const renderNavGroup = (group: 'core' | 'operations' | 'system', heading?: string) => {
    const groupItems = SIDEBAR_ITEMS.filter((item) => item.group === group);
    return (
      <div className="space-y-1">
        {heading && (
          <p className="px-3.5 pt-3 pb-1 text-[10px] font-mono uppercase tracking-[0.2em] text-[#858585]">
            {heading}
          </p>
        )}
        {groupItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <Link
              key={item.id}
              to={item.to}
              className={cn(
                'flex items-center gap-3 px-3.5 py-2.5 rounded-full text-xs font-semibold tracking-tight transition-all whitespace-nowrap',
                isActive
                  ? 'bg-[#080808] text-white dark:bg-[#FF6900] dark:text-[#080808] shadow-sm'
                  : 'text-[#5C5B57] dark:text-[#A4A39D] hover:text-[#080808] dark:hover:text-white hover:bg-[#080808]/[0.05] dark:hover:bg-white/[0.06]'
              )}
            >
              <span
                className={cn(
                  'shrink-0 transition-colors',
                  isActive
                    ? 'text-[#FF6900] dark:text-[#080808]'
                    : 'text-[#858585]'
                )}
              >
                {item.icon}
              </span>
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </div>
    );
  };

  const SidebarBody = () => (
    <div className="flex flex-col h-full justify-between">
      <div>
        {/* Brand Lockup */}
        <div className="flex items-center justify-between gap-2 px-2 pb-5 mb-3 border-b border-black/10 dark:border-white/10">
          <Link to="/admin" className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl overflow-hidden bg-black border border-black/15 dark:border-white/20 flex items-center justify-center shrink-0">
              <img
                src="/assets/aistudio/946328507_1457322593093618_5114736727256415926_n_ca22eaa5.jpg"
                alt="RYOVEN"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover scale-125"
              />
            </span>
            <div className="min-w-0">
              <p className="font-display font-black text-base tracking-tight text-[#080808] dark:text-white leading-none">
                RYO<span className="text-[#FF6900]">VEN</span>
              </p>
              <p className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#858585] mt-1">
                Admin Suite
              </p>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1.5 rounded-full text-[#858585] hover:text-[#080808] dark:hover:text-white"
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        {/* Navigation Groups */}
        <nav aria-label="Admin sidebar navigation" className="space-y-1">
          {renderNavGroup('core')}
          {renderNavGroup('operations', 'Operations')}
          {renderNavGroup('system', 'System')}
        </nav>
      </div>

      {/* Bottom Direct Console Shortcuts */}
      <div className="pt-4 mt-5 border-t border-black/10 dark:border-white/10 space-y-1.5">
        <Link
          to="/admin/applications"
          className="flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-semibold text-[#5C5B57] dark:text-[#A4A39D] hover:bg-[#080808]/[0.05] dark:hover:bg-white/[0.06] hover:text-[#080808] dark:hover:text-white transition-colors"
        >
          <span className="flex items-center gap-2">
            <Activity size={14} className="text-[#FF6900]" />
            <span>Production Desk</span>
          </span>
          <ExternalLink size={12} className="text-[#858585]" />
        </Link>

        {isSuperAdmin && (
          <Link
            to="/admin/requests"
            className="flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-semibold text-[#5C5B57] dark:text-[#A4A39D] hover:bg-[#080808]/[0.05] dark:hover:bg-white/[0.06] hover:text-[#080808] dark:hover:text-white transition-colors"
          >
            <span className="flex items-center gap-2">
              <ShieldCheck size={14} className="text-[#FF6900]" />
              <span>Access Requests</span>
            </span>
            <ExternalLink size={12} className="text-[#858585]" />
          </Link>
        )}

        <Link
          to="/"
          className="flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-semibold text-[#5C5B57] dark:text-[#A4A39D] hover:bg-[#080808]/[0.05] dark:hover:bg-white/[0.06] hover:text-[#080808] dark:hover:text-white transition-colors"
        >
          <span className="flex items-center gap-2">
            <Layers size={14} className="text-[#858585]" />
            <span>Public Marketplace</span>
          </span>
          <ExternalLink size={12} className="text-[#858585]" />
        </Link>
      </div>
    </div>
  );

  return (
    <AdminShellContext.Provider value={{ searchQuery, setSearchQuery, activeTab }}>
      <div className="min-h-screen bg-[#E9E7E1] dark:bg-[#070709] text-[#080808] dark:text-[#F1F0EC] p-2 sm:p-4 lg:p-5 transition-colors">
        {/* Outer Rounded Architectural Frame (Inspired by Reference) */}
        <div className="max-w-[1460px] mx-auto min-h-[calc(100vh-2.5rem)] rounded-[28px] sm:rounded-[34px] bg-[#F5F4F0] dark:bg-[#0C0C0F] border border-black/10 dark:border-white/10 shadow-[0_24px_70px_rgba(8,8,8,0.10)] dark:shadow-[0_24px_70px_rgba(0,0,0,0.65)] p-3 sm:p-5 flex gap-5">
          {/* Desktop Fixed Floating Sidebar */}
          <aside className="hidden lg:flex w-[250px] shrink-0 flex-col bg-white dark:bg-[#121216] rounded-[26px] border border-black/[0.08] dark:border-white/10 p-4 shadow-sm sticky top-5 max-h-[calc(100vh-3.5rem)] overflow-y-auto">
            <SidebarBody />
          </aside>

          {/* Mobile Drawer Sidebar */}
          {mobileMenuOpen && (
            <div className="fixed inset-0 z-50 lg:hidden flex">
              <div
                className="fixed inset-0 bg-black/50 backdrop-blur-xs"
                onClick={() => setMobileMenuOpen(false)}
              />
              <aside className="relative z-10 w-[270px] max-w-[85vw] h-full bg-white dark:bg-[#121216] p-5 overflow-y-auto border-r border-black/10 dark:border-white/10 shadow-2xl">
                <SidebarBody />
              </aside>
            </div>
          )}

          {/* Right Main Workspace */}
          <div className="flex-1 min-w-0 flex flex-col">
            {/* Compact Top Workspace Header */}
            <header className="flex flex-wrap items-center justify-between gap-3 pb-5 mb-5 border-b border-black/[0.08] dark:border-white/10">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  aria-label="Open admin menu"
                  className="lg:hidden w-10 h-10 rounded-full bg-white dark:bg-[#141418] border border-black/10 dark:border-white/15 flex items-center justify-center text-[#080808] dark:text-white shrink-0"
                >
                  <Menu size={18} />
                </button>
                <div className="min-w-0">
                  <p className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#FF6900]">
                    RYOVEN Console
                  </p>
                  <h1 className="font-display font-black text-xl sm:text-2xl tracking-tight text-[#080808] dark:text-white truncate">
                    {getPageTitle()}
                  </h1>
                </div>
              </div>

              <div className="flex items-center gap-2 sm:gap-2.5 flex-wrap">
                {/* Search Input */}
                <div className="relative hidden sm:flex items-center">
                  <Search
                    size={14}
                    className="absolute left-3.5 text-[#858585] pointer-events-none"
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter listings, workers..."
                    aria-label="Search admin workspace"
                    className="w-48 md:w-56 h-10 pl-9 pr-8 rounded-full bg-white dark:bg-[#141418] border border-black/10 dark:border-white/15 text-xs text-[#080808] dark:text-white placeholder:text-[#858585] focus:outline-none focus:border-[#FF6900] transition-colors"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2.5 text-[#858585] hover:text-[#080808] dark:hover:text-white"
                      aria-label="Clear search"
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>

                {/* Quick Action Button */}
                <Link
                  to="/admin/add-work"
                  className="h-10 px-4 rounded-full bg-[#080808] text-white dark:bg-[#FF6900] dark:text-[#080808] hover:bg-[#FF6900] hover:text-[#080808] dark:hover:bg-[#FF8229] text-xs font-bold tracking-tight inline-flex items-center gap-1.5 transition-colors shadow-sm whitespace-nowrap shrink-0"
                >
                  <Plus size={15} />
                  <span>Publish Work</span>
                </Link>

                {/* Notifications Button */}
                <div className="relative" ref={notifRef}>
                  <button
                    type="button"
                    onClick={() => setNotifOpen((prev) => !prev)}
                    aria-label="Notifications"
                    className="w-10 h-10 rounded-full bg-white dark:bg-[#141418] border border-black/10 dark:border-white/15 hover:border-[#FF6900] flex items-center justify-center text-[#080808] dark:text-white transition-colors relative cursor-pointer"
                  >
                    <Bell size={16} />
                    {recentAlerts.length > 0 && (
                      <span className="absolute top-2 right-2.5 w-2 h-2 rounded-full bg-[#FF6900]" />
                    )}
                  </button>

                  {notifOpen && (
                    <div className="absolute right-0 top-full mt-2 w-72 rounded-2xl bg-white dark:bg-[#141418] border border-black/10 dark:border-white/15 shadow-2xl p-3 z-50">
                      <div className="flex items-center justify-between pb-2 mb-2 border-b border-black/10 dark:border-white/10">
                        <span className="text-xs font-bold text-[#080808] dark:text-white">
                          Recent Activity Alerts
                        </span>
                        <Link
                          to="/admin/applications"
                          onClick={() => setNotifOpen(false)}
                          className="text-[11px] font-semibold text-[#FF6900] hover:underline"
                        >
                          View All
                        </Link>
                      </div>
                      {recentAlerts.length > 0 ? (
                        <div className="space-y-1.5 max-h-64 overflow-y-auto">
                          {recentAlerts.map((alert) => (
                            <Link
                              key={alert.id}
                              to={alert.href}
                              onClick={() => setNotifOpen(false)}
                              className="block p-2.5 rounded-xl hover:bg-[#F5F4F0] dark:hover:bg-white/5 transition-colors"
                            >
                              <p className="text-xs font-semibold text-[#080808] dark:text-white truncate">
                                {alert.title}
                              </p>
                              <p className="text-[11px] text-[#858585] truncate mt-0.5 capitalize">
                                {alert.subtitle}
                              </p>
                            </Link>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-[#858585] py-4 text-center">
                          No recent production alerts.
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* Theme Toggle Button */}
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label="Toggle Light/Dark Mode"
                  className="w-10 h-10 rounded-full bg-white dark:bg-[#141418] border border-black/10 dark:border-white/15 hover:border-[#FF6900] flex items-center justify-center text-[#080808] dark:text-white transition-colors cursor-pointer"
                >
                  {isDark ? <Sun size={16} /> : <Moon size={16} />}
                </button>

                {/* Admin Profile Pill */}
                <div className="relative" ref={profileRef}>
                  <button
                    type="button"
                    onClick={() => setProfileOpen((prev) => !prev)}
                    className="h-10 pl-1.5 pr-3 rounded-full bg-white dark:bg-[#141418] border border-black/10 dark:border-white/15 hover:border-[#FF6900] flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <span className="w-7 h-7 rounded-full bg-[#080808] text-[#FF6900] font-display font-black text-xs flex items-center justify-center overflow-hidden shrink-0">
                      {profile?.photoURL || user?.photoURL ? (
                        <img
                          src={profile?.photoURL || user?.photoURL || ''}
                          alt={displayName}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        displayName.charAt(0).toUpperCase()
                      )}
                    </span>
                    <span className="hidden md:inline text-xs font-bold text-[#080808] dark:text-white max-w-[100px] truncate">
                      {displayName.split(' ')[0]}
                    </span>
                  </button>

                  {profileOpen && (
                    <div className="absolute right-0 top-full mt-2 w-56 rounded-2xl bg-white dark:bg-[#141418] border border-black/10 dark:border-white/15 shadow-2xl p-2 z-50">
                      <div className="px-3 py-2 border-b border-black/10 dark:border-white/10 mb-1">
                        <p className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#FF6900]">
                          {isSuperAdmin ? 'Super Admin' : 'Factory Admin'}
                        </p>
                        <p className="text-xs font-bold text-[#080808] dark:text-white truncate mt-0.5">
                          {user?.email}
                        </p>
                      </div>

                      <Link
                        to="/profile"
                        onClick={() => setProfileOpen(false)}
                        className="block px-3 py-2 rounded-xl text-xs font-medium text-[#080808] dark:text-[#F1F0EC] hover:bg-[#F5F4F0] dark:hover:bg-white/5"
                      >
                        My Profile
                      </Link>
                      <Link
                        to="/admin/all-work"
                        onClick={() => setProfileOpen(false)}
                        className="block px-3 py-2 rounded-xl text-xs font-medium text-[#080808] dark:text-[#F1F0EC] hover:bg-[#F5F4F0] dark:hover:bg-white/5"
                      >
                        Manage Work Listings
                      </Link>
                      {isSuperAdmin && (
                        <Link
                          to="/admin/requests"
                          onClick={() => setProfileOpen(false)}
                          className="block px-3 py-2 rounded-xl text-xs font-medium text-[#FF6900] hover:bg-[#F5F4F0] dark:hover:bg-white/5"
                        >
                          Admin Access Requests
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full text-left px-3 py-2 mt-1 border-t border-black/10 dark:border-white/10 rounded-xl text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-500/10 flex items-center gap-2 cursor-pointer"
                      >
                        <LogOut size={13} />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </header>

            {/* Main Dashboard Content */}
            <div className="flex-1 min-w-0">{children}</div>
          </div>
        </div>
      </div>
    </AdminShellContext.Provider>
  );
}
