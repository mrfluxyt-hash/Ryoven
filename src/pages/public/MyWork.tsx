import React, { useEffect, useState } from 'react';
import { collection, query, where, orderBy, onSnapshot } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../firebase';
import { Application } from '../../types';
import { useAuth } from '../../AuthContext';
import { Link } from 'react-router-dom';
import { Calendar, CheckCircle, Clock, Package, Zap, Truck, AlertTriangle, IndianRupee, Star } from 'lucide-react';
import { motion } from 'motion/react';

export default function MyWork() {
  const { user } = useAuth();
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    
    // We are the owner, rules allow us to read where userId == request.auth.uid
    const q = query(
      collection(db, 'applications'),
      where('userId', '==', user.uid),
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
  }, [user]);

  return (
    <div className="flex-grow bg-theme-main min-h-screen py-12 relative overflow-hidden transition-colors">
      <div className="absolute inset-0 industrial-grid opacity-20 dark:opacity-30 pointer-events-none -z-10 mix-blend-overlay"></div>
      
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="mb-12">
          <h1 className="text-4xl sm:text-5xl font-black mb-2 tracking-tighter uppercase text-theme-main">My Work Orders</h1>
          <p className="text-theme-muted font-medium">Track your assigned piece-work batches, production delivery, and payment status.</p>
        </div>

        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="animate-pulse bg-theme-surface border border-theme rounded-3xl h-32 w-full transition-colors"></div>
            ))}
          </div>
        ) : applications.length > 0 ? (
          <div className="space-y-6">
            {applications.map((app, idx) => {
              const stage = app.productionStage || (app.status === 'accepted' ? 'allotted_dispatched' : 'applied');
              const approvedPieces = app.piecesApproved ?? Math.max(0, (app.piecesReceived ?? 0) - (app.piecesDefective ?? 0));
              const unitPrice = app.pricePerPiece || 10;
              const payout = app.totalPayoutAmount ?? (approvedPieces * unitPrice);

              return (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  key={app.id} 
                  className="bg-theme-surface p-6 sm:p-8 rounded-3xl border border-theme shadow-xl group hover:border-primary/30 transition-colors relative overflow-hidden space-y-6"
                >
                  <div className="absolute top-0 right-0 w-48 h-48 bg-primary/5 blur-[50px] rounded-full group-hover:bg-primary/10 transition-colors pointer-events-none"></div>

                  {/* Top Bar */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
                    <div>
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-xl sm:text-2xl font-black tracking-tight text-theme-main">{app.workName}</h3>
                        <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider border ${
                          stage === 'completed' ? 'bg-green-500/10 text-green-500 border-green-500/30' :
                          stage === 'delivered_received' ? 'bg-blue-500/10 text-blue-500 border-blue-500/30' :
                          stage === 'in_production' ? 'bg-amber-500/10 text-amber-500 border-amber-500/30' :
                          stage === 'allotted_dispatched' ? 'bg-indigo-500/10 text-indigo-500 border-indigo-500/30' :
                          stage === 'contacted' ? 'bg-purple-500/10 text-purple-500 border-purple-500/30' :
                          stage === 'rejected' ? 'bg-red-500/10 text-red-500 border-red-500/30' :
                          'bg-slate-500/10 text-theme-muted border-theme'
                        }`}>
                          {stage.replace('_', ' ')}
                        </span>
                      </div>
                      <p className="text-xs text-theme-muted font-medium flex items-center gap-3">
                        <span>Applied on: {app.appliedAt?.toDate ? app.appliedAt.toDate().toLocaleDateString() : 'Recent'}</span>
                        {app.deliveryDateExpected && (
                          <span className="text-primary font-bold flex items-center gap-1">
                            <Truck size={13} /> Expected Delivery: {app.deliveryDateExpected}
                          </span>
                        )}
                      </p>
                    </div>

                    <Link 
                      to={`/work/${app.workId}`}
                      className="self-start sm:self-auto px-5 py-2.5 rounded-xl bg-theme-surface-alt border border-theme hover:border-primary text-theme-main font-bold text-xs uppercase tracking-wider transition-all"
                    >
                      View Piece Specs
                    </Link>
                  </div>

                  {/* Production Stats Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-theme-surface-alt p-4 rounded-2xl border border-theme relative z-10">
                    <div>
                      <p className="text-[10px] text-theme-muted uppercase font-bold tracking-wider">Pieces Requested</p>
                      <p className="text-lg font-black text-theme-main">{app.requestedPieces?.toLocaleString()} pcs</p>
                    </div>

                    <div>
                      <p className="text-[10px] text-theme-muted uppercase font-bold tracking-wider">Dispatched to You</p>
                      <p className="text-lg font-black text-blue-500">{app.piecesDispatched ?? 0} pcs</p>
                    </div>

                    <div>
                      <p className="text-[10px] text-theme-muted uppercase font-bold tracking-wider">Delivered & Checked</p>
                      <p className="text-lg font-black text-green-500">
                        {app.piecesReceived ?? 0} pcs
                        {(app.piecesDefective ?? 0) > 0 && (
                          <span className="text-xs text-red-500 ml-1 font-bold">(-{app.piecesDefective} def)</span>
                        )}
                      </p>
                    </div>

                    <div>
                      <p className="text-[10px] text-theme-muted uppercase font-bold tracking-wider">Payment Status</p>
                      <div className="flex items-center gap-1.5">
                        <span className={`text-xs font-black uppercase tracking-wider px-2 py-0.5 rounded ${
                          app.paymentStatus === 'paid' ? 'bg-green-500/20 text-green-500' :
                          app.paymentStatus === 'partially_paid' ? 'bg-amber-500/20 text-amber-500' :
                          'bg-slate-500/20 text-theme-muted'
                        }`}>
                          {app.paymentStatus || 'unpaid'}
                        </span>
                        <span className="text-xs font-bold text-theme-main">₹{payout.toLocaleString()}</span>
                      </div>
                    </div>
                  </div>

                  {/* Admin Feedback note (if given) */}
                  {app.adminReviewFeedback && (
                    <div className="p-3.5 rounded-xl bg-amber-500/5 border border-amber-500/20 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-bold text-amber-500 uppercase tracking-wider text-[10px] block">Factory Review Note:</span>
                        <p className="text-theme-main italic font-medium">"{app.adminReviewFeedback}"</p>
                      </div>
                      {app.adminReviewRating && (
                        <div className="flex items-center gap-0.5 text-amber-500">
                          {Array.from({ length: app.adminReviewRating }).map((_, i) => (
                            <Star key={i} size={12} className="fill-amber-500" />
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>
        ) : (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-20 bg-theme-surface rounded-3xl border border-theme shadow-2xl relative overflow-hidden transition-colors"
          >
            <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 blur-[100px] rounded-full pointer-events-none"></div>

            <div className="w-24 h-24 bg-theme-surface-alt border border-theme rounded-[2rem] flex items-center justify-center mx-auto mb-6 relative z-10 transition-colors">
              <Package className="text-theme-muted" size={40} />
            </div>
            <h3 className="text-2xl font-black mb-2 uppercase tracking-tighter relative z-10 text-theme-main">No Work History</h3>
            <p className="text-theme-muted mb-10 font-medium relative z-10">You haven't applied for any piece-work assignments yet.</p>
            <Link 
              to="/work" 
              className="inline-flex items-center gap-2 px-8 py-4 rounded-xl bg-primary hover:bg-primary-hover text-black font-black uppercase tracking-widest transition-all shadow-lg dark:shadow-[0_0_30px_rgba(255,107,0,0.2)] hover:shadow-xl dark:hover:shadow-[0_0_40px_rgba(255,107,0,0.4)] hover:scale-105 relative z-10"
            >
              <Zap size={18} className="fill-black" />
              Browse Available Work
            </Link>
          </motion.div>
        )}
      </div>
    </div>
  );
}

