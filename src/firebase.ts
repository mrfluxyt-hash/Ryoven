import { initializeApp } from 'firebase/app';
import { getAuth, signInWithPopup, GoogleAuthProvider, signOut } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const storage = getStorage(app);

// Test connection per skill requirements
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error("Please check your Firebase configuration.");
    }
  }
}
testConnection();

let isLoginInProgress = false;

export const loginWithGoogle = async () => {
  if (isLoginInProgress) {
    return null;
  }
  isLoginInProgress = true;
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    const result = await signInWithPopup(auth, provider);
    return result;
  } catch (error: any) {
    const errorCode = error?.code || '';
    if (
      errorCode === 'auth/cancelled-popup-request' ||
      errorCode === 'auth/popup-closed-by-user' ||
      errorCode === 'auth/user-cancelled'
    ) {
      console.info("Sign-in popup was closed or superseded.");
      return null;
    }
    if (errorCode === 'auth/unauthorized-domain') {
      const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
      console.error(`Firebase Auth unauthorized domain: ${host}. Add it in Firebase Authentication -> Settings -> Authorized domains.`);
      throw new Error(`Sign-in is not authorized for ${host}. Please add this domain in Firebase Auth Authorized domains.`);
    }
    if (errorCode === 'auth/popup-blocked') {
      console.error("Google Sign-In popup was blocked by the browser.");
      throw new Error("Sign-in popup was blocked by your browser. Please allow popups for this site and try again.");
    }
    if (errorCode === 'auth/operation-not-allowed') {
      console.error("Google Sign-In provider is not enabled in Firebase Authentication.");
      throw new Error("Google Sign-In is currently disabled. Please enable it in Firebase Authentication.");
    }
    console.error("Login Error:", error);
    throw error;
  } finally {
    isLoginInProgress = false;
  }
};

export const logout = async () => {
  try {
    await signOut(auth);
  } catch (error) {
    console.error("Logout Error:", error);
  }
};

// Error handling helper required by Firebase integration skill
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: any;
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}
