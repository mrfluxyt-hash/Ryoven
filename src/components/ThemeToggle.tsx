import React, { useState, useRef, useEffect } from 'react';
import { useTheme, Theme } from '../ThemeContext';
import { Moon, Sun, Check, Sparkles, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, isDark, setTheme, toggleTheme } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Close popup on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const themes: { id: Theme; name: string; subtitle: string; bgClass: string; isDark: boolean }[] = [
    {
      id: 'dark-orange',
      name: 'Black & Orange',
      subtitle: 'Dark Mode (Industrial)',
      bgClass: 'bg-[#050505] text-white border-white/20',
      isDark: true,
    },
    {
      id: 'light-orange',
      name: 'White & Orange',
      subtitle: 'Bright & Light Mode',
      bgClass: 'bg-white text-slate-900 border-slate-300 shadow-sm',
      isDark: false,
    },
  ];

  return (
    <div className={cn("relative inline-flex items-center", className)} ref={containerRef}>
      {/* Primary Toggle Switch Pill */}
      <div className="flex items-center bg-slate-100 dark:bg-white/10 p-1 rounded-full border border-slate-300 dark:border-white/15 shadow-sm">
        {/* Main Clickable Switch Button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleTheme();
          }}
          className="flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-black uppercase tracking-wider transition-all duration-200 cursor-pointer bg-primary text-black hover:bg-primary-hover shadow-md hover:scale-105 active:scale-95"
          title={`Click to switch to ${isDark ? 'White & Orange (Light Mode)' : 'Black & Orange (Dark Mode)'}`}
        >
          {isDark ? (
            <>
              <Moon size={14} className="fill-black text-black" />
              <span className="hidden sm:inline">Dark</span>
            </>
          ) : (
            <>
              <Sun size={14} className="fill-black text-black" />
              <span className="hidden sm:inline">Light</span>
            </>
          )}
        </button>

        {/* Dropdown Menu Arrow */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setIsOpen(!isOpen);
          }}
          className="px-2 py-1 text-slate-600 dark:text-slate-300 hover:text-primary transition-colors cursor-pointer"
          title="Open Theme Palette"
        >
          <ChevronDown size={14} className={cn("transition-transform duration-200", isOpen && "rotate-180")} />
        </button>
      </div>

      {/* Theme Choice Dropdown */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 8 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 top-full mt-2 w-64 rounded-2xl bg-white dark:bg-[#121212] border border-slate-200 dark:border-white/15 p-2.5 shadow-2xl z-[100] backdrop-blur-2xl"
          >
            <div className="px-3 py-2 border-b border-slate-100 dark:border-white/10 mb-2">
              <span className="text-[10px] font-black uppercase tracking-widest text-primary flex items-center gap-1">
                <Sparkles size={11} /> Switch Color Theme
              </span>
              <p className="text-xs font-bold text-slate-900 dark:text-white mt-0.5">
                White & Orange / Black & Orange
              </p>
            </div>

            <div className="space-y-1.5">
              {themes.map((t) => {
                const isSelected = theme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setTheme(t.id);
                      setIsOpen(false);
                    }}
                    className={cn(
                      "w-full flex items-center justify-between p-3 rounded-xl text-left transition-all border cursor-pointer",
                      isSelected
                        ? "border-primary bg-primary/10 shadow-sm"
                        : "border-transparent hover:bg-slate-100 dark:hover:bg-white/5"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      {/* Swatch */}
                      <div className={cn("w-8 h-8 rounded-lg border flex items-center justify-center relative overflow-hidden", t.bgClass)}>
                        <span className="w-3 h-3 rounded-full bg-[#FF6B00] shadow-[0_0_8px_#FF6B00]"></span>
                      </div>
                      <div>
                        <p className="text-xs font-black text-slate-900 dark:text-white">
                          {t.name}
                        </p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">
                          {t.subtitle}
                        </p>
                      </div>
                    </div>

                    {isSelected && (
                      <span className="w-5 h-5 rounded-full bg-primary flex items-center justify-center text-black">
                        <Check size={12} strokeWidth={3} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
