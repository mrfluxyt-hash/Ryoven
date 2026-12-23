import React from 'react';
import { Link } from 'react-router-dom';
import { Work } from '../types';
import { motion } from 'motion/react';
import { ArrowRight, Box, CircleDollarSign } from 'lucide-react';
import { cn } from '../lib/utils';

export const WorkCard: React.FC<{ work: Work; adminView?: boolean; distance?: number }> = ({ work, adminView = false, distance }) => {
  const isAvailable = work.remainingPieces > 0 && work.status === 'available';
  const totalPieces = work.totalPieces || (work.remainingPieces + 50);
  const fillPercentage = Math.min(100, Math.max(0, Math.round((work.remainingPieces / totalPieces) * 100)));

  return (
    <motion.div 
      whileHover={{ y: -6 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      className={cn(
        "group relative flex flex-col bg-theme-surface rounded-[24px] overflow-hidden border border-theme hover:border-primary/60 shadow-sm hover:shadow-2xl dark:shadow-[0_4px_25px_rgba(0,0,0,0.6)] dark:hover:shadow-[0_8px_35px_rgba(255,107,0,0.2)] transition-all duration-300",
        !isAvailable && !adminView && "opacity-75 grayscale-[0.3]"
      )}
    >
      {/* Top Image Section */}
      <div className="relative aspect-[16/10] overflow-hidden bg-theme-surface-alt m-3.5 mb-0 rounded-2xl after:content-[''] after:absolute after:inset-0 after:bg-gradient-to-t after:from-black/85 after:via-black/25 after:to-transparent">
        {work.photos && work.photos.length > 0 ? (
          <img 
            src={work.photos[0]} 
            alt={work.name}
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-theme-muted font-black tracking-widest text-[11px] uppercase bg-theme-surface-alt gap-2">
            <Box size={24} className="text-primary/60" />
            <span>Industrial Piece Work</span>
          </div>
        )}
        
        {/* Top Floating Badges */}
        <div className="absolute top-3 left-3 right-3 flex justify-between items-center gap-2 z-10">
          <span className={cn(
            "px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider shadow-lg backdrop-blur-md flex items-center gap-1.5",
            isAvailable 
              ? "bg-primary text-black border border-primary/40 shadow-[0_0_12px_rgba(255,107,0,0.4)]" 
              : "bg-black/80 text-white/80 border border-white/20"
          )}>
            <span className={cn("w-1.5 h-1.5 rounded-full", isAvailable ? "bg-black animate-pulse" : "bg-red-500")}></span>
            {isAvailable ? 'AVAILABLE NOW' : 'BATCH FULL'}
          </span>
          
          {distance !== undefined && (
            <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-black/70 text-white backdrop-blur-md border border-white/15 shadow-lg flex items-center gap-1">
              📍 {distance.toFixed(1)} KM
            </span>
          )}
        </div>

        {/* Bottom Image Overlay Title */}
        <div className="absolute bottom-3 left-3.5 right-3.5 z-10">
           <h3 className="text-lg sm:text-xl font-black text-white leading-snug line-clamp-1 group-hover:text-primary transition-colors drop-shadow-md">
             {work.name}
           </h3>
        </div>
      </div>

      {/* Body Content */}
      <div className="flex flex-col flex-grow p-5 pt-3.5">
        <p className="text-xs sm:text-sm text-theme-muted mb-4 line-clamp-2 leading-relaxed">
          {work.description}
        </p>

        {/* Inventory Progress Bar */}
        <div className="mb-4 bg-theme-surface-alt p-3 rounded-xl border border-theme">
          <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-wider mb-1.5">
            <span className="text-theme-muted">Remaining Pieces</span>
            <span className="text-theme-main font-bold">
              {work.remainingPieces.toLocaleString()} <span className="text-theme-muted font-normal">left</span>
            </span>
          </div>
          <div className="w-full h-2 bg-slate-200 dark:bg-white/10 rounded-full overflow-hidden">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${fillPercentage}%` }}
              transition={{ duration: 0.8, ease: "easeOut" }}
              className={cn(
                "h-full rounded-full transition-all",
                fillPercentage > 40 ? "bg-gradient-to-r from-primary to-[#FF8533]" :
                fillPercentage > 15 ? "bg-amber-500" : "bg-red-500"
              )}
            />
          </div>
        </div>

        {/* Specs Grid */}
        <div className="grid grid-cols-3 gap-2 mb-5">
          <div className="bg-theme-surface-alt px-2.5 py-2 rounded-xl border border-theme flex flex-col items-center justify-center text-center">
             <p className="text-[9px] text-theme-muted font-black uppercase tracking-widest mb-0.5">Rate</p>
             <p className="text-primary font-black text-sm sm:text-base leading-none">
               ₹{work.pricePerPiece}
             </p>
             <span className="text-[8px] text-theme-muted mt-0.5 font-bold">per pc</span>
          </div>
          <div className="bg-theme-surface-alt px-2.5 py-2 rounded-xl border border-theme flex flex-col items-center justify-center text-center">
             <p className="text-[9px] text-theme-muted font-black uppercase tracking-widest mb-0.5">Min Lot</p>
             <p className="text-theme-main font-black text-sm sm:text-base leading-none">{work.minPieces}</p>
             <span className="text-[8px] text-theme-muted mt-0.5 font-bold">pieces</span>
          </div>
          <div className="bg-theme-surface-alt px-2.5 py-2 rounded-xl border border-theme flex flex-col items-center justify-center text-center">
             <p className="text-[9px] text-theme-muted font-black uppercase tracking-widest mb-0.5">Total Lot</p>
             <p className="text-theme-main font-black text-sm sm:text-base leading-none">{(work.totalPieces || work.remainingPieces).toLocaleString()}</p>
             <span className="text-[8px] text-theme-muted mt-0.5 font-bold">capacity</span>
          </div>
        </div>

        {/* Action Button */}
        <Link 
          to={adminView ? `/admin/work/${work.id}` : `/work/${work.id}`}
          className={cn(
            "flex items-center justify-center gap-2 w-full py-3.5 rounded-xl font-black text-xs uppercase tracking-widest transition-all mt-auto border group-hover:shadow-lg",
            isAvailable || adminView
              ? "bg-slate-900 text-white dark:bg-primary dark:text-black border-transparent hover:bg-slate-800 dark:hover:bg-primary-hover shadow-md dark:shadow-[0_0_15px_rgba(255,107,0,0.3)]" 
              : "bg-theme-surface-alt text-theme-muted border-theme cursor-not-allowed pointer-events-none opacity-60"
          )}
        >
          {adminView ? 'MANAGE WORK' : (isAvailable ? 'VIEW & APPLY' : 'ALLOTTED')}
          {(isAvailable || adminView) && <ArrowRight size={15} className="group-hover:translate-x-1 transition-transform" />}
        </Link>
      </div>
    </motion.div>
  );
};
