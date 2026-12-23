import React from 'react';
import { Link } from 'react-router-dom';
import { Work } from '../types';
import { inferWorkCategory } from '../data/marketplaceCategories';
import { ArrowRight, Box, Building2, Clock, MapPin } from 'lucide-react';
import { cn } from '../lib/utils';

interface MarketplaceWorkCardProps {
  work: Work;
  distance?: number;
}

export const MarketplaceWorkCard: React.FC<MarketplaceWorkCardProps> = ({ work, distance }) => {
  const isAvailable = work.remainingPieces > 0 && work.status === 'available';
  const totalPieces = work.totalPieces || work.remainingPieces;
  const remainingRatio = totalPieces > 0 ? Math.min(100, Math.max(0, Math.round((work.remainingPieces / totalPieces) * 100))) : 0;
  const category = inferWorkCategory(work);

  const businessName = (work as any).businessName || 'Verified Dispatch Unit';
  const completionPeriod =
    (work as any).estimatedPeriod ||
    (work.minPieces >= 500
      ? 'Per-batch schedule (High volume)'
      : 'Per-batch schedule on dispatch');

  const locationDisplay =
    distance !== undefined
      ? `${distance.toFixed(1)} km away`
      : work.location
      ? 'Local dispatch coordinates set'
      : 'Location confirmed on selection';

  return (
    <article
      className={cn(
        'group flex flex-col bg-white dark:bg-[#16161A] rounded-2xl border border-black/[0.08] dark:border-white/[0.08] overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_32px_rgba(17,17,17,0.08)] dark:hover:shadow-[0_12px_32px_rgba(0,0,0,0.45)] hover:border-[#FF6900]/45',
        !isAvailable && 'opacity-75'
      )}
    >
      {/* Visual Header */}
      <div className="relative aspect-[16/10] bg-[#F5F5F2] dark:bg-[#1D1D22] overflow-hidden">
        {work.photos && work.photos.length > 0 ? (
          <img
            src={work.photos[0]}
            alt={work.name}
            referrerPolicy="no-referrer"
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : category.image ? (
          <img
            src={category.image}
            alt={`${work.name} — ${category.label}`}
            referrerPolicy="no-referrer"
            loading="lazy"
            className="w-full h-full object-cover opacity-90 transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-[#5C5B57] dark:text-[#9A9892]">
            <Box size={26} className="text-[#FF6900]/75" />
            <span className="text-xs font-medium">{category.label}</span>
          </div>
        )}

        <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/70 via-black/25 to-transparent pointer-events-none" />

        <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between gap-2 text-white">
          <span className="text-[11px] font-semibold tracking-wide text-white/95 truncate">
            {category.label}
          </span>
          <span
            className={cn(
              'text-[11px] font-semibold whitespace-nowrap shrink-0 flex items-center gap-1.5',
              isAvailable ? 'text-emerald-300' : 'text-red-300'
            )}
          >
            <span
              className={cn(
                'w-1.5 h-1.5 rounded-full shrink-0',
                isAvailable ? 'bg-emerald-400' : 'bg-red-400'
              )}
            />
            {isAvailable ? 'Open' : 'Full'}
          </span>
        </div>
      </div>

      {/* Card Body */}
      <div className="flex flex-col flex-1 p-5">
        {/* Title & Rate Header */}
        <div className="flex items-start justify-between gap-3 mb-2">
          <div className="min-w-0">
            <h3 className="text-[17px] font-bold text-[#111111] dark:text-white leading-snug line-clamp-1 group-hover:text-[#FF6900] transition-colors">
              {work.name}
            </h3>
            <p className="mt-1 text-xs text-[#5C5B57] dark:text-[#9A9892] flex items-center gap-1.5 truncate">
              <Building2 size={13} className="shrink-0 text-[#5C5B57] dark:text-[#9A9892]" />
              <span className="truncate">{businessName}</span>
            </p>
          </div>

          <div className="text-right shrink-0">
            <p className="font-mono tabular-nums text-lg font-bold text-[#FF6900] leading-none">
              ₹{work.pricePerPiece}
            </p>
            <span className="text-[11px] text-[#5C5B57] dark:text-[#9A9892]">per piece</span>
          </div>
        </div>

        {/* Description */}
        <p className="text-[13px] text-[#5C5B57] dark:text-[#A1A09A] line-clamp-2 leading-relaxed mb-4">
          {work.description}
        </p>

        {/* Specs Key-Value List (Clean Hairline Rows) */}
        <div className="mt-auto space-y-2.5 pt-3 border-t border-black/[0.06] dark:border-white/[0.07] text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#5C5B57] dark:text-[#9A9892] flex items-center gap-1.5">
              <MapPin size={13} className="text-[#FF6900] shrink-0" />
              Location
            </span>
            <span className="font-medium text-[#111111] dark:text-[#F5F5F2] tabular-nums text-right truncate">
              {locationDisplay}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-[#5C5B57] dark:text-[#9A9892]">Required Quantity</span>
            <span className="font-semibold text-[#111111] dark:text-[#F5F5F2] tabular-nums">
              {work.remainingPieces.toLocaleString()} / {totalPieces.toLocaleString()} pcs · Min{' '}
              {work.minPieces.toLocaleString()}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-[#5C5B57] dark:text-[#9A9892] flex items-center gap-1.5">
              <Clock size={13} className="shrink-0" />
              Completion
            </span>
            <span className="font-medium text-[#111111] dark:text-[#F5F5F2] text-right truncate">
              {completionPeriod}
            </span>
          </div>

          {/* Remaining Capacity Bar */}
          <div className="pt-1">
            <div className="w-full h-1.5 bg-[#ECECE8] dark:bg-white/[0.08] rounded-full overflow-hidden">
              <div
                className={cn(
                  'h-full rounded-full transition-all duration-300',
                  isAvailable ? 'bg-[#FF6900]' : 'bg-red-500/70'
                )}
                style={{ width: `${remainingRatio}%` }}
              />
            </div>
          </div>
        </div>

        {/* Footer CTA */}
        <Link
          to={`/work/${work.id}`}
          className={cn(
            'mt-4 w-full py-2.5 px-4 rounded-xl text-[13px] font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0',
            isAvailable
              ? 'bg-[#111111] hover:bg-[#FF6900] text-white dark:bg-[#FF6900] dark:hover:bg-[#E55E00] dark:text-white'
              : 'bg-[#ECECE8] dark:bg-white/[0.06] text-[#5C5B57] dark:text-[#9A9892] hover:bg-[#E2E2DC] dark:hover:bg-white/10'
          )}
        >
          <span>View Details</span>
          <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>
    </article>
  );
};
