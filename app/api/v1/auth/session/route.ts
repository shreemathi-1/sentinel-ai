import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-middleware';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);

  if (!auth.success) {
    return NextResponse.json({ success: false, error: auth.error }, { status: auth.status });
  }

  // Update last login timestamp (fire and forget, don't block response)
  void prisma.user.update({
    where: { id: auth.user.id },
    data: { lastLoginAt: new Date() },
  });

  return NextResponse.json({ success: true, data: auth.user });
}
