import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { doc, getDoc, deleteDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../firebase';
import { Work } from '../../types';
import { ArrowLeft, Trash2, ShieldAlert } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function AdminWorkDetails() {
  const { id } = useParams<{ id: string }>();
  const [work, setWork] = useState<Work | null>(null);
  const [loading, setLoading] = useState(true);
  const [showConfirm, setShowConfirm] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!id) return;
    const fetchWork = async () => {
      try {
        const docRef = doc(db, 'work', id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setWork({ id: docSnap.id, ...docSnap.data() } as Work);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `work/${id}`);
      } finally {
        setLoading(false);
      }
    };
    fetchWork();
  }, [id]);

  const handleDelete = async () => {
    if (!work) return;
    try {
      await deleteDoc(doc(db, 'work', work.id));
      navigate('/admin/all-work');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `work/${work.id}`);
      alert("Error deleting work");
    }
  };

  if (loading) return (
    <div className="min-h-screen bg-theme-main flex justify-center items-center relative overflow-hidden transition-colors">
      <div className="absolute inset-0 industrial-grid opacity-20 dark:opacity-30 pointer-events-none mix-blend-overlay"></div>
      <div className="flex flex-col items-center gap-4 relative z-10">
        <div className="animate-spin h-12 w-12 border-[3px] border-primary border-t-transparent rounded-full shadow-[0_0_15px_rgba(255,107,0,0.5)]" />
        <p className="text-primary text-xs font-bold tracking-widest uppercase">Loading Work Data</p>
      </div>
    </div>
  );

  if (!work) return (
    <div className="min-h-screen bg-theme-main flex justify-center items-center transition-colors">
      <p className="text-xl font-black uppercase tracking-widest text-red-500">Work record not found</p>
    </div>
  );

  return (
    <div className="flex-grow py-2 relative transition-colors">
      <div className="max-w-4xl mx-auto relative z-10">
        <Link to="/admin/all-work" className="inline-flex items-center gap-2 text-theme-muted hover:text-theme-main mb-8 transition-colors text-xs font-bold uppercase tracking-widest">
          <ArrowLeft size={16} />
          BACK TO ALL WORK
        </Link>
        
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-theme-surface rounded-3xl p-8 lg:p-12 border border-theme shadow-2xl relative overflow-hidden transition-colors"
        >
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 blur-[100px] rounded-full pointer-events-none"></div>

          <div className="absolute top-8 right-8 z-10">
            <span className={`px-4 py-2 rounded-lg text-[10px] font-black tracking-widest uppercase border ${work.status === 'available' ? 'bg-green-500/10 text-green-600 dark:text-green-500 border-green-500/20 shadow-[0_0_15px_rgba(34,197,94,0.2)]' : 'bg-theme-surface-alt text-theme-muted border-theme'}`}>
              {work.status}
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-black mb-8 pr-32 tracking-tighter uppercase relative z-10 text-theme-main">{work.name}</h1>
          
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-10 relative z-10">
            <div className="p-4 bg-theme-surface-alt rounded-2xl border border-theme transition-colors">
              <p className="text-[10px] text-theme-muted font-bold uppercase tracking-widest mb-1">Price/Piece</p>
              <p className="text-2xl font-black text-primary">₹{work.pricePerPiece}</p>
            </div>
            <div className="p-4 bg-theme-surface-alt rounded-2xl border border-theme transition-colors">
              <p className="text-[10px] text-theme-muted font-bold uppercase tracking-widest mb-1">Min Order</p>
              <p className="text-2xl font-black text-theme-main">{work.minPieces}</p>
            </div>
            <div className="p-4 bg-theme-surface-alt rounded-2xl border border-theme transition-colors">
              <p className="text-[10px] text-theme-muted font-bold uppercase tracking-widest mb-1">Remaining</p>
              <p className="text-2xl font-black text-theme-main">{work.remainingPieces}</p>
            </div>
            <div className="p-4 bg-theme-surface-alt rounded-2xl border border-theme transition-colors">
              <p className="text-[10px] text-theme-muted font-bold uppercase tracking-widest mb-1">Total Limit</p>
              <p className="text-2xl font-black text-theme-muted">{work.totalPieces}</p>
            </div>
          </div>

          <div className="mb-12 relative z-10">
            <h3 className="text-[10px] text-theme-muted font-bold uppercase tracking-widest mb-3">Work Specification</h3>
            <p className="text-theme-main whitespace-pre-wrap bg-theme-surface-alt p-6 rounded-2xl border border-theme leading-relaxed font-medium transition-colors">{work.description}</p>
          </div>

          <div className="pt-8 border-t border-theme flex justify-end relative z-10">
            <button 
              onClick={() => setShowConfirm(true)}
              className="px-6 py-4 rounded-xl bg-red-500/10 text-red-600 dark:text-red-500 border border-red-500/20 hover:bg-red-500 hover:text-white font-black uppercase tracking-widest flex items-center gap-3 transition-all text-xs"
            >
              <Trash2 size={16} />
              DELETE RECORD
            </button>
          </div>
        </motion.div>
      </div>

      <AnimatePresence>
        {showConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-theme-surface rounded-3xl p-8 max-w-md w-full text-center shadow-2xl border border-red-500/20 relative overflow-hidden transition-colors"
            >
              <div className="absolute top-0 left-0 w-full h-1 bg-red-500"></div>
              
              <div className="w-20 h-20 bg-red-500/10 border border-red-500/20 text-red-500 rounded-2xl flex items-center justify-center mx-auto mb-6">
                <ShieldAlert size={40} />
              </div>
              <h3 className="text-3xl font-black mb-2 tracking-tighter uppercase text-theme-main">Confirm Deletion</h3>
              <p className="text-theme-muted mb-8 font-medium">This will permanently remove the work record from the database. This action cannot be reversed.</p>
              
              <div className="flex gap-4">
                <button 
                  onClick={() => setShowConfirm(false)}
                  className="flex-1 py-4 rounded-xl bg-theme-surface-alt text-theme-main font-black tracking-widest uppercase hover:bg-slate-200 dark:hover:bg-[#222] transition-colors border border-theme text-xs"
                >
                  ABORT
                </button>
                <button 
                  onClick={handleDelete}
                  className="flex-1 py-4 rounded-xl bg-red-500 text-white font-black tracking-widest uppercase hover:bg-red-600 shadow-lg dark:shadow-[0_0_20px_rgba(239,68,68,0.3)] transition-all text-xs"
                >
                  EXECUTE DELETE
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
