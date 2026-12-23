import React, { useState, useEffect } from 'react';
import { useAuth } from '../AuthContext';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { Phone, CheckCircle2, Shield, Sparkles, MapPin, User, ArrowRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export function PhonePromptModal() {
  const { user, profile, isAdmin, isSuperAdmin, refreshAuth } = useAuth();
  const [phoneNumber, setPhoneNumber] = useState('');
  const [city, setCity] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    // Show modal if user is logged in, is a normal user (not admin/super_admin), and does not have a phone number saved yet
    if (user && profile && !isAdmin && !isSuperAdmin) {
      if (!profile.phoneNumber || profile.phoneNumber.trim() === '') {
        setIsOpen(true);
      } else {
        setIsOpen(false);
      }
    } else {
      setIsOpen(false);
    }
  }, [user, profile, isAdmin, isSuperAdmin]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const cleanedPhone = phoneNumber.trim().replace(/\s+/g, '');
    if (cleanedPhone.length < 10) {
      setError('Kripya valid 10-digit mobile number enter karein.');
      return;
    }

    setSaving(true);
    setError('');

    try {
      await setDoc(doc(db, 'users', user.uid), {
        phoneNumber: cleanedPhone,
        city: city.trim() || 'Local Area',
        updatedAt: serverTimestamp()
      }, { merge: true });

      await refreshAuth();
      setIsOpen(false);
    } catch (err: any) {
      console.error('Error saving phone number:', err);
      setError('Mobile number save karne mein error aayi. Kripya dobara koshish karein.');
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9 }}
          className="bg-white dark:bg-[#121212] border border-slate-200 dark:border-white/10 rounded-3xl max-w-md w-full p-7 sm:p-8 shadow-2xl relative overflow-hidden"
        >
          {/* Accent glow background */}
          <div className="absolute top-0 right-0 w-40 h-40 bg-primary/10 blur-[60px] rounded-full pointer-events-none"></div>

          {/* Header Icon */}
          <div className="flex items-center justify-center w-14 h-14 rounded-2xl bg-primary/10 border border-primary/20 text-primary mb-5 mx-auto">
            <Phone size={28} className="animate-pulse" />
          </div>

          <div className="text-center mb-6">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-[11px] font-black uppercase tracking-wider mb-2">
              <Sparkles size={12} /> Contact Details Required
            </span>
            <h2 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
              Apna Mobile Number Darj Karein
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
              Factories aapko piece-work allot karne aur delivery discuss karne ke liye direct call ya WhatsApp par contact karengi.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                Mobile / WhatsApp Number <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">
                  +91
                </span>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  placeholder="9876543210"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, ''))}
                  className="w-full pl-14 pr-4 py-3.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white font-bold text-base tracking-wider focus:outline-none focus:border-primary transition-colors"
                />
              </div>
              <p className="text-[10px] text-slate-400 mt-1">10-digit calling & WhatsApp number</p>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                City / Location Area (Shehar)
              </label>
              <div className="relative">
                <MapPin size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="e.g. Surat, Delhi, Jaipur, Mumbai"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full pl-11 pr-4 py-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white font-medium text-sm focus:outline-none focus:border-primary transition-colors"
                />
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 text-xs font-bold text-center">
                {error}
              </div>
            )}

            <div className="pt-2">
              <button
                type="submit"
                disabled={saving}
                className="w-full py-4 rounded-xl bg-primary hover:bg-primary-hover text-black font-black text-xs uppercase tracking-wider transition-all shadow-lg flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {saving ? (
                  <span>Saving...</span>
                ) : (
                  <>
                    <span>Submit & Continue</span>
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </div>

            <div className="flex items-center justify-center gap-2 text-[10px] text-slate-400 pt-2">
              <Shield size={12} className="text-primary" />
              <span>Aapka number sirf verified factory admins ke sath share hota hai</span>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
