import React, { useState, useEffect } from 'react';
import { useAuth } from '../../AuthContext';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../firebase';
import { Camera, Save, ShieldCheck, User as UserIcon, Phone, MapPin, Star } from 'lucide-react';
import { motion } from 'motion/react';

export default function Profile() {
  const { user, profile, isAdmin, isSuperAdmin, refreshAuth } = useAuth();
  const [displayName, setDisplayName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [photoURL, setPhotoURL] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (profile || user) {
      setDisplayName(profile?.displayName || user?.displayName || '');
      setPhoneNumber(profile?.phoneNumber || '');
      setCity(profile?.city || '');
      setAddress(profile?.address || '');
      setPhotoURL(profile?.photoURL || user?.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.uid}`);
    }
  }, [profile, user]);

  if (!user) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    try {
      await setDoc(doc(db, 'users', user.uid), {
        displayName: displayName.trim(),
        phoneNumber: phoneNumber.trim().replace(/\D/g, ''),
        city: city.trim(),
        address: address.trim(),
        photoURL: photoURL.trim(),
        updatedAt: serverTimestamp()
      }, { merge: true });
      await refreshAuth();
      setMessage('Profile updated successfully!');
      setTimeout(() => setMessage(''), 3000);
    } catch (error: any) {
      console.error("Profile update error:", error);
      setMessage('Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex-grow bg-theme-main py-12 min-h-screen relative overflow-hidden transition-colors">
      <div className="absolute inset-0 industrial-grid opacity-20 dark:opacity-50 pointer-events-none -z-10 mix-blend-overlay"></div>
      
      <div className="max-w-2xl mx-auto px-4 sm:px-6 relative z-10">
        <div className="mb-8">
          <h1 className="text-4xl font-black mb-2 tracking-tight text-theme-main">MY PROFILE</h1>
          <p className="text-theme-muted font-medium">Manage your personal information and worker credentials.</p>
        </div>

        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-theme-surface rounded-3xl p-8 lg:p-12 border border-theme shadow-2xl relative overflow-hidden transition-colors"
        >
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 blur-[80px] rounded-full pointer-events-none"></div>

          {/* Account Role Badge */}
          <div className="mb-8 p-4 bg-theme-surface-alt rounded-2xl border border-theme flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-primary/10 text-primary border border-primary/20">
                {isAdmin ? <ShieldCheck size={22} /> : <UserIcon size={22} />}
              </div>
              <div>
                <p className="text-[10px] text-theme-muted font-bold uppercase tracking-widest">Account Status</p>
                <p className="text-sm font-black text-theme-main">
                  {isSuperAdmin ? 'Super Administrator' : (isAdmin ? 'Factory Administrator' : 'Worker Account')}
                </p>
              </div>
            </div>
            <span className={`px-3 py-1 rounded-md text-[10px] font-black uppercase tracking-wider ${
              isAdmin ? 'bg-green-500/10 text-green-500 border border-green-500/20' : 'bg-primary/10 text-primary border border-primary/20'
            }`}>
              Active
            </span>
          </div>

          <form onSubmit={handleSave} className="space-y-8 relative z-10">
            
            <div className="flex flex-col items-center">
              <div className="relative mb-4 group">
                <img 
                  src={photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.uid}`} 
                  alt="Profile" 
                  className="w-32 h-32 rounded-[2rem] border border-theme object-cover bg-theme-surface-alt shadow-xl group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute -bottom-2 -right-2 p-2.5 bg-primary text-black rounded-xl shadow-lg">
                  <Camera size={18} />
                </div>
              </div>
              <p className="text-[10px] text-theme-muted font-bold uppercase tracking-wider mt-2">Paste image URL below to update photo</p>
            </div>

            <div className="space-y-5">
              <div>
                <label className="block text-xs font-bold uppercase tracking-widest text-theme-muted mb-2">Display Name</label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-5 py-4 rounded-xl border border-theme bg-theme-surface-alt focus:outline-none focus:border-primary/50 text-theme-main shadow-inner font-medium transition-colors"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-widest text-theme-muted mb-2">
                  Mobile / WhatsApp Number <span className="text-primary">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-theme-muted">
                    +91
                  </span>
                  <input
                    type="tel"
                    maxLength={10}
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, ''))}
                    placeholder="9876543210"
                    className="w-full pl-14 pr-5 py-4 rounded-xl border border-theme bg-theme-surface-alt focus:outline-none focus:border-primary/50 text-theme-main font-bold tracking-wider transition-colors"
                    required
                  />
                </div>
                <p className="text-[10px] text-theme-muted mt-1">Factory admins will contact you on this number for piece allotment & verification.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-widest text-theme-muted mb-2">City / Location</label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g. Surat, Delhi, Jaipur"
                    className="w-full px-5 py-4 rounded-xl border border-theme bg-theme-surface-alt focus:outline-none focus:border-primary/50 text-theme-main shadow-inner font-medium transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-widest text-theme-muted mb-2">Delivery Address</label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="e.g. Sector 4, Near Metro"
                    className="w-full px-5 py-4 rounded-xl border border-theme bg-theme-surface-alt focus:outline-none focus:border-primary/50 text-theme-main shadow-inner font-medium transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-widest text-theme-muted mb-2">Email (Read Only)</label>
                <input
                  type="email"
                  value={user.email || ''}
                  disabled
                  className="w-full px-5 py-4 rounded-xl border border-theme bg-theme-surface-alt/50 text-theme-muted font-medium cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-widest text-theme-muted mb-2">Photo URL</label>
                <input
                  type="url"
                  value={photoURL}
                  onChange={(e) => setPhotoURL(e.target.value)}
                  className="w-full px-5 py-4 rounded-xl border border-theme bg-theme-surface-alt focus:outline-none focus:border-primary/50 text-theme-main shadow-inner font-medium transition-colors"
                  placeholder="https://..."
                />
              </div>
            </div>

            {message && (
              <div className={`p-4 rounded-xl text-center font-bold text-sm ${message.includes('success') ? 'bg-green-500/10 text-green-600 dark:text-green-400 border border-green-500/20' : 'bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20'}`}>
                {message}
              </div>
            )}

            <button 
              type="submit"
              disabled={saving}
              className="w-full py-4 rounded-xl font-black tracking-wider uppercase bg-primary text-black hover:bg-primary-hover transition-all shadow-lg text-sm flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <Save size={18} />
              <span>{saving ? 'SAVING...' : 'SAVE CHANGES'}</span>
            </button>
          </form>
        </motion.div>

      </div>
    </div>
  );
}

