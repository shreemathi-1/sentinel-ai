'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { firebaseAuth } from '@/lib/firebase-client';

export default function RegisterPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [orgName, setOrgName] = useState('');
  const [orgDomain, setOrgDomain] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // Step 1: create the Firebase auth user
      const cred = await createUserWithEmailAndPassword(firebaseAuth, email, password);
      const idToken = await cred.user.getIdToken();

      // Step 2: register in our database (creates org + user record)
      const res = await fetch('/api/v1/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken, name, orgName, orgDomain }),
      });

      const data = await res.json();
      if (!data.success) {
        setError(typeof data.error === 'string' ? data.error : 'Registration failed');
        setLoading(false);
        return;
      }

      router.push('/dashboard');
    } catch (err) {
      setError((err as Error).message);
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <form onSubmit={handleSubmit} className="w-full max-w-md space-y-4 rounded-lg border p-8">
        <h1 className="text-2xl font-bold">Create your SentinelAI account</h1>

        {error && <p className="rounded bg-red-50 p-2 text-sm text-red-600">{error}</p>}

        <input
          type="text" placeholder="Your full name" value={name}
          onChange={(e) => setName(e.target.value)} required
          className="w-full rounded border p-2"
        />
        <input
          type="email" placeholder="Work email" value={email}
          onChange={(e) => setEmail(e.target.value)} required
          className="w-full rounded border p-2"
        />
        <input
          type="password" placeholder="Password (min 6 chars)" value={password}
          onChange={(e) => setPassword(e.target.value)} required minLength={6}
          className="w-full rounded border p-2"
        />
        <input
          type="text" placeholder="Organization name" value={orgName}
          onChange={(e) => setOrgName(e.target.value)} required
          className="w-full rounded border p-2"
        />
        <input
          type="text" placeholder="Organization domain (e.g. acme-corp.dev)" value={orgDomain}
          onChange={(e) => setOrgDomain(e.target.value)} required
          className="w-full rounded border p-2"
        />

        <button
          type="submit" disabled={loading}
          className="w-full rounded bg-black p-2 text-white disabled:opacity-50"
        >
          {loading ? 'Creating account...' : 'Sign up'}
        </button>

        <p className="text-center text-sm text-gray-500">
          Already have an account? <a href="/login" className="underline">Log in</a>
        </p>
      </form>
    </main>
  );
}
