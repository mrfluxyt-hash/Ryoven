import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Building2,
  CheckCircle2,
  CreditCard,
  Download,
  ExternalLink,
  Moon,
  Package,
  Phone,
  Plus,
  ShieldCheck,
  Sun,
  Truck,
  Users,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  AreaChart,
  Area,
} from 'recharts';
import { AdminTabId } from './AdminShell';
import { Application, Work } from '../../types';
import { useTheme } from '../../ThemeContext';

export interface AdminUserRecord {
  id: string;
  displayName?: string;
  phoneNumber?: string;
  city?: string;
  address?: string;
  rating?: number;
  photoURL?: string;
  createdAt?: any;
}

export interface AdminBusinessRecord {
  id: string;
  email?: string;
  role?: string;
  createdAt?: any;
}

interface AdminSectionViewsProps {
  activeTab: AdminTabId;
  searchQuery: string;
  works: Work[];
  applications: Application[];
  workers: AdminUserRecord[];
  businesses: AdminBusinessRecord[];
  weeklyData: { day: string; requests: number; dispatched: number }[];
  workDistributionData: { name: string; assigned: number; remaining: number; apps: number }[];
  isSuperAdmin: boolean;
  onExportCsv: () => void;
}

export function AdminSectionViews({
  activeTab,
  searchQuery,
  works,
  applications,
  workers,
  businesses,
  weeklyData,
  workDistributionData,
  isSuperAdmin,
  onExportCsv,
}: AdminSectionViewsProps) {
  const { isDark, toggleTheme } = useTheme();
  const q = searchQuery.trim().toLowerCase();

  const matches = (val?: string) => !q || (val || '').toLowerCase().includes(q);

  if (activeTab === 'workers') {
    const filteredWorkers = workers.filter(
      (w) =>
        matches(w.displayName) || matches(w.city) || matches(w.phoneNumber)
    );

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#121216] p-5 rounded-[24px] border border-black/[0.08] dark:border-white/10">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#FF6900]">
              Workforce Registry
            </p>
            <h2 className="font-display font-black text-xl text-[#080808] dark:text-white mt-0.5">
              Registered Workers ({filteredWorkers.length})
            </h2>
          </div>
          <Link
            to="/admin/applications"
            className="px-4 py-2.5 rounded-full bg-[#080808] text-white dark:bg-[#FF6900] dark:text-[#080808] text-xs font-bold inline-flex items-center gap-1.5"
          >
            <span>Open Applications Desk</span>
            <ArrowUpRight size={14} />
          </Link>
        </div>

        <div className="bg-white dark:bg-[#121216] rounded-[24px] border border-black/[0.08] dark:border-white/10 overflow-hidden shadow-xs">
          {filteredWorkers.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F5F4F0] dark:bg-white/[0.03] border-b border-black/[0.08] dark:border-white/10 font-mono uppercase tracking-wider text-[#858585]">
                  <tr>
                    <th className="px-5 py-3.5">Worker</th>
                    <th className="px-5 py-3.5">City / Area</th>
                    <th className="px-5 py-3.5">Phone</th>
                    <th className="px-5 py-3.5 text-right">Assigned Batches</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.06] dark:divide-white/10">
                  {filteredWorkers.map((worker) => {
                    const workerApps = applications.filter((a) => a.userId === worker.id);
                    return (
                      <tr
                        key={worker.id}
                        className="hover:bg-[#F5F4F0]/60 dark:hover:bg-white/[0.02]"
                      >
                        <td className="px-5 py-3.5 font-semibold text-[#080808] dark:text-white">
                          <div className="flex items-center gap-3">
                            <span className="w-8 h-8 rounded-full bg-[#080808] text-[#FF6900] font-bold flex items-center justify-center shrink-0 overflow-hidden">
                              {worker.photoURL ? (
                                <img
                                  src={worker.photoURL}
                                  alt={worker.displayName || 'Worker'}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                (worker.displayName || 'W').charAt(0).toUpperCase()
                              )}
                            </span>
                            <span className="truncate max-w-[180px]">
                              {worker.displayName || 'Registered Worker'}
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-[#5C5B57] dark:text-[#A4A39D]">
                          {worker.city || 'Not specified'}
                        </td>
                        <td className="px-5 py-3.5 font-mono tabular-nums">
                          {worker.phoneNumber ? (
                            <a
                              href={`tel:${worker.phoneNumber}`}
                              className="inline-flex items-center gap-1.5 text-[#080808] dark:text-white hover:text-[#FF6900]"
                            >
                              <Phone size={12} className="text-[#FF6900]" />
                              {worker.phoneNumber}
                            </a>
                          ) : (
                            <span className="text-[#858585]">—</span>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-right font-mono font-bold tabular-nums text-[#080808] dark:text-white">
                          {workerApps.length}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="py-16 text-center">
              <Users size={30} className="mx-auto text-[#858585] mb-2" />
              <p className="text-sm font-semibold text-[#080808] dark:text-white">
                No matching worker records
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (activeTab === 'businesses') {
    const filteredBiz = businesses.filter(
      (b) => matches(b.email) || matches(b.role)
    );

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#121216] p-5 rounded-[24px] border border-black/[0.08] dark:border-white/10">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#FF6900]">
              Factory & Business Partners
            </p>
            <h2 className="font-display font-black text-xl text-[#080808] dark:text-white mt-0.5">
              Authorized Business Accounts ({filteredBiz.length})
            </h2>
          </div>
          {isSuperAdmin && (
            <Link
              to="/admin/requests"
              className="px-4 py-2.5 rounded-full bg-[#FF6900] text-[#080808] text-xs font-bold inline-flex items-center gap-1.5"
            >
              <ShieldCheck size={14} />
              <span>Manage Access Requests</span>
            </Link>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredBiz.map((biz) => (
            <div
              key={biz.id}
              className="bg-[#080808] text-[#F1F0EC] rounded-[24px] p-5 border border-black/15 dark:border-white/15 flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="w-10 h-10 rounded-full bg-white/10 text-[#FF6900] flex items-center justify-center shrink-0">
                  <Building2 size={18} />
                </div>
                <span className="font-mono text-[10px] uppercase tracking-wider px-2.5 py-1 rounded-full bg-white/10 text-[#FF6900]">
                  {biz.role === 'super_admin' ? 'Super Admin' : 'Partner Admin'}
                </span>
              </div>
              <div>
                <p className="text-sm font-bold text-white truncate">
                  {biz.email || biz.id}
                </p>
                <p className="text-xs text-[#858585] mt-1 font-mono">
                  UID: {biz.id.slice(0, 12)}...
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (activeTab === 'listings') {
    const filteredWorks = works.filter(
      (w) => matches(w.name) || matches(w.description) || matches(w.status)
    );

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#121216] p-5 rounded-[24px] border border-black/[0.08] dark:border-white/10">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#FF6900]">
              Inventory & Batches
            </p>
            <h2 className="font-display font-black text-xl text-[#080808] dark:text-white mt-0.5">
              Work Listings ({filteredWorks.length})
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to="/admin/all-work"
              className="px-4 py-2 rounded-full border border-black/15 dark:border-white/15 text-xs font-bold hover:border-[#FF6900] transition-colors"
            >
              Grid View
            </Link>
            <Link
              to="/admin/add-work"
              className="px-4 py-2 rounded-full bg-[#080808] text-white dark:bg-[#FF6900] dark:text-[#080808] text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Plus size={14} />
              <span>Publish Work</span>
            </Link>
          </div>
        </div>

        <div className="bg-white dark:bg-[#121216] rounded-[24px] border border-black/[0.08] dark:border-white/10 overflow-hidden">
          {filteredWorks.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F5F4F0] dark:bg-white/[0.03] border-b border-black/[0.08] dark:border-white/10 font-mono uppercase tracking-wider text-[#858585]">
                  <tr>
                    <th className="px-5 py-3.5">Work Title</th>
                    <th className="px-5 py-3.5">Rate</th>
                    <th className="px-5 py-3.5">Remaining / Total</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.06] dark:divide-white/10">
                  {filteredWorks.map((w) => (
                    <tr
                      key={w.id}
                      className="hover:bg-[#F5F4F0]/60 dark:hover:bg-white/[0.02]"
                    >
                      <td className="px-5 py-3.5 font-semibold text-[#080808] dark:text-white">
                        {w.name}
                      </td>
                      <td className="px-5 py-3.5 font-mono font-bold text-[#FF6900] tabular-nums">
                        ₹{w.pricePerPiece}
                      </td>
                      <td className="px-5 py-3.5 font-mono tabular-nums text-[#5C5B57] dark:text-[#A4A39D]">
                        {w.remainingPieces.toLocaleString()} /{' '}
                        {w.totalPieces.toLocaleString()}
                      </td>
                      <td className="px-5 py-3.5 capitalize font-semibold">
                        <span
                          className={
                            w.status === 'available'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-[#858585]'
                          }
                        >
                          {w.status}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Link
                          to={`/admin/work/${w.id}`}
                          className="inline-flex items-center gap-1 font-bold text-[#080808] dark:text-white hover:text-[#FF6900]"
                        >
                          <span>Inspect</span>
                          <ExternalLink size={12} />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="py-16 text-center text-sm text-[#858585]">
              No work listings found.
            </div>
          )}
        </div>
      </div>
    );
  }

  if (
    activeTab === 'assignments' ||
    activeTab === 'orders' ||
    activeTab === 'materials' ||
    activeTab === 'quality' ||
    activeTab === 'payments'
  ) {
    const filteredApps = applications.filter((a) => {
      const textMatch =
        matches(a.applicantName) ||
        matches(a.workName) ||
        matches(a.productionStage) ||
        matches(a.paymentStatus);
      if (!textMatch) return false;
      if (activeTab === 'assignments') {
        return a.status === 'pending' || a.productionStage === 'applied' || a.productionStage === 'contacted';
      }
      if (activeTab === 'quality') {
        return (
          a.productionStage === 'delivered_received' ||
          a.productionStage === 'completed' ||
          (a.piecesReceived || 0) > 0
        );
      }
      return true;
    });

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#121216] p-5 rounded-[24px] border border-black/[0.08] dark:border-white/10">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#FF6900]">
              Live Production Records
            </p>
            <h2 className="font-display font-black text-xl text-[#080808] dark:text-white mt-0.5 capitalize">
              {activeTab === 'materials'
                ? 'Material Dispatch & Returns'
                : activeTab === 'quality'
                ? 'Quality Inspection Log'
                : activeTab === 'payments'
                ? 'Worker Payout Ledger'
                : activeTab === 'assignments'
                ? 'Pending & Active Assignments'
                : 'All Production Orders'}{' '}
              ({filteredApps.length})
            </h2>
          </div>

          <Link
            to="/admin/applications"
            className="px-4 py-2.5 rounded-full bg-[#080808] text-white dark:bg-[#FF6900] dark:text-[#080808] text-xs font-bold inline-flex items-center gap-1.5"
          >
            <span>Manage & Update Records</span>
            <ArrowUpRight size={14} />
          </Link>
        </div>

        <div className="bg-white dark:bg-[#121216] rounded-[24px] border border-black/[0.08] dark:border-white/10 overflow-hidden">
          {filteredApps.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F5F4F0] dark:bg-white/[0.03] border-b border-black/[0.08] dark:border-white/10 font-mono uppercase tracking-wider text-[#858585]">
                  <tr>
                    <th className="px-5 py-3.5">Worker</th>
                    <th className="px-5 py-3.5">Batch</th>
                    <th className="px-5 py-3.5">Dispatched</th>
                    <th className="px-5 py-3.5">Received / Defective</th>
                    <th className="px-5 py-3.5">Stage</th>
                    <th className="px-5 py-3.5 text-right">Payout Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.06] dark:divide-white/10">
                  {filteredApps.map((app) => {
                    const payout =
                      app.totalPayoutAmount ??
                      Math.max(0, (app.piecesReceived || 0) - (app.piecesDefective || 0)) *
                        (app.pricePerPiece || 10);
                    return (
                      <tr
                        key={app.id}
                        className="hover:bg-[#F5F4F0]/60 dark:hover:bg-white/[0.02]"
                      >
                        <td className="px-5 py-3.5 font-semibold text-[#080808] dark:text-white">
                          {app.applicantName || 'Worker'}
                        </td>
                        <td className="px-5 py-3.5 text-[#5C5B57] dark:text-[#A4A39D]">
                          {app.workName}
                        </td>
                        <td className="px-5 py-3.5 font-mono tabular-nums">
                          {(app.piecesDispatched ?? app.requestedPieces ?? 0).toLocaleString()} pcs
                        </td>
                        <td className="px-5 py-3.5 font-mono tabular-nums">
                          <span>{(app.piecesReceived ?? 0).toLocaleString()} recv</span>
                          {(app.piecesDefective ?? 0) > 0 && (
                            <span className="text-red-500 ml-1.5">
                              ({app.piecesDefective} def)
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-3.5 capitalize font-medium text-[#080808] dark:text-white">
                          {(app.productionStage || app.status || 'applied').replace(/_/g, ' ')}
                        </td>
                        <td className="px-5 py-3.5 text-right font-mono font-bold tabular-nums">
                          <span className="text-[#FF6900] mr-2">₹{payout.toLocaleString()}</span>
                          <span className="uppercase text-[10px] text-[#858585]">
                            {app.paymentStatus || 'unpaid'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="py-16 text-center text-sm text-[#858585]">
              {activeTab === 'materials' && <Truck size={28} className="mx-auto mb-2" />}
              {activeTab === 'quality' && <CheckCircle2 size={28} className="mx-auto mb-2" />}
              {activeTab === 'payments' && <CreditCard size={28} className="mx-auto mb-2" />}
              {(activeTab === 'orders' || activeTab === 'assignments') && (
                <Package size={28} className="mx-auto mb-2" />
              )}
              No matching records found for this view.
            </div>
          )}
        </div>
      </div>
    );
  }

  if (activeTab === 'reports') {
    const axisColor = isDark ? '#858585' : '#6B6A66';
    const gridColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(8,8,8,0.08)';
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#121216] p-5 rounded-[24px] border border-black/[0.08] dark:border-white/10">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#FF6900]">
              Live Reporting
            </p>
            <h2 className="font-display font-black text-xl text-[#080808] dark:text-white mt-0.5">
              Production Reports & Analytics
            </h2>
          </div>
          <button
            type="button"
            onClick={onExportCsv}
            className="px-4 py-2.5 rounded-full bg-[#080808] text-white dark:bg-[#FF6900] dark:text-[#080808] text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            <Download size={14} />
            <span>Download CSV Report</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white dark:bg-[#121216] p-6 rounded-[26px] border border-black/[0.08] dark:border-white/10">
            <h3 className="font-display font-bold text-base mb-4">
              Weekly Activity Trend
            </h3>
            <div className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={weeklyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="day" stroke={axisColor} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis stroke={axisColor} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip />
                  <Area type="monotone" dataKey="requests" stroke="#FF6900" fill="#FF6900" fillOpacity={0.18} strokeWidth={2.5} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white dark:bg-[#121216] p-6 rounded-[26px] border border-black/[0.08] dark:border-white/10">
            <h3 className="font-display font-bold text-base mb-4">
              Batch Piece Allocation
            </h3>
            <div className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={workDistributionData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="name" stroke={axisColor} tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis stroke={axisColor} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="assigned" fill="#FF6900" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="remaining" fill={isDark ? '#3A3A42' : '#080808'} radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Settings tab
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
      <div className="bg-white dark:bg-[#121216] rounded-[26px] border border-black/[0.08] dark:border-white/10 p-6 space-y-4">
        <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#FF6900]">
          Workspace Preferences
        </p>
        <h2 className="font-display font-black text-xl text-[#080808] dark:text-white">
          Appearance & Theme
        </h2>
        <p className="text-xs text-[#5C5B57] dark:text-[#A4A39D] leading-relaxed">
          Switch between Warm Off-White and Matte Charcoal surfaces across the RYOVEN Admin Suite and marketplace.
        </p>
        <button
          type="button"
          onClick={toggleTheme}
          className="px-5 py-2.5 rounded-full bg-[#080808] text-white dark:bg-[#FF6900] dark:text-[#080808] text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
        >
          {isDark ? <Sun size={15} /> : <Moon size={15} />}
          <span>Switch to {isDark ? 'Light Theme' : 'Dark Theme'}</span>
        </button>
      </div>

      <div className="bg-[#080808] text-[#F1F0EC] rounded-[26px] border border-black/15 dark:border-white/15 p-6 space-y-4">
        <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#FF6900]">
          Access & Role Controls
        </p>
        <h2 className="font-display font-black text-xl text-white">
          Administrator Governance
        </h2>
        <p className="text-xs text-[#A4A39D] leading-relaxed">
          Manage factory admin requests, update your personal profile credentials, or review live listings.
        </p>
        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/profile"
            className="px-4 py-2 rounded-full bg-[#F1F0EC] text-[#080808] text-xs font-bold"
          >
            Edit Profile
          </Link>
          {isSuperAdmin && (
            <Link
              to="/admin/requests"
              className="px-4 py-2 rounded-full bg-[#FF6900] text-[#080808] text-xs font-bold"
            >
              Super Admin Access
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
