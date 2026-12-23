import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { Lock, ShieldCheck, ArrowRight, UserPlus, LogIn, AlertCircle } from 'lucide-react';
import { useAuth } from '../../AuthContext';
import { loginWithGoogle, logout } from '../../firebase';

export default function AdminLogin() {
  const { user, isAdmin, isSuperAdmin, loading, refreshAuth } = useAuth();
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    if (user && isAdmin) {
      navigate('/admin');
    }
  }, [user, isAdmin, navigate]);

  const handleGoogleSignIn = async () => {
    setSigningIn(true);
    setError('');
    try {
      await loginWithGoogle();
      await refreshAuth();
    } catch (err: any) {
      console.error("Admin sign in error:", err);
      setError(err?.message || "Sign in failed. Please try again.");
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="flex-grow bg-theme-main py-12 flex items-center justify-center min-h-[calc(100vh-80px)] px-4">
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-theme-surface rounded-3xl p-8 border border-theme shadow-2xl relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 blur-[50px] rounded-full pointer-events-none"></div>
        
        <div className="text-center mb-8 relative z-10">
          <div className="inline-flex p-4 rounded-full bg-theme-surface-alt border border-theme mb-4">
            <Lock className="text-primary" size={32} />
          </div>
          <h1 className="text-2xl font-black uppercase tracking-tight text-theme-main">Admin Portal</h1>
          <p className="text-theme-muted text-sm mt-2 font-medium">Access the factory operations command center</p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 text-red-500 text-sm font-bold rounded-xl text-center flex items-center justify-center gap-2">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        {user ? (
          <div className="space-y-6 relative z-10">
            <div className="p-4 bg-theme-surface-alt rounded-2xl border border-theme">
              <div className="text-xs font-bold uppercase tracking-widest text-theme-muted mb-1">Signed In Account</div>
              <div className="font-bold text-theme-main truncate">{user.email}</div>
              <div className="mt-2 flex items-center gap-2">
                <span className={`px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider ${
                  isAdmin ? 'bg-green-500/10 text-green-500 border border-green-500/20' : 'bg-amber-500/10 text-amber-500 border border-amber-500/20'
                }`}>
                  {isSuperAdmin ? 'Super Admin' : (isAdmin ? 'Admin' : 'Standard Worker Account')}
                </span>
              </div>
            </div>

            {isAdmin ? (
              <button
                onClick={() => navigate('/admin')}
                className="w-full py-4 rounded-xl font-black tracking-widest uppercase bg-primary text-black hover:bg-primary-hover transition-all flex items-center justify-center gap-2 shadow-lg"
              >
                <span>ENTER COMMAND CENTER</span>
                <ArrowRight size={18} />
              </button>
            ) : (
              <div className="space-y-4">
                <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-xl text-xs text-amber-500 font-medium leading-relaxed">
                  This account does not have administrator privileges. If you are a factory manager, please request access below.
                </div>
                <Link
                  to="/admin/request-access"
                  className="w-full py-3.5 rounded-xl font-bold tracking-wider uppercase bg-primary/10 text-primary border border-primary/20 hover:bg-primary hover:text-black transition-all flex items-center justify-center gap-2 text-sm"
                >
                  <UserPlus size={16} />
                  <span>REQUEST ADMIN ACCESS</span>
                </Link>
                <button
                  onClick={async () => {
                    await logout();
                    await refreshAuth();
                  }}
                  className="w-full py-3 rounded-xl font-bold text-xs uppercase text-theme-muted hover:text-theme-main transition-colors"
                >
                  Switch Account
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-6 relative z-10">
            <button
              onClick={handleGoogleSignIn}
              disabled={signingIn || loading}
              className="w-full py-4 rounded-xl font-black tracking-wider uppercase bg-primary text-black hover:bg-primary-hover transition-all flex items-center justify-center gap-3 shadow-lg disabled:opacity-50"
            >
              <LogIn size={20} />
              <span>{signingIn ? 'AUTHENTICATING...' : 'SIGN IN WITH GOOGLE'}</span>
            </button>

            <div className="pt-4 border-t border-theme text-center">
              <Link 
                to="/admin/request-access" 
                className="text-xs font-bold text-theme-muted hover:text-primary transition-colors uppercase tracking-wider inline-flex items-center gap-1.5"
              >
                <UserPlus size={14} />
                <span>Need admin access? Submit a request</span>
              </Link>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}

