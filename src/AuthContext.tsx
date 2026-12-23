import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import { auth, db } from './firebase';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';

const SUPER_ADMIN_EMAIL = 'mrfluxyt@gmail.com';

interface AuthContextType {
  user: User | null;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  loading: boolean;
  profile: any | null;
  refreshAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({ 
  user: null, 
  isAdmin: false, 
  isSuperAdmin: false, 
  loading: true, 
  profile: null,
  refreshAuth: async () => {} 
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<any | null>(null);

  const evaluateUser = async (currentUser: User | null) => {
    if (!currentUser) {
      setUser(null);
      setIsAdmin(false);
      setIsSuperAdmin(false);
      setProfile(null);
      return;
    }

    setUser(currentUser);
    const userEmail = currentUser.email?.toLowerCase();
    const isHardcodedSuperAdmin = userEmail === SUPER_ADMIN_EMAIL.toLowerCase();

    let adminFlag = isHardcodedSuperAdmin;
    let superAdminFlag = isHardcodedSuperAdmin;

    try {
      // 1. Check custom claims if any
      try {
        const idTokenResult = await currentUser.getIdTokenResult(false);
        const role = idTokenResult.claims.role;
        if (role === 'super_admin') {
          superAdminFlag = true;
          adminFlag = true;
        } else if (role === 'admin') {
          adminFlag = true;
        }
      } catch (claimsErr) {
        console.warn("Could not retrieve custom claims:", claimsErr);
      }

      // 2. Check admin_emails and admins collections in Firestore
      if (userEmail) {
        try {
          const emailDoc = await getDoc(doc(db, 'admin_emails', userEmail));
          if (emailDoc.exists()) {
            const role = emailDoc.data()?.role;
            if (role === 'super_admin') {
              superAdminFlag = true;
              adminFlag = true;
            } else if (role === 'admin') {
              adminFlag = true;
            }
          }
        } catch (emailErr) {
          // May fail if rules block read for non-admins, ignore
        }
      }

      try {
        const adminDoc = await getDoc(doc(db, 'admins', currentUser.uid));
        if (adminDoc.exists()) {
          const role = adminDoc.data()?.role;
          if (role === 'super_admin') {
            superAdminFlag = true;
            adminFlag = true;
          } else {
            adminFlag = true;
          }
        }
      } catch (adminErr) {
        // Ignore read errors
      }

      // If hardcoded super admin, ensure the record exists in Firestore for rules check
      if (isHardcodedSuperAdmin && userEmail) {
        try {
          await setDoc(doc(db, 'admin_emails', userEmail), {
            role: 'super_admin',
            email: userEmail,
            updatedAt: serverTimestamp()
          }, { merge: true });

          await setDoc(doc(db, 'admins', currentUser.uid), {
            role: 'super_admin',
            email: userEmail,
            createdAt: serverTimestamp()
          }, { merge: true });
        } catch (syncErr) {
          console.warn("Could not sync super admin record:", syncErr);
        }
      }

      setIsAdmin(adminFlag);
      setIsSuperAdmin(superAdminFlag);

      // 3. Fetch or initialize user profile
      try {
        const userDocRef = doc(db, 'users', currentUser.uid);
        const userDoc = await getDoc(userDocRef);
        if (!userDoc.exists()) {
          const newProfile = {
            displayName: currentUser.displayName || userEmail?.split('@')[0] || 'Worker',
            photoURL: currentUser.photoURL || '',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
          };
          await setDoc(userDocRef, newProfile);
          setProfile(newProfile);
        } else {
          setProfile(userDoc.data());
        }
      } catch (profileErr) {
        console.warn("Could not load/save profile:", profileErr);
        setProfile({
          displayName: currentUser.displayName || userEmail?.split('@')[0] || 'Worker',
          photoURL: currentUser.photoURL || ''
        });
      }
    } catch (err) {
      console.error("Error evaluating user permissions:", err);
      setIsAdmin(isHardcodedSuperAdmin);
      setIsSuperAdmin(isHardcodedSuperAdmin);
    }
  };

  const refreshAuth = async () => {
    if (auth.currentUser) {
      await evaluateUser(auth.currentUser);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      try {
        await evaluateUser(currentUser);
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  return (
    <AuthContext.Provider value={{ user, isAdmin, isSuperAdmin, loading, profile, refreshAuth }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

