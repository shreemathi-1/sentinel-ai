import { initializeApp, getApps, cert, App } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

let app: App;

if (!getApps().length) {
  app = initializeApp({
    credential: cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    }),
  });
} else {
  app = getApps()[0];
}

export const firebaseAdminAuth = getAuth(app);

/**
 * Verifies a Firebase ID token sent from the client.
 * Use this inside API routes to authenticate requests.
 */
export async function verifyFirebaseToken(idToken: string) {
  try {
    const decoded = await firebaseAdminAuth.verifyIdToken(idToken);
    return { success: true as const, uid: decoded.uid, email: decoded.email };
  } catch {
    return { success: false as const, error: 'Invalid or expired token' };
  }
}
