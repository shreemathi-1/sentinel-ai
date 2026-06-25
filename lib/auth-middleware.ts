import { NextRequest } from 'next/server';
import { verifyFirebaseToken } from './firebase-admin';
import { prisma } from './prisma';

export interface AuthenticatedUser {
  id: string;
  orgId: string;
  email: string;
  name: string;
  role: string;
}

export type AuthResult =
  | { success: true; user: AuthenticatedUser }
  | { success: false; error: string; status: number };

/**
 * Extracts and verifies the Firebase ID token from the Authorization header,
 * then loads the matching user record from our database.
 * Use this at the top of any protected API route.
 */
export async function requireAuth(req: NextRequest): Promise<AuthResult> {
  const authHeader = req.headers.get('authorization');

  if (!authHeader?.startsWith('Bearer ')) {
    return { success: false, error: 'Missing or malformed Authorization header', status: 401 };
  }

  const idToken = authHeader.split('Bearer ')[1];
  const verified = await verifyFirebaseToken(idToken);

  if (!verified.success) {
    return { success: false, error: verified.error, status: 401 };
  }

  const user = await prisma.user.findUnique({
    where: { firebaseUid: verified.uid },
  });

  if (!user) {
    return { success: false, error: 'User not found. Please complete registration.', status: 404 };
  }

  if (!user.isActive) {
    return { success: false, error: 'Account is disabled', status: 403 };
  }

  return {
    success: true,
    user: {
      id: user.id,
      orgId: user.orgId,
      email: user.email,
      name: user.name,
      role: user.role,
    },
  };
}

/**
 * Checks if the authenticated user's role is in the allowed list.
 * Call after requireAuth() succeeds.
 */
export function requireRole(user: AuthenticatedUser, allowedRoles: string[]): boolean {
  return allowedRoles.includes(user.role);
}
