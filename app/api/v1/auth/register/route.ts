import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { verifyFirebaseToken } from '@/lib/firebase-admin';
import { prisma } from '@/lib/prisma';

const registerSchema = z.object({
  idToken: z.string().min(1),
  name: z.string().min(1).max(255),
  orgName: z.string().min(1).max(255),
  orgDomain: z.string().min(3).max(255),
  role: z.enum(['org_admin', 'manager', 'team_lead', 'employee']).default('employee'),
});

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = registerSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const { idToken, name, orgName, orgDomain, role } = parsed.data;

  // Verify the Firebase token is genuine
  const verified = await verifyFirebaseToken(idToken);
  if (!verified.success) {
    return NextResponse.json({ success: false, error: verified.error }, { status: 401 });
  }

  // Prevent duplicate registration
  const existing = await prisma.user.findUnique({ where: { firebaseUid: verified.uid } });
  if (existing) {
    return NextResponse.json({ success: false, error: 'User already registered' }, { status: 409 });
  }

  try {
    // Find org by domain, or create it (first user from a domain becomes org_admin)
    let org = await prisma.organization.findUnique({ where: { domain: orgDomain } });
    let effectiveRole = role;

    if (!org) {
      org = await prisma.organization.create({ data: { name: orgName, domain: orgDomain } });
      effectiveRole = 'org_admin'; // first user creating the org is always admin
    }

    const user = await prisma.user.create({
      data: {
        orgId: org.id,
        email: verified.email!,
        name,
        role: effectiveRole,
        firebaseUid: verified.uid,
      },
    });

    return NextResponse.json({
      success: true,
      data: { id: user.id, email: user.email, role: user.role, orgId: user.orgId },
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: 'Registration failed', detail: (error as Error).message },
      { status: 500 },
    );
  }
}
