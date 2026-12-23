import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../firebase';
import { Work } from '../../types';
import { ArrowLeft, Calendar, PlayCircle, Image as ImageIcon, CheckCircle, ShieldCheck, Zap } from 'lucide-react';
import { cn } from '../../lib/utils';
import { useAuth } from '../../AuthContext';
import { motion, AnimatePresence } from 'motion/react';

export default function WorkDetails() {
  const { id } = useParams<{ id: string }>();
  const [work, setWork] = useState<Work | null>(null);
  const [loading, setLoading] = useState(true);
  const [activePhoto, setActivePhoto] = useState(0);
  const { user } = useAuth();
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

  if (loading) {
    return (
      <div className="min-h-screen bg-theme-main flex justify-center items-center relative overflow-hidden transition-colors">
        <div className="absolute inset-0 industrial-grid opacity-20 dark:opacity-30 pointer-events-none mix-blend-overlay"></div>
        <div className="flex flex-col items-center gap-4">
          <div className="animate-spin h-12 w-12 border-[3px] border-primary border-t-transparent rounded-full shadow-[0_0_15px_rgba(255,107,0,0.5)]" />
          <p className="text-primary text-xs font-bold tracking-widest uppercase">Loading Work Data</p>
        </div>
      </div>
    );
  }

  if (!work) {
    return (
      <div className="min-h-screen bg-theme-main flex flex-col items-center justify-center p-4 transition-colors">
        <h2 className="text-3xl font-black mb-4 uppercase tracking-tighter text-theme-main">Work Not Found</h2>
        <Link to="/work" className="text-primary hover:text-primary-hover font-bold tracking-widest text-xs uppercase flex items-center gap-2">
          <ArrowLeft size={16} /> Return to Listing
        </Link>
      </div>
    );
  }

  const isAvailable = work.remainingPieces > 0 && work.status === 'available';

  return (
    <div className="flex-grow bg-theme-main min-h-screen relative overflow-hidden pb-32 lg:pb-12 transition-colors">
      <div className="absolute inset-0 industrial-grid opacity-20 dark:opacity-40 pointer-events-none -z-10 mix-blend-overlay"></div>
      
      {/* Editorial Header Image (Blurred Background) */}
      <div className="absolute top-0 left-0 w-full h-[50vh] overflow-hidden -z-10 opacity-10 dark:opacity-20 pointer-events-none">
        {work.photos?.[0] && (
          <img src={work.photos[0]} alt="Bg" className="w-full h-full object-cover blur-3xl scale-110" />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-theme-main/80 to-theme-main"></div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <Link to="/work" className="inline-flex items-center gap-2 text-theme-muted hover:text-theme-main mb-8 transition-colors text-xs font-bold uppercase tracking-widest">
          <ArrowLeft size={16} />
          Back
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 relative">
          
          {/* Main Content Column */}
          <div className="lg:col-span-8 space-y-8">
            
            {/* Header */}
            <div>
              <div className="flex flex-wrap items-center gap-3 mb-4">
                <span className={cn(
                  "px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest",
                  isAvailable ? "bg-primary text-black" : "bg-red-500/20 text-red-600 dark:text-red-500 border border-red-500/50"
                )}>
                  {isAvailable ? 'ACCEPTING APPLICATIONS' : 'NO LONGER AVAILABLE'}
                </span>
                <span className="flex items-center gap-1.5 text-xs font-bold text-theme-muted uppercase tracking-widest bg-theme-surface px-3 py-1 rounded-full border border-theme transition-colors">
                  <Calendar size={12} />
                  {work.createdAt.toDate().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                </span>
              </div>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black mb-4 tracking-tighter leading-[1.1] text-theme-main">{work.name}</h1>
            </div>

            {/* Premium Gallery */}
            <div className="space-y-4">
              <motion.div 
                key={activePhoto}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.3 }}
                className="aspect-[4/3] sm:aspect-[16/9] bg-theme-surface-alt rounded-3xl overflow-hidden border border-theme relative shadow-2xl group transition-colors"
              >
                {work.photos && work.photos.length > 0 ? (
                  <img 
                    src={work.photos[activePhoto]} 
                    alt={work.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-theme-muted bg-theme-surface">
                    <ImageIcon size={48} className="mb-4 opacity-30" />
                    <span className="text-xs font-bold uppercase tracking-widest">No Visual References</span>
                  </div>
                )}
              </motion.div>

              {/* Thumbnails */}
              {work.photos && work.photos.length > 1 && (
                <div className="flex gap-3 overflow-x-auto pb-4 scrollbar-hide">
                  {work.photos.map((photo, index) => (
                    <button 
                      key={index}
                      onClick={() => setActivePhoto(index)}
                      className={cn(
                        "w-24 h-24 sm:w-32 sm:h-24 flex-shrink-0 rounded-2xl overflow-hidden border-2 transition-all",
                        activePhoto === index 
                          ? "border-primary scale-100 shadow-[0_0_15px_rgba(255,107,0,0.3)]" 
                          : "border-transparent opacity-50 hover:opacity-100 hover:scale-95"
                      )}
                    >
                      <img src={photo} alt={`${work.name} thumb ${index + 1}`} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Detailed Instructions */}
            <div className="bg-theme-surface border border-theme rounded-3xl p-6 sm:p-10 shadow-xl relative overflow-hidden transition-colors">
              <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 blur-[100px] rounded-full pointer-events-none"></div>
              
              <h2 className="text-xl sm:text-2xl font-black tracking-tight mb-6 flex items-center gap-3 uppercase relative z-10 text-theme-main">
                <span className="w-8 h-8 rounded-xl bg-theme-surface-alt border border-theme flex items-center justify-center text-primary">
                  <ShieldCheck size={18} />
                </span>
                Work Requirements
              </h2>
              
              <div className="prose prose-invert max-w-none relative z-10 prose-p:text-theme-main prose-p:leading-relaxed prose-p:font-medium prose-a:text-primary">
                <p className="whitespace-pre-wrap">{work.description}</p>
              </div>

              {work.videoLink && (
                <div className="mt-10 relative z-10">
                  <a 
                    href={work.videoLink} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="flex items-center gap-4 bg-red-500/10 hover:bg-red-500/20 text-red-600 dark:text-red-500 p-5 rounded-2xl transition-all border border-red-500/20 hover:border-red-500/40 group"
                  >
                    <div className="w-12 h-12 bg-red-500/20 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                      <PlayCircle size={24} />
                    </div>
                    <div>
                      <h3 className="font-black uppercase tracking-tight text-lg mb-1">Watch Video Tutorial</h3>
                      <p className="text-xs font-bold text-red-600/70 dark:text-red-500/70 uppercase tracking-wider">Required before starting work</p>
                    </div>
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* Sticky Action Sidebar (Desktop) / Sticky Bottom Bar (Mobile) */}
          <div className="lg:col-span-4">
            <div className="sticky top-24">
              <div className="bg-theme-surface border border-theme rounded-3xl p-8 shadow-2xl relative overflow-hidden hidden lg:block transition-colors">
                <div className="absolute -top-20 -right-20 w-40 h-40 bg-primary/20 blur-[60px] rounded-full pointer-events-none"></div>
                
                <h3 className="text-sm font-bold uppercase tracking-widest text-theme-muted mb-6">Payment Details</h3>
                
                <div className="flex items-end gap-2 mb-8">
                  <span className="text-5xl font-black tracking-tighter text-theme-main">₹{work.pricePerPiece}</span>
                  <span className="text-theme-muted font-bold uppercase tracking-wider mb-2">/ piece</span>
                </div>

                <div className="space-y-4 mb-8">
                  <div className="flex justify-between items-center py-3 border-b border-theme transition-colors">
                    <span className="text-theme-muted font-medium">Minimum order</span>
                    <span className="font-bold text-theme-main">{work.minPieces.toLocaleString()} pcs</span>
                  </div>
                  <div className="flex justify-between items-center py-3 border-b border-theme transition-colors">
                    <span className="text-theme-muted font-medium">Available stock</span>
                    <span className="font-bold text-primary">{work.remainingPieces.toLocaleString()} pcs</span>
                  </div>
                  <div className="flex justify-between items-center py-3">
                    <span className="text-theme-muted font-medium">Potential earnings</span>
                    <span className="font-black text-theme-main text-lg">
                      ₹{(work.pricePerPiece * work.minPieces).toLocaleString()} - ₹{(work.pricePerPiece * work.remainingPieces).toLocaleString()}
                    </span>
                  </div>
                </div>

                {isAvailable ? (
                  <button 
                    onClick={() => user ? navigate(`/work/${work.id}/apply`) : navigate('/')}
                    className="w-full py-5 rounded-xl font-black tracking-widest text-lg bg-primary hover:bg-primary-hover text-black shadow-lg dark:shadow-[0_0_30px_rgba(255,107,0,0.2)] dark:hover:shadow-[0_0_40px_rgba(255,107,0,0.4)] transition-all hover:-translate-y-1 flex items-center justify-center gap-3 relative z-10"
                  >
                    <Zap size={20} className="fill-black" />
                    {user ? 'APPLY NOW' : 'LOGIN TO APPLY'}
                  </button>
                ) : (
                  <button 
                    disabled
                    className="w-full py-5 rounded-xl font-bold tracking-widest bg-theme-surface-alt text-theme-muted cursor-not-allowed border border-theme uppercase transition-colors"
                  >
                    Out of Stock
                  </button>
                )}
                
                <div className="mt-6 flex items-start gap-3 text-xs text-theme-muted font-medium">
                  <CheckCircle size={16} className="text-primary shrink-0 mt-0.5" />
                  <p>Applications are reviewed by the company. You will be contacted via phone if selected.</p>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Mobile Sticky Action Bar */}
      <div className="lg:hidden fixed bottom-16 sm:bottom-0 left-0 w-full bg-theme-main/90 backdrop-blur-xl border-t border-theme p-4 z-50 transition-colors">
        <div className="max-w-md mx-auto flex items-center justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold text-theme-muted uppercase tracking-wider mb-0.5">Pay Rate</p>
            <p className="text-2xl font-black tracking-tighter text-theme-main">₹{work.pricePerPiece} <span className="text-sm text-theme-muted font-bold uppercase tracking-wider font-sans">/ pc</span></p>
          </div>
          
          {isAvailable ? (
            <button 
              onClick={() => user ? navigate(`/work/${work.id}/apply`) : navigate('/')}
              className="flex-grow py-3 px-6 rounded-xl font-black tracking-widest text-sm bg-primary text-black shadow-lg dark:shadow-[0_0_20px_rgba(255,107,0,0.3)] flex items-center justify-center gap-2 uppercase"
            >
              <Zap size={16} className="fill-black" />
              {user ? 'Apply' : 'Login'}
            </button>
          ) : (
            <button 
              disabled
              className="flex-grow py-3 px-6 rounded-xl font-bold tracking-widest text-sm bg-theme-surface-alt text-theme-muted border border-theme uppercase transition-colors"
            >
              Full
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
