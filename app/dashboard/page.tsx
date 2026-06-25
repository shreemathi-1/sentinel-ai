'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: string;
  orgId: string;
}

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const token = sessionStorage.getItem('idToken');
    if (!token) {
      router.push('/login');
      return;
    }

    fetch('/api/v1/auth/session', { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setUser(data.data);
        else setError(data.error);
      });
  }, [router]);

  if (error) return <main className="p-12 text-red-600">{error}</main>;
  if (!user) return <main className="p-12">Loading...</main>;

  return (
    <main className="p-12">
      <h1 className="text-2xl font-bold">Welcome, {user.name}</h1>
      <p className="mt-2 text-gray-600">Role: {user.role}</p>
      <p className="text-gray-600">Email: {user.email}</p>
      <p className="mt-4 text-sm text-gray-400">Phase 3 — auth working end to end ✅</p>
    </main>
  );
}
