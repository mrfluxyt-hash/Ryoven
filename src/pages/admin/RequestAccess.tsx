import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { UserPlus, ArrowLeft, CheckCircle2, AlertCircle } from 'lucide-react';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db, auth } from '../../firebase';

export default function RequestAccess() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState(auth.currentUser?.email || '');
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      if (!name.trim() || !email.trim()) {
        throw new Error("Name and email are required.");
      }

      await addDoc(collection(db, 'admin_requests'), {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        reason: reason.trim(),
        userId: auth.currentUser?.uid || '',
        status: 'pending',
        createdAt: serverTimestamp()
      });

      setSuccess(true);
    } catch (err: any) {
      console.error("Error submitting access request:", err);
      setError(err?.message || 'Failed to submit request');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="flex-grow bg-theme-main py-12 flex items-center justify-center min-h-[calc(100vh-80px)] px-4">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md bg-theme-surface rounded-3xl p-8 border border-theme shadow-2xl text-center"
        >
          <div className="inline-flex p-4 rounded-full bg-green-500/10 border border-green-500/20 mb-6 text-green-500">
            <CheckCircle2 size={40} />
          </div>
          <h2 className="text-2xl font-black uppercase tracking-tight text-theme-main mb-4">Request Submitted</h2>
          <p className="text-theme-muted font-medium text-sm leading-relaxed mb-8">
            Your admin access request has been sent to the Super Admins for review. Once approved, you will be able to access the Admin Command Center with your account.
          </p>
          <Link 
            to="/admin/login"
            className="inline-flex py-4 px-8 rounded-xl font-black tracking-wider uppercase bg-primary text-black hover:bg-primary-hover transition-all text-xs"
          >
            RETURN TO ADMIN LOGIN
          </Link>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="flex-grow bg-theme-main py-12 flex items-center justify-center min-h-[calc(100vh-80px)] px-4">
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-theme-surface rounded-3xl p-8 border border-theme shadow-2xl relative overflow-hidden"
      >
        <Link to="/admin/login" className="absolute top-6 left-6 text-theme-muted hover:text-theme-main transition-colors">
          <ArrowLeft size={20} />
        </Link>
        
        <div className="text-center mb-8 relative z-10 mt-6">
          <div className="inline-flex p-4 rounded-full bg-theme-surface-alt border border-theme mb-4 text-primary">
            <UserPlus size={32} />
          </div>
          <h1 className="text-2xl font-black uppercase tracking-tight text-theme-main">Request Access</h1>
          <p className="text-theme-muted text-sm mt-2 font-medium">Apply for an administrative role</p>
        </div>

        <form onSubmit={handleRequest} className="space-y-5 relative z-10">
          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-theme-muted mb-2">Full Name</label>
            <input 
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              className="w-full px-5 py-4 rounded-xl border border-theme bg-theme-surface-alt focus:outline-none focus:border-primary/50 text-theme-main font-medium"
              placeholder="e.g. Rahul Sharma"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-theme-muted mb-2">Google / Account Email</label>
            <input 
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="w-full px-5 py-4 rounded-xl border border-theme bg-theme-surface-alt focus:outline-none focus:border-primary/50 text-theme-main font-medium"
              placeholder="e.g. rahul@example.com"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-theme-muted mb-2">Reason / Factory Affiliation</label>
            <textarea 
              value={reason}
              onChange={e => setReason(e.target.value)}
              className="w-full px-5 py-4 rounded-xl border border-theme bg-theme-surface-alt focus:outline-none focus:border-primary/50 text-theme-main font-medium resize-none h-24"
              placeholder="State your factory name or why you need administrative access..."
              required
            />
          </div>
          
          {error && (
            <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-500 text-sm font-bold rounded-xl text-center flex items-center justify-center gap-2">
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          <button 
            type="submit"
            disabled={loading}
            className="w-full py-4 rounded-xl font-black tracking-wider uppercase bg-primary text-black hover:bg-primary-hover transition-all shadow-lg text-sm disabled:opacity-50"
          >
            {loading ? 'SUBMITTING...' : 'SUBMIT ACCESS REQUEST'}
          </button>
        </form>
      </motion.div>
    </div>
  );
}

