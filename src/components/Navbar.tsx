import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { ThemeToggle } from './ThemeToggle';
import { loginWithGoogle, logout } from '../firebase';
import { Home, Briefcase, User as UserIcon, LayoutDashboard, Search, LogOut } from 'lucide-react';
import { cn } from '../lib/utils';

export function Navbar() {
  const { user, isAdmin, profile } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [isLoggingIn, setIsLoggingIn] = React.useState(false);

  const handleAuth = async () => {
    if (isLoggingIn) return;
    if (user) {
      await logout();
      navigate('/');
    } else {
      setIsLoggingIn(true);
      try {
        await loginWithGoogle();
      } finally {
        setIsLoggingIn(false);
      }
    }
  };

  const publicLinks = [
    { name: 'Home', path: '/', icon: <Home size={20} /> },
    { name: 'Find Work', path: '/work', icon: <Search size={20} /> },
  ];

  const userLinks = [
    { name: 'My Work', path: '/my-work', icon: <Briefcase size={20} /> },
    { name: 'Profile', path: '/profile', icon: <UserIcon size={20} /> },
  ];

  const adminLinks = [
    { name: 'Admin', path: '/admin', icon: <LayoutDashboard size={20} /> },
  ];

  const activeLinks = [
    ...publicLinks,
    ...(user && !isAdmin ? userLinks : []),
    ...(isAdmin ? adminLinks : []),
    ...(isAdmin ? [{ name: 'Profile', path: '/profile', icon: <UserIcon size={20} /> }] : [])
  ];

  return (
    <>
      {/* Desktop Top Navigation */}
      <nav className="hidden md:flex fixed top-0 left-0 right-0 z-50 w-full backdrop-blur-2xl bg-white/80 dark:bg-[#070709]/90 border-b border-slate-200/80 dark:border-white/10 h-20 items-center justify-between px-3 sm:px-6 lg:px-8 transition-all shadow-xs">
        <div className="flex items-center gap-3 lg:gap-8 min-w-0">
          <Link to="/" className="flex items-center gap-2.5 sm:gap-3 group shrink-0">
            <div className="relative">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl overflow-hidden bg-black border border-slate-200/80 dark:border-white/15 flex items-center justify-center shadow-[0_0_20px_rgba(255,107,0,0.25)] group-hover:scale-105 group-hover:shadow-[0_0_28px_rgba(255,107,0,0.45)] transition-all">
                <img
                  src="/assets/aistudio/946328507_1457322593093618_5114736727256415926_n_ca22eaa5.jpg"
                  alt="Logo"
                  className="w-full h-full object-cover scale-125"
                />
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-500 rounded-full border-2 border-white dark:border-[#070709] animate-pulse"></span>
            </div>
            <div className="flex flex-col">
              <span className="font-black text-xl sm:text-2xl tracking-tighter text-theme-main group-hover:text-primary transition-colors leading-none whitespace-nowrap">
                RYO<span className="text-primary">VEN</span>
              </span>
              <span className="text-[8px] sm:text-[9px] font-extrabold uppercase tracking-[0.25em] text-theme-muted mt-0.5 whitespace-nowrap select-none">
                Piecework Hub
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-1 p-1 rounded-full bg-slate-100/70 dark:bg-white/[0.04] border border-slate-200/60 dark:border-white/[0.06] backdrop-blur-md">
            {activeLinks.map((link) => {
              const isActive = location.pathname === link.path;
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  className={cn(
                    "px-2.5 lg:px-4 py-1.5 lg:py-2 rounded-full text-[11px] lg:text-xs font-black uppercase tracking-wider transition-all flex items-center gap-1.5 lg:gap-2 relative whitespace-nowrap",
                    isActive 
                      ? "bg-slate-900 text-white dark:bg-primary dark:text-black shadow-md dark:shadow-[0_0_15px_rgba(255,107,0,0.4)]" 
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white hover:bg-white/50 dark:hover:bg-white/5"
                  )}
                >
                  <span className={isActive ? "text-primary dark:text-black" : "text-slate-400 dark:text-slate-500"}>
                    {link.icon}
                  </span>
                  <span>{link.name}</span>
                </Link>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 lg:gap-4 shrink-0 pl-2">
          <ThemeToggle />
          
          {user ? (
            <div className="flex items-center gap-2 sm:gap-2.5 pl-2.5 sm:pl-3 pr-1.5 py-1 rounded-2xl bg-slate-100/80 dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/10 backdrop-blur-md shadow-xs hover:border-primary/40 transition-all">
              <div className="text-right flex flex-col justify-center">
                <p className="text-xs font-black text-theme-main tracking-tight leading-none truncate max-w-[80px] sm:max-w-[120px] lg:max-w-[140px]">
                  {profile?.displayName?.split(' ')[0] || user.displayName?.split(' ')[0] || 'Member'}
                </p>
                <div className="flex items-center justify-end gap-1.5 mt-0.5 sm:mt-1 bg-primary/10 px-1.5 sm:px-2 py-0.5 rounded-full border border-primary/20">
                  <span className={cn(
                    "w-1.5 h-1.5 rounded-full shrink-0",
                    isAdmin ? "bg-primary animate-pulse" : "bg-emerald-500"
                  )}></span>
                  <p className="text-[8px] sm:text-[9px] uppercase tracking-widest font-black text-primary whitespace-nowrap leading-none">
                    {isAdmin ? 'Admin' : 'Worker'}
                  </p>
                </div>
              </div>
              <button 
                onClick={handleAuth}
                title="Log Out"
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-white dark:bg-white/10 hover:bg-red-500 hover:text-white dark:hover:bg-red-500 dark:hover:text-white flex items-center justify-center text-slate-400 transition-all border border-slate-200/80 dark:border-white/10 shadow-xs hover:scale-105 shrink-0"
              >
                <LogOut size={14} />
              </button>
            </div>
          ) : (
            <button 
              onClick={handleAuth}
              disabled={isLoggingIn}
              className="px-4 lg:px-6 py-2 lg:py-2.5 rounded-full bg-gradient-to-r from-primary to-[#FF8533] hover:from-primary-hover hover:to-primary text-black text-[11px] lg:text-xs font-black uppercase tracking-wider transition-all shadow-[0_0_20px_rgba(255,107,0,0.35)] hover:shadow-[0_0_28px_rgba(255,107,0,0.5)] hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5 sm:gap-2 whitespace-nowrap"
            >
              {isLoggingIn ? 'Connecting...' : 'Sign In'}
            </button>
          )}
        </div>
      </nav>

      {/* Mobile Top Header */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-40 w-full bg-white/90 dark:bg-[#070709]/90 backdrop-blur-xl border-b border-slate-200 dark:border-white/10 px-4 h-16 flex items-center justify-between shadow-xs">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg overflow-hidden bg-black border border-slate-200/80 dark:border-white/15 flex items-center justify-center shadow-[0_0_12px_rgba(255,107,0,0.3)]">
            <img
              src="/assets/aistudio/946328507_1457322593093618_5114736727256415926_n_ca22eaa5.jpg"
              alt="Logo"
              className="w-full h-full object-cover scale-125"
            />
          </div>
          <span className="font-black text-lg tracking-tighter text-theme-main">
            RYO<span className="text-primary">VEN</span>
          </span>
        </Link>
        <div className="flex items-center gap-2.5">
          <ThemeToggle />
          {!user ? (
            <button 
              onClick={handleAuth} 
              disabled={isLoggingIn}
              className="text-[11px] font-black tracking-wider text-black bg-primary px-3.5 py-1.5 rounded-full shadow-sm hover:scale-105 transition-all disabled:opacity-50"
            >
              {isLoggingIn ? '...' : 'SIGN IN'}
            </button>
          ) : (
            <button 
              onClick={handleAuth}
              className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-white/5 flex items-center justify-center text-slate-500 hover:text-red-500 transition-colors"
            >
              <LogOut size={15} />
            </button>
          )}
        </div>
      </div>

      {/* Mobile Bottom Navigation */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/85 dark:bg-[#0a0b0e]/90 backdrop-blur-2xl border-t border-slate-200 dark:border-white/10 pb-safe shadow-[0_-10px_25px_rgba(0,0,0,0.1)]">
        <div className="flex items-center justify-around h-16 px-1">
          {activeLinks.map((link) => {
            const isActive = location.pathname === link.path;
            return (
              <Link
                key={link.path}
                to={link.path}
                className={cn(
                  "flex flex-col items-center justify-center w-full h-full gap-1 transition-all relative",
                  isActive 
                    ? "text-primary font-black scale-105" 
                    : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                )}
              >
                {isActive && (
                  <span className="absolute top-1.5 w-1 h-1 rounded-full bg-primary animate-pulse"></span>
                )}
                {link.icon}
                <span className="text-[9px] font-extrabold uppercase tracking-wider">{link.name}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </>
  );
}
