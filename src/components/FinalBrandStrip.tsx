import React from 'react';
import { Link } from 'react-router-dom';
import { Home as HomeIcon, Phone } from 'lucide-react';

export function FinalBrandStrip() {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-10">
      {/* Section 8: Reference-Inspired Pill Brand Strip with Overlapping Home Icon */}
      <div className="relative pt-7">
        <button
          type="button"
          onClick={scrollToTop}
          aria-label="Scroll back to top"
          title="Back to top"
          className="absolute left-1/2 -translate-x-1/2 top-0 z-10 w-14 h-14 rounded-full bg-[#F1F0EC] dark:bg-[#141417] border-[3px] border-[#080808] dark:border-white/25 text-[#080808] dark:text-[#F1F0EC] hover:bg-[#FF6900] hover:text-[#080808] hover:border-[#080808] transition-colors flex items-center justify-center shadow-md cursor-pointer"
        >
          <HomeIcon size={22} strokeWidth={2.3} />
        </button>

        <div className="bg-[#080808] dark:bg-[#121215] rounded-[32px] md:rounded-full p-2.5 sm:p-3 border border-[#080808] dark:border-white/15 shadow-[0_20px_50px_rgba(8,8,8,0.16)]">
          <div className="border border-white/40 rounded-[26px] md:rounded-full px-6 sm:px-10 py-6 md:py-5 flex flex-col md:flex-row items-center justify-between gap-4 text-center md:text-left">
            {/* Left Group: RYOVEN Logo + WORK DISTRIBUTION. */}
            <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-5">
              <Link
                to="/"
                onClick={scrollToTop}
                className="flex items-center gap-2.5 shrink-0"
              >
                <span className="w-7 h-7 rounded-full overflow-hidden bg-black border border-white/25 flex items-center justify-center">
                  <img
                    src="/assets/aistudio/946328507_1457322593093618_5114736727256415926_n_ca22eaa5.jpg"
                    alt="RYOVEN"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover scale-125"
                  />
                </span>
                <span className="font-display font-black text-base tracking-tight text-white">
                  RYO<span className="text-[#FF6900]">VEN</span>
                </span>
              </Link>
              <span
                aria-hidden="true"
                className="hidden sm:inline-block w-4 h-[1px] bg-white/30"
              />
              <span className="font-mono text-xs tracking-[0.24em] text-[#F1F0EC] uppercase">
                WORK DISTRIBUTION.
              </span>
            </div>

            {/* Right Group: LOCAL WORKFORCE. BUSINESS CONNECTIONS. */}
            <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-5">
              <span className="font-mono text-xs tracking-[0.22em] text-[#F1F0EC] uppercase">
                LOCAL WORKFORCE.
              </span>
              <span
                aria-hidden="true"
                className="hidden sm:inline-block w-1.5 h-1.5 rounded-full bg-[#FF6900]"
              />
              <span className="font-mono text-xs tracking-[0.22em] text-[#F1F0EC] uppercase">
                BUSINESS CONNECTIONS.
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Quiet Functional Utility Bar Below Pill */}
      <div className="mt-5 px-2 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-theme-muted">
        <span className="font-mono uppercase tracking-wider">
          © {new Date().getFullYear()} RYOVEN PIECEWORK HUB
        </span>

        <div className="flex flex-wrap items-center justify-center gap-5 font-medium">
          <Link to="/work" className="hover:text-[#FF6900] transition-colors">
            Find Work
          </Link>
          <Link to="/my-work" className="hover:text-[#FF6900] transition-colors">
            My Work
          </Link>
          <Link
            to="/admin/request-access"
            className="hover:text-[#FF6900] transition-colors"
          >
            Partner With Us
          </Link>
          <a
            href="tel:7838237523"
            className="inline-flex items-center gap-1.5 font-mono text-theme-main hover:text-[#FF6900] transition-colors tabular-nums"
          >
            <Phone size={12} className="text-[#FF6900]" />
            <span>7838237523</span>
          </a>
        </div>
      </div>
    </footer>
  );
}
