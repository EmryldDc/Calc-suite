import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getFirestore,
  collection,
  addDoc,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  orderBy,
  limit,
  serverTimestamp,
} from 'firebase/firestore';
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInAnonymously,
  signOut,
  GoogleAuthProvider,
  signInWithPopup,
  updateProfile,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import { BeamConfig, SavedCase } from '../types/engineering';
import firebaseConfigJson from '../../firebase-applet-config.json';

const firebaseConfig = {
  apiKey: firebaseConfigJson.apiKey,
  authDomain: firebaseConfigJson.authDomain,
  projectId: firebaseConfigJson.projectId,
  storageBucket: firebaseConfigJson.storageBucket,
  messagingSenderId: firebaseConfigJson.messagingSenderId,
  appId: firebaseConfigJson.appId,
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

const databaseId = firebaseConfigJson.firestoreDatabaseId || '(default)';
export const db = getFirestore(app, databaseId);
export const auth = getAuth(app);

export {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInAnonymously,
  signOut,
  GoogleAuthProvider,
  signInWithPopup,
  updateProfile,
  onAuthStateChanged,
};
export type { User };

export const BEAM_CASES_COLLECTION = 'beam_cases';

// Real-time listener for cloud saved beam cases
export function subscribeToBeamCases(callback: (cases: SavedCase[]) => void) {
  const q = query(
    collection(db, BEAM_CASES_COLLECTION),
    orderBy('createdAt', 'desc')
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const cases: SavedCase[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          title: data.title || 'Untitled Beam Case',
          date: data.date || new Date().toLocaleDateString(),
          config: data.config as BeamConfig,
        };
      });
      callback(cases);
    },
    (error) => {
      console.error('Error fetching beam cases from Firestore:', error);
      callback([]);
    }
  );
}

// Real-time listener for the latest N beam cases
export function subscribeToRecentBeamCases(maxCount: number, callback: (cases: SavedCase[]) => void) {
  const q = query(
    collection(db, BEAM_CASES_COLLECTION),
    orderBy('createdAt', 'desc'),
    limit(maxCount)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const cases: SavedCase[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          title: data.title || 'Untitled Beam Case',
          date: data.date || new Date().toLocaleDateString(),
          config: data.config as BeamConfig,
        };
      });
      callback(cases);
    },
    (error) => {
      console.error('Error fetching recent beam cases from Firestore:', error);
      callback([]);
    }
  );
}

// Save a new case to Firestore Cloud Database
export async function saveBeamCaseToCloud(title: string, config: BeamConfig): Promise<string> {
  const docRef = await addDoc(collection(db, BEAM_CASES_COLLECTION), {
    title,
    config,
    date: new Date().toLocaleDateString() + ' ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    createdAt: serverTimestamp(),
    userId: auth.currentUser?.uid || 'anonymous',
  });
  return docRef.id;
}

// Delete a case from Firestore Cloud Database
export async function deleteBeamCaseFromCloud(caseId: string): Promise<void> {
  const docRef = doc(db, BEAM_CASES_COLLECTION, caseId);
  await deleteDoc(docRef);
}
