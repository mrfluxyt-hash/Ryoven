import React, { useEffect, useMemo, useState } from 'react';
import { collection, getDocs, orderBy, query } from 'firebase/firestore';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowUpRight,
  Briefcase,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  Download,
  Package,
  Pencil,
  Plus,
  ShieldAlert,
  TrendingUp,
  Truck,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { db, handleFirestoreError, OperationType } from '../../firebase';
import { useAuth } from '../../AuthContext';
import { useTheme } from '../../ThemeContext';
import { Application, Work } from '../../types';
import { useAdminShell } from '../../components/admin/AdminShell';
import {
  AdminBusinessRecord,
  AdminSectionViews,
  AdminUserRecord,
} from '../../components/admin/AdminSectionViews';

type ActivityFeedTab = 'listings' | 'registrations' | 'requests' | 'orders' | 'payments';

interface AccessRequestRecord {
  id: string;
  name?: string;
  email?: string;
  reason?: string;
  status?: string;
  createdAt?: any;
}

const WEEK_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function CircularRing({ pct }: { pct: number }) {
  const clamped = Math.max(0, Math.min(100, Math.round(pct)));
  const r = 16;
  const c = 2 * Math.PI * r;
  const offset = c - (clamped / 100) * c;
  return (
    <div className="relative w-11 h-11 flex items-center justify-center shrink-0">
      <svg className="w-11 h-11 -rotate-90" viewBox="0 0 40 40">
        <circle
          cx="20"
          cy="20"
          r={r}
          fill="none"
          stroke="rgba(255,255,255,0.16)"
          strokeWidth="3.5"
        />
        <circle
          cx="20"
          cy="20"
          r={r}
          fill="none"
          stroke="#FF6900"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
        />
      </svg>
      <span className="absolute font-mono text-[10px] font-bold text-white tabular-nums">
        {clamped}%
      </span>
    </div>
  );
}

