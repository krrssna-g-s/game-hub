import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User
} from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write'
}

export interface FirestoreErrorInfo {
  code: string;
  operationType: OperationType;
  path: string | null;
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const code =
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    typeof (error as { code?: unknown }).code === 'string'
      ? (error as { code: string }).code
      : 'unknown';
  const errInfo: FirestoreErrorInfo = {
    code,
    operationType,
    path
  };
  console.error('Firestore Error:', errInfo);
  throw new Error('Unable to save right now. Please sign in and try again.');
}

export function isEmbeddedIframe(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function getStandaloneSignInUrl(): string {
  const url = new URL(window.location.href);
  if (url.hostname === '127.0.0.1') {
    url.hostname = 'localhost';
  }
  return url.toString();
}

export async function signInWithGooglePopup(): Promise<{
  user: User | null;
  needsExternalBrowser?: boolean;
  errorMessage?: string;
}> {
  const standaloneUrl = new URL(window.location.href);
  if (standaloneUrl.hostname === '127.0.0.1') {
    standaloneUrl.hostname = 'localhost';
    window.location.replace(standaloneUrl.toString());
    return { user: null };
  }

  try {
    const provider = new GoogleAuthProvider();
    const res = await signInWithPopup(auth, provider);
    return { user: res.user };
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code || '';
    if (
      code === 'auth/popup-closed-by-user' ||
      code === 'auth/cancelled-popup-request'
    ) {
      return {
        user: null,
        needsExternalBrowser: false,
        errorMessage: 'Sign-in cancelled.'
      };
    }
    if (code === 'auth/network-request-failed') {
      return {
        user: null,
        needsExternalBrowser: false,
        errorMessage: 'Network error — check your connection and try again.'
      };
    }
    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/unauthorized-domain'
    ) {
      return {
        user: null,
        needsExternalBrowser: true,
        errorMessage:
          code === 'auth/unauthorized-domain'
            ? 'Sign-in domain is still propagating or blocked in preview. Open in a standalone browser tab to sign in.'
            : 'Pop-up sign-in was blocked in this view. Open in a browser tab to sign in with Google.'
      };
    }
    return {
      user: null,
      needsExternalBrowser: false,
      errorMessage: err instanceof Error ? err.message : 'Sign-in failed'
    };
  }
}

export async function signOutHost(): Promise<void> {
  try {
    await signOut(auth);
  } catch (err: unknown) {
    const code =
      typeof err === 'object' &&
      err !== null &&
      'code' in err &&
      typeof (err as { code?: unknown }).code === 'string'
        ? (err as { code: string }).code
        : 'unknown';
    console.error('Sign-out failed:', { code });
  }
}
