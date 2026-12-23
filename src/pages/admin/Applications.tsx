import React, { useEffect, useState } from 'react';
import { collection, query, orderBy, onSnapshot, doc, updateDoc, Timestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../firebase';
import { Application, ProductionStage } from '../../types';
import { 
  Package, Calendar, Clock, CheckCircle, Check, X, ShieldCheck, 
  Phone, MessageSquare, Star, Truck, AlertTriangle, IndianRupee, 
  Edit3, Filter, Search, ChevronRight, UserCheck, Factory, ArrowUpRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../../AuthContext';

export default function Applications() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStage, setFilterStage] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);

  // Edit / Production form state for modal
  const [stage, setStage] = useState<ProductionStage>('applied');
  const [piecesDispatched, setPiecesDispatched] = useState<number>(0);
  const [piecesReceived, setPiecesReceived] = useState<number>(0);
  const [piecesDefective, setPiecesDefective] = useState<number>(0);
  const [deliveryDateExpected, setDeliveryDateExpected] = useState<string>('');
  const [paymentStatus, setPaymentStatus] = useState<'unpaid' | 'partially_paid' | 'paid'>('unpaid');
  const [adminNotes, setAdminNotes] = useState<string>('');
  const [adminReviewRating, setAdminReviewRating] = useState<number>(5);
  const [adminReviewFeedback, setAdminReviewFeedback] = useState<string>('');

  const { user, isSuperAdmin, profile } = useAuth();

  useEffect(() => {
    // Both Admin and Super Admin can read and manage worker applications
    const q = query(
      collection(db, 'applications'),
      orderBy('appliedAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Application[];
      setApplications(data);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'applications');
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const openManageModal = (app: Application) => {
    setSelectedApp(app);
    setStage(app.productionStage || (app.status === 'accepted' ? 'allotted_dispatched' : 'applied'));
    setPiecesDispatched(app.piecesDispatched ?? app.requestedPieces);
    setPiecesReceived(app.piecesReceived ?? 0);
    setPiecesDefective(app.piecesDefective ?? 0);
    setDeliveryDateExpected(app.deliveryDateExpected || '');
    setPaymentStatus(app.paymentStatus || 'unpaid');
    setAdminNotes(app.adminNotes || '');
    setAdminReviewRating(app.adminReviewRating || 5);
    setAdminReviewFeedback(app.adminReviewFeedback || '');
  };

  const handleSaveProduction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApp) return;

    setIsUpdating(true);
    try {
      const approvedPieces = Math.max(0, piecesReceived - piecesDefective);
      const unitPrice = selectedApp.pricePerPiece || 10;
      const totalPayout = approvedPieces * unitPrice;
      const newStatus = stage === 'rejected' ? 'rejected' : (stage === 'applied' ? 'pending' : 'accepted');

      await updateDoc(doc(db, 'applications', selectedApp.id), {
        status: newStatus,
        productionStage: stage,
        piecesDispatched: Number(piecesDispatched),
        piecesReceived: Number(piecesReceived),
        piecesDefective: Number(piecesDefective),
        piecesApproved: approvedPieces,
        deliveryDateExpected,
        paymentStatus,
        totalPayoutAmount: totalPayout,
        adminNotes: adminNotes.trim(),
        adminReviewRating: Number(adminReviewRating),
        adminReviewFeedback: adminReviewFeedback.trim(),
        assignedAdminName: profile?.displayName || user?.email || 'Factory Admin'
      });

      // Update local state if needed
      setSelectedApp(null);
    } catch (err) {
      console.error(err);
      handleFirestoreError(err, OperationType.UPDATE, `applications/${selectedApp.id}`);
      alert("Failed to update worker production details.");
    } finally {
      setIsUpdating(false);
    }
  };

  const handleQuickStatus = async (appId: string, newStatus: 'accepted' | 'rejected') => {
    try {
      await updateDoc(doc(db, 'applications', appId), {
        status: newStatus,
        productionStage: newStatus === 'accepted' ? 'allotted_dispatched' : 'rejected'
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `applications/${appId}`);
    }
  };

  // Filtered list
  const filteredApplications = applications.filter(app => {
    const matchesSearch = 
      (app.applicantName?.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (app.workName?.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (app.workerPhone?.includes(searchQuery));

    if (!matchesSearch) return false;

    if (filterStage === 'all') return true;
    if (filterStage === 'pending') return (app.status === 'pending' || app.productionStage === 'applied');
    if (filterStage === 'in_production') return (app.productionStage === 'in_production' || app.productionStage === 'allotted_dispatched' || app.productionStage === 'contacted');
    if (filterStage === 'delivered') return (app.productionStage === 'delivered_received');
    if (filterStage === 'completed') return (app.productionStage === 'completed' || app.status === 'accepted');
    if (filterStage === 'rejected') return (app.status === 'rejected');
    return true;
  });

  // Calculate Metrics
  const totalWorkers = applications.length;
  const inProductionCount = applications.filter(a => a.productionStage === 'in_production' || a.productionStage === 'allotted_dispatched').length;
  const totalDispatched = applications.reduce((acc, a) => acc + (a.piecesDispatched || 0), 0);
  const totalReceived = applications.reduce((acc, a) => acc + (a.piecesReceived || 0), 0);
  const totalDefective = applications.reduce((acc, a) => acc + (a.piecesDefective || 0), 0);

  return (
    <div className="flex-grow py-2 relative transition-colors">
      <div className="max-w-7xl mx-auto relative z-10 space-y-8">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="p-2 rounded-lg bg-primary/10 text-primary border border-primary/20">
                <Factory size={20} />
              </span>
              <h1 className="text-3xl sm:text-4xl font-black tracking-tight uppercase text-theme-main">
                Worker & Production Control
              </h1>
            </div>
            <p className="text-theme-muted font-medium text-sm">
              Evaluate applicant ratings, directly contact workers (Call/WhatsApp), allot pieces, and track piece deliveries & inspection.
            </p>
          </div>

          {isSuperAdmin && (
            <span className="self-start md:self-auto inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-500 font-bold text-xs uppercase tracking-wider">
              <ShieldCheck size={16} /> Super Admin Oversight
            </span>
          )}
        </div>

        {/* Operational KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-theme-surface p-5 rounded-2xl border border-theme shadow-sm">
            <p className="text-[10px] text-theme-muted font-bold uppercase tracking-wider mb-1">Total Applied</p>
            <p className="text-2xl sm:text-3xl font-black text-theme-main">{totalWorkers}</p>
            <span className="text-xs text-primary font-bold">Workers in pipeline</span>
          </div>

          <div className="bg-theme-surface p-5 rounded-2xl border border-theme shadow-sm">
            <p className="text-[10px] text-theme-muted font-bold uppercase tracking-wider mb-1">In Production</p>
            <p className="text-2xl sm:text-3xl font-black text-amber-500">{inProductionCount}</p>
            <span className="text-xs text-theme-muted font-medium">Active making batches</span>
          </div>

          <div className="bg-theme-surface p-5 rounded-2xl border border-theme shadow-sm">
            <p className="text-[10px] text-theme-muted font-bold uppercase tracking-wider mb-1">Pieces Dispatched</p>
            <p className="text-2xl sm:text-3xl font-black text-blue-500">{totalDispatched.toLocaleString()} <span className="text-xs text-theme-muted font-mono font-normal">pcs</span></p>
            <span className="text-xs text-theme-muted font-medium">Given to workers</span>
          </div>

          <div className="bg-theme-surface p-5 rounded-2xl border border-theme shadow-sm">
            <p className="text-[10px] text-theme-muted font-bold uppercase tracking-wider mb-1">Pieces Received</p>
            <p className="text-2xl sm:text-3xl font-black text-green-500">{totalReceived.toLocaleString()} <span className="text-xs text-theme-muted font-mono font-normal">pcs</span></p>
            <span className="text-xs text-red-500 font-bold">({totalDefective} defective)</span>
          </div>
        </div>

        {/* Filter & Search Toolbar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-theme-surface p-4 rounded-2xl border border-theme">
          <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto pb-2 sm:pb-0 scrollbar-hide">
            {[
              { id: 'all', label: 'All Applications' },
              { id: 'pending', label: 'New / Review' },
              { id: 'in_production', label: 'In Production' },
              { id: 'delivered', label: 'Delivered / Check' },
              { id: 'completed', label: 'Completed' },
              { id: 'rejected', label: 'Rejected' },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setFilterStage(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider whitespace-nowrap transition-all ${
                  filterStage === tab.id 
                    ? 'bg-primary text-black shadow-md' 
                    : 'bg-theme-surface-alt text-theme-muted hover:text-theme-main border border-theme'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-theme-muted" />
            <input
              type="text"
              placeholder="Search worker, phone, piece..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-theme-surface-alt border border-theme text-theme-main text-xs font-medium focus:outline-none focus:border-primary transition-colors"
            />
          </div>
        </div>

        {/* Applications List Table */}
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="animate-pulse bg-theme-surface border border-theme h-28 rounded-2xl"></div>
            ))}
          </div>
        ) : filteredApplications.length > 0 ? (
          <div className="bg-theme-surface border border-theme rounded-3xl overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-theme-surface-alt border-b border-theme text-[10px] font-bold text-theme-muted uppercase tracking-widest">
                  <tr>
                    <th className="px-6 py-4">Worker & Rating</th>
                    <th className="px-6 py-4">Work / Job</th>
                    <th className="px-6 py-4">Quantity / Dispatched</th>
                    <th className="px-6 py-4">Delivery & Received</th>
                    <th className="px-6 py-4">Production Stage</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-theme">
                  {filteredApplications.map((app, idx) => {
                    const workerRating = app.workerRating || 4.8;
                    const phone = app.workerPhone || '';
                    const stageLabel = app.productionStage || (app.status === 'accepted' ? 'allotted_dispatched' : 'applied');
                    
                    return (
                      <motion.tr
                        key={app.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.02 }}
                        className="hover:bg-slate-50 dark:hover:bg-white/[0.02] transition-colors"
                      >
                        {/* Worker column */}
                        <td className="px-6 py-5">
                          <div className="flex items-start gap-3">
                            <img
                              src={app.applicantPhoto || `https://api.dicebear.com/7.x/avataaars/svg?seed=${app.userId}`}
                              alt={app.applicantName}
                              className="w-11 h-11 rounded-full border border-theme object-cover bg-theme-surface-alt shrink-0"
                            />
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-black text-theme-main text-sm block">
                                  {app.applicantName || 'Worker'}
                                </span>
                                {/* Rating Badge */}
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/30 text-amber-500 font-black text-[10px]">
                                  <Star size={10} className="fill-amber-500" />
                                  {workerRating.toFixed(1)}
                                </span>
                              </div>

                              {/* Direct Contact Buttons */}
                              {phone ? (
                                <div className="flex items-center gap-2 mt-1.5">
                                  <a
                                    href={`tel:${phone}`}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-theme-surface-alt border border-theme hover:border-primary text-[11px] font-bold text-theme-main transition-colors"
                                    title="Call Worker"
                                  >
                                    <Phone size={11} className="text-primary" />
                                    {phone}
                                  </a>
                                  <a
                                    href={`https://wa.me/91${phone.replace(/\D/g, '')}?text=${encodeURIComponent(`Hello ${app.applicantName}, regarding your piece-work application for "${app.workName}" on Piecely. Let's discuss production details.`)}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="p-1 rounded bg-green-500/10 text-green-600 hover:bg-green-500 hover:text-white transition-colors"
                                    title="WhatsApp Worker"
                                  >
                                    <MessageSquare size={13} />
                                  </a>
                                </div>
                              ) : (
                                <span className="text-[10px] text-theme-muted mt-1 block">No phone provided</span>
                              )}

                              {app.workerAddress && (
                                <p className="text-[11px] text-theme-muted mt-0.5 truncate max-w-xs">{app.workerAddress}</p>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Work name */}
                        <td className="px-6 py-5">
                          <p className="font-bold text-theme-main text-sm">{app.workName}</p>
                          <p className="text-[11px] text-theme-muted">Rate: ₹{app.pricePerPiece || 10}/piece</p>
                          <p className="text-[10px] text-theme-muted mt-1 font-mono">
                            {app.appliedAt?.toDate ? app.appliedAt.toDate().toLocaleDateString() : 'Recent'}
                          </p>
                        </td>

                        {/* Quantity & Dispatched */}
                        <td className="px-6 py-5">
                          <div className="space-y-1">
                            <p className="text-xs font-black text-theme-main flex items-center gap-1.5">
                              <Package size={14} className="text-primary" />
                              Req: {app.requestedPieces?.toLocaleString()} pcs
                            </p>
                            <p className="text-[11px] text-theme-muted font-medium">
                              Dispatched: <span className="font-bold text-theme-main">{app.piecesDispatched ?? 0}</span> pcs
                            </p>
                          </div>
                        </td>

                        {/* Delivery & Received pieces */}
                        <td className="px-6 py-5">
                          <div className="space-y-1">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-bold text-green-600 dark:text-green-400">
                                Recv: {app.piecesReceived ?? 0} pcs
                              </span>
                              {(app.piecesDefective ?? 0) > 0 && (
                                <span className="text-[10px] font-bold text-red-500">
                                  ({app.piecesDefective} def)
                                </span>
                              )}
                            </div>
                            {app.deliveryDateExpected && (
                              <p className="text-[10px] text-theme-muted flex items-center gap-1">
                                <Truck size={12} /> Due: {app.deliveryDateExpected}
                              </p>
                            )}
                            <span className={`inline-block px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-widest ${
                              app.paymentStatus === 'paid' ? 'bg-green-500/10 text-green-500' :
                              app.paymentStatus === 'partially_paid' ? 'bg-amber-500/10 text-amber-500' :
                              'bg-slate-500/10 text-theme-muted'
                            }`}>
                              Pay: {app.paymentStatus || 'unpaid'}
                            </span>
                          </div>
                        </td>

                        {/* Production Stage */}
                        <td className="px-6 py-5">
                          <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider border ${
                            stageLabel === 'completed' ? 'bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/20' :
                            stageLabel === 'delivered_received' ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20' :
                            stageLabel === 'in_production' ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20' :
                            stageLabel === 'allotted_dispatched' ? 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20' :
                            stageLabel === 'contacted' ? 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20' :
                            stageLabel === 'rejected' ? 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20' :
                            'bg-slate-500/10 text-theme-muted border-theme'
                          }`}>
                            {stageLabel.replace('_', ' ')}
                          </span>
                        </td>

                        {/* Actions */}
                        <td className="px-6 py-5 text-right">
                          <button
                            onClick={() => openManageModal(app)}
                            className="px-4 py-2 rounded-xl bg-primary text-black hover:bg-primary-hover font-black text-xs uppercase tracking-wider transition-all flex items-center gap-1.5 ml-auto shadow-md"
                          >
                            <Edit3 size={14} /> Manage Production
                          </button>
                        </td>
                      </motion.tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="text-center py-24 bg-theme-surface rounded-3xl border border-theme shadow-xl">
            <Package size={48} className="mx-auto text-theme-muted opacity-40 mb-3" />
            <h3 className="text-xl font-bold text-theme-main mb-1">No Applications Match Filter</h3>
            <p className="text-theme-muted text-sm">Try choosing another filter tab or search keyword.</p>
          </div>
        )}
      </div>

      {/* Production & Worker Management Modal */}
      <AnimatePresence>
        {selectedApp && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-theme-surface border border-theme rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl relative my-8"
            >
              <button
                onClick={() => setSelectedApp(null)}
                className="absolute top-6 right-6 p-2 rounded-full hover:bg-theme-surface-alt text-theme-muted hover:text-theme-main transition-colors"
              >
                <X size={20} />
              </button>

              {/* Modal Header: Worker Summary */}
              <div className="flex items-start gap-4 mb-6 pb-6 border-b border-theme">
                <img
                  src={selectedApp.applicantPhoto || `https://api.dicebear.com/7.x/avataaars/svg?seed=${selectedApp.userId}`}
                  alt={selectedApp.applicantName}
                  className="w-16 h-16 rounded-2xl border border-theme object-cover bg-theme-surface-alt"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-2xl font-black text-theme-main">{selectedApp.applicantName}</h2>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-500 font-black text-xs">
                      <Star size={12} className="fill-amber-500" />
                      {(selectedApp.workerRating || 4.8).toFixed(1)} Rating
                    </span>
                  </div>
                  <p className="text-theme-muted text-sm font-medium mt-0.5">
                    Applying for: <strong className="text-theme-main">{selectedApp.workName}</strong> ({selectedApp.requestedPieces} pcs)
                  </p>

                  {/* Direct Contact Action Bar */}
                  {selectedApp.workerPhone ? (
                    <div className="flex items-center gap-3 mt-3">
                      <a
                        href={`tel:${selectedApp.workerPhone}`}
                        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-primary text-black font-bold text-xs uppercase tracking-wider shadow-sm hover:bg-primary-hover transition-colors"
                      >
                        <Phone size={14} /> Call {selectedApp.workerPhone}
                      </a>
                      <a
                        href={`https://wa.me/91${selectedApp.workerPhone.replace(/\D/g, '')}?text=${encodeURIComponent(`Hello ${selectedApp.applicantName}, factory admin here regarding your piece-work for "${selectedApp.workName}".`)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-green-500 text-white font-bold text-xs uppercase tracking-wider shadow-sm hover:bg-green-600 transition-colors"
                      >
                        <MessageSquare size={14} /> WhatsApp
                      </a>
                    </div>
                  ) : (
                    <p className="text-xs text-red-500 mt-2">Worker has not attached phone number.</p>
                  )}
                </div>
              </div>

              {/* Form to manage production */}
              <form onSubmit={handleSaveProduction} className="space-y-6">
                
                {/* 1. Production Stage Selector */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-theme-muted mb-2">
                    Production Lifecycle Stage
                  </label>
                  <select
                    value={stage}
                    onChange={(e) => setStage(e.target.value as ProductionStage)}
                    className="w-full px-4 py-3 rounded-xl bg-theme-surface-alt border border-theme text-theme-main font-bold text-sm focus:outline-none focus:border-primary"
                  >
                    <option value="applied">1. Applied (Under Initial Review)</option>
                    <option value="contacted">2. Worker Contacted / Discussion Done</option>
                    <option value="allotted_dispatched">3. Work Allotted & Pieces Dispatched</option>
                    <option value="in_production">4. In Production (Worker Actively Working)</option>
                    <option value="delivered_received">5. Pieces Delivered / Factory Inspection</option>
                    <option value="completed">6. Completed & Payment Settled</option>
                    <option value="rejected">7. Rejected / Cancelled</option>
                  </select>
                </div>

                {/* 2. Dispatched vs Received Pieces Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-theme-muted mb-1.5">
                      Pieces Dispatched
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={piecesDispatched}
                      onChange={(e) => setPiecesDispatched(Number(e.target.value))}
                      className="w-full px-3 py-2.5 rounded-xl bg-theme-surface-alt border border-theme text-theme-main font-bold text-sm focus:outline-none focus:border-primary"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-green-600 dark:text-green-400 mb-1.5">
                      Pieces Received (Aaye Hue)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={piecesReceived}
                      onChange={(e) => setPiecesReceived(Number(e.target.value))}
                      className="w-full px-3 py-2.5 rounded-xl bg-theme-surface-alt border border-green-500/40 text-theme-main font-bold text-sm focus:outline-none focus:border-green-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-red-500 mb-1.5">
                      Defective / Damaged Pieces
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={piecesDefective}
                      onChange={(e) => setPiecesDefective(Number(e.target.value))}
                      className="w-full px-3 py-2.5 rounded-xl bg-theme-surface-alt border border-red-500/40 text-theme-main font-bold text-sm focus:outline-none focus:border-red-500"
                    />
                  </div>
                </div>

                {/* Calculations summary banner */}
                <div className="p-4 rounded-2xl bg-theme-surface-alt border border-theme flex items-center justify-between">
                  <div>
                    <p className="text-[10px] text-theme-muted uppercase tracking-wider font-bold">Approved Good Pieces</p>
                    <p className="text-xl font-black text-theme-main">
                      {Math.max(0, piecesReceived - piecesDefective)} <span className="text-xs font-normal">pcs</span>
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-[10px] text-theme-muted uppercase tracking-wider font-bold">Total Worker Payout</p>
                    <p className="text-xl font-black text-primary">
                      ₹{Math.max(0, (piecesReceived - piecesDefective) * (selectedApp.pricePerPiece || 10)).toLocaleString()}
                    </p>
                  </div>
                </div>

                {/* 3. Delivery Date & Payment Status */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-theme-muted mb-1.5">
                      Expected Delivery Date
                    </label>
                    <input
                      type="date"
                      value={deliveryDateExpected}
                      onChange={(e) => setDeliveryDateExpected(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-theme-surface-alt border border-theme text-theme-main font-medium text-sm focus:outline-none focus:border-primary"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-theme-muted mb-1.5">
                      Worker Payment Status
                    </label>
                    <select
                      value={paymentStatus}
                      onChange={(e) => setPaymentStatus(e.target.value as any)}
                      className="w-full px-3 py-2.5 rounded-xl bg-theme-surface-alt border border-theme text-theme-main font-bold text-sm focus:outline-none focus:border-primary"
                    >
                      <option value="unpaid">Unpaid</option>
                      <option value="partially_paid">Partially Paid</option>
                      <option value="paid">Fully Paid & Cleared</option>
                    </select>
                  </div>
                </div>

                {/* 4. Admin Internal Notes */}
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-theme-muted mb-1.5">
                    Admin Notes (Discussion details, instructions, delivery address)
                  </label>
                  <textarea
                    rows={2}
                    value={adminNotes}
                    onChange={(e) => setAdminNotes(e.target.value)}
                    placeholder="e.g. Talked on phone, worker agreed to deliver by Friday. Sent thread materials."
                    className="w-full px-3 py-2 rounded-xl bg-theme-surface-alt border border-theme text-theme-main text-xs focus:outline-none focus:border-primary resize-none"
                  />
                </div>

                {/* 5. Rating & Review for Worker */}
                <div className="p-4 rounded-2xl bg-amber-500/5 border border-amber-500/20 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-black uppercase tracking-wider text-amber-600 dark:text-amber-400">
                      Rate Worker for this Batch (Quality & Speed)
                    </label>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setAdminReviewRating(star)}
                          className="p-1 hover:scale-110 transition-transform"
                        >
                          <Star
                            size={18}
                            className={star <= adminReviewRating ? "text-amber-500 fill-amber-500" : "text-slate-300 dark:text-slate-600"}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                  <input
                    type="text"
                    value={adminReviewFeedback}
                    onChange={(e) => setAdminReviewFeedback(e.target.value)}
                    placeholder="Worker performance feedback (e.g. Excellent finishing, delivered on time)"
                    className="w-full px-3 py-2 rounded-xl bg-theme-surface border border-theme text-theme-main text-xs focus:outline-none focus:border-amber-500"
                  />
                </div>

                {/* Save button */}
                <div className="flex items-center justify-end gap-3 pt-4 border-t border-theme">
                  <button
                    type="button"
                    onClick={() => setSelectedApp(null)}
                    className="px-5 py-2.5 rounded-xl border border-theme text-theme-muted hover:text-theme-main font-bold text-xs uppercase tracking-wider transition-colors"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={isUpdating}
                    className="px-6 py-2.5 rounded-xl bg-primary text-black hover:bg-primary-hover font-black text-xs uppercase tracking-wider transition-all shadow-lg flex items-center gap-2 disabled:opacity-50"
                  >
                    {isUpdating ? 'Saving Changes...' : 'Save Production Updates'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
