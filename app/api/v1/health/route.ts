import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { redis } from '@/lib/redis';
import { firebaseAdminAuth } from '@/lib/firebase-admin';

export async function GET() {
  const status: Record<string, string> = {};

  // Database (via Prisma → Supabase Postgres)
  try {
    await prisma.$queryRaw`SELECT 1`;
    status.database = 'ok';
  } catch (e) {
    status.database = `error: ${(e as Error).message}`;
  }

  // Redis (Upstash)
  try {
    await redis.ping();
    status.redis = 'ok';
  } catch (e) {
    status.redis = `error: ${(e as Error).message}`;
  }

  // Firebase Admin (just checks SDK initialized, not a live call)
  try {
    void firebaseAdminAuth.app.name;
    status.firebase = 'ok';
  } catch (e) {
    status.firebase = `error: ${(e as Error).message}`;
  }

  const allOk = Object.values(status).every((v) => v === 'ok');

  return NextResponse.json(
    { status: allOk ? 'ok' : 'degraded', services: status, timestamp: new Date().toISOString() },
    { status: allOk ? 200 : 503 },
  );
}
