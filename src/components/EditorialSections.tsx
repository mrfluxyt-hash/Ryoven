import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Phone,
  Search,
  X,
} from 'lucide-react';
import {
  WORK_CATEGORIES,
  PROCESS_STAGES,
  GALLERY_SHOWCASE,
} from '../data/ryovenEditorialData';

const BUSINESS_POINTS = [
  'Distribute piece-based work.',
  'Manage quantities.',
  'Track work progress.',
  'Monitor quality.',
];

const WORKER_POINTS = [
  'Discover local work.',
  'Accept suitable assignments.',
  'Submit completed work.',
  'Track payment status.',
];

function ShowcaseImage({
  src,
  alt,
  title,
  className,
}: {
  src: string;
  alt: string;
  title: string;
  className?: string;
}) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div className="w-full h-full bg-[#151518] flex flex-col items-center justify-center p-4 text-center">
        <span className="font-mono text-xs uppercase tracking-[0.2em] text-[#FF6900]">
          RYOVEN
        </span>
        <span className="mt-1 text-sm font-semibold text-[#F1F0EC]">
          {title}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}

export function EditorialSections() {
  const navigate = useNavigate();
  const [galleryStart, setGalleryStart] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = searchTerm.trim();
    navigate(cleaned ? `/work?q=${encodeURIComponent(cleaned)}` : '/work');
  };

  const visibleCount = 3;
  const totalSlides = GALLERY_SHOWCASE.length;
  const visibleSlides = Array.from({ length: visibleCount }, (_, offset) => {
    const idx = (galleryStart + offset) % totalSlides;
    return GALLERY_SHOWCASE[idx];
  });

  const handlePrev = () => {
    setGalleryStart((prev) => (prev - 1 + totalSlides) % totalSlides);
  };

  const handleNext = () => {
    setGalleryStart((prev) => (prev + 1) % totalSlides);
  };

  const rowOneStages = PROCESS_STAGES.slice(0, 3);
  const rowTwoStages = PROCESS_STAGES.slice(3, 6);

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 sm:space-y-14 pb-10">
      {/* Compact Search & Section Index Bar Below Hero */}
      <div className="border-y border-[#080808]/20 dark:border-white/15 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <form
          onSubmit={handleSearchSubmit}
          className="w-full lg:max-w-lg flex items-center gap-3 bg-[#080808] dark:bg-[#141418] text-white rounded-full h-11 pl-4 pr-1.5 border border-[#080808] dark:border-white/20 shadow-sm"
        >
          <Search size={15} className="text-[#FF6900] shrink-0" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search piecework — stitching, packing, labels..."
            aria-label="Search piecework listings"
            className="w-full bg-transparent text-xs sm:text-sm text-white placeholder:text-[#858585] focus:outline-none"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              aria-label="Clear search"
              className="w-6 h-6 rounded-full text-[#858585] hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X size={13} />
            </button>
          )}
          <button
            type="submit"
            className="h-8 px-4 rounded-full bg-[#FF6900] text-[#080808] hover:bg-[#FF8229] text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1 shrink-0 transition-colors cursor-pointer"
          >
            <span>Search</span>
            <ArrowRight size={12} />
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs font-mono uppercase tracking-wider">
          <a
            href="#what-we-do"
            className="px-3.5 py-2 rounded-full border border-[#080808]/20 dark:border-white/15 hover:border-[#FF6900] hover:text-[#FF6900] transition-colors"
          >
            01 What We Do
          </a>
          <a
            href="#categories"
            className="px-3.5 py-2 rounded-full border border-[#080808]/20 dark:border-white/15 hover:border-[#FF6900] hover:text-[#FF6900] transition-colors"
          >
            02 Categories
          </a>
          <a
            href="#work-process"
            className="px-3.5 py-2 rounded-full border border-[#080808]/20 dark:border-white/15 hover:border-[#FF6900] hover:text-[#FF6900] transition-colors"
          >
            03 Process
          </a>
          <a
            href="#showcase"
            className="px-3.5 py-2 rounded-full border border-[#080808]/20 dark:border-white/15 hover:border-[#FF6900] hover:text-[#FF6900] transition-colors"
          >
            04 Showcase
          </a>
        </div>
      </div>

      {/* SECTION 4: WHAT WE DO — EDITORIAL INFORMATION PANEL */}
      <section
        id="what-we-do"
        className="scroll-mt-24 bg-[#080808] text-[#F1F0EC] rounded-[32px] border border-[#080808] dark:border-white/20 p-7 sm:p-10 lg:p-14 shadow-[0_24px_60px_rgba(8,8,8,0.12)]"
      >
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 sm:pb-10 border-b border-white/15">
          <div className="max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-[0.26em] text-[#FF6900] mb-3">
              WHAT WE DO
            </p>
            <h2 className="font-display font-black text-3xl sm:text-4xl lg:text-5xl tracking-tight text-white leading-[1.06] text-balance">
              Work distribution, made simpler.
            </h2>
          </div>
          <p className="text-sm sm:text-base text-[#A8A6A0] max-w-md leading-relaxed">
            Ryoven connects businesses that need piece-based work completed with
            nearby workers who can perform it efficiently and reliably.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 pt-8 sm:pt-10 gap-8 md:gap-0">
          {/* Left Column: Business Side */}
          <div className="md:pr-10 lg:pr-14 md:border-r md:border-white/15">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-full bg-[#FF6900] text-[#080808] font-mono text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                  01
                </span>
                <div>
                  <h3 className="font-display font-bold text-xl tracking-tight text-white">
                    For Businesses
                  </h3>
                  <p className="text-xs text-[#858585]">
                    Factories, warehouses & garment units
                  </p>
                </div>
              </div>
              <Link
                to="/admin/request-access"
                className="text-xs font-mono uppercase tracking-wider text-[#FF6900] hover:text-white transition-colors inline-flex items-center gap-1 whitespace-nowrap"
              >
                <span>Distribute</span>
                <ArrowUpRight size={14} />
              </Link>
            </div>

            <ul className="divide-y divide-white/10 border-y border-white/10">
              {BUSINESS_POINTS.map((point, index) => (
                <li
                  key={point}
                  className="py-4 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-4">
                    <span className="font-mono text-xs text-[#858585] tabular-nums">
                      01.{index + 1}
                    </span>
                    <span className="text-sm sm:text-base font-medium text-[#F1F0EC]">
                      {point}
                    </span>
                  </div>
                  <span
                    aria-hidden="true"
                    className="w-2 h-2 rounded-full bg-[#FF6900] shrink-0"
                  />
                </li>
              ))}
            </ul>
          </div>

          {/* Right Column: Worker Side */}
          <div className="md:pl-10 lg:pl-14">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-full bg-[#F1F0EC] text-[#080808] font-mono text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                  02
                </span>
                <div>
                  <h3 className="font-display font-bold text-xl tracking-tight text-white">
                    For Workers
                  </h3>
                  <p className="text-xs text-[#858585]">
                    Local artisans & independent hands
                  </p>
                </div>
              </div>
              <Link
                to="/work"
                className="text-xs font-mono uppercase tracking-wider text-[#F1F0EC] hover:text-[#FF6900] transition-colors inline-flex items-center gap-1 whitespace-nowrap"
              >
                <span>Find Work</span>
                <ArrowUpRight size={14} />
              </Link>
            </div>

            <ul className="divide-y divide-white/10 border-y border-white/10">
              {WORKER_POINTS.map((point, index) => (
                <li
                  key={point}
                  className="py-4 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-4">
                    <span className="font-mono text-xs text-[#858585] tabular-nums">
                      02.{index + 1}
                    </span>
                    <span className="text-sm sm:text-base font-medium text-[#F1F0EC]">
                      {point}
                    </span>
                  </div>
                  <span
                    aria-hidden="true"
                    className="w-2 h-2 rounded-full border border-[#F1F0EC]/60 shrink-0"
                  />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* SECTION 5: WORK CATEGORIES — HORIZONTAL EDITORIAL GRID */}
      <section
        id="categories"
        className="scroll-mt-24 bg-[#080808] text-[#F1F0EC] rounded-[32px] border border-[#080808] dark:border-white/20 overflow-hidden shadow-[0_24px_60px_rgba(8,8,8,0.12)]"
      >
        <div className="px-7 sm:px-10 lg:px-14 pt-8 sm:pt-11 pb-7 flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/15">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.26em] text-[#FF6900] mb-2">
              PRODUCTION SCOPE
            </p>
            <h2 className="font-display font-black text-2xl sm:text-3xl lg:text-4xl tracking-tight text-white uppercase">
              WHAT YOU CAN GET DONE
            </h2>
          </div>

          <Link
            to="/work"
            className="inline-flex items-center gap-2 rounded-full bg-[#F1F0EC] text-[#080808] hover:bg-[#FF6900] px-5 py-2.5 text-xs font-bold uppercase tracking-wider transition-colors self-start sm:self-auto whitespace-nowrap shrink-0"
          >
            <span>Explore Live Batches</span>
            <ArrowUpRight size={15} />
          </Link>
        </div>

        {/* Structured Two-Row, Three-Column Cohesive Editorial Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3">
          {WORK_CATEGORIES.map((category, idx) => {
            const isTopRow = idx < 3;
            const isRightEdge = (idx + 1) % 3 === 0;
            return (
              <Link
                key={category.number}
                to={`/work?category=${encodeURIComponent(category.query)}`}
                className={`group p-6 sm:p-8 flex flex-col justify-between gap-5 transition-colors hover:bg-white/[0.04] border-white/15 ${
                  isTopRow ? 'border-b' : 'border-b md:border-b-0'
                } ${!isRightEdge ? 'md:border-r' : ''}`}
              >
                <div>
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <span className="w-9 h-9 rounded-full border border-white/25 bg-white/5 group-hover:bg-[#FF6900] group-hover:border-[#FF6900] group-hover:text-[#080808] text-[#FF6900] font-mono text-xs font-bold flex items-center justify-center transition-colors tabular-nums">
                      {category.number}
                    </span>
                    <ArrowUpRight
                      size={16}
                      className="text-[#858585] group-hover:text-[#FF6900] transition-colors"
                    />
                  </div>

                  <h3 className="font-display font-bold text-lg sm:text-xl tracking-tight text-white group-hover:text-[#FF6900] transition-colors">
                    {category.title}
                  </h3>
                  <p className="mt-2 text-xs sm:text-sm text-[#A8A6A0] leading-relaxed">
                    {category.description}
                  </p>
                </div>

                <div className="aspect-[4/3] w-full rounded-xl overflow-hidden border border-white/15 bg-[#121215]">
                  <ShowcaseImage
                    src={category.image}
                    alt={category.imageAlt}
                    title={category.title}
                    className="w-full h-full object-cover grayscale contrast-125 group-hover:grayscale-0 group-hover:scale-[1.03] transition-all duration-300"
                  />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* SECTION 6: WORK PROCESS — NUMBERED TIMELINE */}
      <section
        id="work-process"
        className="scroll-mt-24 bg-[#080808] text-[#F1F0EC] rounded-[32px] border border-[#080808] dark:border-white/20 p-7 sm:p-10 lg:p-14 shadow-[0_24px_60px_rgba(8,8,8,0.12)]"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 sm:mb-10">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.26em] text-[#FF6900] mb-2">
              OPERATIONAL FLOW
            </p>
            <h2 className="font-display font-black text-2xl sm:text-3xl lg:text-4xl tracking-tight text-white">
              From Factory Request to Settled Payout
            </h2>
          </div>
          <span className="font-mono text-xs text-[#858585] tabular-nums">
            06 STAGES
          </span>
        </div>

        {/* Timeline Row 1: Stages 01 — 03 */}
        <div className="mb-10">
          <div className="bg-[#F1F0EC] text-[#080808] rounded-3xl md:rounded-full p-2.5 sm:px-5 sm:py-3 grid grid-cols-1 md:grid-cols-3 gap-2.5 md:gap-4 items-center">
            {rowOneStages.map((stage) => (
              <div key={stage.number} className="flex items-center gap-3">
                <span className="w-8 h-8 rounded-full bg-[#080808] text-[#FF6900] font-mono text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                  {stage.number}
                </span>
                <span className="font-display font-bold text-sm sm:text-base tracking-tight text-[#080808] whitespace-nowrap truncate">
                  {stage.title}
                </span>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 pt-5 gap-6 md:gap-0">
            {rowOneStages.map((stage, idx) => (
              <div
                key={stage.number}
                className={`md:px-6 first:md:pl-2 last:md:pr-2 ${
                  idx < 2 ? 'md:border-r md:border-white/15' : ''
                }`}
              >
                <p className="text-xs font-mono uppercase tracking-wider text-[#FF6900] mb-1.5 md:hidden">
                  Stage {stage.number}
                </p>
                <p className="text-sm text-[#B8B6B0] leading-relaxed">
                  {stage.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Timeline Row 2: Stages 04 — 06 */}
        <div>
          <div className="bg-[#F1F0EC] text-[#080808] rounded-3xl md:rounded-full p-2.5 sm:px-5 sm:py-3 grid grid-cols-1 md:grid-cols-3 gap-2.5 md:gap-4 items-center">
            {rowTwoStages.map((stage) => (
              <div key={stage.number} className="flex items-center gap-3">
                <span className="w-8 h-8 rounded-full bg-[#080808] text-[#FF6900] font-mono text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                  {stage.number}
                </span>
                <span className="font-display font-bold text-sm sm:text-base tracking-tight text-[#080808] whitespace-nowrap truncate">
                  {stage.title}
                </span>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 pt-5 gap-6 md:gap-0">
            {rowTwoStages.map((stage, idx) => (
              <div
                key={stage.number}
                className={`md:px-6 first:md:pl-2 last:md:pr-2 ${
                  idx < 2 ? 'md:border-r md:border-white/15' : ''
                }`}
              >
                <p className="text-xs font-mono uppercase tracking-wider text-[#FF6900] mb-1.5 md:hidden">
                  Stage {stage.number}
                </p>
                <p className="text-sm text-[#B8B6B0] leading-relaxed">
                  {stage.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Reference Pill Tag + Business Call Link */}
        <div className="mt-10 pt-6 border-t border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="inline-flex items-center gap-2.5 bg-[#F1F0EC] text-[#080808] rounded-full px-5 py-2 text-xs font-bold tracking-tight self-start">
            <span className="w-2 h-2 rounded-full bg-[#FF6900]" />
            <span>RYOVEN Piecework Fulfillment Protocol</span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href="tel:7838237523"
              className="inline-flex items-center gap-2 rounded-full border border-white/20 px-4 py-2 text-xs font-mono text-[#F1F0EC] hover:border-[#FF6900] hover:text-[#FF6900] transition-colors tabular-nums"
            >
              <Phone size={13} />
              <span>7838237523</span>
            </a>
            <Link
              to="/admin/request-access"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#FF6900] text-[#080808] hover:bg-[#FF8229] px-5 py-2 text-xs font-bold uppercase tracking-wider transition-colors whitespace-nowrap"
            >
              <span>Publish Work</span>
              <ArrowUpRight size={14} />
            </Link>
          </div>
        </div>
      </section>

      {/* SECTION 7: VISUAL GALLERY / WORK SHOWCASE */}
      <section id="showcase" className="scroll-mt-24 pt-2">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.24em] text-[#FF6900] mb-1.5">
              FLOOR OPERATIONS
            </p>
            <h2 className="font-display font-black text-2xl sm:text-3xl tracking-tight text-theme-main">
              Work Showcase
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <span className="font-mono text-xs text-theme-muted tabular-nums">
              {String(galleryStart + 1).padStart(2, '0')} /{' '}
              {String(totalSlides).padStart(2, '0')}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 sm:gap-5">
          {/* Circular Previous Control */}
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous showcase operations"
            className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-[#F1F0EC] dark:bg-[#141417] border-2 border-[#080808] dark:border-white/25 text-[#080808] dark:text-white hover:bg-[#FF6900] hover:text-[#080808] hover:border-[#FF6900] transition-colors flex items-center justify-center shrink-0 shadow-sm cursor-pointer"
          >
            <ChevronLeft size={20} strokeWidth={2.5} />
          </button>

          {/* 3-Tile Horizontal Gallery Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 flex-1">
            {visibleSlides.map((slide, idx) => (
              <Link
                key={`${slide.id}-${galleryStart}`}
                to={`/work?category=${encodeURIComponent(slide.query)}`}
                className={`group bg-[#080808] dark:bg-[#141417] rounded-[22px] p-2.5 border border-[#080808] dark:border-white/15 shadow-[0_14px_30px_rgba(8,8,8,0.14)] transition-transform duration-200 hover:-translate-y-0.5 ${
                  idx > 0 ? 'hidden md:block' : 'block'
                }`}
              >
                <div className="aspect-[4/3] w-full rounded-[14px] overflow-hidden bg-[#121215]">
                  <ShowcaseImage
                    src={slide.image}
                    alt={slide.alt}
                    title={slide.title}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                </div>
                <div className="px-2.5 pt-3 pb-1.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-display font-bold text-sm text-white truncate">
                      {slide.title}
                    </p>
                    <p className="text-xs text-[#A0A09B] truncate">
                      {slide.operation}
                    </p>
                  </div>
                  <span className="w-7 h-7 rounded-full border border-white/20 text-[#FF6900] font-mono text-[11px] font-bold flex items-center justify-center shrink-0 group-hover:bg-[#FF6900] group-hover:text-[#080808] group-hover:border-[#FF6900] transition-colors tabular-nums">
                    {slide.indexLabel}
                  </span>
                </div>
              </Link>
            ))}
          </div>

          {/* Circular Next Control */}
          <button
            type="button"
            onClick={handleNext}
            aria-label="Next showcase operations"
            className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-[#F1F0EC] dark:bg-[#141417] border-2 border-[#080808] dark:border-white/25 text-[#080808] dark:text-white hover:bg-[#FF6900] hover:text-[#080808] hover:border-[#FF6900] transition-colors flex items-center justify-center shrink-0 shadow-sm cursor-pointer"
          >
            <ChevronRight size={20} strokeWidth={2.5} />
          </button>
        </div>
      </section>
    </div>
  );
}
