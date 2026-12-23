import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { doc, getDoc, writeBatch, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../firebase';
import { Work } from '../../types';
import { ArrowLeft, Minus, Plus, Zap } from 'lucide-react';
import { useAuth } from '../../AuthContext';
import { motion } from 'motion/react';

export default function ApplyWork() {
  const { id } = useParams<{ id: string }>();
  const [work, setWork] = useState<Work | null>(null);
  const [loading, setLoading] = useState(true);
  const [pieces, setPieces] = useState(0);
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [experience, setExperience] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  
  const { user, profile } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (profile?.phoneNumber) {
      setPhone(profile.phoneNumber);
    }
  }, [profile]);

  useEffect(() => {
    if (!id) return;
    const fetchWork = async () => {
      try {
        const docRef = doc(db, 'work', id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const w = { id: docSnap.id, ...docSnap.data() } as Work;
          setWork(w);
          setPieces(w.minPieces);
        } else {
          setError("Work not found.");
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `work/${id}`);
      } finally {
        setLoading(false);
      }
    };
    fetchWork();
  }, [id]);

  const handleIncrement = () => {
    if (work && pieces < work.remainingPieces) {
      setPieces(p => p + 10); // Increment by 10 for piece work typically
    }
  };

  const handleDecrement = () => {
    if (work && pieces > work.minPieces) {
      setPieces(p => p - 10);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!work || !user || submitting) return;

    if (!phone || phone.trim().length < 10) {
      setError("Please provide a valid 10-digit mobile number so our factory admin can contact you.");
      return;
    }

    if (pieces < work.minPieces) {
      setError(`Minimum required pieces is ${work.minPieces}`);
      return;
    }
    
    if (pieces > work.remainingPieces) {
      setError(`Only ${work.remainingPieces} pieces left`);
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const batch = writeBatch(db);
      
      const workRef = doc(db, 'work', work.id);
      const newRemaining = work.remainingPieces - pieces;
      
      // We must construct the application ID as workId_userId exactly as the rules dictate
      const appId = `${work.id}_${user.uid}`;
      const appRef = doc(db, 'applications', appId);
      
      // Create Application with rich worker profile & production fields
      batch.set(appRef, {
        userId: user.uid,
        workId: work.id,
        requestedPieces: pieces,
        appliedAt: serverTimestamp(),
        status: 'pending',
        productionStage: 'applied',
        applicantName: profile?.displayName || 'Worker',
        applicantPhoto: profile?.photoURL || '',
        workName: work.name,
        pricePerPiece: work.pricePerPiece,
        workerPhone: phone.trim(),
        workerAddress: address.trim(),
        workerExperience: experience.trim(),
        workerRating: profile?.rating || 4.8,
        workerCompletedOrders: profile?.completedJobsCount || 0,
        piecesDispatched: 0,
        piecesReceived: 0,
        piecesDefective: 0,
        piecesApproved: 0,
        paymentStatus: 'unpaid',
        totalPayoutAmount: pieces * work.pricePerPiece
      });
      
      // Update Work
      batch.update(workRef, {
        remainingPieces: newRemaining,
        status: newRemaining === 0 ? 'full' : 'available'
      });
      
      await batch.commit();
      
      navigate(`/work/${work.id}/success`, { replace: true });
    } catch (err: any) {
      console.error(err);
      setError("An error occurred or you have already applied for this work.");
      setSubmitting(false);
    }
  };

  if (loading) return (
    <div className="min-h-screen bg-theme-main flex justify-center items-center relative overflow-hidden transition-colors">
      <div className="absolute inset-0 industrial-grid opacity-20 dark:opacity-30 pointer-events-none mix-blend-overlay"></div>
      <div className="flex flex-col items-center gap-4 relative z-10">
        <div className="animate-spin h-12 w-12 border-[3px] border-primary border-t-transparent rounded-full shadow-[0_0_15px_rgba(255,107,0,0.5)]" />
        <p className="text-primary text-xs font-bold tracking-widest uppercase">Preparing Application</p>
      </div>
    </div>
  );

  if (!work) return (
    <div className="flex-grow flex items-center justify-center p-4 bg-theme-main min-h-screen transition-colors">
      <p className="text-xl font-black uppercase tracking-widest text-theme-main">{error || "Work not found"}</p>
    </div>
  );

  return (
    <div className="flex-grow bg-theme-main min-h-screen py-12 relative overflow-hidden transition-colors">
      <div className="absolute inset-0 industrial-grid opacity-20 dark:opacity-40 pointer-events-none -z-10 mix-blend-overlay"></div>
      
      <div className="max-w-2xl mx-auto px-4 sm:px-6 relative z-10">
        <Link to={`/work/${work.id}`} className="inline-flex items-center gap-2 text-theme-muted hover:text-theme-main mb-8 transition-colors text-xs font-bold uppercase tracking-widest">
          <ArrowLeft size={16} />
          Cancel & Return
        </Link>
        
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-theme-surface rounded-3xl p-8 lg:p-12 border border-theme shadow-2xl relative overflow-hidden transition-colors"
        >
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 blur-[100px] rounded-full pointer-events-none"></div>

          <h1 className="text-3xl font-black mb-2 tracking-tighter uppercase relative z-10 text-theme-main">Application Request</h1>
          <p className="text-theme-muted font-medium mb-10 relative z-10 text-lg">{work.name}</p>

          <div className="grid grid-cols-2 gap-4 mb-10 relative z-10">
            <div className="p-6 bg-theme-surface-alt rounded-2xl border border-theme shadow-inner transition-colors">
              <p className="text-[10px] text-theme-muted font-bold uppercase tracking-widest mb-2">Minimum Order</p>
              <p className="text-2xl font-black text-theme-main">{work.minPieces} <span className="text-sm font-bold text-theme-muted uppercase tracking-widest">pcs</span></p>
            </div>
            <div className="p-6 bg-theme-surface-alt rounded-2xl border border-theme shadow-inner transition-colors">
              <p className="text-[10px] text-theme-muted font-bold uppercase tracking-widest mb-2">Total Available</p>
              <p className="text-2xl font-black text-primary">{work.remainingPieces} <span className="text-sm font-bold text-primary/50 uppercase tracking-widest">pcs</span></p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-10 relative z-10">
            <div>
              <label className="block text-sm font-bold uppercase tracking-widest text-theme-muted mb-6 text-center">Select Quantity</label>
              
              <div className="flex flex-col items-center gap-8">
                <div className="flex items-center justify-between w-full max-w-sm bg-theme-surface-alt rounded-2xl p-2 border border-theme shadow-inner transition-colors">
                  <button 
                    type="button"
                    onClick={handleDecrement}
                    disabled={pieces <= work.minPieces}
                    className="w-16 h-16 flex items-center justify-center rounded-xl bg-theme-surface text-theme-main shadow-lg hover:bg-slate-200 dark:hover:bg-[#222] disabled:opacity-30 disabled:cursor-not-allowed transition-colors border border-theme"
                  >
                    <Minus size={24} />
                  </button>
                  
                  <div className="flex-grow text-center">
                    <span className="text-4xl font-black tracking-tighter text-theme-main">{pieces}</span>
                  </div>
                  
                  <button 
                    type="button"
                    onClick={handleIncrement}
                    disabled={pieces >= work.remainingPieces}
                    className="w-16 h-16 flex items-center justify-center rounded-xl bg-theme-surface text-theme-main shadow-lg hover:bg-slate-200 dark:hover:bg-[#222] disabled:opacity-30 disabled:cursor-not-allowed transition-colors border border-theme"
                  >
                    <Plus size={24} />
                  </button>
                </div>
                
                {/* Range Slider for easier mobile selection */}
                <div className="w-full max-w-sm px-2">
                  <input 
                    type="range" 
                    min={work.minPieces} 
                    max={work.remainingPieces} 
                    step="10"
                    value={pieces}
                    onChange={(e) => setPieces(parseInt(e.target.value))}
                    className="w-full h-2 bg-slate-200 dark:bg-[#222] rounded-lg appearance-none cursor-pointer accent-primary"
                  />
                  <div className="flex justify-between mt-2 text-[10px] font-bold text-theme-muted uppercase tracking-widest">
                    <span>{work.minPieces}</span>
                    <span>{work.remainingPieces}</span>
                  </div>
                </div>

                <div className="text-center bg-gradient-to-b from-primary/10 to-transparent p-6 rounded-2xl border border-primary/20 w-full max-w-sm">
                  <p className="text-[10px] text-primary/70 font-bold uppercase tracking-widest mb-1">Estimated Earning</p>
                  <p className="text-4xl font-black text-theme-main tracking-tighter">₹{(pieces * work.pricePerPiece).toLocaleString()}</p>
                </div>
              </div>
              
              {/* Worker Contact & Location Details */}
              <div className="space-y-4 pt-4 border-t border-theme">
                <h3 className="text-xs font-black uppercase tracking-widest text-theme-main flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-primary"></span>
                  Worker Contact & Discussion Details
                </h3>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-theme-muted mb-2">
                    Mobile / WhatsApp Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="e.g. 9876543210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-4 py-3.5 rounded-xl bg-theme-surface-alt border border-theme text-theme-main font-medium focus:outline-none focus:border-primary transition-colors text-sm"
                  />
                  <p className="text-[10px] text-theme-muted mt-1">Our factory admin will call/WhatsApp you to verify order before dispatching materials.</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-theme-muted mb-2">
                      Delivery Address / Area
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Industrial Area Phase 2, Near Station"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="w-full px-4 py-3.5 rounded-xl bg-theme-surface-alt border border-theme text-theme-main font-medium focus:outline-none focus:border-primary transition-colors text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-theme-muted mb-2">
                      Prior Experience / Notes (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 3 years tailoring/assembling experience"
                      value={experience}
                      onChange={(e) => setExperience(e.target.value)}
                      className="w-full px-4 py-3.5 rounded-xl bg-theme-surface-alt border border-theme text-theme-main font-medium focus:outline-none focus:border-primary transition-colors text-sm"
                    />
                  </div>
                </div>
              </div>
            </div>

            {error && (
              <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-500 dark:text-red-400 font-bold tracking-wide rounded-xl text-center text-sm">
                {error}
              </div>
            )}

            <button 
              type="submit"
              disabled={submitting || pieces < work.minPieces || pieces > work.remainingPieces}
              className="w-full py-5 rounded-xl font-black tracking-widest text-lg bg-primary hover:bg-primary-hover text-black shadow-lg dark:shadow-[0_0_30px_rgba(255,107,0,0.2)] dark:hover:shadow-[0_0_40px_rgba(255,107,0,0.4)] transition-all hover:-translate-y-1 disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:translate-y-0 flex items-center justify-center gap-3"
            >
              {submitting ? (
                <>
                  <div className="animate-spin h-6 w-6 border-2 border-black border-t-transparent rounded-full" />
                  SUBMITTING...
                </>
              ) : (
                <>
                  <Zap size={20} className="fill-black" />
                  CONFIRM APPLICATION
                </>
              )}
            </button>
          </form>
        </motion.div>
      </div>
    </div>
  );
}
