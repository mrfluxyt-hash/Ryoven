import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Check, X, Clock, ShieldAlert, CheckCircle2, UserCheck, Trash2, Shield, UserX, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../AuthContext';
import { Navigate } from 'react-router-dom';
import { collection, query, orderBy, onSnapshot, doc, updateDoc, setDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../firebase';

export default function AdminRequests() {
  const [requests, setRequests] = useState<any[]>([]);
  const [activeAdmins, setActiveAdmins] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { isSuperAdmin } = useAuth();

  useEffect(() => {
    if (!isSuperAdmin) {
      setLoading(false);
      return;
    }

    // 1. Subscribe to admin requests
    const qRequests = query(
      collection(db, 'admin_requests'),
      orderBy('createdAt', 'desc')
    );

    const unsubRequests = onSnapshot(qRequests, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setRequests(data);
      setLoading(false);
    }, (err) => {
      console.error("Error fetching requests:", err);
      setError("Failed to load requests from Firestore");
      setLoading(false);
    });

    // 2. Subscribe to active admins
    const qAdmins = query(collection(db, 'admin_emails'));
    const unsubAdmins = onSnapshot(qAdmins, (snapshot) => {
      const admins = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setActiveAdmins(admins);
    }, (err) => {
      console.error("Error fetching admin list:", err);
    });

    return () => {
      unsubRequests();
      unsubAdmins();
    };
  }, [isSuperAdmin]);

  const handleAction = async (requestId: string, userId: string, email: string, action: 'approved' | 'rejected') => {
    try {
      const normalizedEmail = email.toLowerCase().trim();
      
      // Update request status in Firestore
      await updateDoc(doc(db, 'admin_requests', requestId), {
        status: action,
        reviewedAt: serverTimestamp()
      });

      // If approved, grant admin role in Firestore collections
      if (action === 'approved') {
        // 1. Add to admin_emails
        await setDoc(doc(db, 'admin_emails', normalizedEmail), {
          role: 'admin',
          email: normalizedEmail,
          updatedAt: serverTimestamp()
        }, { merge: true });

        // 2. If userId exists, add to admins collection
        if (userId) {
          await setDoc(doc(db, 'admins', userId), {
            role: 'admin',
            email: normalizedEmail,
            createdAt: serverTimestamp()
          }, { merge: true });
        }
      }
    } catch (err: any) {
      console.error(`Error ${action} request:`, err);
      alert(`Failed to ${action} request: ${err.message}`);
    }
  };

  const handleRevokeAdmin = async (email: string) => {
    const normalizedEmail = email.toLowerCase().trim();
    if (normalizedEmail === 'mrfluxyt@gmail.com') {
      alert("Super Admin account permissions cannot be revoked.");
      return;
    }

    const confirmRevoke = window.confirm(`Are you sure you want to revoke Admin rights for ${normalizedEmail}?`);
    if (!confirmRevoke) return;

    try {
      await deleteDoc(doc(db, 'admin_emails', normalizedEmail));
      alert(`Admin rights revoked for ${normalizedEmail}`);
    } catch (err: any) {
      console.error("Error revoking admin:", err);
      alert(`Failed to revoke: ${err.message}`);
    }
  };

  if (!isSuperAdmin) {
    return <Navigate to="/admin" replace />;
  }

  return (
    <div className="flex-grow py-2">
      <div className="max-w-5xl mx-auto space-y-12">
        
        {/* Header */}
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2.5 bg-amber-500/10 border border-amber-500/20 text-amber-500 rounded-xl">
              <ShieldCheck size={28} />
            </div>
            <div>
              <h1 className="text-3xl font-black tracking-tight uppercase text-theme-main">Super Admin • Admin Management</h1>
              <p className="text-xs text-amber-500 font-bold uppercase tracking-wider">Super Admin Exclusive Privilege</p>
            </div>
          </div>
          <p className="text-theme-muted font-medium text-sm mt-2">
            Accept or deny incoming admin requests, monitor active factory admins, or revoke permissions.
          </p>
        </div>

        {error && (
          <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-500 text-sm font-bold rounded-xl">
            {error}
          </div>
        )}

        {/* Section 1: Active Factory Admins */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-black uppercase tracking-tight text-theme-main flex items-center gap-2">
              <Shield size={20} className="text-primary" />
              Active System Administrators ({activeAdmins.length})
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeAdmins.map((admin) => {
              const isSuper = admin.email === 'mrfluxyt@gmail.com' || admin.role === 'super_admin';
              return (
                <div 
                  key={admin.id}
                  className="p-5 bg-theme-surface rounded-2xl border border-theme flex items-center justify-between shadow-md"
                >
                  <div className="flex items-center gap-3">
                    <div className={`p-2.5 rounded-xl border ${
                      isSuper ? 'bg-amber-500/10 border-amber-500/20 text-amber-500' : 'bg-primary/10 border-primary/20 text-primary'
                    }`}>
                      <UserCheck size={20} />
                    </div>
                    <div>
                      <p className="text-sm font-black text-theme-main">{admin.email}</p>
                      <span className={`inline-block mt-0.5 px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-widest ${
                        isSuper ? 'bg-amber-500/10 text-amber-500' : 'bg-green-500/10 text-green-500'
                      }`}>
                        {isSuper ? 'Super Administrator' : 'Factory Administrator'}
                      </span>
                    </div>
                  </div>

                  {!isSuper && (
                    <button
                      onClick={() => handleRevokeAdmin(admin.email)}
                      className="p-2.5 text-red-500 hover:bg-red-500/10 rounded-xl transition-colors"
                      title="Revoke Admin Access"
                    >
                      <UserX size={18} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Section 2: Pending and Recent Requests */}
        <div className="space-y-4">
          <h2 className="text-xl font-black uppercase tracking-tight text-theme-main flex items-center gap-2">
            <ShieldAlert size={20} className="text-amber-500" />
            Access Requests ({requests.length})
          </h2>

          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="animate-pulse bg-theme-surface border border-theme h-24 rounded-2xl"></div>
              ))}
            </div>
          ) : requests.length === 0 ? (
            <div className="bg-theme-surface border border-theme rounded-3xl p-12 text-center shadow-xl">
              <Clock className="mx-auto text-theme-muted mb-4 opacity-50" size={48} />
              <h3 className="text-xl font-bold text-theme-main mb-2">No Requests</h3>
              <p className="text-theme-muted font-medium">There are currently no pending access requests.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {requests.map((request, index) => (
                <motion.div
                  key={request.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="bg-theme-surface p-6 rounded-2xl border border-theme shadow-lg flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 group hover:border-primary/30 transition-colors"
                >
                  <div>
                    <div className="flex items-center gap-3 mb-1">
                      <h3 className="text-lg font-bold text-theme-main">{request.name}</h3>
                      <span className={`px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-wider ${
                        request.status === 'pending' ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20' :
                        request.status === 'approved' ? 'bg-green-500/10 text-green-500 border border-green-500/20' :
                        'bg-red-500/10 text-red-500 border border-red-500/20'
                      }`}>
                        {request.status}
                      </span>
                    </div>
                    <p className="text-theme-muted text-sm font-medium">{request.email}</p>
                    {request.reason && (
                      <p className="mt-2 text-sm text-theme-main bg-theme-surface-alt p-3 rounded-xl italic">"{request.reason}"</p>
                    )}
                    <p className="text-[10px] text-theme-muted uppercase tracking-wider mt-3 font-bold">
                      Requested on {request.createdAt?.toDate ? request.createdAt.toDate().toLocaleDateString() : 'Recent'}
                    </p>
                  </div>
                  
                  {request.status === 'pending' && (
                    <div className="flex items-center gap-2 w-full sm:w-auto">
                      <button
                        onClick={() => handleAction(request.id, request.userId, request.email, 'approved')}
                        className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-green-500/10 text-green-600 dark:text-green-400 hover:bg-green-500 hover:text-white transition-all font-bold text-xs uppercase tracking-wider"
                      >
                        <Check size={16} /> Accept (Grant Admin)
                      </button>
                      <button
                        onClick={() => handleAction(request.id, request.userId, request.email, 'rejected')}
                        className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500 hover:text-white transition-all font-bold text-xs uppercase tracking-wider"
                      >
                        <X size={16} /> Deny
                      </button>
                    </div>
                  )}
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

