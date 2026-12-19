import { initializeApp } from 'firebase/app';
import { CharacterId, normalizeCharacterId } from './three/buildBlackDogModel';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDocFromServer,
  getFirestore,
  limit,
  onSnapshot,
  query,
  Timestamp,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutFirebase(): Promise<void> {
  await signOut(auth);
}

export function subscribeAuth(
  cb: (user: User | null) => void
): () => void {
  return onAuthStateChanged(auth, cb);
}

export interface OpenRoomSummary {
  code: string;
  hostName: string;
  hostCharacter: CharacterId;
  gameMode: string;
  playerCount: number;
  status: string;
  updatedAtMs: number;
}

export function subscribeOpenRooms(
  onRooms: (rooms: OpenRoomSummary[]) => void,
  onError?: (err: unknown) => void
): () => void {
  const current = auth.currentUser;
  if (!current || !current.emailVerified) {
    onRooms([]);
    return () => {};
  }

  const pathForList = 'rooms';
  const q = query(
    collection(db, pathForList),
    where('isOpen', '==', true),
    limit(12)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const now = Date.now();
      const list: OpenRoomSummary[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        if (d.status === 'ended') return;
        const ts = d.updatedAt instanceof Timestamp ? d.updatedAt.toMillis() : now;
        // Hide stale abandoned rooms older than 45 minutes
        if (now - ts > 45 * 60 * 1000) return;
        list.push({
          code: String(d.code || docSnap.id),
          hostName: String(d.hostName || 'Anfitrión'),
          hostCharacter: normalizeCharacterId(d.hostCharacter),
          gameMode: String(d.gameMode || 'free'),
          playerCount: Number(d.playerCount || 1),
          status: String(d.status || 'waiting'),
          updatedAtMs: ts,
        });
      });
      list.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
      onRooms(list);
    },
    (error) => {
      onError?.(error);
      try {
        handleFirestoreError(error, OperationType.LIST, pathForList);
      } catch {
        // Error info logged cleanly for diagnostics without crashing listener callback
      }
    }
  );
}