export default function AdminDashboard() {
  const { isDark } = useTheme();
  const { isAdmin, isSuperAdmin } = useAuth();
  const { activeTab, searchQuery } = useAdminShell();

  const [loading, setLoading] = useState(true);
  const [works, setWorks] = useState<Work[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [workers, setWorkers] = useState<AdminUserRecord[]>([]);
  const [businesses, setBusinesses] = useState<AdminBusinessRecord[]>([]);
  const [accessRequests, setAccessRequests] = useState<AccessRequestRecord[]>([]);
  const [activityTab, setActivityTab] = useState<ActivityFeedTab>('listings');

  useEffect(() => {
    const fetchDashboardData = async () => {
      if (!isAdmin && !isSuperAdmin) {
        setLoading(false);
        return;
      }

      try {
        const [workSnap, appsSnap, usersSnap, adminsSnap] = await Promise.all([
          getDocs(query(collection(db, 'work'), orderBy('createdAt', 'desc'))),
          getDocs(query(collection(db, 'applications'), orderBy('appliedAt', 'desc'))),
          getDocs(query(collection(db, 'users'))),
          getDocs(query(collection(db, 'admins'))),
        ]);

        const workList = workSnap.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        })) as Work[];
        const appList = appsSnap.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        })) as Application[];
        const workerList = usersSnap.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        })) as AdminUserRecord[];
        const bizList = adminsSnap.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        })) as AdminBusinessRecord[];

        setWorks(workList);
        setApplications(appList);
        setWorkers(workerList);
        setBusinesses(bizList);

        if (isSuperAdmin) {
          try {
            const reqSnap = await getDocs(
              query(collection(db, 'admin_requests'), orderBy('createdAt', 'desc'))
            );
            setAccessRequests(
              reqSnap.docs.map((d) => ({ id: d.id, ...d.data() })) as AccessRequestRecord[]
            );
          } catch {
            setAccessRequests([]);
          }
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, 'admin_stats');
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [isAdmin, isSuperAdmin]);

  const metrics = useMemo(() => {
    const activeWork = works.filter((w) => w.status === 'available').length;
    const totalAvailablePieces = works.reduce((acc, w) => acc + (w.remainingPieces || 0), 0);
    const totalBatchPieces = works.reduce((acc, w) => acc + (w.totalPieces || 0), 0);

    let ongoingOrders = 0;
    let completedLots = 0;
    let pendingAssignments = 0;
    let pendingQc = 0;
    let totalDispatched = 0;
    let totalReceived = 0;
    let totalDefective = 0;
    let paidAmount = 0;
    let partialAmount = 0;
    let unpaidAmount = 0;

    const weekdayMap = new Map<string, { requests: number; dispatched: number }>();
    WEEK_DAYS.forEach((d) => weekdayMap.set(d, { requests: 0, dispatched: 0 }));

    applications.forEach((app) => {
      const stage =
        app.productionStage ||
        (app.status === 'accepted'
          ? 'allotted_dispatched'
          : app.status === 'rejected'
          ? 'rejected'
          : 'applied');

      if (stage === 'completed') {
        completedLots++;
      } else if (stage !== 'rejected') {
        ongoingOrders++;
      }

      if (stage === 'applied' || app.status === 'pending') {
        pendingAssignments++;
      }
      if (stage === 'delivered_received') {
        pendingQc++;
      }

      const dispatched = app.piecesDispatched ?? 0;
      const received = app.piecesReceived ?? 0;
      const defective = app.piecesDefective ?? 0;
      totalDispatched += dispatched;
      totalReceived += received;
      totalDefective += defective;

      const approved = app.piecesApproved ?? Math.max(0, received - defective);
      const payout =
        app.totalPayoutAmount ??
        (approved > 0 ? approved : app.requestedPieces || 0) * (app.pricePerPiece || 10);

      if (app.paymentStatus === 'paid') {
        paidAmount += payout;
      } else if (app.paymentStatus === 'partially_paid') {
        partialAmount += payout;
      } else if (stage !== 'rejected') {
        unpaidAmount += payout;
      }

      const dt = app.appliedAt?.toDate ? app.appliedAt.toDate() : null;
      if (dt) {
        const jsDay = dt.getDay(); // 0=Sun..6=Sat
        const idx = jsDay === 0 ? 6 : jsDay - 1;
        const label = WEEK_DAYS[idx];
        const bucket = weekdayMap.get(label);
        if (bucket) {
          bucket.requests += 1;
          if (dispatched > 0 || stage === 'allotted_dispatched' || stage === 'in_production') {
            bucket.dispatched += 1;
          }
        }
      }
    });

    const totalOrders = applications.length;
    const completionPct =
      totalOrders > 0 ? Math.round((completedLots / totalOrders) * 100) : 0;

    const weeklyData = WEEK_DAYS.map((day) => ({
      day,
      requests: weekdayMap.get(day)?.requests || 0,
      dispatched: weekdayMap.get(day)?.dispatched || 0,
    }));

    const workDistributionData = works.slice(0, 6).map((w) => {
      const assigned = Math.max(0, (w.totalPieces || 0) - (w.remainingPieces || 0));
      const apps = applications.filter((a) => a.workId === w.id).length;
      return {
        name: w.name.length > 13 ? `${w.name.slice(0, 13)}..` : w.name,
        assigned,
        remaining: w.remainingPieces || 0,
        apps,
      };
    });

    const stageDonutData = [
      { name: 'Completed', value: completedLots, color: '#FF6900' },
      { name: 'Ongoing', value: Math.max(0, ongoingOrders - pendingQc), color: isDark ? '#F1F0EC' : '#080808' },
      { name: 'Quality Check', value: pendingQc, color: '#858585' },
    ].filter((s) => s.value > 0);

    return {
      activeWork,
      totalAvailablePieces,
      totalBatchPieces,
      ongoingOrders,
      completedLots,
      pendingAssignments,
      pendingQc,
      totalDispatched,
      totalReceived,
      totalDefective,
      paidAmount,
      partialAmount,
      unpaidAmount,
      totalPayoutPool: paidAmount + partialAmount + unpaidAmount,
      completionPct,
      weeklyData,
      workDistributionData,
      stageDonutData:
        stageDonutData.length > 0
          ? stageDonutData
          : [{ name: 'No Orders Yet', value: 1, color: isDark ? '#2C2C32' : '#E2E0D8' }],
    };
  }, [works, applications, isDark]);

  const handleExportCsv = () => {
    const headers = [
      'Order ID',
      'Worker Name',
      'Work Title',
      'Requested Pieces',
      'Dispatched Pieces',
      'Received Pieces',
      'Defective Pieces',
      'Stage',
      'Payment Status',
      'Payout (INR)',
    ];
    const rows = applications.map((a) => {
      const approved =
        a.piecesApproved ?? Math.max(0, (a.piecesReceived || 0) - (a.piecesDefective || 0));
      const payout = a.totalPayoutAmount ?? approved * (a.pricePerPiece || 10);
      return [
        a.id,
        `"${(a.applicantName || 'Worker').replace(/"/g, '""')}"`,
        `"${(a.workName || '').replace(/"/g, '""')}"`,
        a.requestedPieces ?? 0,
        a.piecesDispatched ?? 0,
        a.piecesReceived ?? 0,
        a.piecesDefective ?? 0,
        a.productionStage || a.status,
        a.paymentStatus || 'unpaid',
        payout,
      ].join(',');
    });

    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `ryoven-operations-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const q = searchQuery.trim().toLowerCase();
  const filteredWorks = useMemo(
    () =>
      works.filter(
        (w) =>
          !q ||
          w.name.toLowerCase().includes(q) ||
          w.description.toLowerCase().includes(q)
      ),
    [works, q]
  );

  const filteredApplications = useMemo(
    () =>
      applications.filter(
        (a) =>
          !q ||
          (a.applicantName || '').toLowerCase().includes(q) ||
          (a.workName || '').toLowerCase().includes(q) ||
          (a.productionStage || '').toLowerCase().includes(q)
      ),
    [applications, q]
  );

  const qcItems = useMemo(() => {
    const delivered = filteredApplications.filter(
      (a) => a.productionStage === 'delivered_received' || a.productionStage === 'applied'
    );
    return delivered.slice(0, 4);
  }, [filteredApplications]);

  const pendingAssignmentApps = useMemo(
    () =>
      filteredApplications.filter(
        (a) => a.status === 'pending' || a.productionStage === 'applied'
      ),
    [filteredApplications]
  );

  const axisColor = isDark ? '#858585' : '#6B6A66';
  const gridColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(8,8,8,0.07)';

  if (loading) {
    return (
      <div className="space-y-5">
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <div className="xl:col-span-4 h-72 rounded-[26px] bg-white dark:bg-[#121216] animate-pulse border border-black/[0.06] dark:border-white/10" />
          <div className="xl:col-span-4 h-72 rounded-[26px] bg-white dark:bg-[#121216] animate-pulse border border-black/[0.06] dark:border-white/10" />
          <div className="xl:col-span-4 h-72 rounded-[26px] bg-white dark:bg-[#121216] animate-pulse border border-black/[0.06] dark:border-white/10" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 h-56 rounded-[26px] bg-white dark:bg-[#121216] animate-pulse" />
          <div className="lg:col-span-8 h-56 rounded-[26px] bg-white dark:bg-[#121216] animate-pulse" />
        </div>
      </div>
    );
  }

  if (activeTab !== 'overview') {
    return (
      <AdminSectionViews
        activeTab={activeTab}
        searchQuery={searchQuery}
        works={works}
        applications={applications}
        workers={workers}
        businesses={businesses}
        weeklyData={metrics.weeklyData}
        workDistributionData={metrics.workDistributionData}
        isSuperAdmin={isSuperAdmin}
        onExportCsv={handleExportCsv}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* ROW 1 & ROW 2 TOP COMPOSITE: OVERVIEW + WEEKLY ACTIVITY + COMPLETION & PAYOUTS */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Panel 1 (Dark Reference Anchor): Row 1 Overview KPIs */}
        <section className="xl:col-span-4 bg-[#080808] dark:bg-[#121216] text-[#F1F0EC] rounded-[26px] p-5 sm:p-6 border border-[#080808] dark:border-white/15 flex flex-col justify-between shadow-sm">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-white/15">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#FF6900]">
                Overview
              </p>
              <h2 className="font-display font-bold text-lg text-white mt-0.5">
                Platform Snapshot
              </h2>
            </div>
            <Link
              to="/admin/applications"
              aria-label="Open production control"
              className="w-8 h-8 rounded-full border border-white/20 hover:border-[#FF6900] hover:text-[#FF6900] flex items-center justify-center transition-colors"
            >
              <ArrowUpRight size={15} />
            </Link>
          </div>

          {/* Primary 2 Counters: Total Workers & Registered Businesses */}
          <div className="grid grid-cols-2 gap-4 py-5">
            <Link to="/admin?tab=workers" className="group">
              <div className="flex items-baseline gap-2.5">
                <span className="font-display font-black text-3xl sm:text-4xl tracking-tight text-white group-hover:text-[#FF6900] transition-colors tabular-nums">
                  {workers.length}
                </span>
                <span className="text-[11px] font-medium text-[#A4A39D] leading-tight">
                  Total Workers
                </span>
              </div>
            </Link>

            <Link
              to="/admin?tab=businesses"
              className="group pl-3 border-l border-white/15"
            >
              <div className="flex items-baseline gap-2.5">
                <span className="font-display font-black text-3xl sm:text-4xl tracking-tight text-[#FF6900] tabular-nums">
                  {businesses.length}
                </span>
                <span className="text-[11px] font-medium text-[#A4A39D] leading-tight">
                  Registered Businesses
                </span>
              </div>
            </Link>
          </div>

          {/* Bottom 3 Contrast Mini-Stat Boxes */}
          <div className="grid grid-cols-3 gap-2.5">
            <Link
              to="/admin?tab=listings"
              className="bg-[#F1F0EC] dark:bg-[#19191F] text-[#080808] dark:text-[#F1F0EC] rounded-2xl p-3 hover:ring-2 hover:ring-[#FF6900] transition-all"
            >
              <Briefcase size={14} className="text-[#FF6900] mb-2" />
              <p className="font-display font-black text-xl leading-none tabular-nums">
                {metrics.activeWork}
              </p>
              <p className="text-[10px] font-semibold text-[#5C5B57] dark:text-[#A4A39D] mt-1 leading-tight">
                Active Work Listings
              </p>
            </Link>

            <Link
              to="/admin?tab=orders"
              className="bg-[#F1F0EC] dark:bg-[#19191F] text-[#080808] dark:text-[#F1F0EC] rounded-2xl p-3 hover:ring-2 hover:ring-[#FF6900] transition-all"
            >
              <Package size={14} className="text-[#080808] dark:text-white mb-2" />
              <p className="font-display font-black text-xl leading-none tabular-nums">
                {metrics.ongoingOrders}
              </p>
              <p className="text-[10px] font-semibold text-[#5C5B57] dark:text-[#A4A39D] mt-1 leading-tight">
                Ongoing Orders
              </p>
            </Link>

            <Link
              to="/admin?tab=quality"
              className="bg-[#F1F0EC] dark:bg-[#19191F] text-[#080808] dark:text-[#F1F0EC] rounded-2xl p-3 hover:ring-2 hover:ring-[#FF6900] transition-all"
            >
              <CheckCircle2 size={14} className="text-emerald-600 dark:text-emerald-400 mb-2" />
              <p className="font-display font-black text-xl leading-none tabular-nums">
                {metrics.completedLots}
              </p>
              <p className="text-[10px] font-semibold text-[#5C5B57] dark:text-[#A4A39D] mt-1 leading-tight">
                Completed Orders
              </p>
            </Link>
          </div>
        </section>

        {/* Panel 2 (Light Reference Card): Weekly Activity Graph */}
        <section className="xl:col-span-4 bg-white dark:bg-[#121216] rounded-[26px] p-5 sm:p-6 border border-black/[0.08] dark:border-white/10 flex flex-col justify-between shadow-xs">
          <div>
            <div className="flex items-start justify-between gap-2 mb-3">
              <div>
                <h2 className="font-display font-bold text-lg text-[#080808] dark:text-white">
                  Weekly Activity
                </h2>
                <div className="flex items-center gap-4 mt-1 text-[11px] font-medium text-[#5C5B57] dark:text-[#A4A39D]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#080808] dark:bg-white" />
                    Requests
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#FF6900]" />
                    Dispatched
                  </span>
                </div>
              </div>
              <TrendingUp size={17} className="text-[#858585] shrink-0" />
            </div>

            <div className="h-[195px] w-full mt-2">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={metrics.weeklyData}
                  margin={{ top: 8, right: 6, bottom: 0, left: -24 }}
                >
                  <defs>
                    <linearGradient id="ryovenActivityFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#FF6900" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#FF6900" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis
                    dataKey="day"
                    stroke={axisColor}
                    tick={{ fill: axisColor, fontSize: 11, fontWeight: 600 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    stroke={axisColor}
                    tick={{ fill: axisColor, fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#080808',
                      border: '1px solid rgba(255,255,255,0.15)',
                      borderRadius: '14px',
                      color: '#F1F0EC',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="requests"
                    stroke={isDark ? '#F1F0EC' : '#080808'}
                    strokeWidth={2}
                    fillOpacity={0}
                  />
                  <Area
                    type="monotone"
                    dataKey="dispatched"
                    stroke="#FF6900"
                    strokeWidth={2.5}
                    fill="url(#ryovenActivityFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <p className="text-[11px] font-mono text-[#858585] pt-2 border-t border-black/[0.06] dark:border-white/10 tabular-nums">
            {applications.length} total recorded worker requests
          </p>
        </section>

        {/* Panel 3 (Light Reference Card): Order Completion & Report Action */}
        <section className="xl:col-span-4 bg-white dark:bg-[#121216] rounded-[26px] p-5 sm:p-6 border border-black/[0.08] dark:border-white/10 flex flex-col justify-between shadow-xs">
          <div>
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-display font-bold text-lg text-[#080808] dark:text-white">
                  Order Completion
                </h2>
                <p className="text-[11px] font-medium text-[#5C5B57] dark:text-[#A4A39D] mt-0.5 tabular-nums">
                  {metrics.completedLots} completed of {applications.length} orders
                </p>
              </div>
              <Activity size={17} className="text-[#FF6900] shrink-0" />
            </div>

            <div className="grid grid-cols-12 items-center gap-3 my-4">
              <div className="col-span-6 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[#5C5B57] dark:text-[#A4A39D]">
                    <span className="w-2 h-2 rounded-full bg-[#FF6900]" />
                    Completed
                  </span>
                  <span className="font-mono font-bold tabular-nums">
                    {metrics.completedLots}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[#5C5B57] dark:text-[#A4A39D]">
                    <span className="w-2 h-2 rounded-full bg-[#080808] dark:bg-white" />
                    Ongoing
                  </span>
                  <span className="font-mono font-bold tabular-nums">
                    {metrics.ongoingOrders}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[#5C5B57] dark:text-[#A4A39D]">
                    <span className="w-2 h-2 rounded-full bg-[#858585]" />
                    Quality Check
                  </span>
                  <span className="font-mono font-bold tabular-nums">
                    {metrics.pendingQc}
                  </span>
                </div>
              </div>

              <div className="col-span-6 h-[135px] relative flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={metrics.stageDonutData}
                      cx="50%"
                      cy="50%"
                      innerRadius={40}
                      outerRadius={56}
                      paddingAngle={4}
                      dataKey="value"
                      stroke="none"
                    >
                      {metrics.stageDonutData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="font-display font-black text-xl text-[#080808] dark:text-white tabular-nums leading-none">
                    {metrics.completionPct}%
                  </span>
                  <span className="text-[9px] font-mono uppercase tracking-wider text-[#858585] mt-0.5">
                    Settled
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 pt-2">
            <Link
              to="/admin?tab=reports"
              className="w-10 h-10 rounded-full bg-[#080808] text-white dark:bg-white/10 hover:bg-[#FF6900] hover:text-[#080808] flex items-center justify-center shrink-0 transition-colors"
              aria-label="Open analytics view"
            >
              <ArrowUpRight size={16} />
            </Link>
            <button
              type="button"
              onClick={handleExportCsv}
              className="flex-1 h-10 px-4 rounded-full border border-black/15 dark:border-white/15 hover:border-[#FF6900] text-xs font-bold text-[#080808] dark:text-white inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Download Report</span>
              <Download size={14} />
            </button>
          </div>
        </section>
      </div>

      {/* ROW 2 SECONDARY ASYMMETRIC ANALYTICS: WORK DISTRIBUTION + PAYMENT OVERVIEW */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Work Distribution Chart (7 cols) */}
        <section className="lg:col-span-7 bg-white dark:bg-[#121216] rounded-[26px] p-5 sm:p-6 border border-black/[0.08] dark:border-white/10 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#FF6900]">
                Batch Allocation
              </p>
              <h2 className="font-display font-bold text-lg text-[#080808] dark:text-white">
                Work Distribution Chart
              </h2>
            </div>
            <div className="flex items-center gap-4 text-[11px] font-medium text-[#5C5B57] dark:text-[#A4A39D]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#FF6900]" />
                Assigned Pieces
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#080808] dark:bg-[#3A3A42]" />
                Remaining Pool
              </span>
            </div>
          </div>

          <div className="h-[200px] w-full">
            {metrics.workDistributionData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={metrics.workDistributionData}
                  margin={{ top: 6, right: 10, bottom: 0, left: -18 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis
                    dataKey="name"
                    stroke={axisColor}
                    tick={{ fill: axisColor, fontSize: 10, fontWeight: 600 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    stroke={axisColor}
                    tick={{ fill: axisColor, fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#080808',
                      border: '1px solid rgba(255,255,255,0.15)',
                      borderRadius: '14px',
                      color: '#F1F0EC',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="assigned" fill="#FF6900" radius={[6, 6, 0, 0]} maxBarSize={32} />
                  <Bar
                    dataKey="remaining"
                    fill={isDark ? '#3A3A42' : '#080808'}
                    radius={[6, 6, 0, 0]}
                    maxBarSize={32}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-[#858585]">
                No work batches published yet.
              </div>
            )}
          </div>
        </section>

        {/* Payment Overview Panel (5 cols) */}
        <section className="lg:col-span-5 bg-white dark:bg-[#121216] rounded-[26px] p-5 sm:p-6 border border-black/[0.08] dark:border-white/10 flex flex-col justify-between shadow-xs">
          <div>
            <div className="flex items-start justify-between gap-2 mb-4">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#FF6900]">
                  Settlement Ledger
                </p>
                <h2 className="font-display font-bold text-lg text-[#080808] dark:text-white">
                  Payment Overview
                </h2>
              </div>
              <Link
                to="/admin?tab=payments"
                className="text-xs font-bold text-[#080808] dark:text-white hover:text-[#FF6900] inline-flex items-center gap-1"
              >
                <span>Ledger</span>
                <ArrowUpRight size={13} />
              </Link>
            </div>

            <div className="p-4 rounded-2xl bg-[#F5F4F0] dark:bg-white/[0.04] border border-black/[0.06] dark:border-white/10 mb-4">
              <p className="text-[11px] font-mono uppercase tracking-wider text-[#858585]">
                Total Tracked Batch Value
              </p>
              <p className="font-display font-black text-3xl text-[#080808] dark:text-white mt-1 tabular-nums">
                ₹{metrics.totalPayoutPool.toLocaleString()}
              </p>
            </div>

            {/* Segmented Progress Bar */}
            <div className="w-full h-2.5 rounded-full bg-[#E8E6DF] dark:bg-white/10 overflow-hidden flex mb-4">
              {metrics.totalPayoutPool > 0 && (
                <>
                  <div
                    style={{
                      width: `${(metrics.paidAmount / metrics.totalPayoutPool) * 100}%`,
                    }}
                    className="h-full bg-[#FF6900]"
                  />
                  <div
                    style={{
                      width: `${(metrics.partialAmount / metrics.totalPayoutPool) * 100}%`,
                    }}
                    className="h-full bg-[#858585]"
                  />
                </>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-xs pt-2 border-t border-black/[0.06] dark:border-white/10">
            <div>
              <p className="text-[10px] text-[#858585] font-mono uppercase">Settled</p>
              <p className="font-mono font-bold text-[#FF6900] tabular-nums mt-0.5">
                ₹{metrics.paidAmount.toLocaleString()}
              </p>
            </div>
            <div>
              <p className="text-[10px] text-[#858585] font-mono uppercase">Partial</p>
              <p className="font-mono font-bold text-[#080808] dark:text-white tabular-nums mt-0.5">
                ₹{metrics.partialAmount.toLocaleString()}
              </p>
            </div>
            <div>
              <p className="text-[10px] text-[#858585] font-mono uppercase">Pending</p>
              <p className="font-mono font-bold text-[#5C5B57] dark:text-[#A4A39D] tabular-nums mt-0.5">
                ₹{metrics.unpaidAmount.toLocaleString()}
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* ROW 3 — OPERATIONS: PENDING QUALITY CHECKS + ASSIGNMENTS + MATERIAL DISTRIBUTION + ADD ACTION */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left (4 cols): Pending Quality Checks Checklist (Matches Month goals card) */}
        <section className="lg:col-span-4 bg-white dark:bg-[#121216] rounded-[26px] p-5 sm:p-6 border border-black/[0.08] dark:border-white/10 flex flex-col justify-between shadow-xs">
          <div>
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="font-display font-bold text-lg text-[#080808] dark:text-white">
                  Pending Quality Checks
                </h2>
                <p className="text-[11px] text-[#858585]">
                  Delivered & incoming batches awaiting inspection
                </p>
              </div>
              <Link
                to="/admin/applications"
                aria-label="Inspect quality queue"
                className="w-8 h-8 rounded-full border border-black/10 dark:border-white/15 hover:border-[#FF6900] hover:text-[#FF6900] flex items-center justify-center shrink-0 transition-colors"
              >
                <Pencil size={13} />
              </Link>
            </div>

            <div className="space-y-2.5">
              {qcItems.length > 0 ? (
                qcItems.map((item) => {
                  const isDelivered = item.productionStage === 'delivered_received';
                  return (
                    <Link
                      key={item.id}
                      to="/admin/applications"
                      className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-[#F5F4F0] dark:hover:bg-white/[0.04] transition-colors"
                    >
                      <span
                        className={`mt-0.5 w-4 h-4 rounded-md border flex items-center justify-center shrink-0 ${
                          isDelivered
                            ? 'bg-[#FF6900] border-[#FF6900] text-[#080808]'
                            : 'border-black/25 dark:border-white/25'
                        }`}
                      >
                        {isDelivered && <CheckCircle2 size={11} strokeWidth={3} />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-[#080808] dark:text-white truncate">
                          {item.workName}
                        </p>
                        <p className="text-[11px] text-[#858585] truncate">
                          {item.applicantName || 'Worker'} ·{' '}
                          {isDelivered
                            ? `${item.piecesReceived || 0} pcs received`
                            : `${item.requestedPieces || 0} pcs requested`}
                        </p>
                      </div>
                    </Link>
                  );
                })
              ) : (
                <div className="py-8 text-center text-xs text-[#858585]">
                  All delivered batches have cleared inspection.
                </div>
              )}
            </div>
          </div>

          <Link
            to="/admin?tab=quality"
            className="mt-4 pt-3 border-t border-black/[0.06] dark:border-white/10 text-xs font-bold text-[#080808] dark:text-white hover:text-[#FF6900] inline-flex items-center justify-between"
          >
            <span>Open Quality Control Log</span>
            <ArrowUpRight size={14} />
          </Link>
        </section>

        {/* Right (8 cols): Operations Cards + Dashed "+ Publish Work" Box */}
        <section className="lg:col-span-8 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-3 px-1">
            <h2 className="font-display font-bold text-lg text-[#080808] dark:text-white">
              Operations Queue ({metrics.pendingAssignments + metrics.pendingQc})
            </h2>
            <Link
              to="/admin/applications"
              className="text-xs font-semibold text-[#5C5B57] dark:text-[#A4A39D] hover:text-[#FF6900] inline-flex items-center gap-1"
            >
              <span>Open Production Desk</span>
              <ArrowUpRight size={14} />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 flex-1">
            {/* Operations Card 1: Pending Assignments */}
            <Link
              to="/admin?tab=assignments"
              className="group relative bg-white dark:bg-[#121216] rounded-[24px] p-5 border border-black/[0.08] dark:border-white/10 flex flex-col justify-between min-h-[190px] hover:border-[#FF6900] transition-colors shadow-xs"
            >
              <div className="flex items-center justify-between">
                <span className="w-9 h-9 rounded-xl bg-[#F5F4F0] dark:bg-white/5 flex items-center justify-center text-[#080808] dark:text-white">
                  <ClipboardList size={17} />
                </span>
                <span className="font-mono text-xs font-bold text-[#FF6900] tabular-nums">
                  {pendingAssignmentApps.length} pending
                </span>
              </div>

              <div className="my-4">
                <h3 className="font-display font-bold text-base text-[#080808] dark:text-white">
                  Pending Assignments
                </h3>
                <p className="text-xs text-[#5C5B57] dark:text-[#A4A39D] mt-1 line-clamp-2">
                  {pendingAssignmentApps[0]
                    ? `${pendingAssignmentApps[0].applicantName} requested ${pendingAssignmentApps[0].requestedPieces} pcs`
                    : 'No unreviewed worker assignments.'}
                </p>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-black/[0.06] dark:border-white/10">
                <span className="text-[11px] font-mono text-[#858585]">Review queue</span>
                <span className="w-9 h-9 rounded-xl bg-[#080808] text-white group-hover:bg-[#FF6900] group-hover:text-[#080808] flex items-center justify-center transition-colors">
                  <ArrowUpRight size={15} />
                </span>
              </div>
            </Link>

            {/* Operations Card 2: Material Distribution */}
            <Link
              to="/admin?tab=materials"
              className="group relative bg-white dark:bg-[#121216] rounded-[24px] p-5 border border-black/[0.08] dark:border-white/10 flex flex-col justify-between min-h-[190px] hover:border-[#FF6900] transition-colors shadow-xs"
            >
              <div className="flex items-center justify-between">
                <span className="w-9 h-9 rounded-xl bg-[#F5F4F0] dark:bg-white/5 flex items-center justify-center text-[#080808] dark:text-white">
                  <Truck size={17} />
                </span>
                <span className="font-mono text-xs font-bold text-[#080808] dark:text-white tabular-nums">
                  {metrics.totalDispatched.toLocaleString()} pcs
                </span>
              </div>

              <div className="my-4">
                <h3 className="font-display font-bold text-base text-[#080808] dark:text-white">
                  Material Distribution
                </h3>
                <p className="text-xs text-[#5C5B57] dark:text-[#A4A39D] mt-1 tabular-nums">
                  {metrics.totalReceived.toLocaleString()} returned · {metrics.totalDefective} defective
                </p>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-black/[0.06] dark:border-white/10">
                <span className="text-[11px] font-mono text-[#858585]">Batch tracking</span>
                <span className="w-9 h-9 rounded-xl border border-black/15 dark:border-white/20 text-[#080808] dark:text-white group-hover:bg-[#FF6900] group-hover:text-[#080808] group-hover:border-[#FF6900] flex items-center justify-center transition-colors">
                  <ArrowUpRight size={15} />
                </span>
              </div>
            </Link>

            {/* Operations Card 3: Dashed "+ Publish Work" Tile */}
            <Link
              to="/admin/add-work"
              className="group rounded-[24px] p-5 border-2 border-dashed border-black/20 dark:border-white/20 hover:border-[#FF6900] flex flex-col items-center justify-center text-center min-h-[190px] transition-colors bg-transparent hover:bg-white/60 dark:hover:bg-white/[0.03]"
            >
              <span className="w-11 h-11 rounded-full bg-[#080808] text-white dark:bg-[#FF6900] dark:text-[#080808] group-hover:bg-[#FF6900] group-hover:text-[#080808] flex items-center justify-center mb-3 transition-colors">
                <Plus size={20} />
              </span>
              <span className="font-display font-bold text-sm text-[#080808] dark:text-white">
                + Publish New Work
              </span>
              <span className="text-[11px] text-[#858585] mt-1">
                Create batch & set piece rate
              </span>
            </Link>
          </div>
        </section>
      </div>

      {/* ROW 4 — RECENT WORK LISTINGS & ACTIVITY FEED (Reference Dark Strip Cards) */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-display font-bold text-lg text-[#080808] dark:text-white">
            Recent Activity & Listings
          </h2>

          {/* Clean Tab Filter Switcher for All Row 4 Categories */}
          <div className="flex flex-wrap items-center gap-1.5 bg-white dark:bg-[#121216] p-1 rounded-full border border-black/[0.08] dark:border-white/10">
            {[
              { id: 'listings', label: 'Work Listings' },
              { id: 'registrations', label: 'Registrations' },
              { id: 'requests', label: 'Work Requests' },
              { id: 'orders', label: 'Order Updates' },
              { id: 'payments', label: 'Payments' },
            ].map((tab) => {
              const active = activityTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActivityTab(tab.id as ActivityFeedTab)}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#080808] text-white dark:bg-[#FF6900] dark:text-[#080808]'
                      : 'text-[#5C5B57] dark:text-[#A4A39D] hover:text-[#080808] dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Tab 1: Recent Work Listings (Dark Circular-Progress Cards matching Reference Bottom Strip) */}
        {activityTab === 'listings' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {filteredWorks.slice(0, 3).map((work) => {
              const allocated = Math.max(0, (work.totalPieces || 0) - (work.remainingPieces || 0));
              const pct =
                work.totalPieces > 0 ? Math.round((allocated / work.totalPieces) * 100) : 0;
              return (
                <Link
                  key={work.id}
                  to={`/admin/work/${work.id}`}
                  className="group bg-[#080808] dark:bg-[#121216] text-[#F1F0EC] rounded-[24px] p-5 border border-[#080808] dark:border-white/15 hover:border-[#FF6900] transition-colors flex flex-col justify-between gap-4 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-display font-bold text-base text-white group-hover:text-[#FF6900] transition-colors truncate">
                        {work.name}
                      </h3>
                      <p className="text-[11px] font-mono uppercase tracking-wider text-[#FF6900] mt-1">
                        {work.status === 'available' ? 'Active Batch' : 'Batch Full'} · ₹
                        {work.pricePerPiece}/pc
                      </p>
                    </div>
                    <CircularRing pct={pct} />
                  </div>

                  <p className="text-xs text-[#A4A39D] line-clamp-2 leading-relaxed">
                    {work.remainingPieces.toLocaleString()} of {work.totalPieces.toLocaleString()}{' '}
                    pieces remaining · Min order {work.minPieces} pcs.
                  </p>
                </Link>
              );
            })}
            {filteredWorks.length === 0 && (
              <div className="md:col-span-3 bg-[#080808] dark:bg-[#121216] text-[#F1F0EC] rounded-[24px] p-8 text-center text-xs">
                No work listings found. Use Publish Work to add your first batch.
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Recent Registrations */}
        {activityTab === 'registrations' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {workers.slice(0, 3).map((worker) => (
              <Link
                key={worker.id}
                to="/admin?tab=workers"
                className="bg-[#080808] dark:bg-[#121216] text-[#F1F0EC] rounded-[24px] p-5 border border-[#080808] dark:border-white/15 hover:border-[#FF6900] transition-colors flex items-start justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="font-display font-bold text-base text-white truncate">
                    {worker.displayName || 'Registered Worker'}
                  </p>
                  <p className="text-xs text-[#A4A39D] mt-1 truncate">
                    {worker.city || 'Location pending'} · {worker.phoneNumber || 'No phone'}
                  </p>
                  <p className="text-[10px] font-mono uppercase tracking-wider text-[#FF6900] mt-2">
                    Worker Account
                  </p>
                </div>
                <span className="w-9 h-9 rounded-full bg-white/10 text-[#FF6900] flex items-center justify-center shrink-0">
                  <UserPlus size={16} />
                </span>
              </Link>
            ))}
          </div>
        )}

        {/* Tab 3: New Work & Access Requests */}
        {activityTab === 'requests' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(isSuperAdmin && accessRequests.length > 0
              ? accessRequests.slice(0, 3).map((req) => (
                  <Link
                    key={req.id}
                    to="/admin/requests"
                    className="bg-[#080808] dark:bg-[#121216] text-[#F1F0EC] rounded-[24px] p-5 border border-[#080808] dark:border-white/15 hover:border-[#FF6900] transition-colors flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="font-display font-bold text-base text-white truncate">
                        {req.name || req.email}
                      </p>
                      <p className="text-xs text-[#A4A39D] mt-1 line-clamp-2">
                        {req.reason || 'Admin partner request'}
                      </p>
                      <p className="text-[10px] font-mono uppercase tracking-wider text-[#FF6900] mt-2">
                        Status: {req.status || 'pending'}
                      </p>
                    </div>
                    <ShieldAlert size={18} className="text-[#FF6900] shrink-0" />
                  </Link>
                ))
              : pendingAssignmentApps.slice(0, 3).map((app) => (
                  <Link
                    key={app.id}
                    to="/admin/applications"
                    className="bg-[#080808] dark:bg-[#121216] text-[#F1F0EC] rounded-[24px] p-5 border border-[#080808] dark:border-white/15 hover:border-[#FF6900] transition-colors flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="font-display font-bold text-base text-white truncate">
                        {app.applicantName || 'Worker'}
                      </p>
                      <p className="text-xs text-[#A4A39D] mt-1 truncate">
                        {app.workName} · {app.requestedPieces} pcs
                      </p>
                      <p className="text-[10px] font-mono uppercase tracking-wider text-[#FF6900] mt-2">
                        New Batch Request
                      </p>
                    </div>
                    <ClipboardList size={18} className="text-[#FF6900] shrink-0" />
                  </Link>
                )))}
          </div>
        )}

        {/* Tab 4: Order Status Updates */}
        {activityTab === 'orders' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {filteredApplications.slice(0, 3).map((app) => (
              <Link
                key={app.id}
                to="/admin/applications"
                className="bg-[#080808] dark:bg-[#121216] text-[#F1F0EC] rounded-[24px] p-5 border border-[#080808] dark:border-white/15 hover:border-[#FF6900] transition-colors flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="font-display font-bold text-base text-white truncate">
                    {app.workName}
                  </p>
                  <span className="font-mono text-[10px] uppercase text-[#FF6900] shrink-0">
                    {(app.productionStage || app.status).replace(/_/g, ' ')}
                  </span>
                </div>
                <p className="text-xs text-[#A4A39D] truncate">
                  Worker: {app.applicantName} · {app.piecesDispatched ?? app.requestedPieces} pcs
                </p>
              </Link>
            ))}
          </div>
        )}

        {/* Tab 5: Payment Activities */}
        {activityTab === 'payments' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {filteredApplications.slice(0, 3).map((app) => {
              const payout =
                app.totalPayoutAmount ??
                Math.max(0, (app.piecesReceived || 0) - (app.piecesDefective || 0)) *
                  (app.pricePerPiece || 10);
              return (
                <Link
                  key={app.id}
                  to="/admin?tab=payments"
                  className="bg-[#080808] dark:bg-[#121216] text-[#F1F0EC] rounded-[24px] p-5 border border-[#080808] dark:border-white/15 hover:border-[#FF6900] transition-colors flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="font-display font-bold text-base text-white truncate">
                      {app.applicantName || 'Worker'}
                    </p>
                    <p className="text-xs text-[#A4A39D] mt-1 truncate">
                      {app.workName}
                    </p>
                    <p className="font-mono text-xs font-bold text-[#FF6900] mt-2 tabular-nums">
                      ₹{payout.toLocaleString()} · {(app.paymentStatus || 'unpaid').toUpperCase()}
                    </p>
                  </div>
                  <CreditCard size={18} className="text-[#FF6900] shrink-0" />
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
